"use client";
import type { PublicProduct } from "@mrp/shared";
import { History } from "lucide-react";
import { useEffect } from "react";
import { recordView, useRecentlyViewed } from "@/lib/recently-viewed";
import { ProductCard } from "./ProductCard";

/** Drop on a product page to remember the visit. */
export function TrackView({ product }: { product: PublicProduct }) {
  useEffect(() => { recordView(product); }, [product]);
  return null;
}

export function RecentlyViewed({ excludeId, title = "Recently viewed" }: { excludeId?: number; title?: string }) {
  const items = useRecentlyViewed().filter((p) => p.id !== excludeId).slice(0, 4);
  if (items.length === 0) return null;
  return (
    <section className="section-tight">
      <div className="container">
        <div className="section-head"><div><span className="eyebrow"><History size={13} /> Pick up where you left off</span><h2>{title}</h2></div></div>
        <div className="product-grid">{items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      </div>
    </section>
  );
}
