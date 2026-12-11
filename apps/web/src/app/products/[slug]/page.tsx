import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, MessageCircle, Store } from "lucide-react";
import { AvailabilityPill, Price, ProductCard } from "@/components/ProductCard";
import { ProductImage } from "@/components/ProductImage";
import { RecentlyViewed, TrackView } from "@/components/RecentlyViewed";
import { ApiError, getProduct, siteUrl } from "@/lib/api";
import { ProductActions } from "./ProductActions";

type Props = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  try {
    return await getProduct(slug);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { product: p } = await load(slug);
  const description = p.shortDescription ?? `Enquire about ${p.name} at Med Relief Pharmacy, Bhavnagar.`;
  const url = `${siteUrl}/products/${p.slug}`;
  const image = p.imageUrl ? (p.imageUrl.startsWith("http") ? p.imageUrl : `${siteUrl}${p.imageUrl}`) : undefined;
  return {
    title: p.name,
    description,
    alternates: { canonical: url },
    openGraph: { title: p.name, description, url, type: "website", images: image ? [{ url: image, width: 1200, height: 1200 }] : undefined },
    twitter: { card: image ? "summary_large_image" : "summary", title: p.name, description },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const { product: p, related } = await load(slug);

  return (
    <div className="container pdp fade-in">
      <nav className="crumbs">
        <Link href="/">Home</Link> / <Link href="/products">Products</Link> /{" "}
        <Link href={`/products?category=${p.category.slug}`}>{p.category.name}</Link> / <span>{p.name}</span>
      </nav>

      <div className="pdp-grid">
        <div className="pdp-media card">
          <ProductImage src={p.imageUrl} alt={p.name} />
        </div>

        <div className="pdp-info">
          <Link href={`/products?category=${p.category.slug}`} className="eyebrow">{p.category.name}</Link>
          <h1>{p.name}</h1>
          {p.shortDescription && <p className="lead">{p.shortDescription}</p>}
          <div className="pdp-price-row">
            <Price p={p} large />
            <AvailabilityPill a={p.availability} />
          </div>
          <p className="muted small">Price shown is indicative. Final price and availability are confirmed by our pharmacist.</p>

          <ProductActions product={p} />

          <ul className="assurances">
            <li><Store size={18} /> Pick up from our shop in Bhidbhanjan, Bhavnagar</li>
            <li><MessageCircle size={18} /> We reply on WhatsApp during shop hours</li>
            <li><BadgeCheck size={18} /> No account or advance payment required</li>
          </ul>
        </div>
      </div>

      {p.description && (
        <section className="pdp-desc card">
          <h2>Product details</h2>
          {p.description.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}
          <p className="muted small">
            Information is for general reference only and is not medical advice. Please consult a doctor or pharmacist before use.
          </p>
        </section>
      )}

      <TrackView product={p} />
      {related.length > 0 && (
        <section className="section-tight">
          <div className="section-head"><div><span className="eyebrow">You may also like</span><h2>More in {p.category.name}</h2></div></div>
          <div className="product-grid">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div>
        </section>
      )}
      <RecentlyViewed excludeId={p.id} />
    </div>
  );
}
