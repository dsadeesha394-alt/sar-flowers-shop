import { defineAction, z, type Ctx } from "./runtime";
import { eq, lt } from "drizzle-orm";
import * as schema from "./schema";

// Admin password lock (owner request 2026-12-29).
// - The owner sets the password on first opening the admin; it is stored
//   only as a salted PBKDF2-SHA256 hash in the admin_lock table, which is
//   never sent to the storefront. The plain password never leaves the
//   unlock/set request and is never stored or returned.
// - Unlocking creates a random session token; only its SHA-256 hash is
//   stored. Every owner-only action checks the token server-side, so the
//   lock is enforced by the server, not just hidden in the UI.
// - 5 wrong tries lock further attempts for 5 minutes.

const ITERATIONS = 100_000;
const SESSION_MS = 12 * 60 * 60 * 1000; // 12 hours
const MAX_FAILED = 5;
const LOCKOUT_MS = 5 * 60 * 1000;

export const adminTokenField = z.string().max(200).optional();

const enc = new TextEncoder();

function toHex(bytes: Uint8Array): string {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}
function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function hashPassword(password: string, saltHex: string, iterations: number): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: fromHex(saltHex), iterations },
    key,
    256,
  );
  return toHex(new Uint8Array(bits));
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return toHex(new Uint8Array(digest));
}

export function requireOwnerViewer(ctx: Ctx) {
  // Fail closed: only a verified owner viewer passes. A signed-out guest
  // (no viewer) is not the owner.
  if (!ctx.viewer?.isOwner) {
    throw new Error("මේක අයිතිකරුට විතරයි. / Owner only.");
  }
}

async function loadLock(ctx: Ctx) {
  const rows = await ctx.db<typeof schema>().select().from(schema.adminLock)
    .where(eq(schema.adminLock.id, 1));
  return rows[0] ?? null;
}

async function sessionValid(ctx: Ctx, token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const db = ctx.db<typeof schema>();
  await db.delete(schema.adminSessions).where(lt(schema.adminSessions.expiresAt, Date.now()));
  const rows = await db.select().from(schema.adminSessions)
    .where(eq(schema.adminSessions.tokenHash, await sha256Hex(token)));
  const row = rows[0];
  return !!row && row.expiresAt > Date.now();
}

/** Gate for every owner-only action: owner viewer + unlocked session. */
export async function requireAdmin(ctx: Ctx, token: string | undefined) {
  requireOwnerViewer(ctx);
  const lock = await loadLock(ctx);
  if (!lock) {
    // No password set yet: admin actions stay closed until the owner sets
    // one on the set-password screen and unlocks with it.
    throw new Error("🔒 Admin password එක තවම දාලා නැහැ. මුලින් password එකක් දාන්න. / Admin is locked.");
  }
  if (!(await sessionValid(ctx, token))) {
    throw new Error("🔒 Admin එක අගුළු දාලා තියෙන්නේ. Password එක දාලා ඇතුළු වෙන්න. / Admin is locked.");
  }
}

async function createSession(ctx: Ctx): Promise<{ token: string; expiresAt: number }> {
  const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
  const expiresAt = Date.now() + SESSION_MS;
  await ctx.db<typeof schema>().insert(schema.adminSessions)
    .values({ tokenHash: await sha256Hex(token), expiresAt });
  return { token, expiresAt };
}

/** Verify a password against the stored hash, with lockout counting. */
async function verifyPassword(ctx: Ctx, password: string): Promise<boolean> {
  const lock = await loadLock(ctx);
  if (!lock) return false;
  const now = Date.now();
  if (lock.lockedUntil > now) {
    const mins = Math.max(1, Math.ceil((lock.lockedUntil - now) / 60000));
    throw new Error(`වැරදි password ගොඩක් දැම්මා. විනාඩි ${mins}කින් ආයෙත් උත්සාහ කරන්න. / Too many wrong tries — wait ${mins} minute(s).`);
  }
  const candidate = await hashPassword(password, lock.salt, lock.iterations);
  const db = ctx.db<typeof schema>();
  if (timingSafeEqualHex(candidate, lock.hash)) {
    await db.update(schema.adminLock)
      .set({ failedAttempts: 0, lockedUntil: 0, updatedAt: new Date() })
      .where(eq(schema.adminLock.id, 1));
    return true;
  }
  const failed = lock.failedAttempts + 1;
  await db.update(schema.adminLock)
    .set({
      failedAttempts: failed >= MAX_FAILED ? 0 : failed,
      lockedUntil: failed >= MAX_FAILED ? now + LOCKOUT_MS : 0,
      updatedAt: new Date(),
    })
    .where(eq(schema.adminLock.id, 1));
  return false;
}

