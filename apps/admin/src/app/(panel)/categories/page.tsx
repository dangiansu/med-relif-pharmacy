"use client";
import { categoryInputSchema, slugify } from "@mrp/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FolderTree, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog, Empty, Modal, SkeletonRows, Toggle, useToast } from "@/components/ui";
import { api, send, type AdminCategory } from "@/lib/api";

type Draft = { id?: number; name: string; slug: string; description: string; sortOrder: string; isActive: boolean };
const blank: Draft = { name: "", slug: "", description: "", sortOrder: "0", isActive: true };

export default function Categories() {
  const qc = useQueryClient();
  const toast = useToast();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [err, setErr] = useState("");
  const [toDelete, setToDelete] = useState<AdminCategory | null>(null);
  const list = useQuery({ queryKey: ["categories"], queryFn: () => api<AdminCategory[]>("/admin/categories") });
  const refresh = () => qc.invalidateQueries({ queryKey: ["categories"] });

  const save = useMutation({
    mutationFn: (d: Draft) => {
      const body = categoryInputSchema.parse({ name: d.name, slug: d.slug, description: d.description || null, sortOrder: Number(d.sortOrder) || 0, isActive: d.isActive });
      return d.id ? send(`/admin/categories/${d.id}`, "PUT", body) : send("/admin/categories", "POST", body);
    },
    onSuccess: () => { toast(draft?.id ? "Category updated" : "Category added"); setDraft(null); refresh(); },
    onError: (e: any) => setErr(e?.issues?.[0]?.message ? `${e.issues[0].path[0]}: ${e.issues[0].message}` : e.message),
  });
  const toggle = useMutation({
    mutationFn: (c: AdminCategory) => send(`/admin/categories/${c.id}`, "PUT", { name: c.name, slug: c.slug, description: c.description, sortOrder: c.sortOrder, isActive: !c.isActive }),
    onSuccess: refresh,
  });
  const del = useMutation({
    mutationFn: (id: number) => send(`/admin/categories/${id}`, "DELETE"),
    onSuccess: () => { toast("Category deleted"); setToDelete(null); refresh(); },
    onError: (e: Error) => { toast(e.message, "err"); setToDelete(null); },
  });

  const open = (c?: AdminCategory) => {
    setErr(""); setSlugTouched(!!c);
    setDraft(c ? { id: c.id, name: c.name, slug: c.slug, description: c.description ?? "", sortOrder: String(c.sortOrder), isActive: c.isActive } : { ...blank, sortOrder: String((list.data?.length ?? 0) + 1) });
  };

  return (
    <>
      <div className="page-head">
        <div><h1>Categories</h1><p className="muted">Organise products. Disabled categories (and their products) are hidden from the website.</p></div>
        <button className="btn btn-primary" onClick={() => open()}><Plus size={18} /> Add category</button>
      </div>
      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Name</th><th>URL slug</th><th>Products</th><th>Order</th><th>Enabled</th><th /></tr></thead>
            <tbody>
              {list.isPending ? <SkeletonRows cols={6} rows={5} /> : list.data!.map((c) => (
                <tr key={c.id}>
                  <td><b>{c.name}</b>{c.description && <small className="muted block">{c.description}</small>}</td>
                  <td><code>{c.slug}</code></td>
                  <td>{c.productCount}</td>
                  <td>{c.sortOrder}</td>
                  <td><Toggle checked={c.isActive} onChange={() => toggle.mutate(c)} /></td>
                  <td className="row-actions">
                    <button className="icon-btn" onClick={() => open(c)} title="Edit"><Pencil size={16} /></button>
                    <button className="icon-btn danger" onClick={() => setToDelete(c)} title="Delete"><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {list.data?.length === 0 && <Empty icon={<FolderTree size={28} />} title="No categories yet" action={<button className="btn btn-primary btn-sm" onClick={() => open()}>Add category</button>} />}
        </div>
      </div>

      <Modal open={!!draft} onClose={() => setDraft(null)} title={draft?.id ? "Edit category" : "New category"}>
        {draft && (
          <form className="modal-body" onSubmit={(e) => { e.preventDefault(); setErr(""); save.mutate(draft); }}>
            <label className="field"><span>Name *</span>
              <input autoFocus value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value, slug: slugTouched ? draft.slug : slugify(e.target.value) })} />
            </label>
            <label className="field"><span>URL slug *</span>
              <input value={draft.slug} onChange={(e) => { setSlugTouched(true); setDraft({ ...draft, slug: slugify(e.target.value) }); }} />
            </label>
            <label className="field"><span>Description</span><input value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></label>
            <div className="row-2">
              <label className="field"><span>Display order</span><input type="number" value={draft.sortOrder} onChange={(e) => setDraft({ ...draft, sortOrder: e.target.value })} /></label>
              <div className="field"><span>Enabled</span><Toggle checked={draft.isActive} onChange={(v) => setDraft({ ...draft, isActive: v })} /></div>
            </div>
            {err && <div className="alert">{err}</div>}
            <div className="modal-foot">
              <button type="button" className="btn btn-ghost" onClick={() => setDraft(null)}>Cancel</button>
              <button className="btn btn-primary" disabled={save.isPending}>{save.isPending ? "Saving…" : "Save"}</button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog open={!!toDelete} title="Delete category?" busy={del.isPending}
        message={toDelete?.productCount ? <>“<b>{toDelete.name}</b>” has {toDelete.productCount} product(s). Move them to another category first, or just disable it.</> : <>“<b>{toDelete?.name}</b>” will be deleted.</>}
        onConfirm={() => toDelete && del.mutate(toDelete.id)} onClose={() => setToDelete(null)} />
    </>
  );
}
