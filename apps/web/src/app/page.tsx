import { ArrowRight, BadgeCheck, HeartHandshake, MapPin, MessageCircle, PackageSearch, ShieldCheck, Sparkles, Stethoscope } from "lucide-react";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { getCategories, getProducts, getSettings } from "@/lib/api";

const CAT_STYLE: Record<string, { icon: string; tint: string }> = {
  medicines: { icon: "💊", tint: "#e8f0fd" },
  cosmetics: { icon: "💄", tint: "#fdeef4" },
  skincare: { icon: "🧴", tint: "#e7f7fb" },
  surgical: { icon: "🩹", tint: "#eef2f7" },
  ayurvedic: { icon: "🌿", tint: "#eaf7ee" },
  "personal-care": { icon: "🪥", tint: "#f3eefd" },
  "healthcare-products": { icon: "🩺", tint: "#fff4e5" },
};

export default async function Home() {
  const [s, cats, featured] = await Promise.all([
    getSettings(),
    getCategories().catch(() => []),
    getProducts("featured=1&pageSize=8").catch(() => null),
  ]);

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy fade-up">
            <span className="hero-chip"><MapPin size={14} /> Bhidbhanjan, Bhavnagar</span>
            <h1>{s.heroTitle ?? "Your Trusted Neighbourhood Pharmacy"}</h1>
            <p>{s.heroSubtitle ?? "Explore healthcare, cosmetics and personal-care products at Med Relief Pharmacy."}</p>
            <div className="hero-ctas">
              <Link href="/products" className="btn btn-light btn-lg">Explore products <ArrowRight size={18} /></Link>
              <WhatsAppButton placement="home_hero" label="Contact us on WhatsApp" size="lg" />
            </div>
            <ul className="hero-points">
              <li><BadgeCheck size={16} /> Genuine products</li>
              <li><MessageCircle size={16} /> Quick WhatsApp replies</li>
              <li><ShieldCheck size={16} /> No sign-up needed</li>
            </ul>
          </div>
          <div className="hero-art fade-up delay-1" aria-hidden="true">
            <div className="hero-card hc-1"><span>🧴</span><div><b>Skincare</b><small>Sunscreens, serums</small></div></div>
            <div className="hero-card hc-2"><span>🩺</span><div><b>Health devices</b><small>Thermometers, oximeters</small></div></div>
            <div className="hero-card hc-3"><span>🌿</span><div><b>Ayurvedic</b><small>Traditional wellness</small></div></div>
            <div className="hero-orb" />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div><span className="eyebrow">Browse</span><h2>Shop by category</h2></div>
            <Link href="/products" className="link-arrow">All products <ArrowRight size={16} /></Link>
          </div>
          <div className="cat-grid">
            {cats.map((c) => {
              const st = CAT_STYLE[c.slug] ?? { icon: "🛍️", tint: "#eef3fb" };
              return (
                <Link key={c.id} href={`/products?category=${c.slug}`} className="cat-card" style={{ ["--tint" as string]: st.tint }}>
                  <span className="cat-icon">{st.icon}</span>
                  <b>{c.name}</b>
                  <small>{c.productCount} product{c.productCount === 1 ? "" : "s"}</small>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head">
            <div><span className="eyebrow">Popular right now</span><h2>Featured products</h2></div>
            <Link href="/products" className="link-arrow">View all <ArrowRight size={16} /></Link>
          </div>
          {featured && featured.items.length > 0 ? (
            <div className="product-grid">{featured.items.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          ) : (
            <div className="empty card"><h4>Products coming soon</h4><p>Message us on WhatsApp for anything you need.</p></div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head center"><div><span className="eyebrow">How it works</span><h2>Enquire in three simple steps</h2></div></div>
          <div className="steps">
            <div className="step"><span>1</span><PackageSearch size={28} /><b>Pick products</b><p>Browse and add items to your enquiry list.</p></div>
            <div className="step"><span>2</span><MessageCircle size={28} /><b>Share your number</b><p>Just your name and mobile — no account, no payment.</p></div>
            <div className="step"><span>3</span><HeartHandshake size={28} /><b>We call you back</b><p>Our pharmacist confirms availability and price personally.</p></div>
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-head center"><div><span className="eyebrow">Why Med Relief</span><h2>Care you can count on</h2></div></div>
          <div className="why-grid">
            <div className="why"><MapPin /><b>Local pharmacy</b><p>A real shop in Bhidbhanjan, Bhavnagar — visit us any time during opening hours.</p></div>
            <div className="why"><Stethoscope /><b>Personal assistance</b><p>Talk to our team about products, pack sizes and alternatives.</p></div>
            <div className="why"><PackageSearch /><b>Availability enquiries</b><p>Ask before you travel — we&apos;ll check stock and keep it ready.</p></div>
            <div className="why"><Sparkles /><b>Direct WhatsApp support</b><p>Message us directly; we reply during shop hours.</p></div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="cta-band">
            <div><h2>Can&apos;t find what you need?</h2><p>Send us a message — we stock much more than what&apos;s listed online.</p></div>
            <WhatsAppButton placement="home_cta" label="Ask on WhatsApp" size="lg" />
          </div>
        </div>
      </section>
    </>
  );
}
