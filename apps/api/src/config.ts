function req(name: string, fallback?: string): string {
  const v = process.env[name] ?? fallback;
  if (v === undefined || v === "") throw new Error(`Missing env var ${name}`);
  return v;
}

export const config = {
  port: Number(process.env.PORT ?? 4000),
  isProd: process.env.NODE_ENV === "production",
  databaseUrl: req("DATABASE_URL"),
  corsOrigins: req("CORS_ORIGINS", "http://localhost:3000,http://localhost:3001").split(",").map((s) => s.trim()),
  publicAssetBase: process.env.PUBLIC_ASSET_BASE ?? "",
  appSecret: req("APP_SECRET"),
  sessionTtlHours: Number(process.env.SESSION_TTL_HOURS ?? 12),
  resendApiKey: process.env.RESEND_API_KEY ?? "",
  emailFrom: process.env.EMAIL_FROM ?? "Med Relief Pharmacy <no-reply@example.com>",
  turnstileSecret: process.env.TURNSTILE_SECRET ?? "",
  uploadDir: process.env.UPLOAD_DIR ?? "./uploads",
  /** Never publicly served — prescriptions live here. */
  privateUploadDir: process.env.PRIVATE_UPLOAD_DIR ?? "./private-uploads",

  otp: { ttlMinutes: 5, maxAttempts: 5, resendCooldownSeconds: 60 },
  /** TESTING ONLY: accept any 6-digit code. Ignored when NODE_ENV=production. */
  otpAcceptAny: process.env.NODE_ENV !== "production" && process.env.OTP_ACCEPT_ANY_CODE === "true",
  /** [max requests, window seconds] — configurable in one place. */
  limits: {
    publicRead: [60, 60],
    search: [30, 60],
    enquiry: [3, 600],
    otpRequest: [5, 900],
    otpVerify: [10, 900],
    waClick: [30, 60],
  } as Record<string, [number, number]>,
};

if (config.isProd && config.appSecret.startsWith("change-me")) {
  throw new Error("APP_SECRET must be changed in production");
}
