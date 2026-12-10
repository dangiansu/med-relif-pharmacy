"use client";
import { CheckCircle2, Copy } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useSettings, useUi } from "@/components/Providers";
import { WhatsAppButton } from "@/components/WhatsAppButton";

function Success() {
  const ref = useSearchParams().get("ref") ?? "";
  const s = useSettings();
  const { toast } = useUi();
  const [items, setItems] = useState<string[]>([]);

  useEffect(() => {
    try {
      const last = JSON.parse(sessionStorage.getItem("mrp_last_enquiry") ?? "null");
      if (last?.reference === ref) setItems(last.items);
    } catch {}
  }, [ref]);

  const msg = `Hello ${s.shopName}, I just sent enquiry ${ref}${items.length ? ` for:\n${items.map((i) => `• ${i}`).join("\n")}` : ""}.\nPlease confirm availability.`;

  return (
    <div className="container section">
      <div className="success card fade-up">
        <div className="success-icon"><CheckCircle2 size={56} /></div>
        <h1>Thank you! Your enquiry has been received.</h1>
        <p className="lead">Our pharmacist will contact you shortly during shop hours{ s.openingHours ? ` (${s.openingHours})` : ""}.</p>
        {ref && (
          <button className="ref-box" onClick={() => { navigator.clipboard?.writeText(ref); toast("Reference copied"); }}>
            <span className="muted small">Your reference</span>
            <strong>{ref}</strong>
            <Copy size={16} />
          </button>
        )}
        <div className="success-wa">
          <p>Want a faster reply? Continue the conversation on WhatsApp — the message is ready, just press <b>Send</b>.</p>
          <WhatsAppButton placement="confirmation" message={msg} label="Continue on WhatsApp" size="lg" />
        </div>
        <Link href="/products" className="btn btn-ghost">Continue browsing</Link>
      </div>
    </div>
  );
}

export default function SuccessPage() {
  return <Suspense><Success /></Suspense>;
}
