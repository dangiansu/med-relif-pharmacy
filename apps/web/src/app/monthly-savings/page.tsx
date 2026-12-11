import type { Metadata } from "next";
import { CalendarCheck, ChevronDown, ClipboardList, FileText, MessageCircle, PiggyBank, ShieldCheck, Store } from "lucide-react";
import { notFound } from "next/navigation";
import { Reveal } from "@/components/Reveal";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { getSettings } from "@/lib/api";
import { SavingsTool } from "./CallbackForm";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: `Save ${s.savingsMinPct}–${s.savingsMaxPct}% on monthly medicines`,
    description: `Regular medicines every month? Med Relief Pharmacy, Bhavnagar offers ${s.savingsMinPct}–${s.savingsMaxPct}% off MRP. Share your prescription on WhatsApp to know your savings.`,
  };
}

export default async function MonthlySavings() {
  const s = await getSettings();
  if (!s.savingsEnabled) notFound();
  const { savingsMinPct: lo, savingsMaxPct: hi } = s;

  return (
    <>
      <section className="sv-hero">
        <div className="sv-hero-bg" aria-hidden="true">
          {["💊", "🩺", "💙", "💊", "🧾", "💊"].map((e, i) => <span key={i} className={`sv-float f${i}`}>{e}</span>)}
        </div>
        <div className="container sv-hero-inner fade-up">
          <span className="sv-chip"><PiggyBank size={16} /> Monthly Medicine Savings</span>
          <h1>Take medicines every month?<br /><span className="sv-grad">Save {lo}% – {hi}%</span> on every refill.</h1>
          <p>For regular medicines like BP, diabetes, thyroid and more. Share your prescription, we confirm your exact savings and keep your medicines ready every month.</p>
          <div className="sv-badges">
            <span><ShieldCheck size={16} /> Licensed local pharmacy</span>
            <span><Store size={16} /> Pick up in Bhidbhanjan</span>
            <span><CalendarCheck size={16} /> Monthly reminder on request</span>
          </div>
        </div>
      </section>

      <section className="section sv-tool-section">
        <div className="container"><SavingsTool /></div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <Reveal><div className="section-head center"><div><span className="eyebrow">How it works</span><h2>Start saving in 3 steps</h2></div></div></Reveal>
          <div className="steps">
            {[
              [FileText, "Share your prescription", "Send a photo of your prescription or medicine list on WhatsApp."],
              [ClipboardList, "Get your savings quote", "Our pharmacist checks each medicine and tells you the exact price & savings."],
              [CalendarCheck, "Collect every month", "We keep your medicines ready. Ask us to remind you before each refill."],
            ].map(([Icon, t, d], i) => {
              const I = Icon as typeof FileText;
              return <Reveal key={i} delay={i * 120}><div className="step"><span className="step-num">{i + 1}</span><div className="step-icon"><I size={26} /></div><b>{t as string}</b><p>{d as string}</p></div></Reveal>;
            })}
          </div>
          <div className="center" style={{ marginTop: 28 }}>
            <WhatsAppButton placement="savings_steps" size="lg" label="Send my prescription on WhatsApp"
              message={`Hello ${s.shopName}, I take medicines every month and want to know my savings. I'm sharing my prescription / medicine list.`} />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container faq-wrap">
          <Reveal>
            <span className="eyebrow">Good to know</span>
            <h2>Monthly savings FAQ</h2>
            <p className="muted">Still unsure? Message us — we&apos;re happy to explain.</p>
            <WhatsAppButton placement="savings_faq" label="Ask a question" />
          </Reveal>
          <div className="faq">
            {[
              ["Which medicines get the discount?", `Most regular / long-term medicines qualify. The discount (${lo}–${hi}% off MRP) varies by medicine and brand — we tell you the exact amount before you buy.`],
              ["Do I need a prescription?", "Yes, for prescription medicines a valid prescription is required, as per regulations. Our pharmacist verifies it at the shop."],
              ["Can I order online and pay here?", "No online payment. You enquire here or on WhatsApp, and pay at the shop when you collect your medicines."],
              ["Is my information private?", "Yes. We use your details only to help you with your medicines. Please share prescriptions only on WhatsApp or at the shop, not in website forms."],
              ["Can you remind me every month?", "Yes — just ask, and we'll message you before your next refill is due."],
            ].map(([q, a]) => (
              <details key={q}><summary>{q}<ChevronDown size={18} /></summary><p>{a}</p></details>
            ))}
          </div>
        </div>
      </section>

      <section className="section-tight" style={{ paddingBottom: 60 }}>
        <div className="container">
          <div className="cta-band">
            <div className="cta-glow" aria-hidden="true" />
            <div><h2>Start saving from your next refill</h2><p>One WhatsApp message is all it takes.</p></div>
            <WhatsAppButton placement="savings_cta" label="Chat on WhatsApp" size="lg"
              message={`Hello ${s.shopName}, I want to save on my monthly medicines.`} />
          </div>
          <p className="muted small center" style={{ marginTop: 14 }}><MessageCircle size={12} /> Discounts are on MRP and vary by product. Prescription medicines are sold only against a valid prescription at our shop. Not available online.</p>
        </div>
      </section>
    </>
  );
}
