import { availabilityOf, type ProductInput, type ProductSort, type PublicProduct } from "@mrp/shared";
import { one, query, type Queryable } from "../db.js";
import { imageUrl } from "../providers/storage.js";

const PUBLIC_WHERE = `p.deleted_at IS NULL AND p.status = 'active' AND p.is_visible
  AND NOT p.requires_prescription AND c.is_active AND c.deleted_at IS NULL`;

const SELECT = `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
  (SELECT storage_key FROM product_images i WHERE i.product_id = p.id
    ORDER BY i.is_primary DESC, i.sort_order, i.id LIMIT 1) AS image_key
  FROM products p JOIN categories c ON c.id = p.category_id`;

const SORTS: Record<ProductSort, string> = {
  featured: "p.is_featured DESC, p.created_at DESC",
  newest: "p.created_at DESC",
  price_asc: "COALESCE(p.selling_price_paise, p.mrp_paise) ASC",
  price_desc: "COALESCE(p.selling_price_paise, p.mrp_paise) DESC",
  discount: "(p.mrp_paise - COALESCE(p.selling_price_paise, p.mrp_paise))::float / NULLIF(p.mrp_paise, 0) DESC NULLS LAST",
  name: "p.name ASC",
};

export function toPublic(r: any): PublicProduct {
  return {
    id: r.id,
    name: r.name,
    slug: r.slug,
    shortDescription: r.short_description,
    description: r.description,
    category: { id: r.category_id, name: r.category_name, slug: r.category_slug },
    imageUrl: imageUrl(r.image_key),
    mrpPaise: r.show_price ? r.mrp_paise : null,
    sellingPricePaise: r.show_price ? r.selling_price_paise : null,
    availability: availabilityOf(r.stock_quantity, r.low_stock_threshold),
    isFeatured: r.is_featured,
  };
}

