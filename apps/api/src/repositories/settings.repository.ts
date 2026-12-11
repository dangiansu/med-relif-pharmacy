import type { PublicSettings, SettingsInput } from "@mrp/shared";
import { one, query } from "../db.js";
import { imageUrl } from "../providers/storage.js";

export async function get(): Promise<PublicSettings & { logoKey: string | null }> {
  const r = await one(`SELECT * FROM shop_settings WHERE id = 1`);
  return {
    shopName: r?.shop_name ?? "MED RELIEF PHARMACY",
    tagline: r?.tagline ?? null,
    logoKey: r?.logo_key ?? null,
    logoUrl: imageUrl(r?.logo_key),
    address: r?.address ?? null,
    phone: r?.phone ?? null,
    whatsappNumber: r?.whatsapp_number ?? null,
    openingHours: r?.opening_hours ?? null,
    instagramUrl: r?.instagram_url ?? null,
    facebookUrl: r?.facebook_url ?? null,
    heroTitle: r?.hero_title ?? null,
    heroSubtitle: r?.hero_subtitle ?? null,
    savingsEnabled: r?.savings_enabled ?? true,
    savingsMinPct: r?.savings_min_pct ?? 30,
    savingsMaxPct: r?.savings_max_pct ?? 60,
  };
}

export async function update(d: SettingsInput) {
  await query(
    `INSERT INTO shop_settings (id, shop_name, tagline, address, phone, whatsapp_number, opening_hours, instagram_url, facebook_url,
       hero_title, hero_subtitle, savings_enabled, savings_min_pct, savings_max_pct)
     VALUES (1,$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
     ON CONFLICT (id) DO UPDATE SET shop_name=$1, tagline=$2, address=$3, phone=$4, whatsapp_number=$5, opening_hours=$6,
       instagram_url=$7, facebook_url=$8, hero_title=$9, hero_subtitle=$10, savings_enabled=$11, savings_min_pct=$12,
       savings_max_pct=$13, updated_at=now()`,
    [d.shopName, d.tagline ?? null, d.address ?? null, d.phone ?? null, d.whatsappNumber ?? null, d.openingHours ?? null,
     d.instagramUrl ?? null, d.facebookUrl ?? null, d.heroTitle ?? null, d.heroSubtitle ?? null,
     d.savingsEnabled, d.savingsMinPct, d.savingsMaxPct],
  );
}

export async function setLogo(key: string | null) {
  const old = await one<{ logo_key: string | null }>(`SELECT logo_key FROM shop_settings WHERE id = 1`);
  await query(`UPDATE shop_settings SET logo_key = $1, updated_at = now() WHERE id = 1`, [key]);
  return old?.logo_key ?? null;
}
