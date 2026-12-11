"use client";
import type { ProductSort, PublicCategory } from "@mrp/shared";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { PackageSearch, Search, SlidersHorizontal, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ProductCard, ProductCardSkeleton } from "@/components/ProductCard";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { getProducts } from "@/lib/api";

const SORTS: { v: ProductSort; label: string }[] = [
  { v: "featured", label: "Featured" },
  { v: "newest", label: "Newest" },
  { v: "price_asc", label: "Price: low to high" },
  { v: "price_desc", label: "Price: high to low" },
  { v: "discount", label: "Biggest discount" },
  { v: "name", label: "Name A–Z" },
];
const PAGE_SIZE = 12;

export function ProductBrowser({ categories }: { categories: PublicCategory[] }) {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const category = sp.get("category") ?? "";
  const sort = (sp.get("sort") as ProductSort) ?? "featured";
  const q = sp.get("q") ?? "";
  const onSale = sp.get("onSale") === "1";
  const [term, setTerm] = useState(q);

  useEffect(() => setTerm(q), [q]);

  const setParam = (patch: Record<string, string>) => {
    const next = new URLSearchParams(sp.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  // Debounced search-as-you-type.
  useEffect(() => {
    if (term === q) return;
    const t = setTimeout(() => setParam({ q: term.trim() }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term]);

  const query = useInfiniteQuery({
    queryKey: ["products", { category, sort, q, onSale }],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => {
      const p = new URLSearchParams({ page: String(pageParam), pageSize: String(PAGE_SIZE), sort });
      if (category) p.set("category", category);
      if (onSale) p.set("onSale", "1");
      if (q) p.set("q", q);
      return getProducts(p.toString());
    },
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
    placeholderData: keepPreviousData,
  });

  const items = query.data?.pages.flatMap((p) => p.items) ?? [];
  const total = query.data?.pages[0]?.total ?? 0;
  const activeCat = categories.find((c) => c.slug === category);

  return (
    <div className="container listing">
      <div className="listing-head">
        <div>
          <nav className="crumbs"><a href="/">Home</a> / <span>Products</span>{activeCat && <> / <span>{activeCat.name}</span></>}</nav>
          <h1>{activeCat?.name ?? (q ? `Results for “${q}”` : onSale ? "Offers & discounts" : "All products")}</h1>
          <p className="muted">{query.isPending ? "Loading…" : `${total} product${total === 1 ? "" : "s"} available for enquiry`}</p>
        </div>
      </div>

      {/* Mobile: swipeable category chips */}
      <div className="cat-pills" role="tablist">
        <button className={!category && !onSale ? "active" : ""} onClick={() => setParam({ category: "", onSale: "" })}>All</button>
        <button className={`hot ${onSale ? "active" : ""}`} onClick={() => setParam({ onSale: onSale ? "" : "1" })}>🔥 Offers</button>
        {categories.map((c) => (
          <button key={c.id} className={category === c.slug ? "active" : ""} onClick={() => setParam({ category: c.slug })}>{c.name}</button>
        ))}
      </div>

      <div className="listing-layout">
        <aside className="filters">
          <div className="filter-block">
            <label className="search-field">
              <Search size={18} />
              <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search products" aria-label="Search products" />
              {term && <button onClick={() => setTerm("")} aria-label="Clear search"><X size={16} /></button>}
            </label>
          </div>
          <button className={`offer-toggle ${onSale ? "on" : ""}`} onClick={() => setParam({ onSale: onSale ? "" : "1" })}>
            <span>🔥 Offers only</span><i className="switch"><b /></i>
          </button>
          <div className="filter-block">
            <h4><SlidersHorizontal size={16} /> Categories</h4>
            <button className={`filter-item ${!category ? "active" : ""}`} onClick={() => setParam({ category: "" })}>
              All products
            </button>
            {categories.map((c) => (
              <button key={c.id} className={`filter-item ${category === c.slug ? "active" : ""}`} onClick={() => setParam({ category: c.slug })}>
                {c.name} <span>{c.productCount}</span>
              </button>
            ))}
          </div>
          <div className="filter-help">
            <b>Need help choosing?</b>
            <p>Our pharmacist can suggest the right product.</p>
            <WhatsAppButton placement="listing_sidebar" label="Ask us" size="sm" />
          </div>
        </aside>

        <section>
          <div className="toolbar">
            <div className="chips">
              {q && <button className="chip" onClick={() => { setTerm(""); setParam({ q: "" }); }}>“{q}” <X size={14} /></button>}
              {activeCat && <button className="chip" onClick={() => setParam({ category: "" })}>{activeCat.name} <X size={14} /></button>}
              {onSale && <button className="chip chip-hot" onClick={() => setParam({ onSale: "" })}>🔥 Offers <X size={14} /></button>}
            </div>
            <label className="sort">
              Sort by
              <select value={sort} onChange={(e) => setParam({ sort: e.target.value === "featured" ? "" : e.target.value })}>
                {SORTS.map((s) => <option key={s.v} value={s.v}>{s.label}</option>)}
              </select>
            </label>
          </div>

          {query.isError ? (
            <div className="empty card">
              <h4>We couldn&apos;t load products</h4>
              <p>Please check your connection and try again.</p>
              <button className="btn btn-primary" onClick={() => query.refetch()}>Retry</button>
            </div>
          ) : query.isPending ? (
            <div className="product-grid">{Array.from({ length: 8 }, (_, i) => <ProductCardSkeleton key={i} />)}</div>
          ) : items.length === 0 ? (
            <div className="empty card">
              <div className="empty-icon"><PackageSearch size={36} /></div>
              <h4>No products found</h4>
              <p>Try a different search, or ask us directly — we may have it in the shop.</p>
              <WhatsAppButton placement="listing_empty" message={q ? `Hello, do you have "${q}"?` : undefined} label="Ask on WhatsApp" />
            </div>
          ) : (
            <>
              <div className={`product-grid ${query.isFetching && !query.isFetchingNextPage ? "is-refreshing" : ""}`}>
                {items.map((p) => <ProductCard key={p.id} p={p} />)}
                {query.isFetchingNextPage && Array.from({ length: 4 }, (_, i) => <ProductCardSkeleton key={`s${i}`} />)}
              </div>
              {query.hasNextPage && (
                <div className="load-more">
                  <p className="muted small">Showing {items.length} of {total}</p>
                  <button className="btn btn-outline" onClick={() => query.fetchNextPage()} disabled={query.isFetchingNextPage}>
                    {query.isFetchingNextPage ? "Loading…" : "Load more products"}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
