import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { config } from "../config.js";

export const hmac = (value: string, purpose: string) =>
  createHmac("sha256", config.appSecret).update(`${purpose}:${value}`).digest("hex");

export const generateOtp = () => String(randomInt(0, 1_000_000)).padStart(6, "0");
export const generateToken = () => randomBytes(32).toString("base64url");

export function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a), bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}
