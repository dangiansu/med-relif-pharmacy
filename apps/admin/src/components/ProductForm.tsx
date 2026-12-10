"use client";
import { formatINR, productInputSchema, slugify, type ProductInput } from "@mrp/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, ImagePlus, Save, ShieldAlert, Trash2, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { api, ApiError, send, SITE_URL, type AdminCategory, type AdminProduct } from "@/lib/api";
import { ConfirmDialog, Toggle, useToast } from "./ui";

type Form = {
  name: string; slug: string; sku: string; categoryId: string; shortDescription: string; description: string;
  mrp: string; selling: string; showPrice: boolean; stockQuantity: string; lowStockThreshold: string;
  status: "active" | "inactive"; isVisible: boolean; isFeatured: boolean; requiresPrescription: boolean;
};

const toForm = (p?: AdminProduct): Form => ({
  name: p?.name ?? "", slug: p?.slug ?? "", sku: p?.sku ?? "", categoryId: p ? String(p.categoryId) : "",
  shortDescription: p?.shortDescription ?? "", description: p?.description ?? "",
  mrp: p ? String(p.mrpPaise / 100) : "", selling: p?.sellingPricePaise != null ? String(p.sellingPricePaise / 100) : "",
  showPrice: p?.showPrice ?? true, stockQuantity: p ? String(p.stockQuantity) : "0", lowStockThreshold: p ? String(p.lowStockThreshold) : "5",
  status: p?.status ?? "active", isVisible: p?.isVisible ?? false, isFeatured: p?.isFeatured ?? false, requiresPrescription: p?.requiresPrescription ?? false,
});

const rupeesToPaise = (s: string) => (s.trim() === "" ? null : Math.round(Number(s) * 100));

