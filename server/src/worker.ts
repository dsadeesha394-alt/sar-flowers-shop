// Cloudflare Pages Functions API for S.A.R Flowers Shop.
//
// Everything lives in one D1 database: flowers, prices, stock,
// orders, customers, invoices, settings, the admin password hash,
// unlock sessions, and admin/grower uploaded photos (split into
// small chunks). No R2 is used, so no card is ever needed.
// The flower photographs shipped with the site are static assets.
import { drizzle } from "drizzle-orm/d1";
import { Actions } from "./actions";
import * as schema from "./schema";
import type { Ctx } from "./runtime";

export interface Env {
  DB: D1Database;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

// Base64 characters per D1 row (well under D1 row-size limits).
const CHUNK = 400_000;

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const STEP = 0x8000;
  for (let i = 0; i < bytes.length; i += STEP) {
    binary += String.fromCharCode(...bytes.subarray(i, i + STEP));
  }
  return btoa(binary);
}

function makeCtx(env: Env): Ctx {
  const db = drizzle(env.DB, { schema });
  return {
    db: () => db as never,
    blobs: {
      getUrl: async (key) => `/api/media/${key}`,
      put: async (key, bytes, options) => {
        const b64 = bytesToBase64(bytes);
        const statements = [
          env.DB.prepare(
            "INSERT OR REPLACE INTO media_files (id, mime, size, created_at) VALUES (?, ?, ?, ?)",
          ).bind(key, options.contentType, bytes.length, Date.now()),
          env.DB.prepare("DELETE FROM media_chunks WHERE file_id = ?").bind(key),
        ];
        for (let i = 0, idx = 0; i < b64.length; i += CHUNK, idx++) {
          statements.push(
            env.DB.prepare(
              "INSERT INTO media_chunks (file_id, idx, data) VALUES (?, ?, ?)",
            ).bind(key, idx, b64.slice(i, i + CHUNK)),
          );
        }
        await env.DB.batch(statements);
      },
      delete: async (key) => {
        await env.DB.batch([
          env.DB.prepare("DELETE FROM media_chunks WHERE file_id = ?").bind(key),
          env.DB.prepare("DELETE FROM media_files WHERE id = ?").bind(key),
        ]);
      },
    },
    // See runtime.ts: the admin password lock is the real gate.
    viewer: { isOwner: true },
    invalidateQueries: () => {},
  };
}

export async function handleActions(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return json({ error: "METHOD_NOT_ALLOWED" }, 405);
  let payload: { action?: string; args?: unknown };
  try {
    payload = await request.json();
  } catch {
    return json({ error: "BAD_JSON" }, 400);
  }
  const action = payload.action
    ? Actions[payload.action as keyof typeof Actions]
    : undefined;
  if (!action) return json({ error: "UNKNOWN_ACTION" }, 404);

  const ctx = makeCtx(env);
  try {
    // First load on a fresh database: seed the seven poster flowers,
    // bouquets and quality grades once (prices/stock stay empty for
    // the owner). seedShop itself is safe to run again and never
    // overwrites owner edits.
    if (payload.action === "getShop") {
      try {
        const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM products")
          .first<{ n: number }>();
        if (!row || row.n === 0) {
          await Actions.seedShop.handler(ctx, {} as never);
        }
      } catch {
        // A concurrent first load may have seeded already; the
        // storefront read below still works either way.
      }
    }
    const args = action.request.parse(payload.args ?? {});
    return json({ result: await action.handler(ctx, args as never) });
  } catch (error) {
    if (error && typeof error === "object" && "issues" in error) {
      return json(
        { error: "විස්තර පරීක්ෂා කර නැවත උත්සාහ කරන්න. / Please check the details and try again." },
        400,
      );
    }
    const message = error instanceof Error ? error.message : "";
    // Action errors are written for the owner/customer; anything
    // that looks like an internal database error stays private.
    if (message && message.length < 300 && !/SQL|D1|stack|undefined is not/i.test(message)) {
      return json({ error: message }, 400);
    }
    console.error("S.A.R action failed", payload.action, message);
    return json(
      { error: "යමක් වැරදුණා. නැවත උත්සාහ කරන්න. / Something went wrong. Please try again." },
      500,
    );
  }
}

export async function handleMedia(key: string, env: Env): Promise<Response> {
  // Keys look like "products/3-1735689600000" or "gallery/1735689600000".
  if (!/^[a-z]+\/[A-Za-z0-9-]+$/.test(key)) {
    return new Response("Not found", { status: 404 });
  }
  const file = await env.DB.prepare("SELECT mime FROM media_files WHERE id = ?")
    .bind(key)
    .first<{ mime: string }>();
  if (!file) return new Response("Not found", { status: 404 });
  const rows = await env.DB.prepare(
    "SELECT data FROM media_chunks WHERE file_id = ? ORDER BY idx",
  )
    .bind(key)
    .all<{ data: string }>();
  const b64 = rows.results.map((r) => r.data).join("");
  const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return new Response(bytes as BodyInit, {
    headers: {
      "content-type": file.mime,
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
      "content-security-policy": "sandbox",
    },
  });
}
