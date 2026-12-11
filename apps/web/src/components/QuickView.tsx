"use client";
import type { PublicProduct } from "@mrp/shared";
import { ArrowRight, Eye, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AddToEnquiryButton } from "./AddToEnquiryButton";
import { AvailabilityPill, Price } from "./ProductCard";
import { ProductImage } from "./ProductImage";
import { useSettings } from "./Providers";
import { WhatsAppButton } from "./WhatsAppButton";

/** "Quick view" eye button on product cards — opens a modal without leaving the page. */
export function QuickViewButton({ p }: { p: PublicProduct }) {
  const [open, setOpen] = useState(false);
  const s = useSettings();

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [open]);

  return (
    <>
      <button className="qv-btn" onClick={(e) => { e.preventDefault(); setOpen(true); }} aria-label={`Quick view ${p.name}`}>
        <Eye size={16} /> Quick view
      </button>
      {open && createPortal(
        <div className="qv-scrim" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="qv" role="dialog" aria-modal="true" aria-label={p.name}>
            <button className="qv-close icon-btn" onClick={() => setOpen(false)} aria-label="Close"><X size={20} /></button>
            <div className="qv-media"><ProductImage src={p.imageUrl} alt={p.name} /></div>
            <div className="qv-info">
              <span className="eyebrow">{p.category.name}</span>
              <h3>{p.name}</h3>
              {p.shortDescription && <p className="muted">{p.shortDescription}</p>}
              <div className="qv-price"><Price p={p} large /><AvailabilityPill a={p.availability} /></div>
              <div className="qv-actions">
                <AddToEnquiryButton product={p} size="lg" block />
                <WhatsAppButton placement="quick_view" productId={p.id} size="lg" className="btn-block" label="Ask on WhatsApp"
                  message={`Hello ${s.shopName}, I am interested in ${p.name}. Please share its availability and details.`} />
              </div>
              <Link href={`/products/${p.slug}`} className="link-arrow" onClick={() => setOpen(false)}>View full details <ArrowRight size={16} /></Link>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
