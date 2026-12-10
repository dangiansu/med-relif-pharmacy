/**
 * Development seed. Safe to re-run (skips rows that exist).
 * Set ADMIN_EMAIL to your real address: `ADMIN_EMAIL=you@x.com npm run db:seed`.
 * Sample products are illustrative only — replace with your verified, permitted catalogue.
 */
import { pool } from "../src/db.js";

const adminEmail = (process.env.ADMIN_EMAIL ?? "owner@example.com").toLowerCase();

await pool.query(
  `INSERT INTO admins (email, name, role) VALUES ($1, 'Shop Owner', 'owner') ON CONFLICT DO NOTHING`,
  [adminEmail],
);

await pool.query(
  `INSERT INTO shop_settings (id, shop_name, tagline, address, phone, whatsapp_number, opening_hours, hero_title, hero_subtitle)
   VALUES (1, 'MED RELIEF PHARMACY', 'Healthcare • Cosmetics • Personal care',
     'Bhidbhanjan, Bhavnagar, Gujarat, India', '+91 90000 00000', '+919000000000', 'Mon–Sat 9:00 AM – 9:30 PM, Sun 10:00 AM – 1:00 PM',
     'Your Trusted Neighbourhood Pharmacy',
     'Explore healthcare, cosmetics and personal-care products at Med Relief Pharmacy.')
   ON CONFLICT (id) DO NOTHING`,
);

const cats: [string, string, string][] = [
  ["Medicines", "medicines", "Over-the-counter essentials"],
  ["Cosmetics", "cosmetics", "Makeup and beauty"],
  ["Skincare", "skincare", "Cleansers, serums and sunscreens"],
  ["Surgical", "surgical", "Dressings, supports and devices"],
  ["Ayurvedic", "ayurvedic", "Traditional wellness products"],
  ["Personal Care", "personal-care", "Daily hygiene and grooming"],
  ["Healthcare Products", "healthcare-products", "Monitors and home care"],
];
for (const [i, [name, slug, desc]] of cats.entries()) {
  await pool.query(
    `INSERT INTO categories (name, slug, description, sort_order) SELECT $1,$2,$3,$4
     WHERE NOT EXISTS (SELECT 1 FROM categories WHERE slug = $2 AND deleted_at IS NULL)`,
    [name, slug, desc, i + 1],
  );
}
const catId = async (slug: string) => (await pool.query(`SELECT id FROM categories WHERE slug=$1 AND deleted_at IS NULL`, [slug])).rows[0].id;

// [category, name, sku, short description, mrp ₹, selling ₹ | null, stock, featured]
const products: [string, string, string, string, number, number | null, number, boolean][] = [
  ["skincare", "Gentle Daily Face Wash 100ml", "MRP-001", "Soap-free cleanser for everyday use.", 180, null, 24, true],
  ["skincare", "SPF 50 Sunscreen Gel 50g", "MRP-002", "Lightweight, non-greasy sun protection.", 499, 449, 12, true],
  ["skincare", "Hydrating Moisturiser 200ml", "MRP-003", "Fragrance-free daily moisturiser.", 420, null, 0, true],
  ["skincare", "Vitamin C Face Serum 30ml", "MRP-004", "Brightening serum for daily routine.", 649, 599, 4, true],
  ["cosmetics", "Tinted Lip Balm", "MRP-005", "Nourishing balm with a hint of colour.", 199, null, 30, false],
  ["cosmetics", "Kajal Pencil – Black", "MRP-006", "Smudge-resistant everyday kajal.", 225, 199, 18, true],
  ["personal-care", "Herbal Toothpaste 150g", "MRP-007", "Fresh breath, gentle on gums.", 110, null, 40, false],
  ["personal-care", "Anti-dandruff Shampoo 180ml", "MRP-008", "Clears visible flakes with regular use.", 320, 289, 15, true],
  ["personal-care", "Hand Sanitizer 500ml", "MRP-009", "70% alcohol-based hand rub.", 250, 199, 22, false],
  ["surgical", "Elastic Crepe Bandage 10cm", "MRP-010", "Reusable support bandage.", 145, null, 35, false],
  ["surgical", "Sterile Gauze Swabs (Pack of 10)", "MRP-011", "Individually packed sterile swabs.", 90, null, 60, false],
  ["surgical", "Knee Support – Medium", "MRP-012", "Breathable compression knee cap.", 550, 499, 3, false],
  ["healthcare-products", "Digital Thermometer", "MRP-013", "Fast, accurate readings with beep alert.", 299, 249, 14, true],
  ["healthcare-products", "Pulse Oximeter", "MRP-014", "Fingertip SpO₂ and pulse monitor.", 1499, 1199, 6, true],
  ["ayurvedic", "Chyawanprash 500g", "MRP-015", "Traditional herbal jam.", 260, null, 20, false],
  ["ayurvedic", "Aloe Vera Gel 150ml", "MRP-016", "Soothing multipurpose gel.", 180, 159, 25, false],
  ["medicines", "ORS Electrolyte Sachet (Orange)", "MRP-017", "Oral rehydration salts.", 22, null, 100, false],
];

for (const [cat, name, sku, short, mrp, sell, stock, featured] of products) {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  await pool.query(
    `INSERT INTO products (category_id, name, slug, sku, short_description, description, mrp_paise, selling_price_paise,
       stock_quantity, is_visible, is_featured)
     SELECT $1,$2,$3,$4,$5,$6,$7,$8,$9,TRUE,$10
     WHERE NOT EXISTS (SELECT 1 FROM products WHERE sku = $4 AND deleted_at IS NULL)`,
    [await catId(cat), name, slug, sku, short,
     `${short}\n\nAsk us on WhatsApp for current availability, pack sizes and usage guidance.`,
     mrp * 100, sell == null ? null : sell * 100, stock, featured],
  );
}

console.log(`✔ Seeded. Admin login email: ${adminEmail}`);
await pool.end();
