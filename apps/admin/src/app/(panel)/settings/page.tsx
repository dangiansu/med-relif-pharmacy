"use client";
import { settingsInputSchema, whatsappLink, type PublicSettings } from "@mrp/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Save, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/Logo";
import { useToast } from "@/components/ui";
import { api, send } from "@/lib/api";

type S = Record<"shopName" | "tagline" | "address" | "phone" | "whatsappNumber" | "openingHours" | "instagramUrl" | "facebookUrl" | "heroTitle" | "heroSubtitle", string>;

export default function Settings() {
  const qc = useQueryClient();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const q = useQuery({ queryKey: ["settings"], queryFn: () => api<PublicSettings>("/admin/settings") });
  const [f, setF] = useState<S | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sv, setSv] = useState<{ on: boolean; min: string; max: string } | null>(null);

  useEffect(() => {
    if (q.data && !sv) setSv({ on: q.data.savingsEnabled ?? true, min: String(q.data.savingsMinPct ?? 30), max: String(q.data.savingsMaxPct ?? 60) });
    if (q.data && !f) {
      const d = q.data as unknown as Record<string, string | null>;
      setF(Object.fromEntries(["shopName", "tagline", "address", "phone", "whatsappNumber", "openingHours", "instagramUrl", "facebookUrl", "heroTitle", "heroSubtitle"].map((k) => [k, d[k] ?? ""])) as S);
    }
  }, [q.data, f]);

  const save = useMutation({
    mutationFn: (body: unknown) => send("/admin/settings", "PUT", body),
    onSuccess: () => { toast("Settings saved — the website updates within a minute"); qc.invalidateQueries({ queryKey: ["settings"] }); },
    onError: (e: Error) => toast(e.message, "err"),
  });
  const logo = useMutation({
    mutationFn: (file: File | null) => { if (!file) return send("/admin/settings/logo", "DELETE"); const fd = new FormData(); fd.append("file", file); return send("/admin/settings/logo", "POST", fd); },
    onSuccess: () => { toast("Logo updated"); qc.invalidateQueries({ queryKey: ["settings"] }); },
    onError: (e: Error) => toast(e.message, "err"),
  });

  if (!f || !sv) return <div className="card panel"><div className="sk" style={{ height: 300 }} /></div>;

  const set = (k: keyof S) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { setF({ ...f, [k]: e.target.value }); setErrors({ ...errors, [k]: "" }); };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const body = {
      ...Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.trim() === "" && k !== "shopName" ? null : v])),
      savingsEnabled: sv.on, savingsMinPct: Number(sv.min), savingsMaxPct: Number(sv.max),
    };
    const r = settingsInputSchema.safeParse(body);
    if (!r.success) {
      setErrors(Object.fromEntries(Object.entries(r.error.flatten().fieldErrors).map(([k, v]) => [k, v?.[0] ?? "Invalid"])));
      return toast("Please fix the highlighted fields", "err");
    }
    save.mutate(r.data);
  };
  const E = ({ k }: { k: string }) => (errors[k] ? <span className="err">{errors[k]}</span> : null);
  const field = (k: keyof S, label: string, ph = "", hint?: string) => (
    <label className="field"><span>{label}</span><input value={f[k]} onChange={set(k)} placeholder={ph} />{hint && <small className="muted">{hint}</small>}<E k={k} /></label>
  );

  return (
    <form onSubmit={submit}>
      <div className="page-head sticky-head">
        <div><h1>Shop settings</h1><p className="muted">These details appear across the customer website — header, footer, contact page and WhatsApp buttons.</p></div>
        <button className="btn btn-primary" disabled={save.isPending}><Save size={18} /> {save.isPending ? "Saving…" : "Save settings"}</button>
      </div>
      <div className="form-grid">
        <div className="form-main">
          <section className="card panel">
            <h3>Business</h3>
            {field("shopName", "Shop name *")}
            {field("tagline", "Tagline", "Healthcare • Cosmetics • Personal care")}
            <label className="field"><span>Address</span><textarea rows={2} value={f.address} onChange={set("address")} /></label>
            {field("openingHours", "Opening hours", "Mon–Sat 9:00 AM – 9:30 PM")}
          </section>
          <section className="card panel">
            <h3>Contact</h3>
            <div className="row-2">
              {field("phone", "Phone number", "+91 98765 43210")}
              {field("whatsappNumber", "WhatsApp number", "+919876543210", "Include country code. Used by every WhatsApp button.")}
            </div>
            {f.whatsappNumber && <a className="link small" href={whatsappLink(f.whatsappNumber, "Test message from admin")} target="_blank" rel="noopener noreferrer">Test this WhatsApp number →</a>}
          </section>
          <section className="card panel">
            <h3>Social media</h3>
            <div className="row-2">
              {field("instagramUrl", "Instagram URL", "https://instagram.com/yourshop")}
              {field("facebookUrl", "Facebook URL", "https://facebook.com/yourshop")}
            </div>
          </section>
          <section className="card panel">
            <h3>Homepage banner</h3>
            {field("heroTitle", "Headline", "Your Trusted Neighbourhood Pharmacy")}
            <label className="field"><span>Sub-heading</span><textarea rows={2} value={f.heroSubtitle} onChange={set("heroSubtitle")} placeholder="Explore healthcare, cosmetics and personal-care products…" /></label>
            <div className="hero-preview"><b>{f.heroTitle || "Your Trusted Neighbourhood Pharmacy"}</b><span>{f.heroSubtitle || "Explore healthcare, cosmetics and personal-care products at Med Relief Pharmacy."}</span></div>
          </section>
          <section className="card panel">
            <h3>💊 Monthly medicine savings</h3>
            <label className="consent" style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 12 }}>
              <input type="checkbox" checked={sv.on} onChange={(e) => setSv({ ...sv, on: e.target.checked })} />
              <span>Show the Monthly Savings programme on the website (menu, home banner, calculator page)</span>
            </label>
            <div className="row-2">
              <label className="field"><span>Minimum discount %</span><input type="number" min={0} max={90} value={sv.min} onChange={(e) => setSv({ ...sv, min: e.target.value })} /><E k="savingsMinPct" /></label>
              <label className="field"><span>Maximum discount %</span><input type="number" min={0} max={90} value={sv.max} onChange={(e) => setSv({ ...sv, max: e.target.value })} /><E k="savingsMaxPct" /></label>
            </div>
            <p className="muted small">Website shows: “Save {sv.min || 0}–{sv.max || 0}% on monthly medicines”.</p>
          </section>
        </div>
        <aside className="form-side">
          <section className="card panel">
            <h3>Logo</h3>
            <div className="logo-box">{q.data?.logoUrl ? <img src={q.data.logoUrl} alt="Logo" /> : <LogoMark size={72} />}</div>
            <input ref={fileRef} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={(e) => { const file = e.target.files?.[0]; if (file) logo.mutate(file); e.target.value = ""; }} />
            <div className="img-actions">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => fileRef.current?.click()} disabled={logo.isPending}><ImagePlus size={15} /> {q.data?.logoUrl ? "Replace" : "Upload"}</button>
              {q.data?.logoUrl && <button type="button" className="btn btn-ghost btn-sm danger" onClick={() => logo.mutate(null)}><Trash2 size={15} /> Use default</button>}
            </div>
            <p className="muted small">Square image works best. Without an upload, the built-in Med Relief mark is used.</p>
          </section>
        </aside>
      </div>
    </form>
  );
}
