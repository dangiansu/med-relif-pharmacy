import type { Metadata } from "next";
import {
  ArrowRight, BadgeCheck, Clock, Eye, FileCheck2, HeartHandshake, MapPin, MessageCircle, Phone, ShieldCheck,
  Sparkles, Stethoscope, Target, Users,
} from "lucide-react";
import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { getCategories, getSettings } from "@/lib/api";

export const metadata: Metadata = {
  title: "About Us",
  description: "Med Relief Pharmacy — a trusted neighbourhood pharmacy in Bhidbhanjan, Bhavnagar for medicines, healthcare, skincare and personal care.",
};

const VALUES = [
  [ShieldCheck, "Genuine products", "Everything we supply comes through authorised distributors. No grey-market stock, ever."],
  [Stethoscope, "Pharmacist-led advice", "Questions about dosage, pack sizes or alternatives are answered by our trained team."],
  [HeartHandshake, "Care that's personal", "We know our customers by name. Every enquiry is handled by a real person, not a bot."],
  [FileCheck2, "Responsible dispensing", "Prescription medicines are supplied only against a valid prescription, as per regulations."],
] as const;

const PROMISE = [
  "Honest pricing on MRP with clear discounts",
  "Keep-aside on request so you never make a wasted trip",
  "Help finding affordable alternatives for regular medicines",
  "Your details and prescriptions kept private",
];

export default async function About() {
  const [s, cats] = await Promise.all([getSettings(), getCategories().catch(() => [])]);
  const products = cats.reduce((n, c) => n + c.productCount, 0);
  const tel = s.phone?.replace(/[^\d+]/g, "");
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.shopName} ${s.address ?? "Bhidbhanjan, Bhavnagar"}`)}`;

  return (
    <div className="about">
      {/* Hero */}
      <section className="ab-hero">
        <div className="ab-hero-bg" aria-hidden="true" />
        <div className="container ab-hero-inner fade-up">
          <span className="hero-chip"><span className="live-dot" /> About {s.shopName}</span>
          <h1>Healthcare you can trust, from people who care</h1>
          <p>{s.tagline ? `${s.tagline}. ` : ""}A neighbourhood pharmacy in Bhidbhanjan, Bhavnagar, helping families stay healthy with genuine medicines, honest advice and personal service.</p>
          <div className="hero-ctas">
            <Link href="/products" className="btn btn-light btn-lg">Explore products <ArrowRight size={18} /></Link>
            <Link href="/contact" className="btn btn-ghost-light btn-lg">Visit us</Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <div className="container">
        <div className="ab-stats">
          <div><b>{products}+</b><span>Products listed online</span></div>
          <div><b>{cats.length}</b><span>Product categories</span></div>
          {s.savingsEnabled && <div><b>Up to {s.savingsMaxPct}%</b><span>Savings on monthly medicines</span></div>}
          <div><b>Same day</b><span>Replies during shop hours</span></div>
        </div>
      </div>

      {/* Story */}
      <section className="section">
        <div className="container ab-story">
          <Reveal>
            <span className="eyebrow">Our story</span>
            <h2>A local pharmacy, built on trust</h2>
            <p className="muted">
              {s.shopName} started with a simple idea: that buying medicines should feel like visiting someone you trust,
              not a faceless counter. Today we serve families across Bhavnagar with medicines, healthcare devices,
              skincare, cosmetics, ayurvedic and personal-care products.
            </p>
            <p className="muted">
              Our website makes it easy to check what we stock and send an enquiry. Our pharmacist then confirms
              availability and price with you personally. No account, no online payment, no pressure.
            </p>
          </Reveal>
          <div className="ab-mv">
            <Reveal delay={80}><div className="ab-mv-card"><Target /><h3>Our mission</h3><p>To make quality healthcare affordable and accessible for every family in our neighbourhood.</p></div></Reveal>
            <Reveal delay={160}><div className="ab-mv-card alt"><Eye /><h3>Our vision</h3><p>To be Bhavnagar&apos;s most trusted pharmacy, known for honesty, care and genuine products.</p></div></Reveal>
          </div>
        </div>
      </section>

      {/* What we offer */}
      {cats.length > 0 && (
        <section className="section section-alt">
          <div className="container">
            <Reveal><div className="section-head center"><div><span className="eyebrow">What we offer</span><h2>Everything for your family&apos;s health</h2></div></div></Reveal>
            <div className="ab-offer">
              {cats.map((c, i) => (
                <Reveal key={c.id} delay={(i % 5) * 50}>
                  <Link href={`/products?category=${c.slug}`} className="ab-offer-item">
                    <b>{c.name}</b><small>{c.productCount} item{c.productCount === 1 ? "" : "s"}</small><ArrowRight size={16} />
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Values */}
      <section className="section">
        <div className="container">
          <Reveal><div className="section-head center"><div><span className="eyebrow">Why choose us</span><h2>What we stand for</h2></div></div></Reveal>
          <div className="ab-values">
            {VALUES.map(([Icon, t, d], i) => (
              <Reveal key={t} delay={i * 80}><div className="ab-value"><span><Icon size={24} /></span><h3>{t}</h3><p>{d}</p></div></Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Promise + visit */}
      <section className="section section-alt">
        <div className="container ab-split">
          <Reveal>
            <span className="eyebrow">Our promise</span>
            <h2>Our promise to every customer</h2>
            <ul className="ab-promise">{PROMISE.map((p) => <li key={p}><BadgeCheck size={20} /> {p}</li>)}</ul>
            {s.savingsEnabled && (
              <Link href="/monthly-savings" className="ab-save">
                <Sparkles size={20} /><span><b>Take medicines every month?</b> Save {s.savingsMinPct}–{s.savingsMaxPct}% with our monthly savings plan.</span><ArrowRight size={18} />
              </Link>
            )}
          </Reveal>
          <Reveal delay={120}>
            <div className="ab-visit card">
              <h3>Visit our pharmacy</h3>
              <div className="ab-visit-row"><MapPin /><div><b>Address</b><p>{s.address ?? "Bhidbhanjan, Bhavnagar, Gujarat"}</p><a href={mapUrl} target="_blank" rel="noopener noreferrer">Get directions →</a></div></div>
              {s.openingHours && <div className="ab-visit-row"><Clock /><div><b>Opening hours</b>{s.openingHours.split(",").map((h) => <p key={h}>{h.trim()}</p>)}</div></div>}
              {s.phone && <div className="ab-visit-row"><Phone /><div><b>Call us</b><p><a href={`tel:${tel}`}>{s.phone}</a></p></div></div>}
              <div className="ab-visit-row"><Users /><div><b>Talk to a pharmacist</b><p>Walk in, call, or message us. We&apos;re happy to help.</p></div></div>
              <div className="ab-visit-ctas">
                <WhatsAppButton placement="about" label="WhatsApp us" />
                <Link href="/contact" className="btn btn-outline"><MessageCircle size={18} /> Contact page</Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* CTA */}
      <section className="section">
        <div className="container">
          <Reveal>
            <div className="cta-band">
              <div className="cta-glow" aria-hidden="true" />
              <div><h2>Your health, our priority</h2><p>Browse our products or ask us anything. We stock much more than what&apos;s listed online.</p></div>
              <div className="cta-actions">
                <Link href="/products" className="btn btn-light btn-lg">Browse products <ArrowRight size={18} /></Link>
                <WhatsAppButton placement="about_cta" label="Ask on WhatsApp" size="lg" />
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
