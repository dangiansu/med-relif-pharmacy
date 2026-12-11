import { z } from "zod";

export const ENQUIRY_STATUSES = ["new", "contacted", "confirmed", "cancelled"] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export const PRODUCT_STATUSES = ["active", "inactive"] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

/** Derived from stock — never stored, so it can't drift. */
export type Availability = "in_stock" | "low_stock" | "out_of_stock";

export const PRODUCT_SORTS = ["featured", "newest", "price_asc", "price_desc", "discount", "name"] as const;
export type ProductSort = (typeof PRODUCT_SORTS)[number];

const slug = z
  .string()
  .trim()
  .min(2)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens");

/** Indian 10-digit mobile, starting 6-9. */
export const indianMobile = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, "").replace(/^(\+91|91|0)(?=\d{10}$)/, ""))
  .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"));

export const utmSchema = z.object({
  utmSource: z.string().max(100).optional(),
  utmMedium: z.string().max(100).optional(),
  utmCampaign: z.string().max(100).optional(),
  landingPage: z.string().max(500).optional(),
  referrer: z.string().max(500).optional(),
});
export type Utm = z.infer<typeof utmSchema>;

export const enquiryCreateSchema = z
  .object({
    customerName: z.string().trim().min(2, "Please enter your name").max(80),
    mobile: indianMobile,
    message: z.string().trim().max(500).optional(),
    consent: z.literal(true, { errorMap: () => ({ message: "Please accept to continue" }) }),
    items: z
      .array(z.object({ productId: z.number().int().positive(), quantity: z.number().int().min(1).max(20) }))
      .min(1, "Add at least one product")
      .max(20),
    turnstileToken: z.string().optional(),
  })
  .merge(utmSchema);
export type EnquiryCreateInput = z.infer<typeof enquiryCreateSchema>;

export const productInputSchema = z.object({
  name: z.string().trim().min(2).max(150),
  slug,
  sku: z.string().trim().min(1).max(60),
  categoryId: z.number().int().positive(),
  shortDescription: z.string().trim().max(300).nullable().optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  mrpPaise: z.number().int().min(0),
  sellingPricePaise: z.number().int().min(0).nullable().optional(),
  showPrice: z.boolean().default(true),
  stockQuantity: z.number().int().min(0),
  lowStockThreshold: z.number().int().min(0).default(5),
  status: z.enum(PRODUCT_STATUSES).default("active"),
  isVisible: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
  requiresPrescription: z.boolean().default(false),
});
export type ProductInput = z.infer<typeof productInputSchema>;

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug,
  description: z.string().trim().max(300).nullable().optional(),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});
export type CategoryInput = z.infer<typeof categoryInputSchema>;

const optUrl = z.string().trim().url().max(300).nullable().optional().or(z.literal("").transform(() => null));
export const settingsInputSchema = z.object({
  shopName: z.string().trim().min(2).max(100),
  tagline: z.string().trim().max(150).nullable().optional(),
  address: z.string().trim().max(300).nullable().optional(),
  phone: z.string().trim().max(20).nullable().optional(),
  whatsappNumber: z.string().trim().max(20).nullable().optional(),
  openingHours: z.string().trim().max(150).nullable().optional(),
  instagramUrl: optUrl,
  facebookUrl: optUrl,
  heroTitle: z.string().trim().max(120).nullable().optional(),
  heroSubtitle: z.string().trim().max(300).nullable().optional(),
  savingsEnabled: z.boolean().default(true),
  savingsMinPct: z.number().int().min(0).max(90).default(30),
  savingsMaxPct: z.number().int().min(0).max(90).default(60),
}).refine((s) => s.savingsMinPct <= s.savingsMaxPct, { message: "Minimum % must not exceed maximum %", path: ["savingsMaxPct"] });

/** Monthly-medicine savings call-back. Prescription files travel as multipart alongside these fields. */
export const savingsCallbackSchema = z
  .object({
    customerName: z.string().trim().min(2, "Please enter your name").max(80),
    mobile: indianMobile,
    monthlySpend: z.number().int().min(0).max(1_000_000).optional(),
    details: z.string().trim().max(1000, "Please keep it under 1000 characters").optional(),
    consent: z.literal(true, { errorMap: () => ({ message: "Please accept to continue" }) }),
    turnstileToken: z.string().optional(),
  })
  .merge(utmSchema);
export type SavingsCallbackInput = z.infer<typeof savingsCallbackSchema>;
export type SettingsInput = z.infer<typeof settingsInputSchema>;

export const requestOtpSchema = z.object({ email: z.string().trim().toLowerCase().email() });
export const verifyOtpSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  otp: z.string().regex(/^\d{6}$/, "Enter the 6-digit code"),
});

export interface PublicSettings {
  shopName: string;
  tagline: string | null;
  logoUrl: string | null;
  address: string | null;
  phone: string | null;
  whatsappNumber: string | null;
  openingHours: string | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
  heroTitle: string | null;
  heroSubtitle: string | null;
  savingsEnabled: boolean;
  savingsMinPct: number;
  savingsMaxPct: number;
}

export interface PublicCategory {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  productCount: number;
}

export interface PublicProduct {
  id: number;
  name: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  category: { id: number; name: string; slug: string };
  imageUrl: string | null;
  mrpPaise: number | null;
  sellingPricePaise: number | null;
  availability: Availability;
  isFeatured: boolean;
}

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export function availabilityOf(stock: number, lowThreshold: number): Availability {
  if (stock <= 0) return "out_of_stock";
  if (stock <= lowThreshold) return "low_stock";
  return "in_stock";
}

export const AVAILABILITY_LABEL: Record<Availability, string> = {
  in_stock: "In stock",
  low_stock: "Few left",
  out_of_stock: "Out of stock",
};

export function formatINR(paise: number | null | undefined): string {
  if (paise == null) return "";
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: paise % 100 ? 2 : 0 }).format(paise / 100);
}

export function slugify(s: string): string {
  return s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 120);
}

/** Click-to-chat link. The customer must press Send themselves. */
export function whatsappLink(number: string, message: string): string {
  const digits = number.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
