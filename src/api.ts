// Typed API client for the Cloudflare Pages Functions backend.
// Every call POSTs { action, args } to /api/actions; the server
// validates the arguments and runs the matching action.
//
// Admin unlock token: after the owner enters the admin password,
// the server returns a temporary token. It is kept in
// sessionStorage (gone when the tab closes) and attached to every
// action call; the server checks it on every owner-only action.
// The password itself is never stored anywhere in the frontend.
import type { z } from "zod";
import type { Actions } from "../server/src/actions";

export type Api = {
  [K in keyof typeof Actions]: (
    args: z.infer<(typeof Actions)[K]["request"]>,
  ) => Promise<z.infer<(typeof Actions)[K]["response"]>>;
};

export type ApiResponse<TApi, K extends keyof TApi> =
  TApi[K] extends (...args: never[]) => Promise<infer R> ? R : never;
export type ApiRequest<TApi, K extends keyof TApi> =
  TApi[K] extends (args: infer A) => Promise<unknown> ? A : never;

const TOKEN_KEY = "sar-admin-token";
let memoryToken: string | null = null;

export function getAdminToken(): string | null {
  if (memoryToken) return memoryToken;
  try {
    return sessionStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}
export function setAdminToken(token: string) {
  memoryToken = token;
  try {
    sessionStorage.setItem(TOKEN_KEY, token);
  } catch {
    /* private mode */
  }
}
export function clearAdminToken() {
  memoryToken = null;
  try {
    sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* private mode */
  }
}

async function call(action: string, args: unknown): Promise<unknown> {
  const token = getAdminToken();
  const finalArgs =
    token && args && typeof args === "object" && !Array.isArray(args)
      ? { ...(args as Record<string, unknown>), adminToken: token }
      : (args ?? {});
  const res = await fetch("/api/actions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, args: finalArgs }),
  });
  const data = (await res.json().catch(() => null)) as
    | { result?: unknown; error?: string }
    | null;
  if (!res.ok || !data || data.error) {
    throw new Error(
      data?.error ?? "සම්බන්ධතාවය බිඳ වැටුණා. නැවත උත්සාහ කරන්න. / Connection failed. Please try again.",
    );
  }
  return data.result;
}

export const api = new Proxy(
  {},
  { get: (_target, prop) => (args: unknown) => call(String(prop), args ?? {}) },
) as Api;

/** Reads a picked photo file as base64 for the upload actions. */
export async function fileToBase64(
  file: File,
): Promise<{ dataBase64: string; mimeType: string }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  const STEP = 0x8000;
  for (let i = 0; i < bytes.length; i += STEP) {
    binary += String.fromCharCode(...bytes.subarray(i, i + STEP));
  }
  return { dataBase64: btoa(binary), mimeType: file.type };
}
