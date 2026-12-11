import { Hono } from "hono";
import { z } from "zod";
import { enquiryCreateSchema, PRODUCT_SORTS, type SavingsCallbackInput, savingsCallbackSchema, utmSchema } from "@mrp/shared";
import { AppError, badRequest, notFound } from "../lib/errors.js";
import { clientIp, hit, ipHash, parseBody, rateLimit } from "../middleware/index.js";
import { verifyTurnstile } from "../providers/turnstile.js";
import * as categories from "../repositories/category.repository.js";
import * as enquiries from "../repositories/enquiry.repository.js";
import * as products from "../repositories/product.repository.js";
import * as settings from "../repositories/settings.repository.js";
import { createEnquiry, createSavingsCallback } from "../services/enquiry.service.js";

export const publicRoutes = new Hono();

const listQuery = z.object({
  q: z.string().trim().max(80).optional(),
  category: z.string().max(120).optional(),
  sort: z.enum(PRODUCT_SORTS).optional().catch(undefined),
  featured: z.enum(["1", "true"]).optional(),
  onSale: z.enum(["1", "true"]).optional(),
  page: z.coerce.number().int().min(1).max(500).catch(1),
  pageSize: z.coerce.number().int().min(1).max(48).catch(12),
});

publicRoutes.get("/settings/public", rateLimit("publicRead"), async (c) => {
  const { logoKey: _omit, ...s } = await settings.get();
  c.header("Cache-Control", "public, max-age=60");
  return c.json(s);
});

publicRoutes.get("/categories", rateLimit("publicRead"), async (c) => {
  c.header("Cache-Control", "public, max-age=60");
  return c.json(await categories.listPublic());
});

publicRoutes.get("/products", async (c) => {
  const o = listQuery.parse(c.req.query());
  if (!(await hit(o.q ? "search" : "publicRead", ipHash(c)))) throw new AppError(429, "rate_limited", "Too many requests");
  const { items, total } = await products.listPublic({ ...o, featured: !!o.featured, onSale: !!o.onSale, page: o.page, pageSize: o.pageSize });
  return c.json({ items, total, page: o.page, pageSize: o.pageSize, totalPages: Math.max(1, Math.ceil(total / o.pageSize)) });
});

publicRoutes.get("/products/:slug", rateLimit("publicRead"), async (c) => {
  const p = await products.findPublicBySlug(c.req.param("slug"));
  if (!p) throw notFound("Product");
  const related = await products.relatedPublic(p.category.id, p.id);
  return c.json({ product: p, related });
});

publicRoutes.post("/enquiries", rateLimit("enquiry"), async (c) => {
  const input = await parseBody(c, enquiryCreateSchema);
  if (!(await verifyTurnstile(input.turnstileToken, clientIp(c)))) {
    throw new AppError(400, "captcha_failed", "Verification failed. Please refresh and try again.");
  }
  const res = await createEnquiry(input, ipHash(c));
  return c.json(res, 201);
});

publicRoutes.post("/enquiries/savings", rateLimit("enquiry"), async (c) => {
  let input: SavingsCallbackInput;
  let files: File[] = [];
  if ((c.req.header("content-type") ?? "").startsWith("multipart/form-data")) {
    const form = await c.req.parseBody({ all: true }).catch(() => { throw badRequest("Invalid form data"); });
    const str = (k: string) => (typeof form[k] === "string" && form[k] !== "" ? (form[k] as string) : undefined);
    const raw = form.prescription;
    files = (Array.isArray(raw) ? raw : raw ? [raw] : []).filter((f): f is File => f instanceof File && f.size > 0);
    const r = savingsCallbackSchema.safeParse({
      customerName: str("customerName"), mobile: str("mobile"), details: str("details"),
      monthlySpend: str("monthlySpend") ? Number(str("monthlySpend")) : undefined,
      consent: str("consent") === "true", turnstileToken: str("turnstileToken"),
      utmSource: str("utmSource"), utmMedium: str("utmMedium"), utmCampaign: str("utmCampaign"),
      landingPage: str("landingPage"), referrer: str("referrer"),
    });
    if (!r.success) throw badRequest("Please check the highlighted fields", r.error.flatten().fieldErrors);
    input = r.data;
  } else {
    input = await parseBody(c, savingsCallbackSchema);
  }
  if (!(await verifyTurnstile(input.turnstileToken, clientIp(c)))) {
    throw new AppError(400, "captcha_failed", "Verification failed. Please refresh and try again.");
  }
  return c.json(await createSavingsCallback(input, ipHash(c), files), 201);
});

publicRoutes.post("/whatsapp-clicks", rateLimit("waClick"), async (c) => {
  const body = await parseBody(c, utmSchema.extend({ productId: z.number().int().positive().optional(), placement: z.string().max(30) }));
  await enquiries.recordWhatsappClick(body.productId ?? null, body.placement, body).catch(() => {});
  return c.body(null, 204);
});
