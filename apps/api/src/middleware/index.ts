import type { Context, MiddlewareHandler } from "hono";
import { getCookie } from "hono/cookie";
import type { z, ZodTypeAny } from "zod";
import { config } from "../config.js";
import { one } from "../db.js";
import { hmac } from "../lib/crypto.js";
import { badRequest, tooMany, unauthorized } from "../lib/errors.js";

export interface Admin { id: number; email: string; name: string; role: string }
export type AppEnv = { Variables: { admin: Admin; sessionId: number } };

export const SESSION_COOKIE = "mrp_admin";

export function clientIp(c: Context): string {
  // Behind Cloudflare / a proxy, trust its header; otherwise use the socket address.
  const h = c.req.header("cf-connecting-ip") ?? c.req.header("x-forwarded-for")?.split(",")[0];
  const env = c.env as { incoming?: { socket?: { remoteAddress?: string } } } | undefined;
  return (h ?? env?.incoming?.socket?.remoteAddress ?? "unknown").trim();
}
export const ipHash = (c: Context) => hmac(clientIp(c), "ip");

/** Fixed-window counter in Postgres — no paid service needed. */
export async function hit(bucket: string, subject: string): Promise<boolean> {
  const [max, windowSec] = config.limits[bucket];
  const windowId = Math.floor(Date.now() / 1000 / windowSec);
  const row = await one<{ count: number }>(
    `INSERT INTO rate_limits (key, count, expires_at)
     VALUES ($1, 1, now() + make_interval(secs => $2))
     ON CONFLICT (key) DO UPDATE SET count = rate_limits.count + 1
     RETURNING count`,
    [`${bucket}:${subject}:${windowId}`, windowSec],
  );
  return (row?.count ?? 0) <= max;
}

export const rateLimit = (bucket: string): MiddlewareHandler => async (c, next) => {
  if (!(await hit(bucket, ipHash(c)))) throw tooMany();
  await next();
};

export const requireAdmin: MiddlewareHandler<AppEnv> = async (c, next) => {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token) throw unauthorized();
  const row = await one(
    `SELECT s.id AS session_id, a.id, a.email, a.name, a.role
       FROM admin_sessions s JOIN admins a ON a.id = s.admin_id
      WHERE s.token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > now() AND a.is_active`,
    [hmac(token, "session")],
  );
  if (!row) throw unauthorized();
  c.set("admin", { id: row.id, email: row.email, name: row.name, role: row.role });
  c.set("sessionId", row.session_id);
  await next();
};

export async function parseBody<S extends ZodTypeAny>(c: Context, schema: S): Promise<z.output<S>> {
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    throw badRequest("Invalid JSON body");
  }
  const r = schema.safeParse(raw);
  if (!r.success) throw badRequest("Please check the highlighted fields", r.error.flatten().fieldErrors);
  return r.data;
}

export function intParam(c: Context, name = "id"): number {
  const n = Number(c.req.param(name));
  if (!Number.isInteger(n) || n <= 0) throw badRequest(`Invalid ${name}`);
  return n;
}
