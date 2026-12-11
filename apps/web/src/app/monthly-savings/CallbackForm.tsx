"use client";
import { savingsCallbackSchema } from "@mrp/shared";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, PhoneCall } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { SavingsCalculator } from "@/components/SavingsCalculator";
import { Turnstile } from "@/components/Turnstile";
import { api, ApiError } from "@/lib/api";
import { getUtm } from "@/lib/utm";

export function SavingsTool() {
  const [spend, setSpend] = useState(3000);
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [consent, setConsent] = useState(false);
  const [token, setToken] = useState<string>();
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [done, setDone] = useState<string | null>(null);

  const send = useMutation({
    mutationFn: (body: unknown) => api<{ reference: string }>("/enquiries/savings", { method: "POST", body: JSON.stringify(body) }),
    onSuccess: (r) => setDone(r.reference),
    onError: (e) => setErrors({ form: e instanceof ApiError ? e.message : "Something went wrong" }),
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const body = { customerName: name, mobile, monthlySpend: spend, consent, turnstileToken: token, ...getUtm() };
    const r = savingsCallbackSchema.safeParse(body);
    if (!r.success) {
      const f = r.error.flatten().fieldErrors;
      return setErrors({ customerName: f.customerName?.[0], mobile: f.mobile?.[0], consent: f.consent?.[0] });
    }
    setErrors({});
    send.mutate(body);
  };

  return (
    <div className="savings-tool">
      <SavingsCalculator onSpendChange={setSpend} />

      <div className="card callback">
        {done ? (
          <div className="callback-done fade-up">
            <CheckCircle2 size={48} />
            <h3>Request received!</h3>
            <p>We&apos;ll call you during shop hours to go through your medicines and confirm your savings.</p>
            <p className="muted small">Reference: <b>{done}</b></p>
            <Link href="/products" className="btn btn-ghost">Browse other products</Link>
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <div className="callback-head"><PhoneCall size={20} /><div><h3>Prefer a call-back?</h3><p className="muted small">Our pharmacist will call you — takes 30 seconds.</p></div></div>
            <div className="field">
              <label htmlFor="cb-name">Your name *</label>
              <input id="cb-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder="e.g. Ramesh Shah" />
              {errors.customerName && <span className="err">{errors.customerName}</span>}
            </div>
            <div className="field">
              <label htmlFor="cb-mobile">Mobile number *</label>
              <div className="input-prefix"><span>+91</span>
                <input id="cb-mobile" value={mobile} onChange={(e) => setMobile(e.target.value)} inputMode="numeric" autoComplete="tel-national" placeholder="98765 43210" maxLength={14} />
              </div>
              {errors.mobile && <span className="err">{errors.mobile}</span>}
            </div>
            <div className="callback-bill">Monthly bill: <b>₹{spend.toLocaleString("en-IN")}</b> <span className="muted small">(from calculator)</span></div>
            <label className={`consent ${errors.consent ? "has-err" : ""}`}>
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>I agree to be contacted by phone/WhatsApp about this request. <Link href="/privacy" target="_blank">Privacy policy</Link></span>
            </label>
            {errors.consent && <span className="err">{errors.consent}</span>}
            <Turnstile onToken={setToken} />
            {errors.form && <div className="alert">{errors.form}</div>}
            <button className="btn btn-primary btn-lg btn-block" disabled={send.isPending}>
              {send.isPending ? <span className="spinner" /> : <PhoneCall size={18} />} {send.isPending ? "Sending…" : "Request a call-back"}
            </button>
            <p className="muted small center">Please don&apos;t type medical details here — we&apos;ll discuss them privately on the call.</p>
          </form>
        )}
      </div>
    </div>
  );
}
