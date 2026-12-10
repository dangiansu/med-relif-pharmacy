import type { CategoryInput, PublicCategory } from "@mrp/shared";
import { one, query } from "../db.js";

export async function listPublic(): Promise<PublicCategory[]> {
  const rows = await query(
    `SELECT c.id, c.name, c.slug, c.description,
       (SELECT count(*) FROM products p WHERE p.category_id = c.id AND p.deleted_at IS NULL AND p.status = 'active'
          AND p.is_visible AND NOT p.requires_prescription) AS product_count
     FROM categories c WHERE c.is_active AND c.deleted_at IS NULL ORDER BY c.sort_order, c.name`,
  );
  return rows.map((r) => ({ id: r.id, name: r.name, slug: r.slug, description: r.description, productCount: r.product_count }));
}

export async function listAdmin() {
  const rows = await query(
    `SELECT c.*, (SELECT count(*) FROM products p WHERE p.category_id = c.id AND p.deleted_at IS NULL) AS product_count
     FROM categories c WHERE c.deleted_at IS NULL ORDER BY c.sort_order, c.name`,
  );
  return rows.map((r) => ({
    id: r.id, name: r.name, slug: r.slug, description: r.description, sortOrder: r.sort_order,
    isActive: r.is_active, productCount: r.product_count, updatedAt: r.updated_at,
  }));
}

export const exists = (id: number) => one(`SELECT id FROM categories WHERE id = $1 AND deleted_at IS NULL`, [id]);
export const slugTaken = (slug: string, exceptId = 0) =>
  one(`SELECT id FROM categories WHERE slug = $1 AND deleted_at IS NULL AND id <> $2`, [slug, exceptId]);

export async function create(d: CategoryInput) {
  return (await one<{ id: number }>(
    `INSERT INTO categories (name, slug, description, sort_order, is_active) VALUES ($1,$2,$3,$4,$5) RETURNING id`,
    [d.name, d.slug, d.description ?? null, d.sortOrder, d.isActive],
  ))!.id;
}

export async function update(id: number, d: CategoryInput) {
  await query(
    `UPDATE categories SET name=$1, slug=$2, description=$3, sort_order=$4, is_active=$5, updated_at=now() WHERE id=$6 AND deleted_at IS NULL`,
    [d.name, d.slug, d.description ?? null, d.sortOrder, d.isActive, id],
  );
}

export async function productCount(id: number) {
  return (await one<{ n: number }>(`SELECT count(*) AS n FROM products WHERE category_id = $1 AND deleted_at IS NULL`, [id]))!.n;
}

export const softDelete = (id: number) => query(`UPDATE categories SET deleted_at = now() WHERE id = $1`, [id]);
