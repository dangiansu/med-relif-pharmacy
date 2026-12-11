import { ArrowRight, BadgeCheck, ChevronDown, Clock, HeartHandshake, MapPin, MessageCircle, PackageSearch, ShieldCheck, Sparkles, Stethoscope } from "lucide-react";
import Link from "next/link";
import { HeroLogo } from "@/components/HeroLogo";
import { PauseOffscreen } from "@/components/PauseOffscreen";
import { ProductCard } from "@/components/ProductCard";
import { RecentlyViewed } from "@/components/RecentlyViewed";
import { Reveal } from "@/components/Reveal";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { getCategories, getProducts, getSettings } from "@/lib/api";

const CAT_STYLE: Record<string, { icon: string; from: string; to: string }> = {
  medicines: { icon: "💊", from: "#e6efff", to: "#d3e2ff" },
  cosmetics: { icon: "💄", from: "#ffeef5", to: "#ffd9e8" },
  skincare: { icon: "🧴", from: "#e3f8fd", to: "#c9eff9" },
  surgical: { icon: "🩹", from: "#eef2f7", to: "#dde5ef" },
  ayurvedic: { icon: "🌿", from: "#e7f8ec", to: "#ccefd7" },
  "personal-care": { icon: "🪥", from: "#f1ecff", to: "#e1d6ff" },
  "healthcare-products": { icon: "🩺", from: "#fff4e3", to: "#ffe5bd" },
};

const FAQ = [
  ["Do I need to create an account?", "No. Just add products to your enquiry list, share your name and mobile number, and we'll get back to you."],
  ["Is an enquiry the same as an order?", "No. An enquiry lets us confirm availability and price with you first. Nothing is charged online."],
  ["How quickly will you respond?", "We reply on WhatsApp or call you during shop hours, usually the same day."],
  ["Can I get prescription medicines?", "Prescription medicines are supplied only against a valid prescription at our shop, as per regulations. They are not sold online."],
  ["Can I ask about a product that's not listed?", "Yes! We stock much more than what's online. Message us on WhatsApp and we'll check for you."],
];

