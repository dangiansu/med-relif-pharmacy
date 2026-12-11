import { Hono } from "hono";
import { deleteCookie, setCookie } from "hono/cookie";
import { z } from "zod";
import {
  categoryInputSchema, ENQUIRY_STATUSES, productInputSchema, requestOtpSchema, settingsInputSchema, verifyOtpSchema,
} from "@mrp/shared";
import { config } from "../config.js";
import { badRequest, conflict, notFound } from "../lib/errors.js";
import { type AppEnv, intParam, ipHash, parseBody, rateLimit, requireAdmin, SESSION_COOKIE } from "../middleware/index.js";
import { revokeSession } from "../repositories/auth.repository.js";
import * as categories from "../repositories/category.repository.js";
import * as dashboard from "../repositories/dashboard.repository.js";
import * as enquiries from "../repositories/enquiry.repository.js";
import * as products from "../repositories/product.repository.js";
import * as settings from "../repositories/settings.repository.js";
import { requestOtp, verifyOtp } from "../services/auth.service.js";
import { processAndStore, removeKeys } from "../services/image.service.js";
import { readPrescription } from "../services/prescription.service.js";

export const adminRoutes = new Hono<AppEnv>();

/* ---------- Auth (public part) ---------- */
adminRoutes.post("/auth/request-otp", rateLimit("otpRequest"), async (c) => {
  const { email } = await parseBody(c, requestOtpSchema);
  await requestOtp(email, ipHash(c));
  return c.json({ ok: true, message: "If this email is registered, a code has been sent." });
});

adminRoutes.post("/auth/verify-otp", rateLimit("otpVerify"), async (c) => {
  const { email, otp } = await parseBody(c, verifyOtpSchema);
  const { token, admin } = await verifyOtp(email, otp, c.req.header("user-agent") ?? "", ipHash(c));
  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true, secure: config.isProd, sameSite: "Lax", path: "/", maxAge: config.sessionTtlHours * 3600,
  });
  return c.json({ admin });
});

/* ---------- Everything below requires a valid session ---------- */
adminRoutes.use("*", requireAdmin);

adminRoutes.get("/auth/me", (c) => c.json({ admin: c.get("admin") }));
adminRoutes.post("/auth/logout", async (c) => {
  await revokeSession(c.get("sessionId"));
  deleteCookie(c, SESSION_COOKIE, { path: "/" });
  return c.json({ ok: true });
});

adminRoutes.get("/dashboard/stats", async (c) => c.json(await dashboard.stats()));

/* ---------- Categories ---------- */
adminRoutes.get("/categories", async (c) => c.json(await categories.listAdmin()));
adminRoutes.post("/categories", async (c) => {
  const d = await parseBody(c, categoryInputSchema);
  if (await categories.slugTaken(d.slug)) throw conflict("A category with this URL slug already exists");
  return c.json({ id: await categories.create(d) }, 201);
});
adminRoutes.put("/categories/:id", async (c) => {
  const id = intParam(c);
  const d = await parseBody(c, categoryInputSchema);
  if (!(await categories.exists(id))) throw notFound("Category");
  if (await categories.slugTaken(d.slug, id)) throw conflict("A category with this URL slug already exists");
  await categories.update(id, d);
  return c.json({ ok: true });
});
adminRoutes.delete("/categories/:id", async (c) => {
  const id = intParam(c);
  const n = await categories.productCount(id);
  if (n > 0) throw conflict(`This category still has ${n} product(s). Move or delete them first, or disable the category.`);
  await categories.softDelete(id);
  return c.json({ ok: true });
});

/* ---------- Products ---------- */
const adminList = z.object({
  q: z.string().trim().max(80).optional(),
  categoryId: z.coerce.number().int().positive().optional().catch(undefined),
  status: z.string().max(20).optional(),
  page: z.coerce.number().int().min(1).catch(1),
  pageSize: z.coerce.number().int().min(1).max(100).catch(20),
});

adminRoutes.get("/products", async (c) => {
  const o = adminList.parse(c.req.query());
  const { items, total } = await products.listAdmin(o);
  return c.json({ items, total, page: o.page, pageSize: o.pageSize, totalPages: Math.max(1, Math.ceil(total / o.pageSize)) });
});
adminRoutes.get("/products/:id", async (c) => {
  const p = await products.findAdmin(intParam(c));
  if (!p) throw notFound("Product");
  return c.json(p);
});

async function validateProduct(d: z.infer<typeof productInputSchema>, id?: number) {
  if (!(await categories.exists(d.categoryId))) throw badRequest("Please choose a valid category");
  if (d.sellingPricePaise != null && d.sellingPricePaise > d.mrpPaise) throw badRequest("Selling price cannot be higher than MRP");
  const taken = await products.slugOrSkuTaken(d.slug, d.sku, id);
  if (taken) throw conflict(taken.slug === d.slug ? "Another product already uses this URL slug" : "Another product already uses this SKU");
}

