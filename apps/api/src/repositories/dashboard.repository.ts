import { one, query } from "../db.js";
import { toAdmin } from "./product.repository.js";

export async function stats() {
  const p = await one(
    `SELECT count(*) AS total,
       count(*) FILTER (WHERE status = 'active' AND is_visible) AS active,
       count(*) FILTER (WHERE stock_quantity = 0) AS out_of_stock,
       count(*) FILTER (WHERE stock_quantity > 0 AND stock_quantity <= low_stock_threshold) AS low_stock,
       count(*) FILTER (WHERE NOT is_visible) AS hidden
     FROM products WHERE deleted_at IS NULL`,
  );
  const e = await one(
    `SELECT count(*) AS total,
       count(*) FILTER (WHERE status = 'new') AS new,
       count(*) FILTER (WHERE status = 'contacted') AS contacted,
       count(*) FILTER (WHERE status = 'confirmed') AS confirmed,
       count(*) FILTER (WHERE status = 'cancelled') AS cancelled,
       count(*) FILTER (WHERE created_at > now() - interval '7 days') AS last7
     FROM enquiries WHERE deleted_at IS NULL`,
  );
  const sources = await query(
    `SELECT COALESCE(lower(utm_source), 'direct') AS source, count(*)::int AS enquiries
     FROM enquiries WHERE deleted_at IS NULL AND created_at > now() - interval '30 days' GROUP BY 1 ORDER BY 2 DESC`,
  );
  const waClicks = await query(
    `SELECT COALESCE(lower(utm_source), 'direct') AS source, count(*)::int AS clicks
     FROM whatsapp_clicks WHERE created_at > now() - interval '30 days' GROUP BY 1 ORDER BY 2 DESC`,
  );
  const daily = await query(
    `SELECT to_char(d, 'YYYY-MM-DD') AS day, COALESCE(n, 0)::int AS enquiries
     FROM generate_series(current_date - 13, current_date, interval '1 day') d
     LEFT JOIN (SELECT created_at::date AS day, count(*) n FROM enquiries WHERE deleted_at IS NULL GROUP BY 1) x ON x.day = d::date
     ORDER BY d`,
  );
  const recentEnquiries = await query(
    `SELECT id, reference, customer_name, mobile, status, utm_source, created_at,
       (SELECT count(*) FROM enquiry_items i WHERE i.enquiry_id = e.id) AS item_count
     FROM enquiries e WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 6`,
  );
  const productSelect = `SELECT p.*, c.name AS category_name, c.slug AS category_slug,
    (SELECT storage_key FROM product_images i WHERE i.product_id = p.id ORDER BY is_primary DESC, id LIMIT 1) AS image_key
    FROM products p JOIN categories c ON c.id = p.category_id WHERE p.deleted_at IS NULL`;
  const recentProducts = await query(`${productSelect} ORDER BY p.created_at DESC LIMIT 5`);
  const lowStock = await query(`${productSelect} AND p.stock_quantity <= p.low_stock_threshold ORDER BY p.stock_quantity, p.name LIMIT 6`);

  return {
    products: { total: p.total, active: p.active, outOfStock: p.out_of_stock, lowStock: p.low_stock, hidden: p.hidden },
    enquiries: { total: e.total, new: e.new, contacted: e.contacted, confirmed: e.confirmed, cancelled: e.cancelled, last7Days: e.last7 },
    sources,
    whatsappClicks: waClicks,
    daily,
    recentEnquiries: recentEnquiries.map((r) => ({
      id: r.id, reference: r.reference, customerName: r.customer_name, mobile: r.mobile, status: r.status,
      utmSource: r.utm_source, createdAt: r.created_at, itemCount: r.item_count,
    })),
    recentProducts: recentProducts.map(toAdmin),
    lowStockProducts: lowStock.map(toAdmin),
  };
}
