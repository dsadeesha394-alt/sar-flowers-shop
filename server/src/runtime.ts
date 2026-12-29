// Small standalone runtime contract for Cloudflare Pages + D1.
// This replaces the Muse space SDK so the same action code runs
// on the owner's own Cloudflare account. No Muse code is needed.
import { z } from "zod";
import type { DrizzleD1Database } from "drizzle-orm/d1";

export { z };

export interface Ctx {
  db<T extends Record<string, unknown>>(): DrizzleD1Database<T>;
  blobs: {
    getUrl(key: string): Promise<string>;
    put(key: string, bytes: Uint8Array, options: { contentType: string }): Promise<void>;
    delete(key: string): Promise<void>;
  };
  // On the public website there is no Muse viewer. The admin
  // password lock (adminLock.ts) is the real gate: every owner-only
  // action also requires a valid unlock token checked on the server.
  viewer: { isOwner: boolean };
  invalidateQueries(): void;
}

export interface ActionDef<Req extends z.ZodType, Res extends z.ZodType> {
  description: string;
  request: Req;
  response: Res;
  handler(ctx: Ctx, args: z.infer<Req>): Promise<z.infer<Res>>;
}

export type ActionsModule = Record<string, ActionDef<z.ZodType, z.ZodType>>;

export function defineAction<Req extends z.ZodType, Res extends z.ZodType>(
  def: ActionDef<Req, Res>,
): ActionDef<Req, Res> {
  return def;
}
