"use client";
import type { PublicProduct } from "@mrp/shared";
import { Check, Plus } from "lucide-react";
import { enquiryList, useEnquiryList } from "@/lib/enquiry-store";
import { useUi } from "./Providers";

export function AddToEnquiryButton({ product, qty = 1, size = "md", block = false, openAfter = false }:
  { product: PublicProduct; qty?: number; size?: "sm" | "md" | "lg"; block?: boolean; openAfter?: boolean }) {
  const list = useEnquiryList();
  const { toast, openDrawer } = useUi();
  const inList = list.some((l) => l.productId === product.id);

  const add = () => {
    enquiryList.add({
      productId: product.id, slug: product.slug, name: product.name, imageUrl: product.imageUrl,
      pricePaise: product.sellingPricePaise ?? product.mrpPaise, category: product.category.name,
    }, qty);
    toast(`${product.name} added to your enquiry list`);
    if (openAfter) openDrawer();
  };

  return (
    <button className={`btn ${inList ? "btn-soft" : "btn-primary"} btn-${size} ${block ? "btn-block" : ""}`} onClick={add}>
      {inList ? <Check size={16} /> : <Plus size={16} />}
      {inList ? "Added · add more" : "Add to enquiry"}
    </button>
  );
}
