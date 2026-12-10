"use client";
import { AVAILABILITY_LABEL, formatINR } from "@mrp/shared";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, Package, Pencil, Plus, Search, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ConfirmDialog, Empty, Pager, SkeletonRows, Toggle, useDebounced, useToast } from "@/components/ui";
import { api, send, type AdminCategory, type AdminProduct, type Page } from "@/lib/api";

const FILTERS = [
  { v: "", label: "All" }, { v: "active", label: "Active" }, { v: "inactive", label: "Inactive" }, { v: "hidden", label: "Hidden" },
  { v: "low_stock", label: "Low stock" }, { v: "out_of_stock", label: "Out of stock" },
];

function Products() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const qc = useQueryClient();
  const toast = useToast();
  const status = sp.get("status") ?? "";
  const categoryId = sp.get("categoryId") ?? "";
  const page = Number(sp.get("page") ?? 1);
  const [term, setTerm] = useState(sp.get("q") ?? "");
  const q = useDebounced(term);
  const [toDelete, setToDelete] = useState<AdminProduct | null>(null);

  const setParam = (patch: Record<string, string>) => {
    const n = new URLSearchParams(sp.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k)));
    if (!("page" in patch)) n.delete("page");
    router.replace(`${pathname}?${n}`, { scroll: false });
  };
  useEffect(() => { if ((sp.get("q") ?? "") !== q) setParam({ q }); }, [q]); // eslint-disable-line

  const cats = useQuery({ queryKey: ["categories"], queryFn: () => api<AdminCategory[]>("/admin/categories") });
  const list = useQuery({
    queryKey: ["products", { q, status, categoryId, page }],
    queryFn: () => api<Page<AdminProduct>>(`/admin/products?${new URLSearchParams({ q, status, categoryId, page: String(page) })}`),
    placeholderData: keepPreviousData,
  });

  const patch = useMutation({
    mutationFn: ({ id, ...body }: { id: number; isVisible?: boolean; isFeatured?: boolean }) => send(`/admin/products/${id}`, "PATCH", body),
    onMutate: async ({ id, ...body }) => { // optimistic toggle — feels instant
      const key = ["products", { q, status, categoryId, page }];
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<Page<AdminProduct>>(key);
      qc.setQueryData<Page<AdminProduct>>(key, (d) => d && { ...d, items: d.items.map((p) => (p.id === id ? { ...p, ...body } : p)) });
      return { prev, key };
    },
    onError: (_e, _v, ctx) => { ctx && qc.setQueryData(ctx.key, ctx.prev); toast("Couldn't update product", "err"); },
    onSettled: () => { qc.invalidateQueries({ queryKey: ["products"] }); qc.invalidateQueries({ queryKey: ["dashboard"] }); },
  });

  const del = useMutation({
    mutationFn: (id: number) => send(`/admin/products/${id}`, "DELETE"),
    onSuccess: () => { toast("Product deleted"); setToDelete(null); qc.invalidateQueries({ queryKey: ["products"] }); qc.invalidateQueries({ queryKey: ["dashboard"] }); },
    onError: (e: Error) => toast(e.message, "err"),
  });

  const d = list.data;
  return (
    <>
      <div className="page-head">
        <div><h1>Products</h1><p className="muted">{d ? `${d.total} product${d.total === 1 ? "" : "s"}` : "Loading…"}</p></div>
        <Link href="/products/new" className="btn btn-primary"><Plus size={18} /> Add product</Link>
      </div>

      <div className="card">
        <div className="table-tools">
          <div className="tabs">
            {FILTERS.map((f) => <button key={f.v} className={status === f.v ? "active" : ""} onClick={() => setParam({ status: f.v })}>{f.label}</button>)}
          </div>
          <div className="tools-right">
            <select value={categoryId} onChange={(e) => setParam({ categoryId: e.target.value })}>
              <option value="">All categories</option>
              {cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <label className="search"><Search size={16} /><input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search name or SKU" /></label>
          </div>
        </div>

        <div className={`table-wrap ${list.isFetching && list.isPlaceholderData ? "dim" : ""}`}>
          <table className="table">
            <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>On website</th><th>Featured</th><th /></tr></thead>
            <tbody>
              {list.isPending ? <SkeletonRows cols={7} /> : d!.items.map((p) => (
                <tr key={p.id} className="row-link" onClick={() => router.push(`/products/${p.id}`)}>
                  <td>
                    <div className="prod-cell">
                      <div className="thumb">{p.imageUrl ? <img src={p.imageUrl} alt="" /> : <Package size={18} />}</div>
                      <div><b>{p.name}</b><small className="muted">{p.sku}{p.requiresPrescription && <span className="tag tag-rx">Rx · never public</span>}{p.status === "inactive" && <span className="tag">Inactive</span>}</small></div>
                    </div>
                  </td>
                  <td>{p.categoryName}</td>
                  <td>
                    <b>{formatINR(p.sellingPricePaise ?? p.mrpPaise)}</b>
                    {p.sellingPricePaise != null && <small className="muted strike">{formatINR(p.mrpPaise)}</small>}
                  </td>
                  <td><span className={`avail av-${p.availability}`}>{p.stockQuantity} · {AVAILABILITY_LABEL[p.availability]}</span></td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <Toggle checked={p.isVisible} disabled={p.requiresPrescription} onChange={(v) => patch.mutate({ id: p.id, isVisible: v })} />
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <button className={`star ${p.isFeatured ? "on" : ""}`} onClick={() => patch.mutate({ id: p.id, isFeatured: !p.isFeatured })} aria-label="Toggle featured"><Star size={18} /></button>
                  </td>
                  <td onClick={(e) => e.stopPropagation()} className="row-actions">
                    <Link href={`/products/${p.id}`} className="icon-btn" title="Edit"><Pencil size={16} /></Link>
                    <button className="icon-btn danger" title="Delete" onClick={() => setToDelete(p)}><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {d && d.items.length === 0 && (
            <Empty title="No products found" text={q || status ? "Try clearing the filters." : "Add your first product to get started."}
              action={<Link href="/products/new" className="btn btn-primary btn-sm"><Plus size={16} /> Add product</Link>} />
          )}
        </div>
        {d && <Pager page={d.page} totalPages={d.totalPages} total={d.total} onPage={(p) => setParam({ page: String(p) })} />}
      </div>

      <p className="muted small legend"><Eye size={14} /> Visible products appear on the website. <EyeOff size={14} /> New products are hidden until you publish them. Prescription (Rx) products are never shown publicly.</p>

      <ConfirmDialog open={!!toDelete} title="Delete product?" busy={del.isPending}
        message={<>“<b>{toDelete?.name}</b>” will be removed from the website and admin. Past enquiries keep their snapshot of it.</>}
        onConfirm={() => toDelete && del.mutate(toDelete.id)} onClose={() => setToDelete(null)} />
    </>
  );
}

export default function ProductsPage() { return <Suspense><Products /></Suspense>; }
