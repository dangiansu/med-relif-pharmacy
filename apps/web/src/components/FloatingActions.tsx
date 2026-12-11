"use client";
import { whatsappLink } from "@mrp/shared";
import { ArrowUp, ClipboardList, Home, LayoutGrid } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useEnquiryList } from "@/lib/enquiry-store";
import { getUtm } from "@/lib/utm";
import { useSettings, useUi } from "./Providers";
import { WhatsAppIcon } from "./WhatsAppButton";

/** Floating WhatsApp bubble, back-to-top, and a mobile bottom bar. */
export function FloatingActions() {
  const s = useSettings();
  const { openDrawer } = useUi();
  const path = usePathname();
  const count = useEnquiryList().reduce((n, l) => n + l.quantity, 0);
  const [showTop, setShowTop] = useState(false);
  const [hint, setHint] = useState(false);

  useEffect(() => {
    const on = () => setShowTop(window.scrollY > 700);
    window.addEventListener("scroll", on, { passive: true });
    const t = setTimeout(() => setHint(true), 6000);
    const t2 = setTimeout(() => setHint(false), 14000);
    return () => { window.removeEventListener("scroll", on); clearTimeout(t); clearTimeout(t2); };
  }, []);

  const wa = s.whatsappNumber ? whatsappLink(s.whatsappNumber, `Hello ${s.shopName}, I have a question about a product.`) : null;
  const track = () => navigator.sendBeacon?.("/api/whatsapp-clicks", new Blob([JSON.stringify({ placement: "floating", ...getUtm() })], { type: "application/json" }));

  return (
    <>
      <div className="fab-stack">
        <button className={`fab fab-top ${showTop ? "show" : ""}`} onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label="Back to top"><ArrowUp size={20} /></button>
        {wa && (
          <a className="fab fab-wa" href={wa} target="_blank" rel="noopener noreferrer" onClick={track} aria-label="Chat on WhatsApp">
            <WhatsAppIcon size={28} />
            <span className={`fab-hint ${hint ? "show" : ""}`}>Need help? Chat with us 👋</span>
          </a>
        )}
      </div>

      <nav className={`bottom-bar ${/^\/products\/.+/.test(path) ? "hide-on-pdp" : ""}`} aria-label="Quick navigation">
        <Link href="/" className={path === "/" ? "active" : ""}><Home size={20} /><span>Home</span></Link>
        <Link href="/products" className={path.startsWith("/products") ? "active" : ""}><LayoutGrid size={20} /><span>Products</span></Link>
        <button onClick={openDrawer}><span className="bb-icon"><ClipboardList size={20} />{count > 0 && <em>{count}</em>}</span><span>Enquiry</span></button>
        {wa && <a href={wa} target="_blank" rel="noopener noreferrer" onClick={track} className="bb-wa"><WhatsAppIcon size={20} /><span>WhatsApp</span></a>}
      </nav>
    </>
  );
}
