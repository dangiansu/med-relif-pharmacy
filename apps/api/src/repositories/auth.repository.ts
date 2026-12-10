import { one, query } from "../db.js";

export const findActiveAdminByEmail = (email: string) =>
  one(`SELECT id, email, name, role FROM admins WHERE lower(email) = lower($1) AND is_active`, [email]);

/** Testing mode only (OTP_ACCEPT_ANY_CODE). */
export async function createTestAdmin(email: string) {
  return one(
    `INSERT INTO admins (email, name, role) VALUES ($1, $2, 'staff')
     ON CONFLICT (lower(email)) DO UPDATE SET is_active = TRUE
     RETURNING id, email, name, role`,
    [email, email.split("@")[0]],
  );
}

export const latestOtp = (adminId: number) =>
  one(`SELECT * FROM admin_otp_requests WHERE admin_id = $1 ORDER BY created_at DESC LIMIT 1`, [adminId]);

export async function createOtp(adminId: number, otpHash: string, ttlMinutes: number, ipHash: string) {
  // Any earlier unused code becomes invalid as soon as a new one is issued.
  await query(`UPDATE admin_otp_requests SET consumed_at = now() WHERE admin_id = $1 AND consumed_at IS NULL`, [adminId]);
  await query(
    `INSERT INTO admin_otp_requests (admin_id, otp_hash, expires_at, ip_hash) VALUES ($1,$2, now() + make_interval(mins => $3), $4)`,
    [adminId, otpHash, ttlMinutes, ipHash],
  );
}

export const activeOtp = (adminId: number) =>
  one(`SELECT * FROM admin_otp_requests WHERE admin_id = $1 AND consumed_at IS NULL AND expires_at > now() ORDER BY created_at DESC LIMIT 1`, [adminId]);

export const incrementAttempts = (id: number) =>
  one<{ attempts: number }>(`UPDATE admin_otp_requests SET attempts = attempts + 1 WHERE id = $1 RETURNING attempts`, [id]);

export const consumeOtp = (id: number) => query(`UPDATE admin_otp_requests SET consumed_at = now() WHERE id = $1`, [id]);

export async function createSession(adminId: number, tokenHash: string, ttlHours: number, userAgent: string, ipHash: string) {
  await query(
    `INSERT INTO admin_sessions (admin_id, token_hash, expires_at, user_agent, ip_hash) VALUES ($1,$2, now() + make_interval(hours => $3), $4, $5)`,
    [adminId, tokenHash, ttlHours, userAgent.slice(0, 300), ipHash],
  );
  await query(`UPDATE admins SET last_login_at = now() WHERE id = $1`, [adminId]);
}

export const revokeSession = (id: number) => query(`UPDATE admin_sessions SET revoked_at = now() WHERE id = $1`, [id]);

/** Housekeeping: expired rate-limit rows, old OTPs and sessions. */
export async function cleanup() {
  await query(`DELETE FROM rate_limits WHERE expires_at < now()`);
  await query(`DELETE FROM admin_otp_requests WHERE created_at < now() - interval '1 day'`);
  await query(`DELETE FROM admin_sessions WHERE expires_at < now() - interval '7 days'`);
}
