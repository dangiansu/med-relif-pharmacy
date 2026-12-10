"use client";
import { whatsappLink } from "@mrp/shared";
import { MessageCircle } from "lucide-react";

export function WhatsAppQuick({ mobile, name, reference, label }: { mobile: string; name: string; reference: string; label?: string }) {
  const msg = `Hello ${name}, this is Med Relief Pharmacy regarding your enquiry ${reference}.`;
  return (
    <a className={label ? "btn btn-whatsapp" : "icon-btn wa"} href={whatsappLink(`91${mobile}`, msg)} target="_blank" rel="noopener noreferrer" title="Open WhatsApp">
      <MessageCircle size={label ? 18 : 16} />{label}
    </a>
  );
}