const sessionResponse = z.object({ token: z.string(), expiresAt: z.number() });

export const lockActions = {
  getAdminLockState: defineAction({
    description: "Tells the admin screen whether a password lock has been set yet (never returns the password or its hash).",
    request: z.object({}),
    response: z.object({ configured: z.boolean() }),
    async handler(ctx) {
      return { configured: !!(await loadLock(ctx)) };
    },
  }),

  validateAdminSession: defineAction({
    description: "Checks whether the stored admin unlock token is still valid.",
    request: z.object({ adminToken: adminTokenField }),
    response: z.object({ configured: z.boolean(), valid: z.boolean() }),
    async handler(ctx, args) {
      const lock = await loadLock(ctx);
      if (!lock) return { configured: false, valid: false };
      return { configured: true, valid: await sessionValid(ctx, args.adminToken) };
    },
  }),

  setAdminPassword: defineAction({
    description: "Owner-only: sets the admin password the first time, or changes it when the current password (or a valid unlocked session) is given. Stored only as a salted hash.",
    request: z.object({
      password: z.string().min(6).max(128),
      currentPassword: z.string().max(128).optional(),
      adminToken: adminTokenField,
    }),
    response: sessionResponse,
    async handler(ctx, args): Promise<z.infer<typeof sessionResponse>> {
      requireOwnerViewer(ctx);
      const lock = await loadLock(ctx);
      if (lock) {
        const ok = (await sessionValid(ctx, args.adminToken))
          || (args.currentPassword ? await verifyPassword(ctx, args.currentPassword) : false);
        if (!ok) throw new Error("දැන් තියෙන password එක වැරදියි. / Current password is wrong.");
      }
      const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
      const hash = await hashPassword(args.password, salt, ITERATIONS);
      const db = ctx.db<typeof schema>();
      await db.insert(schema.adminLock)
        .values({ id: 1, salt, hash, iterations: ITERATIONS, failedAttempts: 0, lockedUntil: 0 })
        .onConflictDoUpdate({
          target: schema.adminLock.id,
          set: { salt, hash, iterations: ITERATIONS, failedAttempts: 0, lockedUntil: 0, updatedAt: new Date() },
        });
      // Changing the password ends every other unlocked session.
      await db.delete(schema.adminSessions);
      return createSession(ctx);
    },
  }),

  unlockAdmin: defineAction({
    description: "Owner-only: checks the admin password on the server and returns a temporary unlock token.",
    request: z.object({ password: z.string().min(1).max(128) }),
    response: sessionResponse,
    async handler(ctx, args): Promise<z.infer<typeof sessionResponse>> {
      requireOwnerViewer(ctx);
      const lock = await loadLock(ctx);
      if (!lock) throw new Error("තවම password එකක් දාලා නැහැ. / No password set yet.");
      if (!(await verifyPassword(ctx, args.password))) {
        throw new Error("Password එක වැරදියි. ආයෙත් බලලා දාන්න. / Wrong password.");
      }
      return createSession(ctx);
    },
  }),

  lockAdmin: defineAction({
    description: "Ends the current admin unlock session (locks the admin again).",
    request: z.object({ adminToken: adminTokenField }),
    response: z.object({ ok: z.literal(true) }),
    async handler(ctx, args): Promise<{ ok: true }> {
      if (args.adminToken) {
        await ctx.db<typeof schema>().delete(schema.adminSessions)
          .where(eq(schema.adminSessions.tokenHash, await sha256Hex(args.adminToken)));
      }
      return { ok: true };
    },
  }),
};
