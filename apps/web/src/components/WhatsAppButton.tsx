"use client";
import { whatsappLink } from "@mrp/shared";
import { useSettings } from "./Providers";
import { getUtm } from "@/lib/utm";

export function WhatsAppIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.25-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35zM12.05 21.5h-.01a9.4 9.4 0 0 1-4.79-1.31l-.34-.2-3.56.93.95-3.47-.22-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.23-9.42 9.43-9.42 2.52 0 4.88.98 6.66 2.77a9.36 9.36 0 0 1 2.76 6.66c0 5.2-4.23 9.42-9.43 9.42zm8.02-17.44A11.27 11.27 0 0 0 12.05.75C5.8.75.71 5.84.7 12.1c0 2 .52 3.95 1.52 5.67L.6 23.65l6.02-1.58a11.33 11.33 0 0 0 5.42 1.38h.01c6.25 0 11.34-5.09 11.35-11.35 0-3.03-1.18-5.88-3.33-8.03z" />
    </svg>
  );
}

interface Props {
  message?: string;
  placement: string;
  productId?: number;
  label?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}

/** Opens WhatsApp with a prefilled message. The customer presses Send themselves. */
export function WhatsAppButton({ message, placement, productId, label = "Chat on WhatsApp", className = "", size = "md" }: Props) {
  const s = useSettings();
  if (!s.whatsappNumber) return null;
  const text = message ?? `Hello ${s.shopName}, I would like to know more about your products.`;
  const onClick = () => {
    const body = JSON.stringify({ placement, productId, ...getUtm() });
    navigator.sendBeacon?.("/api/whatsapp-clicks", new Blob([body], { type: "application/json" }));
  };
  return (
    <a href={whatsappLink(s.whatsappNumber, text)} target="_blank" rel="noopener noreferrer" onClick={onClick}
       className={`btn btn-whatsapp btn-${size} ${className}`}>
      <WhatsAppIcon size={size === "sm" ? 16 : 18} />
      {label && <span>{label}</span>}
    </a>
  );
}
