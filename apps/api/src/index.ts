import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { secureHeaders } from "hono/secure-headers";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { ZodError } from "zod";
import { config } from "./config.js";
import { pool } from "./db.js";
import { AppError } from "./lib/errors.js";
import { cleanup } from "./repositories/auth.repository.js";
import { adminRoutes } from "./routes/admin.routes.js";
import { publicRoutes } from "./routes/public.routes.js";
import { MAX_UPLOAD_BYTES } from "./services/image.service.js";
import { uploadRoot } from "./providers/storage.js";
import { MAX_PRESCRIPTION_BYTES, MAX_PRESCRIPTION_FILES } from "./services/prescription.service.js";

mkdirSync(uploadRoot, { recursive: true });
const app = new Hono();

app.use("*", logger());
app.use("*", secureHeaders({ crossOriginResourcePolicy: "cross-origin" }));
app.use("/api/*", cors({ origin: config.corsOrigins, credentials: true, allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE"] }));

// Small JSON bodies everywhere; larger only for image uploads.
app.use("/api/*", async (c, next) => {
  const isUpload = /\/(image|logo)$/.test(c.req.path) && c.req.method === "POST";
  const isRx = c.req.path === "/api/enquiries/savings" && c.req.method === "POST";
  return bodyLimit({
    maxSize: isRx ? MAX_PRESCRIPTION_FILES * MAX_PRESCRIPTION_BYTES + 64 * 1024 : isUpload ? MAX_UPLOAD_BYTES + 64 * 1024 : 32 * 1024,
    onError: (c) => c.json({ error: { code: "too_large", message: "Request is too large" } }, 413),
  })(c, next);
});

app.use("/uploads/*", async (c, next) => {
  await next();
  c.header("Cache-Control", "public, max-age=31536000, immutable");
});
app.use("/uploads/*", serveStatic({ root: path.relative(process.cwd(), uploadRoot), rewriteRequestPath: (p) => p.replace(/^\/uploads/, "") }));

app.get("/api/health", async (c) => {
  await pool.query("SELECT 1");
  return c.json({ ok: true });
});
app.route("/api", publicRoutes);
app.route("/api/admin", adminRoutes);

app.notFound((c) => c.json({ error: { code: "not_found", message: "Not found" } }, 404));
app.onError((err, c) => {
  if (err instanceof AppError) {
    return c.json({ error: { code: err.code, message: err.message, details: err.details } }, err.status as 400);
  }
  if (err instanceof ZodError) {
    return c.json({ error: { code: "bad_request", message: "Invalid request", details: err.flatten().fieldErrors } }, 400);
  }
  console.error(err);
  return c.json({ error: { code: "server_error", message: "Something went wrong. Please try again." } }, 500);
});

setInterval(() => cleanup().catch((e) => console.error("cleanup failed", e)), 60 * 60 * 1000).unref();

serve({ fetch: app.fetch, port: config.port }, (i) => console.log(`✔ API ready on http://localhost:${i.port}`));