export default async function Home() {
  const [s, cats, featured, offers] = await Promise.all([
    getSettings(),
    getCategories().catch(() => []),
    getProducts("featured=1&pageSize=8").catch(() => null),
    getProducts("onSale=1&sort=discount&pageSize=4").catch(() => null),
  ]);
  const totalProducts = cats.reduce((n, c) => n + c.productCount, 0);
  const bestOff = offers?.items[0] && offers.items[0].mrpPaise && offers.items[0].sellingPricePaise
    ? Math.round((1 - offers.items[0].sellingPricePaise / offers.items[0].mrpPaise) * 100) : 0;

  return (
    <>
      {/* ---------- HERO ---------- */}
      <section className="hero" id="hero">
        <PauseOffscreen selector="#hero" />
        <div className="hero-bg" aria-hidden="true"><span className="blob b1" /><span className="blob b2" /><span className="blob b3" /><span className="grid-dots" /></div>
        <div className="container hero-grid">
          <div className="hero-copy fade-up">
            <span className="hero-chip"><span className="live-dot" /> Your neighbourhood pharmacy in Bhavnagar</span>
            <h1>{s.heroTitle ?? "Your Trusted Neighbourhood Pharmacy"}</h1>
            <p>{s.heroSubtitle ?? "Explore healthcare, cosmetics and personal-care products at Med Relief Pharmacy."}</p>
            <div className="hero-ctas">
              <Link href="/products" className="btn btn-light btn-lg">Explore products <ArrowRight size={18} /></Link>
              <WhatsAppButton placement="home_hero" label="Chat on WhatsApp" size="lg" />
            </div>
            <div className="hero-tags">
              <span>Popular:</span>
              {cats.slice(0, 4).map((c) => <Link key={c.id} href={`/products?category=${c.slug}`}>{c.name}</Link>)}
            </div>
          </div>

          <div className="hero-art fade-up delay-1" aria-hidden="true">
            <span className="pulse-wave w1" /><span className="pulse-wave w2" /><span className="pulse-wave w3" />
            <div className="hero-ring">
              <i className="orbit-dot d1" /><i className="orbit-dot d2" /><i className="orbit-dot d3" />
            </div>
            <HeroLogo />
            <div className="float-card fc-1"><span>🧴</span><div><b>Skincare</b><small>Sunscreens & serums</small></div></div>
            <div className="float-card fc-2"><span>🩺</span><div><b>Health devices</b><small>Thermometers, oximeters</small></div></div>
            <div className="float-card fc-3"><span>💬</span><div><b>Quick replies</b><small>On WhatsApp</small></div></div>
            {bestOff > 0 && <div className="float-badge">Up to<b>{bestOff}%</b>OFF</div>}
          </div>
        </div>

        <div className="container">
          <div className="trust-bar fade-up delay-2">
            <div><PackageSearch /><span><b>{totalProducts}+</b> products listed</span></div>
            <div><Sparkles /><span><b>{cats.length}</b> categories</span></div>
            <div><ShieldCheck /><span><b>No sign-up</b> needed</span></div>
            <div><Clock /><span>{s.openingHours ? <><b>Open</b> {s.openingHours.split(",")[0]}</> : <><b>Local</b> pharmacy</>}</span></div>
          </div>
        </div>
      </section>

      {/* ---------- MONTHLY SAVINGS BANNER ---------- */}
      {s.savingsEnabled && (
        <section className="section-tight">
          <div className="container">
            <Reveal>
              <Link href="/monthly-savings" className="sv-banner">
                <div className="sv-banner-pct" aria-hidden="true"><span className="sv-ring" /><b>{s.savingsMaxPct}%</b><small>up to</small></div>
                <div className="sv-banner-copy">
                  <span className="sv-chip">💊 Monthly Medicine Savings</span>
                  <h2>Save {s.savingsMinPct}–{s.savingsMaxPct}% on medicines you take every month</h2>
                  <p>BP, diabetes, thyroid & more. Check how much you can save in 10 seconds.</p>
                </div>
                <span className="btn btn-light btn-lg sv-banner-cta">Calculate my savings <ArrowRight size={18} /></span>
              </Link>
            </Reveal>
          </div>
        </section>
      )}

      {/* ---------- CATEGORIES ---------- */}
      <section className="section">
        <div className="container">
          <Reveal>
            <div className="section-head">
              <div><span className="eyebrow">Browse</span><h2>Shop by category</h2></div>
              <Link href="/products" className="link-arrow">All products <ArrowRight size={16} /></Link>
            </div>
          </Reveal>
          <div className="cat-grid">
            {cats.map((c, i) => {
              const st = CAT_STYLE[c.slug] ?? { icon: "🛍️", from: "#eef3fb", to: "#dfe8f6" };
              return (
                <Reveal key={c.id} delay={i * 50}>
                  <Link href={`/products?category=${c.slug}`} className="cat-card" style={{ background: `linear-gradient(160deg, ${st.from}, ${st.to})` }}>
                    <span className="cat-icon">{st.icon}</span>
                    <b>{c.name}</b>
                    <small>{c.productCount} item{c.productCount === 1 ? "" : "s"}</small>
                    <span className="cat-go"><ArrowRight size={14} /></span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------- PROMO BANNERS ---------- */}
      <section className="section-tight">
        <div className="container promo-grid">
          <Reveal>
            <Link href="/products?category=skincare" className="promo promo-skin">
              <div>
                <span className="promo-tag">Skincare essentials</span>
                <h3>Glow every day</h3>
                <p>Cleansers, sunscreens, serums & moisturisers.</p>
                <span className="promo-cta">Shop skincare <ArrowRight size={16} /></span>
              </div>
              <span className="promo-emoji" aria-hidden="true">🧴✨</span>
            </Link>
          </Reveal>
          <Reveal delay={120}>
            <Link href="/products?category=healthcare-products" className="promo promo-health">
              <div>
                <span className="promo-tag">Home health care</span>
                <h3>Monitor at home</h3>
                <p>Thermometers, oximeters & everyday health devices.</p>
                <span className="promo-cta">Shop devices <ArrowRight size={16} /></span>
              </div>
              <span className="promo-emoji" aria-hidden="true">🩺💙</span>
            </Link>
          </Reveal>
        </div>
      </section>

      {/* ---------- OFFERS ---------- */}
      {offers && offers.items.length > 0 && (
        <section className="section offers">
          <div className="container">
            <Reveal>
              <div className="offers-head">
                <div>
                  <span className="offers-tag">🔥 Hot deals</span>
                  <h2>Offers you&apos;ll love</h2>
                  <p>Real discounts on MRP — ask us to keep one aside for you.</p>
                </div>
                <Link href="/products?onSale=1&sort=discount" className="btn btn-light">See all offers <ArrowRight size={16} /></Link>
              </div>
            </Reveal>
            <div className="product-grid">{offers.items.map((p, i) => <Reveal key={p.id} delay={i * 70}><ProductCard p={p} /></Reveal>)}</div>
          </div>
        </section>
      )}

      {/* ---------- FEATURED ---------- */}
      <section className="section">
        <div className="container">
          <Reveal>
            <div className="section-head">
              <div><span className="eyebrow">Popular right now</span><h2>Featured products</h2></div>
              <Link href="/products" className="link-arrow">View all <ArrowRight size={16} /></Link>
            </div>
          </Reveal>
          {featured && featured.items.length > 0 ? (
            <div className="product-grid">{featured.items.map((p, i) => <Reveal key={p.id} delay={(i % 4) * 70}><ProductCard p={p} /></Reveal>)}</div>
          ) : (
            <div className="empty card"><h4>Products coming soon</h4><p>Message us on WhatsApp for anything you need.</p></div>
          )}
        </div>
      </section>

      <RecentlyViewed title="You recently viewed" />

      {/* ---------- HOW IT WORKS ---------- */}
      <section className="section section-alt">
        <div className="container">
          <Reveal><div className="section-head center"><div><span className="eyebrow">How it works</span><h2>Enquire in three simple steps</h2></div></div></Reveal>
          <div className="steps">
            {[
              [PackageSearch, "Pick products", "Browse and add items to your enquiry list."],
              [MessageCircle, "Share your number", "Just your name and mobile — no account, no payment."],
              [HeartHandshake, "We call you back", "Our pharmacist confirms availability and price personally."],
            ].map(([Icon, t, d], i) => {
              const I = Icon as typeof PackageSearch;
              return (
                <Reveal key={i} delay={i * 120}>
                  <div className="step"><span className="step-num">{i + 1}</span><div className="step-icon"><I size={26} /></div><b>{t as string}</b><p>{d as string}</p></div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------- WHY US ---------- */}
      <section className="section">
        <div className="container why-wrap">
          <Reveal className="why-intro">
            <span className="eyebrow">Why Med Relief</span>
            <h2>Care you can count on, right around the corner</h2>
            <p className="muted">We&apos;re a real, local pharmacy — not a faceless app. Talk to people who know you.</p>
            <ul className="checks">
              <li><BadgeCheck size={18} /> Genuine products from our shop</li>
              <li><BadgeCheck size={18} /> Honest advice on alternatives</li>
              <li><BadgeCheck size={18} /> Keep-aside on request</li>
            </ul>
            <Link href="/about" className="link-arrow">More about us <ArrowRight size={16} /></Link>
          </Reveal>
          <div className="why-grid">
            {[
              [MapPin, "Local pharmacy", "A real shop in Bhidbhanjan, Bhavnagar — visit any time during opening hours."],
              [Stethoscope, "Personal assistance", "Talk to our team about products, pack sizes and alternatives."],
              [PackageSearch, "Availability enquiries", "Ask before you travel — we'll check stock and keep it ready."],
              [Sparkles, "Direct WhatsApp support", "Message us directly; we reply during shop hours."],
            ].map(([Icon, t, d], i) => {
              const I = Icon as typeof MapPin;
              return <Reveal key={i} delay={i * 80}><div className="why"><I /><b>{t as string}</b><p>{d as string}</p></div></Reveal>;
            })}
          </div>
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="section section-alt">
        <div className="container faq-wrap">
          <Reveal>
            <span className="eyebrow">Questions?</span>
            <h2>Frequently asked</h2>
            <p className="muted">Can&apos;t find your answer? We&apos;re one message away.</p>
            <WhatsAppButton placement="faq" label="Ask us anything" />
          </Reveal>
          <div className="faq">
            {FAQ.map(([q, a]) => (
              <details key={q}>
                <summary>{q}<ChevronDown size={18} /></summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="section">
        <div className="container">
          <Reveal>
            <div className="cta-band">
              <div className="cta-glow" aria-hidden="true" />
              <div><h2>Can&apos;t find what you need?</h2><p>Send us a message — we stock much more than what&apos;s listed online.</p></div>
              <div className="cta-actions">
                <WhatsAppButton placement="home_cta" label="Ask on WhatsApp" size="lg" />
                <Link href="/contact" className="btn btn-light btn-lg">Contact us <ArrowRight size={18} /></Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
