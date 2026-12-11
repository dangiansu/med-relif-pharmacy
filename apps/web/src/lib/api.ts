import type { Paginated, PublicCategory, PublicProduct, PublicSettings } from "@mrp/shared";

const isServer = typeof window === "undefined";
const base = isServer ? (process.env.API_URL ?? "http://localhost:4000") : "";

export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: Record<string, string[]>) {
    super(message);
  }
}

export async function api<T>(path: string, init?: RequestInit & { revalidate?: number }): Promise<T> {
  const res = await fetch(`${base}/api${path}`, {
    ...init,
    headers: init?.body instanceof FormData ? init.headers : { "Content-Type": "application/json", ...init?.headers },
    ...(isServer ? { next: { revalidate: init?.revalidate ?? 30 } } : {}),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(res.status, body?.error?.message ?? "Something went wrong", body?.error?.details);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export const FALLBACK_SETTINGS: PublicSettings = {
  shopName: "MED RELIEF PHARMACY", tagline: null, logoUrl: null, address: null, phone: null, whatsappNumber: null,
  openingHours: null, instagramUrl: null, facebookUrl: null, heroTitle: null, heroSubtitle: null,
  savingsEnabled: false, savingsMinPct: 30, savingsMaxPct: 60,
};
/** Never throws — the site still renders (without contact details) if the API is briefly down. */
export const getSettings = () =>
  api<PublicSettings>("/settings/public", { revalidate: 60 })
    .then((s) => ({ ...FALLBACK_SETTINGS, ...s, savingsMinPct: s.savingsMinPct ?? 30, savingsMaxPct: s.savingsMaxPct ?? 60, savingsEnabled: s.savingsEnabled ?? true }))
    .catch(() => FALLBACK_SETTINGS);
export const getCategories = () => api<PublicCategory[]>("/categories", { revalidate: 60 });
export const getProducts = (qs: string) => api<Paginated<PublicProduct>>(`/products?${qs}`);
export const getProduct = (slug: string) =>
  api<{ product: PublicProduct; related: PublicProduct[] }>(`/products/${encodeURIComponent(slug)}`);

/** Absolute URL for images when rendering metadata (OG tags need absolute URLs). */
export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