export function ProductForm({ product }: { product?: AdminProduct }) {
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToast();
  const [f, setF] = useState<Form>(() => toForm(product));
  const [slugTouched, setSlugTouched] = useState(!!product);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [image, setImage] = useState<string | null>(product?.imageUrl ?? null);
  const [confirmDel, setConfirmDel] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const cats = useQuery({ queryKey: ["categories"], queryFn: () => api<AdminCategory[]>("/admin/categories") });

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setF((prev) => {
      const next = { ...prev, [k]: v };
      if (k === "name" && !slugTouched) next.slug = slugify(String(v));
      if (k === "requiresPrescription" && v) next.isVisible = false;
      return next;
    });
    setErrors((e) => ({ ...e, [k]: "" }));
  };

  const invalidate = () => { qc.invalidateQueries({ queryKey: ["products"] }); qc.invalidateQueries({ queryKey: ["dashboard"] }); };

  const save = useMutation({
    mutationFn: (body: ProductInput) => product ? send(`/admin/products/${product.id}`, "PUT", body) : send<{ id: number }>("/admin/products", "POST", body),
    onSuccess: (res: any) => {
      invalidate();
      if (product) { qc.invalidateQueries({ queryKey: ["product", product.id] }); toast("Product saved"); }
      else { toast("Product created — you can now add an image"); router.replace(`/products/${res.id}`); }
    },
    onError: (e: Error) => {
      if (e instanceof ApiError && e.details) setErrors(Object.fromEntries(Object.entries(e.details).map(([k, v]) => [k, v[0]])));
      toast(e.message, "err");
    },
  });

  const upload = useMutation({
    mutationFn: (file: File) => { const fd = new FormData(); fd.append("file", file); return send<{ imageUrl: string }>(`/admin/products/${product!.id}/image`, "POST", fd); },
    onSuccess: (r) => { setImage(r.imageUrl); invalidate(); toast("Image updated"); },
    onError: (e: Error) => toast(e.message, "err"),
  });
  const removeImg = useMutation({
    mutationFn: () => send(`/admin/products/${product!.id}/image`, "DELETE"),
    onSuccess: () => { setImage(null); invalidate(); toast("Image removed"); },
  });
  const del = useMutation({
    mutationFn: () => send(`/admin/products/${product!.id}`, "DELETE"),
    onSuccess: () => { invalidate(); toast("Product deleted"); router.replace("/products"); },
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const body = {
      name: f.name, slug: f.slug, sku: f.sku, categoryId: Number(f.categoryId), shortDescription: f.shortDescription || null,
      description: f.description || null, mrpPaise: rupeesToPaise(f.mrp) ?? NaN, sellingPricePaise: rupeesToPaise(f.selling),
      showPrice: f.showPrice, stockQuantity: Number(f.stockQuantity), lowStockThreshold: Number(f.lowStockThreshold),
      status: f.status, isVisible: f.isVisible, isFeatured: f.isFeatured, requiresPrescription: f.requiresPrescription,
    };
    const r = productInputSchema.safeParse(body);
    if (!r.success) {
      const fe = r.error.flatten().fieldErrors;
      const map: Record<string, string> = {};
      Object.entries(fe).forEach(([k, v]) => (map[k === "mrpPaise" ? "mrp" : k === "sellingPricePaise" ? "selling" : k] = v?.[0] ?? "Invalid"));
      if (map.categoryId) map.categoryId = "Choose a category";
      if (map.mrp) map.mrp = "Enter the MRP";
      setErrors(map);
      toast("Please fix the highlighted fields", "err");
      return;
    }
    if (r.data.sellingPricePaise != null && r.data.sellingPricePaise > r.data.mrpPaise) {
      setErrors({ selling: "Selling price can't exceed MRP" });
      return;
    }
    save.mutate(r.data);
  };

  const mrp = rupeesToPaise(f.mrp), sell = rupeesToPaise(f.selling);
  const discount = mrp && sell != null && sell < mrp ? Math.round((1 - sell / mrp) * 100) : 0;
  const E = ({ k }: { k: string }) => (errors[k] ? <span className="err">{errors[k]}</span> : null);

  return (
    <form onSubmit={onSubmit}>
      <div className="page-head sticky-head">
        <div>
          <Link href="/products" className="back"><ArrowLeft size={16} /> Products</Link>
          <h1>{product ? f.name || "Edit product" : "New product"}</h1>
        </div>
        <div className="head-actions">
          {product && f.isVisible && f.status === "active" && !f.requiresPrescription && (
            <a href={`${SITE_URL}/products/${product.slug}`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost"><ExternalLink size={16} /> View on site</a>
          )}
          <button className="btn btn-primary" disabled={save.isPending}><Save size={18} /> {save.isPending ? "Saving…" : product ? "Save changes" : "Create product"}</button>
        </div>
      </div>

      <div className="form-grid">
        <div className="form-main">
          <section className="card panel">
            <h3>Basic information</h3>
            <label className="field"><span>Product name *</span><input value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. SPF 50 Sunscreen Gel 50g" /><E k="name" /></label>
            <div className="row-2">
              <label className="field"><span>URL slug *</span>
                <div className="input-affix"><em>/products/</em><input value={f.slug} onChange={(e) => { setSlugTouched(true); set("slug", slugify(e.target.value)); }} /></div><E k="slug" />
              </label>
              <label className="field"><span>SKU *</span><input value={f.sku} onChange={(e) => set("sku", e.target.value.toUpperCase())} placeholder="MRP-018" /><E k="sku" /></label>
            </div>
            <label className="field"><span>Category *</span>
              <select value={f.categoryId} onChange={(e) => set("categoryId", e.target.value)}>
                <option value="">Select a category</option>
                {cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}{c.isActive ? "" : " (disabled)"}</option>)}
              </select><E k="categoryId" />
            </label>
            <label className="field"><span>Short description</span><input value={f.shortDescription} onChange={(e) => set("shortDescription", e.target.value)} maxLength={300} placeholder="One line shown on product cards" /></label>
            <label className="field"><span>Full description</span><textarea rows={6} value={f.description} onChange={(e) => set("description", e.target.value)} placeholder="Details, pack size, usage. Avoid unverified medical claims." /></label>
          </section>

          <section className="card panel">
            <h3>Pricing</h3>
            <div className="row-3">
              <label className="field"><span>MRP (₹) *</span><input inputMode="decimal" value={f.mrp} onChange={(e) => set("mrp", e.target.value.replace(/[^\d.]/g, ""))} placeholder="499" /><E k="mrp" /></label>
              <label className="field"><span>Selling price (₹)</span><input inputMode="decimal" value={f.selling} onChange={(e) => set("selling", e.target.value.replace(/[^\d.]/g, ""))} placeholder="Leave blank if same as MRP" /><E k="selling" /></label>
              <div className="field"><span>Customer sees</span>
                <div className="price-preview">{mrp ? <><b>{formatINR(sell ?? mrp)}</b>{discount > 0 && <em>{discount}% off</em>}</> : <span className="muted">—</span>}</div>
              </div>
            </div>
            <Toggle checked={f.showPrice} onChange={(v) => set("showPrice", v)} label="Show price on website (otherwise “Price on enquiry”)" />
          </section>

          <section className="card panel">
            <h3>Stock</h3>
            <div className="row-3">
              <label className="field"><span>Stock quantity *</span><input type="number" min={0} value={f.stockQuantity} onChange={(e) => set("stockQuantity", e.target.value)} /><E k="stockQuantity" /></label>
              <label className="field"><span>Low-stock alert at</span><input type="number" min={0} value={f.lowStockThreshold} onChange={(e) => set("lowStockThreshold", e.target.value)} /></label>
              <div className="field"><span>Shown to customers as</span><div className="price-preview">
                {Number(f.stockQuantity) <= 0 ? <em className="red">Out of stock</em> : Number(f.stockQuantity) <= Number(f.lowStockThreshold) ? <em className="amber">Few left</em> : <em>In stock</em>}
              </div></div>
            </div>
          </section>
        </div>

        <aside className="form-side">
          <section className="card panel">
            <h3>Image</h3>
            {product ? (
              <>
                <div className={`img-drop ${upload.isPending ? "busy" : ""}`} onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const file = e.dataTransfer.files[0]; if (file) upload.mutate(file); }}>
                  {image ? <img src={image} alt="" /> : <div className="img-empty"><ImagePlus size={30} /><b>Click or drop an image</b><small>JPG, PNG, WebP · max 5 MB</small></div>}
                  {upload.isPending && <div className="img-busy"><span className="spinner dark" /> Optimising…</div>}
                </div>
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(e) => { const file = e.target.files?.[0]; if (file) upload.mutate(file); e.target.value = ""; }} />
                <div className="img-actions">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => fileRef.current?.click()}><Upload size={15} /> {image ? "Replace" : "Upload"}</button>
                  {image && <button type="button" className="btn btn-ghost btn-sm danger" onClick={() => removeImg.mutate()}><Trash2 size={15} /> Remove</button>}
                </div>
              </>
            ) : <p className="muted small">Save the product first, then upload its image.</p>}
          </section>

          <section className="card panel">
            <h3>Visibility</h3>
            <label className="field"><span>Status</span>
              <select value={f.status} onChange={(e) => set("status", e.target.value as Form["status"])}>
                <option value="active">Active</option><option value="inactive">Inactive</option>
              </select>
            </label>
            <div className="toggles">
              <Toggle checked={f.isVisible} disabled={f.requiresPrescription} onChange={(v) => set("isVisible", v)} label="Show on website" />
              <Toggle checked={f.isFeatured} onChange={(v) => set("isFeatured", v)} label="Feature on homepage" />
              <Toggle checked={f.requiresPrescription} onChange={(v) => set("requiresPrescription", v)} label="Prescription-only (Rx / Schedule H, H1, X)" />
            </div>
            {f.requiresPrescription && (
              <div className="note warn"><ShieldAlert size={16} /> Prescription-only products are never shown or promoted on the public website.</div>
            )}
          </section>

          {product && (
            <section className="card panel danger-zone">
              <h3>Danger zone</h3>
              <button type="button" className="btn btn-danger-ghost btn-block" onClick={() => setConfirmDel(true)}><Trash2 size={16} /> Delete product</button>
            </section>
          )}
        </aside>
      </div>

      <ConfirmDialog open={confirmDel} title="Delete product?" busy={del.isPending}
        message={<>“<b>{product?.name}</b>” will be removed. Past enquiries keep their snapshot.</>}
        onConfirm={() => del.mutate()} onClose={() => setConfirmDel(false)} />
    </form>
  );
}
