import type { Availability, EnquiryStatus, Paginated } from "@mrp/shared";

export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: Record<string, string[]>) { super(message); }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const isForm = init?.body instanceof FormData;
  const res = await fetch(`/api${path}`, {
    credentials: "same-origin",
    ...init,
    headers: isForm ? init?.headers : { "Content-Type": "application/json", ...init?.headers },
  });
  if (res.status === 401 && !path.startsWith("/admin/auth/")) {
    if (typeof window !== "undefined" && !location.pathname.startsWith("/login")) {
      location.href = `/login?next=${encodeURIComponent(location.pathname)}`;
    }
  }
  if (!res.ok) {
    const b = await res.json().catch(() => null);
    throw new ApiError(res.status, b?.error?.message ?? "Request failed", b?.error?.details);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export const send = <T = { ok: true }>(path: string, method: string, body?: unknown) =>
  api<T>(path, { method, body: body instanceof FormData ? body : body === undefined ? undefined : JSON.stringify(body) });

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export interface Admin { id: number; email: string; name: string; role: string }
export interface AdminProduct {
  id: number; name: string; slug: string; sku: string; categoryId: number; categoryName: string;
  shortDescription: string | null; description: string | null; mrpPaise: number; sellingPricePaise: number | null;
  showPrice: boolean; stockQuantity: number; lowStockThreshold: number; availability: Availability;
  status: "active" | "inactive"; isVisible: boolean; isFeatured: boolean; requiresPrescription: boolean;
  imageUrl: string | null; createdAt: string; updatedAt: string;
}
export interface AdminCategory { id: number; name: string; slug: string; description: string | null; sortOrder: number; isActive: boolean; productCount: number }
export interface EnquiryRow {
  id: number; reference: string; customerName: string; mobile: string; message: string | null; status: EnquiryStatus;
  utmSource: string | null; utmMedium: string | null; utmCampaign: string | null; landingPage: string | null; referrer: string | null;
  createdAt: string; itemCount: number; totalQuantity: number;
  kind: "products" | "savings"; monthlySpendPaise: number | null; prescriptionCount: number;
}
export interface EnquiryDetail extends EnquiryRow {
  items: { id: number; productId: number | null; productName: string; productSku: string; unitPricePaise: number | null; quantity: number; currentSlug: string | null }[];
  notes: { id: number; note: string; adminName: string | null; createdAt: string }[];
}
export type Page<T> = Paginated<T>;