export function toAdmin(r: any) {
  return {
    id: r.id,
    name: r.name,
    slug: r.slug,
    sku: r.sku,
    categoryId: r.category_id,
    categoryName: r.category_name,
    shortDescription: r.short_description,
    description: r.description,
    mrpPaise: r.mrp_paise,
    sellingPricePaise: r.selling_price_paise,
    showPrice: r.show_price,
    stockQuantity: r.stock_quantity,
    lowStockThreshold: r.low_stock_threshold,
    availability: availabilityOf(r.stock_quantity, r.low_stock_threshold),
    status: r.status,
    isVisible: r.is_visible,
    isFeatured: r.is_featured,
    requiresPrescription: r.requires_prescription,
    imageUrl: imageUrl(r.image_key),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

interface ListOpts { q?: string; category?: string; sort?: ProductSort; featured?: boolean; onSale?: boolean; page: number; pageSize: number }

export async function listPublic(o: ListOpts) {
  const where = [PUBLIC_WHERE];
  const params: unknown[] = [];
  if (o.q) {
    params.push(`%${o.q}%`);
    where.push(`(p.name ILIKE $${params.length} OR p.short_description ILIKE $${params.length} OR c.name ILIKE $${params.length})`);
  }
  if (o.category) { params.push(o.category); where.push(`c.slug = $${params.length}`); }
  if (o.featured) where.push("p.is_featured");
  if (o.onSale) where.push("p.show_price AND p.selling_price_paise IS NOT NULL AND p.selling_price_paise < p.mrp_paise");
  const w = where.join(" AND ");
  const total = (await one<{ n: number }>(`SELECT count(*) AS n FROM products p JOIN categories c ON c.id = p.category_id WHERE ${w}`, params))!.n;
  params.push(o.pageSize, (o.page - 1) * o.pageSize);
  const rows = await query(
    `${SELECT} WHERE ${w} ORDER BY ${SORTS[o.sort ?? "featured"]}, p.id LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );
  return { items: rows.map(toPublic), total };
}

export async function findPublicBySlug(slug: string) {
  const r = await one(`${SELECT} WHERE ${PUBLIC_WHERE} AND p.slug = $1`, [slug]);
  return r ? toPublic(r) : null;
}

export async function relatedPublic(categoryId: number, excludeId: number) {
  const rows = await query(`${SELECT} WHERE ${PUBLIC_WHERE} AND p.category_id = $1 AND p.id <> $2 ORDER BY p.is_featured DESC, random() LIMIT 4`, [categoryId, excludeId]);
  return rows.map(toPublic);
}

/** Authoritative data for enquiry snapshots — only publicly enquirable products. */
export async function findEnquirable(ids: number[], db?: Queryable) {
  return query(`${SELECT} WHERE ${PUBLIC_WHERE} AND p.id = ANY($1::bigint[])`, [ids], db);
}

export async function listAdmin(o: { q?: string; categoryId?: number; status?: string; page: number; pageSize: number }) {
  const where = ["p.deleted_at IS NULL"];
  const params: unknown[] = [];
  if (o.q) { params.push(`%${o.q}%`); where.push(`(p.name ILIKE $${params.length} OR p.sku ILIKE $${params.length})`); }
  if (o.categoryId) { params.push(o.categoryId); where.push(`p.category_id = $${params.length}`); }
  if (o.status === "active" || o.status === "inactive") { params.push(o.status); where.push(`p.status = $${params.length}`); }
  if (o.status === "hidden") where.push("NOT p.is_visible");
  if (o.status === "out_of_stock") where.push("p.stock_quantity = 0");
  if (o.status === "low_stock") where.push("p.stock_quantity > 0 AND p.stock_quantity <= p.low_stock_threshold");
  const w = where.join(" AND ");
  const total = (await one<{ n: number }>(`SELECT count(*) AS n FROM products p WHERE ${w}`, params))!.n;
  params.push(o.pageSize, (o.page - 1) * o.pageSize);
  const rows = await query(`${SELECT} WHERE ${w} ORDER BY p.updated_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params);
  return { items: rows.map(toAdmin), total };
}

export async function findAdmin(id: number) {
  const r = await one(`${SELECT} WHERE p.deleted_at IS NULL AND p.id = $1`, [id]);
  return r ? toAdmin(r) : null;
}

const COLS = `category_id, name, slug, sku, short_description, description, mrp_paise, selling_price_paise,
  show_price, stock_quantity, low_stock_threshold, status, is_visible, is_featured, requires_prescription`;
const vals = (d: ProductInput) => [
  d.categoryId, d.name, d.slug, d.sku, d.shortDescription ?? null, d.description ?? null, d.mrpPaise,
  d.sellingPricePaise ?? null, d.showPrice, d.stockQuantity, d.lowStockThreshold, d.status, d.isVisible,
  d.isFeatured, d.requiresPrescription,
];

export async function create(d: ProductInput) {
  const r = await one<{ id: number }>(`INSERT INTO products (${COLS}) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING id`, vals(d));
  return r!.id;
}

export async function update(id: number, d: ProductInput) {
  await query(
    `UPDATE products SET (${COLS}) = ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15), updated_at = now()
     WHERE id = $16 AND deleted_at IS NULL`,
    [...vals(d), id],
  );
}

export async function patchFlags(id: number, f: { isVisible?: boolean; isFeatured?: boolean; stockQuantity?: number }) {
  await query(
    `UPDATE products SET is_visible = COALESCE($1, is_visible), is_featured = COALESCE($2, is_featured),
       stock_quantity = COALESCE($3, stock_quantity), updated_at = now() WHERE id = $4 AND deleted_at IS NULL`,
    [f.isVisible ?? null, f.isFeatured ?? null, f.stockQuantity ?? null, id],
  );
}

export async function softDelete(id: number) {
  await query(`UPDATE products SET deleted_at = now(), is_visible = FALSE WHERE id = $1`, [id]);
}

export async function slugOrSkuTaken(slug: string, sku: string, exceptId?: number) {
  return one(`SELECT slug, sku FROM products WHERE deleted_at IS NULL AND (slug = $1 OR sku = $2) AND id <> $3 LIMIT 1`, [slug, sku, exceptId ?? 0]);
}

export const images = {
  list: (productId: number) => query(`SELECT * FROM product_images WHERE product_id = $1 ORDER BY is_primary DESC, sort_order, id`, [productId]),
  /** Replaces the primary image (single-image products for now); returns old keys to delete. */
  async replacePrimary(productId: number, key: string, alt: string) {
    const old = await query<{ storage_key: string }>(`DELETE FROM product_images WHERE product_id = $1 RETURNING storage_key`, [productId]);
    await query(`INSERT INTO product_images (product_id, storage_key, alt_text, is_primary) VALUES ($1,$2,$3,TRUE)`, [productId, key, alt]);
    await query(`UPDATE products SET updated_at = now() WHERE id = $1`, [productId]);
    return old.map((o) => o.storage_key);
  },
  async removeAll(productId: number) {
    const old = await query<{ storage_key: string }>(`DELETE FROM product_images WHERE product_id = $1 RETURNING storage_key`, [productId]);
    return old.map((o) => o.storage_key);
  },
};