adminRoutes.post("/products", async (c) => {
  const d = await parseBody(c, productInputSchema);
  await validateProduct(d);
  return c.json({ id: await products.create(d) }, 201);
});
adminRoutes.put("/products/:id", async (c) => {
  const id = intParam(c);
  if (!(await products.findAdmin(id))) throw notFound("Product");
  const d = await parseBody(c, productInputSchema);
  await validateProduct(d, id);
  await products.update(id, d);
  return c.json({ ok: true });
});
adminRoutes.patch("/products/:id", async (c) => {
  const id = intParam(c);
  const d = await parseBody(c, z.object({
    isVisible: z.boolean().optional(), isFeatured: z.boolean().optional(), stockQuantity: z.number().int().min(0).optional(),
  }));
  await products.patchFlags(id, d);
  return c.json({ ok: true });
});
adminRoutes.delete("/products/:id", async (c) => {
  const id = intParam(c);
  await products.softDelete(id);
  await removeKeys(await products.images.removeAll(id));
  return c.json({ ok: true });
});

adminRoutes.post("/products/:id/image", async (c) => {
  const id = intParam(c);
  const p = await products.findAdmin(id);
  if (!p) throw notFound("Product");
  const form = await c.req.formData();
  const key = await processAndStore(form.get("file"), `products/${id}`);
  await removeKeys(await products.images.replacePrimary(id, key, p.name));
  return c.json({ imageUrl: (await products.findAdmin(id))!.imageUrl });
});
adminRoutes.delete("/products/:id/image", async (c) => {
  await removeKeys(await products.images.removeAll(intParam(c)));
  return c.json({ ok: true });
});

/* ---------- Enquiries ---------- */
const enqList = z.object({
  q: z.string().trim().max(80).optional(),
  status: z.enum(ENQUIRY_STATUSES).optional().catch(undefined),
  source: z.string().max(50).optional(),
  kind: z.enum(["products", "savings"]).optional().catch(undefined),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().catch(undefined),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().catch(undefined),
  page: z.coerce.number().int().min(1).catch(1),
  pageSize: z.coerce.number().int().min(1).max(100).catch(20),
});

adminRoutes.get("/enquiries", async (c) => {
  const o = enqList.parse(c.req.query());
  const { items, total } = await enquiries.list(o);
  return c.json({ items, total, page: o.page, pageSize: o.pageSize, totalPages: Math.max(1, Math.ceil(total / o.pageSize)) });
});
adminRoutes.get("/enquiries/:id", async (c) => {
  const e = await enquiries.find(intParam(c));
  if (!e) throw notFound("Enquiry");
  return c.json(e);
});
adminRoutes.get("/enquiries/:id/prescriptions/:n", async (c) => {
  const n = Number(c.req.param("n"));
  if (!Number.isInteger(n) || n < 0 || n > 9) throw notFound("Prescription");
  const key = await enquiries.prescriptionKey(intParam(c), n);
  const file = key ? await readPrescription(key) : null;
  if (!file) throw notFound("Prescription");
  c.header("Cache-Control", "private, no-store");
  c.header("Content-Disposition", `inline; filename="prescription-${n + 1}.${key!.split(".").pop()}"`);
  return c.body(new Uint8Array(file.data), 200, { "Content-Type": file.type });
});
adminRoutes.put("/enquiries/:id/status", async (c) => {
  const id = intParam(c);
  const { status } = await parseBody(c, z.object({ status: z.enum(ENQUIRY_STATUSES) }));
  await enquiries.setStatus(id, status);
  return c.json({ ok: true });
});
adminRoutes.post("/enquiries/:id/notes", async (c) => {
  const id = intParam(c);
  const { note } = await parseBody(c, z.object({ note: z.string().trim().min(1).max(1000) }));
  if (!(await enquiries.find(id))) throw notFound("Enquiry");
  await enquiries.addNote(id, c.get("admin").id, note);
  return c.json({ ok: true }, 201);
});
adminRoutes.delete("/enquiries/:id", async (c) => {
  await enquiries.softDelete(intParam(c));
  return c.json({ ok: true });
});

/* ---------- Settings ---------- */
adminRoutes.get("/settings", async (c) => c.json(await settings.get()));
adminRoutes.put("/settings", async (c) => {
  await settings.update(await parseBody(c, settingsInputSchema));
  return c.json({ ok: true });
});
adminRoutes.post("/settings/logo", async (c) => {
  const form = await c.req.formData();
  const key = await processAndStore(form.get("file"), "branding", 400);
  await removeKeys([await settings.setLogo(key)]);
  return c.json({ ok: true });
});
adminRoutes.delete("/settings/logo", async (c) => {
  await removeKeys([await settings.setLogo(null)]);
  return c.json({ ok: true });
});
