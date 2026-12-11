"use client";
import { formatINR, type PublicProduct } from "@mrp/shared";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getProducts } from "@/lib/api";
import { ProductImage } from "./ProductImage";

/** Search box with live product suggestions (keyboard friendly). */
export function SearchSuggest({ big = false, placeholder = "Search sunscreen, face wash, thermometer…" }: { big?: boolean; placeholder?: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => { const t = setTimeout(() => setDebounced(q.trim()), 220); return () => clearTimeout(t); }, [q]);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const res = useQuery({
    queryKey: ["suggest", debounced],
    queryFn: () => getProducts(new URLSearchParams({ q: debounced, pageSize: "6" }).toString()),
    enabled: debounced.length >= 2,
    staleTime: 60_000,
  });
  const items: PublicProduct[] = debounced.length >= 2 ? res.data?.items ?? [] : [];

  const go = (href: string) => { setOpen(false); setQ(""); router.push(href); };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (active >= 0 && items[active]) return go(`/products/${items[active].slug}`);
    go(q.trim() ? `/products?q=${encodeURIComponent(q.trim())}` : "/products");
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(items.length - 1, a + 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(-1, a - 1)); }
    if (e.key === "Escape") setOpen(false);
  };

  const showPanel = open && debounced.length >= 2;

  return (
    <div className={`suggest ${big ? "suggest-big" : ""}`} ref={box}>
      <form onSubmit={submit} role="search" className="suggest-form">
        <Search size={big ? 22 : 18} />
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(-1); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
          placeholder={placeholder}
          aria-label="Search products"
          autoComplete="off"
        />
        {q && <button type="button" className="suggest-clear" onClick={() => setQ("")} aria-label="Clear"><X size={16} /></button>}
        {big && <button className="btn btn-primary suggest-go">Search</button>}
      </form>
      {showPanel && (
        <div className="suggest-panel">
          {res.isFetching && items.length === 0 ? (
            <div className="suggest-empty">Searching…</div>
          ) : items.length === 0 ? (
            <div className="suggest-empty">No matches for “{debounced}”. <Link href="/contact" onClick={() => setOpen(false)}>Ask us</Link> — we may have it in store.</div>
          ) : (
            <>
              {items.map((p, i) => (
                <button key={p.id} type="button" className={`suggest-item ${i === active ? "active" : ""}`} onMouseEnter={() => setActive(i)} onClick={() => go(`/products/${p.slug}`)}>
                  <span className="suggest-thumb"><ProductImage src={p.imageUrl} alt={p.name} /></span>
                  <span className="suggest-text"><b>{p.name}</b><small>{p.category.name}</small></span>
                  {p.mrpPaise != null && <span className="suggest-price">{formatINR(p.sellingPricePaise ?? p.mrpPaise)}</span>}
                </button>
              ))}
              <button type="button" className="suggest-all" onClick={() => go(`/products?q=${encodeURIComponent(debounced)}`)}>
                See all results for “{debounced}” <ArrowRight size={14} />
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
