import { AVAILABILITY_LABEL, formatINR, type PublicProduct } from "@mrp/shared";
import Link from "next/link";
import { AddToEnquiryButton } from "./AddToEnquiryButton";
import { ProductImage } from "./ProductImage";
import { QuickViewButton } from "./QuickView";

export function Price({ p, large = false }: { p: PublicProduct; large?: boolean }) {
  if (p.mrpPaise == null) return <span className="price-ask">Price on enquiry</span>;
  const sale = p.sellingPricePaise != null && p.sellingPricePaise < p.mrpPaise;
  const off = sale ? Math.round((1 - p.sellingPricePaise! / p.mrpPaise) * 100) : 0;
  return (
    <span className={`price ${large ? "price-lg" : ""}`}>
      <strong>{formatINR(sale ? p.sellingPricePaise : p.mrpPaise)}</strong>
      {sale && <><s>MRP {formatINR(p.mrpPaise)}</s><em>{off}% off</em></>}
      {!sale && <small>MRP</small>}
    </span>
  );
}

export function AvailabilityPill({ a }: { a: PublicProduct["availability"] }) {
  return <span className={`pill pill-${a}`}><i />{AVAILABILITY_LABEL[a]}</span>;
}

export function discountPct(p: PublicProduct) {
  return p.mrpPaise && p.sellingPricePaise != null && p.sellingPricePaise < p.mrpPaise
    ? Math.round((1 - p.sellingPricePaise / p.mrpPaise) * 100) : 0;
}

export function ProductCard({ p }: { p: PublicProduct }) {
  const off = discountPct(p);
  return (
    <article className="product-card">
      <div className="product-card-media">
        <Link href={`/products/${p.slug}`} className="media-link" aria-label={p.name}><ProductImage src={p.imageUrl} alt={p.name} /></Link>
        <div className="card-badges">
          {off > 0 && <span className="badge-off">{off}% OFF</span>}
          {p.isFeatured && <span className="badge-feat">★ Popular</span>}
        </div>
        <AvailabilityPill a={p.availability} />
        <QuickViewButton p={p} />
      </div>
      <div className="product-card-body">
        <span className="eyebrow">{p.category.name}</span>
        <Link href={`/products/${p.slug}`} className="product-card-title">{p.name}</Link>
        {p.shortDescription && <p className="product-card-desc">{p.shortDescription}</p>}
        <Price p={p} />
        <div className="product-card-actions">
          <Link href={`/products/${p.slug}`} className="btn btn-ghost btn-sm">View details</Link>
          <AddToEnquiryButton product={p} size="sm" />
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="product-card skeleton-card" aria-hidden="true">
      <div className="sk sk-media" />
      <div className="product-card-body">
        <div className="sk sk-line w40" /><div className="sk sk-line w80" /><div className="sk sk-line w60" />
        <div className="sk sk-btn" />
      </div>
    </div>
  );
}
