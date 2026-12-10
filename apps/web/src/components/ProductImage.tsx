import { Package } from "lucide-react";

/** Real image when uploaded, otherwise a soft branded placeholder (never a fake product photo). */
export function ProductImage({ src, alt, className = "" }: { src: string | null; alt: string; className?: string }) {
  if (src) return <img src={src} alt={alt} loading="lazy" className={`product-img ${className}`} />;
  return (
    <div className={`product-img placeholder ${className}`} role="img" aria-label={alt}>
      <Package size={44} strokeWidth={1.4} />
      <span>{alt.split(" ").slice(0, 3).join(" ")}</span>
    </div>
  );
}
