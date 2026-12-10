import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductCardSkeleton } from "@/components/ProductCard";
import { getCategories } from "@/lib/api";
import { ProductBrowser } from "./ProductBrowser";

export const metadata: Metadata = {
  title: "Products",
  description: "Browse skincare, cosmetics, personal care, surgical, ayurvedic and healthcare products. Enquire for availability.",
};

export default async function ProductsPage() {
  const categories = await getCategories().catch(() => []);
  return (
    <Suspense fallback={<div className="container section"><div className="product-grid">{Array.from({ length: 8 }, (_, i) => <ProductCardSkeleton key={i} />)}</div></div>}>
      <ProductBrowser categories={categories} />
    </Suspense>
  );
}
