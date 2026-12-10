"use client";
import { enquiryCreateSchema, formatINR } from "@mrp/shared";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, ClipboardList, Lock, Send, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { QtyStepper } from "@/components/EnquiryDrawer";
import { ProductImage } from "@/components/ProductImage";
import { Turnstile } from "@/components/Turnstile";
import { api, ApiError } from "@/lib/api";
import { enquiryList, useEnquiryList } from "@/lib/enquiry-store";
import { getUtm } from "@/lib/utm";

type Errors = Partial<Record<"customerName" | "mobile" | "message" | "consent" | "items" | "form", string>>;

export default function EnquiryPage() {
  const list = useEnquiryList();
  const router = useRouter();
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [message, setMessage] = useState("");
  const [consent, setConsent] = useState(false);
  const [token, setToken] = useState<string>();
  const [errors, setErrors] = useState<Errors>({});

  const total = list.reduce((s, l) => s + (l.pricePaise ?? 0) * l.quantity, 0);

  const submit = useMutation({
    mutationFn: (body: unknown) => api<{ reference: string }>("/enquiries", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: (res) => {
      sessionStorage.setItem("mrp_last_enquiry", JSON.stringify({ reference: res.reference, items: list.map((l) => `${l.name} × ${l.quantity}`) }));
      enquiryList.clear();
      router.push(`/enquiry/success?ref=${encodeURIComponent(res.reference)}`);
    },
    onError: (e) => {
      if (e instanceof ApiError && e.details) {
        const d = e.details;
        setErrors({ customerName: d.customerName?.[0], mobile: d.mobile?.[0], consent: d.consent?.[0], form: e.message });
      } else setErrors({ form: e instanceof Error ? e.message : "Something went wrong" });
    },
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const body = {
      customerName: name, mobile, message: message || undefined, consent,
      items: list.map((l) => ({ productId: l.productId, quantity: l.quantity })),
      turnstileToken: token, ...getUtm(),
    };
    const r = enquiryCreateSchema.safeParse(body);
    if (!r.success) {
      const f = r.error.flatten().fieldErrors;
      setErrors({ customerName: f.customerName?.[0], mobile: f.mobile?.[0], consent: f.consent?.[0], items: f.items?.[0] });
      return;
    }
    setErrors({});
    submit.mutate(body);
  };

  if (list.length === 0) {
    return (
      <div className="container section">
        <div className="empty card fade-in">
          <div className="empty-icon"><ClipboardList size={36} /></div>
          <h4>Your enquiry list is empty</h4>
          <p>Add products first, then share your details so we can call you back.</p>
          <Link href="/products" className="btn btn-primary">Browse products</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container enquiry-page fade-in">
      <Link href="/products" className="back-link"><ArrowLeft size={16} /> Continue browsing</Link>
      <h1>Send your enquiry</h1>
      <p className="muted">Review your products and share your contact details. Our pharmacist will call or WhatsApp you to confirm availability and price.</p>

      <div className="enquiry-grid">
        <form className="card form-card" onSubmit={onSubmit} noValidate>
          <h3>Your details</h3>
          <div className="field">
            <label htmlFor="name">Full name *</label>
            <input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="e.g. Priya Patel" aria-invalid={!!errors.customerName} />
            {errors.customerName && <span className="err">{errors.customerName}</span>}
          </div>
          <div className="field">
            <label htmlFor="mobile">Mobile number *</label>
            <div className="input-prefix"><span>+91</span>
              <input id="mobile" value={mobile} onChange={(e) => setMobile(e.target.value)} inputMode="numeric" autoComplete="tel-national" placeholder="98765 43210" maxLength={14} aria-invalid={!!errors.mobile} />
            </div>
            {errors.mobile && <span className="err">{errors.mobile}</span>}
          </div>
          <div className="field">
            <label htmlFor="msg">Message <span className="muted">(optional)</span></label>
            <textarea id="msg" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={500} placeholder="Preferred pack size, best time to call, etc." />
            <span className="muted small">Please don&apos;t share medical history or prescriptions here.</span>
          </div>
          <label className={`consent ${errors.consent ? "has-err" : ""}`}>
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>I agree that Med Relief Pharmacy may contact me by phone or WhatsApp about this enquiry. See our <Link href="/privacy" target="_blank">privacy policy</Link>.</span>
          </label>
          {errors.consent && <span className="err">{errors.consent}</span>}

          <Turnstile onToken={setToken} />

          {errors.form && <div className="alert">{errors.form}</div>}
          <button className="btn btn-primary btn-lg btn-block" disabled={submit.isPending}>
            {submit.isPending ? <span className="spinner" /> : <Send size={18} />}
            {submit.isPending ? "Sending…" : "Submit enquiry"}
          </button>
          <p className="muted small center"><Lock size={12} /> Your details are used only to respond to this enquiry. No payment is taken.</p>
        </form>

        <aside className="card summary-card">
          <h3>Selected products <span className="muted">({list.length})</span></h3>
          <ul className="summary-list">
            {list.map((l) => (
              <li key={l.productId} className="line">
                <div className="line-thumb"><ProductImage src={l.imageUrl} alt={l.name} /></div>
                <div className="line-info">
                  <Link href={`/products/${l.slug}`} className="line-name">{l.name}</Link>
                  <span className="muted small">{l.pricePaise ? formatINR(l.pricePaise) : "Price on enquiry"}</span>
                  <QtyStepper line={l} />
                </div>
                <button type="button" className="icon-btn danger" onClick={() => enquiryList.remove(l.productId)} aria-label={`Remove ${l.name}`}><Trash2 size={18} /></button>
              </li>
            ))}
          </ul>
          {errors.items && <span className="err">{errors.items}</span>}
          {total > 0 && <div className="drawer-total"><span>Estimated total</span><strong>{formatINR(total)}</strong></div>}
          <p className="muted small">This is an enquiry, not an order. Prescription medicines need a valid prescription at the shop.</p>
        </aside>
      </div>
    </div>
  );
}
