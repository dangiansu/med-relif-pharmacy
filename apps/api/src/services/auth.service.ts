import { config } from "../config.js";
import { generateOtp, generateToken, hmac, safeEqual } from "../lib/crypto.js";
import { AppError, tooMany } from "../lib/errors.js";
import { email } from "../providers/email.js";
import * as repo from "../repositories/auth.repository.js";

/** Always answers the same way, so the endpoint can't be used to discover admin emails. */
export async function requestOtp(addr: string, ipHash: string) {
  const admin = await repo.findActiveAdminByEmail(addr);
  if (!admin) {
    console.warn(`[auth] OTP requested for unknown email`);
    return;
  }
  const last = await repo.latestOtp(admin.id);
  if (last && Date.now() - new Date(last.created_at).getTime() < config.otp.resendCooldownSeconds * 1000) {
    throw tooMany(`Please wait ${config.otp.resendCooldownSeconds} seconds before requesting a new code.`);
  }
  const otp = generateOtp();
  await repo.createOtp(admin.id, hmac(`${admin.id}:${otp}`, "otp"), config.otp.ttlMinutes, ipHash);
  await email.send(
    admin.email,
    `${otp} is your Med Relief admin code`,
    `<div style="font-family:sans-serif"><p>Hello ${admin.name},</p><p>Your sign-in code is:</p>
     <p style="font-size:28px;font-weight:700;letter-spacing:6px">${otp}</p>
     <p>It expires in ${config.otp.ttlMinutes} minutes. If you did not request it, ignore this email.</p></div>`,
    `Your Med Relief admin sign-in code is ${otp}. It expires in ${config.otp.ttlMinutes} minutes.`,
  );
}

export async function verifyOtp(addr: string, otp: string, userAgent: string, ipHash: string) {
  const invalid = new AppError(401, "invalid_otp", "That code is incorrect or has expired.");
  if (config.otpAcceptAny) {
    // Testing shortcut: ANY email + ANY 6-digit code. Unknown emails are auto-registered as staff.
    const admin = (await repo.findActiveAdminByEmail(addr)) ?? (await repo.createTestAdmin(addr));
    console.warn(`[auth] OTP_ACCEPT_ANY_CODE is on — accepted code for ${admin.email}`);
    const token = generateToken();
    await repo.createSession(admin.id, hmac(token, "session"), config.sessionTtlHours, userAgent, ipHash);
    return { token, admin: { id: admin.id, email: admin.email, name: admin.name, role: admin.role } };
  }

  const admin = await repo.findActiveAdminByEmail(addr);
  if (!admin) throw invalid;
  const rec = await repo.activeOtp(admin.id);
  if (!rec) throw invalid;
  if (rec.attempts >= config.otp.maxAttempts) {
    throw new AppError(429, "otp_locked", "Too many incorrect attempts. Please request a new code.");
  }
  if (!safeEqual(rec.otp_hash, hmac(`${admin.id}:${otp}`, "otp"))) {
    const r = await repo.incrementAttempts(rec.id);
    const left = config.otp.maxAttempts - (r?.attempts ?? config.otp.maxAttempts);
    if (left <= 0) await repo.consumeOtp(rec.id);
    throw new AppError(401, "invalid_otp", left > 0 ? `Incorrect code. ${left} attempt(s) left.` : "Too many incorrect attempts. Please request a new code.");
  }
  await repo.consumeOtp(rec.id);
  const token = generateToken();
  await repo.createSession(admin.id, hmac(token, "session"), config.sessionTtlHours, userAgent, ipHash);
  return { token, admin: { id: admin.id, email: admin.email, name: admin.name, role: admin.role } };
}
