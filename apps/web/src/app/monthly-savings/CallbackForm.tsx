"use client";
import { savingsCallbackSchema } from "@mrp/shared";
import { useMutation } from "@tanstack/react-query";
import { CheckCircle2, FileText, PhoneCall, Upload, X } from "lucide-react";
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
  const [details, setDetails] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [consent, setConsent] = useState(false);
  const [token, setToken] = useState<string>();
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [done, setDone] = useState<string | null>(null);

  const send = useMutation({
    mutationFn: (body: FormData) => api<{ reference: string }>("/enquiries/savings", { method: "POST", body }),
    onSuccess: (r) => setDone(r.reference),
    onError: (e) => setErrors({ form: e instanceof ApiError ? e.message : "Something went wrong" }),
  });

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const ok = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
    const picked = [...files, ...Array.from(list)];
    const bad = picked.find((f) => !ok.includes(f.type) || f.size > 5 * 1024 * 1024);
    if (bad) return setErrors((x) => ({ ...x, files: "Use JPG, PNG, WebP or PDF files up to 5 MB each" }));
    if (picked.length > 3) return setErrors((x) => ({ ...x, files: "You can attach up to 3 files" }));
    setErrors((x) => ({ ...x, files: undefined }));
    setFiles(picked);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const body = { customerName: name, mobile, monthlySpend: spend, details: details.trim() || undefined, consent, turnstileToken: token, ...getUtm() };
    const r = savingsCallbackSchema.safeParse(body);
    if (!r.success) {
      const f = r.error.flatten().fieldErrors;
      return setErrors({ customerName: f.customerName?.[0], mobile: f.mobile?.[0], details: f.details?.[0], consent: f.consent?.[0] });
    }
    setErrors({});
    const fd = new FormData();
    for (const [k, v] of Object.entries(r.data)) if (v !== undefined && v !== null) fd.append(k, String(v));
    files.forEach((f) => fd.append("prescription", f));
    send.mutate(fd);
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
            <div className="callback-head"><PhoneCall size={20} /><div><h3>Get your exact savings</h3><p className="muted small">Share your medicines or prescription — our pharmacist will call you with prices.</p></div></div>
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
            <div className="field">
              <label htmlFor="cb-details">Medicines you take <span className="muted small">(optional)</span></label>
              <textarea id="cb-details" rows={3} maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="e.g. Telma 40 – 1 daily, Glycomet 500 – 2 daily" />
              {errors.details && <span className="err">{errors.details}</span>}
            </div>
            <div className="field">
              <span className="label">Upload prescription <span className="muted small">(optional · JPG, PNG or PDF · up to 3)</span></span>
              <label className="rx-drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files); }}>
                <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
                <Upload size={20} /> <span><b>Tap to upload</b> or drag your prescription here</span>
              </label>
              {files.length > 0 && (
                <ul className="rx-files">
                  {files.map((f, i) => (
                    <li key={i}><FileText size={16} /><span>{f.name}</span><small>{(f.size / 1024 / 1024).toFixed(1)} MB</small>
                      <button type="button" aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}><X size={14} /></button></li>
                  ))}
                </ul>
              )}
              {errors.files && <span className="err">{errors.files}</span>}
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
            <p className="muted small center">🔒 Your prescription is stored privately and seen only by our pharmacist.</p>
          </form>
        )}
      </div>
    </div>
  );
}
