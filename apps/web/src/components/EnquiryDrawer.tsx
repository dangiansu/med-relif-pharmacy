"use client";
import { formatINR } from "@mrp/shared";
import { ArrowRight, ClipboardList, Minus, Plus, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { enquiryList, useEnquiryList, type EnquiryLine } from "@/lib/enquiry-store";
import { ProductImage } from "./ProductImage";
import { useUi } from "./Providers";

export function QtyStepper({ line }: { line: EnquiryLine }) {
  return (
    <div className="stepper">
      <button aria-label="Decrease" onClick={() => enquiryList.setQty(line.productId, line.quantity - 1)} disabled={line.quantity <= 1}><Minus size={14} /></button>
      <span>{line.quantity}</span>
      <button aria-label="Increase" onClick={() => enquiryList.setQty(line.productId, line.quantity + 1)} disabled={line.quantity >= 20}><Plus size={14} /></button>
    </div>
  );
}

export function EnquiryDrawer() {
  const { drawerOpen, closeDrawer } = useUi();
  const list = useEnquiryList();
  const total = list.reduce((s, l) => s + (l.pricePaise ?? 0) * l.quantity, 0);

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && closeDrawer();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [closeDrawer]);

  return (
    <>
      <div className={`scrim ${drawerOpen ? "show" : ""}`} onClick={closeDrawer} />
      <aside className={`drawer ${drawerOpen ? "open" : ""}`} aria-hidden={!drawerOpen} aria-label="Enquiry list">
        <div className="drawer-head">
          <h3><ClipboardList size={20} /> Your enquiry list</h3>
          <button className="icon-btn" onClick={closeDrawer} aria-label="Close"><X size={20} /></button>
        </div>

        {list.length === 0 ? (
          <div className="empty">
            <div className="empty-icon"><ClipboardList size={36} /></div>
            <h4>Your list is empty</h4>
            <p>Add products you&apos;re interested in and we&apos;ll confirm availability and price for you.</p>
            <Link href="/products" className="btn btn-primary" onClick={closeDrawer}>Browse products</Link>
          </div>
        ) : (
          <>
            <ul className="drawer-list">
              {list.map((l) => (
                <li key={l.productId} className="line">
                  <Link href={`/products/${l.slug}`} onClick={closeDrawer} className="line-thumb"><ProductImage src={l.imageUrl} alt={l.name} /></Link>
                  <div className="line-info">
                    <Link href={`/products/${l.slug}`} onClick={closeDrawer} className="line-name">{l.name}</Link>
                    <span className="muted small">{l.category}{l.pricePaise ? ` · ${formatINR(l.pricePaise)}` : ""}</span>
                    <QtyStepper line={l} />
                  </div>
                  <button className="icon-btn danger" onClick={() => enquiryList.remove(l.productId)} aria-label={`Remove ${l.name}`}><Trash2 size={18} /></button>
                </li>
              ))}
            </ul>
            <div className="drawer-foot">
              {total > 0 && (
                <div className="drawer-total"><span>Estimated total</span><strong>{formatINR(total)}</strong></div>
              )}
              <p className="muted small">Final price and availability are confirmed by our pharmacist. No payment needed now.</p>
              <Link href="/enquiry" className="btn btn-primary btn-lg btn-block" onClick={closeDrawer}>
                Continue to enquiry <ArrowRight size={18} />
              </Link>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
