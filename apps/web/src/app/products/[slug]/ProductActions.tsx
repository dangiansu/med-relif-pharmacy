"use client";
import type { PublicProduct } from "@mrp/shared";
import { Link2, Minus, Plus, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AddToEnquiryButton } from "@/components/AddToEnquiryButton";
import { useSettings, useUi } from "@/components/Providers";
import { WhatsAppButton, WhatsAppIcon } from "@/components/WhatsAppButton";
import { enquiryList } from "@/lib/enquiry-store";

export function ProductActions({ product: p }: { product: PublicProduct }) {
  const [qty, setQty] = useState(1);
  const s = useSettings();
  const { toast } = useUi();
  const router = useRouter();

  const enquireNow = () => {
    enquiryList.add({
      productId: p.id, slug: p.slug, name: p.name, imageUrl: p.imageUrl,
      pricePaise: p.sellingPricePaise ?? p.mrpPaise, category: p.category.name,
    }, qty);
    router.push("/enquiry");
  };

  const share = async () => {
    const url = location.href.split("?")[0];
    if (navigator.share) {
      await navigator.share({ title: p.name, url }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(url);
      toast("Link copied");
    }
  };
  const [shareUrl, setShareUrl] = useState("");
  useEffect(() => setShareUrl(location.href.split("?")[0]), []);

  return (
    <div className="pdp-actions">
      <div className="qty-row">
        <span className="muted">Quantity</span>
        <div className="stepper stepper-lg">
          <button onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease"><Minus size={16} /></button>
          <span>{qty}</span>
          <button onClick={() => setQty((q) => Math.min(20, q + 1))} disabled={qty >= 20} aria-label="Increase"><Plus size={16} /></button>
        </div>
      </div>
      <div className="pdp-buttons">
        <button className="btn btn-primary btn-lg" onClick={enquireNow}><Send size={18} /> Enquire now</button>
        <AddToEnquiryButton product={p} qty={qty} size="lg" />
      </div>
      <WhatsAppButton
        placement="product"
        productId={p.id}
        size="lg"
        className="btn-block"
        label="Ask about this on WhatsApp"
        message={`Hello ${s.shopName}, I am interested in ${p.name}${qty > 1 ? ` (qty ${qty})` : ""}. Please share its availability and details.`}
      />
      <div className="share-row">
        <span className="muted small">Share:</span>
        <a className="share-btn" href={`https://wa.me/?text=${encodeURIComponent(`${p.name} — ${shareUrl}`)}`} target="_blank" rel="noopener noreferrer" aria-label="Share on WhatsApp"><WhatsAppIcon size={16} /></a>
        <a className="share-btn" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer" aria-label="Share on Facebook">f</a>
        <button className="share-btn" onClick={share} aria-label="Copy link"><Link2 size={16} /></button>
      </div>
    </div>
  );
}
