import type { EnquiryStatus } from "@mrp/shared";
import { one, query, type Queryable } from "../db.js";

export interface NewEnquiry {
  reference: string; customerName: string; mobile: string; message: string | null;
  utmSource?: string; utmMedium?: string; utmCampaign?: string; landingPage?: string; referrer?: string;
  ipHash: string; fingerprint: string;
}
export interface ItemSnapshot { productId: number; name: string; sku: string; unitPricePaise: number | null; quantity: number }

export async function recentDuplicate(fingerprint: string) {
  return one<{ reference: string }>(
    `SELECT reference FROM enquiries WHERE fingerprint = $1 AND created_at > now() - interval '10 minutes' LIMIT 1`,
    [fingerprint],
  );
}

export async function insert(db: Queryable, e: NewEnquiry, items: ItemSnapshot[]) {
  const row = await one<{ id: number }>(
    `INSERT INTO enquiries (reference, customer_name, mobile, message, consent_at, utm_source, utm_medium, utm_campaign,
       landing_page, referrer, ip_hash, fingerprint)
     VALUES ($1,$2,$3,$4,now(),$5,$6,$7,$8,$9,$10,$11) RETURNING id`,
    [e.reference, e.customerName, e.mobile, e.message, e.utmSource ?? null, e.utmMedium ?? null, e.utmCampaign ?? null,
     e.landingPage ?? null, e.referrer ?? null, e.ipHash, e.fingerprint],
    db,
  );
  for (const it of items) {
    await query(
      `INSERT INTO enquiry_items (enquiry_id, product_id, product_name, product_sku, unit_price_paise, quantity) VALUES ($1,$2,$3,$4,$5,$6)`,
      [row!.id, it.productId, it.name, it.sku, it.unitPricePaise, it.quantity],
      db,
    );
  }
  return row!.id;
}

export async function insertSavings(e: NewEnquiry & { monthlySpendPaise: number | null; prescriptionKeys: string[] }) {
  await query(
    `INSERT INTO enquiries (reference, customer_name, mobile, message, consent_at, utm_source, utm_medium, utm_campaign,
       landing_page, referrer, ip_hash, fingerprint, kind, monthly_spend_paise, prescription_keys)
     VALUES ($1,$2,$3,$12,now(),$4,$5,$6,$7,$8,$9,$10,'savings',$11,$13)`,
    [e.reference, e.customerName, e.mobile, e.utmSource ?? null, e.utmMedium ?? null, e.utmCampaign ?? null,
     e.landingPage ?? null, e.referrer ?? null, e.ipHash, e.fingerprint, e.monthlySpendPaise, e.message, e.prescriptionKeys],
  );
}

const mapRow = (r: any) => ({
  kind: (r.kind ?? "products") as "products" | "savings",
  monthlySpendPaise: r.monthly_spend_paise ?? null,
  prescriptionCount: ((r.prescription_keys ?? []) as string[]).length,
  id: r.id, reference: r.reference, customerName: r.customer_name, mobile: r.mobile, message: r.message,
  status: r.status as EnquiryStatus, utmSource: r.utm_source, utmMedium: r.utm_medium, utmCampaign: r.utm_campaign,
  landingPage: r.landing_page, referrer: r.referrer, createdAt: r.created_at, updatedAt: r.updated_at,
  itemCount: r.item_count, totalQuantity: r.total_quantity,
});

export async function list(o: { q?: string; status?: string; source?: string; kind?: string; from?: string; to?: string; page: number; pageSize: number }) {
  const where = ["e.deleted_at IS NULL"];
  const p: unknown[] = [];
  if (o.kind) { p.push(o.kind); where.push(`e.kind = $${p.length}`); }
  if (o.q) { p.push(`%${o.q}%`); where.push(`(e.customer_name ILIKE $${p.length} OR e.mobile ILIKE $${p.length} OR e.reference ILIKE $${p.length})`); }
  if (o.status) { p.push(o.status); where.push(`e.status = $${p.length}`); }
  if (o.source) {
    if (o.source === "direct") where.push("e.utm_source IS NULL");
    else { p.push(o.source); where.push(`lower(e.utm_source) = lower($${p.length})`); }
  }
  if (o.from) { p.push(o.from); where.push(`e.created_at >= $${p.length}::date`); }
  if (o.to) { p.push(o.to); where.push(`e.created_at < ($${p.length}::date + 1)`); }
  const w = where.join(" AND ");
  const total = (await one<{ n: number }>(`SELECT count(*) AS n FROM enquiries e WHERE ${w}`, p))!.n;
  p.push(o.pageSize, (o.page - 1) * o.pageSize);
  const rows = await query(
    `SELECT e.*, (SELECT count(*) FROM enquiry_items i WHERE i.enquiry_id = e.id) AS item_count,
            (SELECT COALESCE(sum(quantity),0) FROM enquiry_items i WHERE i.enquiry_id = e.id)::int AS total_quantity
     FROM enquiries e WHERE ${w} ORDER BY e.created_at DESC LIMIT $${p.length - 1} OFFSET $${p.length}`,
    p,
  );
  return { items: rows.map(mapRow), total };
}

export async function find(id: number) {
  const r = await one(`SELECT e.*, 0 AS item_count, 0 AS total_quantity FROM enquiries e WHERE e.id = $1 AND e.deleted_at IS NULL`, [id]);
  if (!r) return null;
  const items = await query(
    `SELECT i.*, p.slug AS current_slug FROM enquiry_items i LEFT JOIN products p ON p.id = i.product_id WHERE i.enquiry_id = $1 ORDER BY i.id`,
    [id],
  );
  const notes = await query(
    `SELECT n.id, n.note, n.created_at, a.name AS admin_name FROM enquiry_notes n LEFT JOIN admins a ON a.id = n.admin_id
     WHERE n.enquiry_id = $1 ORDER BY n.created_at DESC`,
    [id],
  );
  return {
    ...mapRow(r),
    items: items.map((i) => ({
      id: i.id, productId: i.product_id, productName: i.product_name, productSku: i.product_sku,
      unitPricePaise: i.unit_price_paise, quantity: i.quantity, currentSlug: i.current_slug,
    })),
    notes: notes.map((n) => ({ id: n.id, note: n.note, adminName: n.admin_name, createdAt: n.created_at })),
  };
}

export const setStatus = (id: number, status: EnquiryStatus) =>
  query(`UPDATE enquiries SET status = $1, updated_at = now() WHERE id = $2 AND deleted_at IS NULL`, [status, id]);

export const addNote = (id: number, adminId: number, note: string) =>
  query(`INSERT INTO enquiry_notes (enquiry_id, admin_id, note) VALUES ($1,$2,$3)`, [id, adminId, note]);

export const softDelete = (id: number) => query(`UPDATE enquiries SET deleted_at = now() WHERE id = $1`, [id]);

export const recordWhatsappClick = (productId: number | null, placement: string, utm: { utmSource?: string; utmMedium?: string; utmCampaign?: string }) =>
  query(`INSERT INTO whatsapp_clicks (product_id, placement, utm_source, utm_medium, utm_campaign) VALUES ($1,$2,$3,$4,$5)`,
    [productId, placement, utm.utmSource ?? null, utm.utmMedium ?? null, utm.utmCampaign ?? null]);

export async function prescriptionKey(id: number, n: number) {
  const r = await one<{ k: string | null }>(`SELECT prescription_keys[$2] AS k FROM enquiries WHERE id = $1 AND deleted_at IS NULL`, [id, n + 1]);
  return r?.k ?? null;
}
