"use client";
import { ENQUIRY_STATUSES, formatINR, type EnquiryStatus } from "@mrp/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Copy, ExternalLink, Phone, StickyNote, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { WhatsAppQuick } from "@/components/WhatsAppQuick";
import { ConfirmDialog, Empty, STATUS_META, StatusBadge, useToast } from "@/components/ui";
import { api, send, SITE_URL, type EnquiryDetail } from "@/lib/api";
import { displayMobile, fmtDate, sourceLabel, timeAgo } from "@/lib/format";

export default function EnquiryDetailPage() {
  const id = Number(useParams<{ id: string }>().id);
  const qc = useQueryClient();
  const toast = useToast();
  const router = useRouter();
  const [note, setNote] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const key = ["enquiry", id];
  const q = useQuery({ queryKey: key, queryFn: () => api<EnquiryDetail>(`/admin/enquiries/${id}`) });

  const refreshLists = () => { qc.invalidateQueries({ queryKey: ["enquiries"] }); qc.invalidateQueries({ queryKey: ["dashboard"] }); };

  const setStatus = useMutation({
    mutationFn: (status: EnquiryStatus) => send(`/admin/enquiries/${id}/status`, "PUT", { status }),
    onMutate: (status) => {
      const prev = qc.getQueryData<EnquiryDetail>(key);
      qc.setQueryData<EnquiryDetail>(key, (d) => d && { ...d, status });
      return { prev };
    },
    onError: (_e, _v, ctx) => { qc.setQueryData(key, ctx?.prev); toast("Couldn't update status", "err"); },
    onSuccess: (_r, s) => { toast(`Marked as ${STATUS_META[s].label.toLowerCase()}`); refreshLists(); },
  });
  const addNote = useMutation({
    mutationFn: () => send(`/admin/enquiries/${id}/notes`, "POST", { note }),
    onSuccess: () => { setNote(""); qc.invalidateQueries({ queryKey: key }); toast("Note added"); },
    onError: (e: Error) => toast(e.message, "err"),
  });
  const del = useMutation({
    mutationFn: () => send(`/admin/enquiries/${id}`, "DELETE"),
    onSuccess: () => { refreshLists(); toast("Enquiry deleted"); router.replace("/enquiries"); },
  });

  if (q.isPending) return <div className="card panel"><div className="sk" style={{ height: 28, width: "30%" }} /><div className="sk" style={{ height: 240, marginTop: 16 }} /></div>;
  if (q.isError) return <div className="card"><Empty title="Enquiry not found" action={<Link href="/enquiries" className="btn btn-primary btn-sm">Back</Link>} /></div>;
  const e = q.data;
  const total = e.items.reduce((s, i) => s + (i.unitPricePaise ?? 0) * i.quantity, 0);

  return (
    <>
      <div className="page-head">
        <div>
          <Link href="/enquiries" className="back"><ArrowLeft size={16} /> Enquiries</Link>
          <h1>{e.customerName} <StatusBadge s={e.status} /></h1>
          <p className="muted">
            <button className="copy" onClick={() => { navigator.clipboard.writeText(e.reference); toast("Reference copied"); }}>{e.reference} <Copy size={12} /></button>
            {" · "}received {timeAgo(e.createdAt)} ({fmtDate(e.createdAt)})
          </p>
        </div>
        <div className="head-actions">
          <a className="btn btn-primary" href={`tel:+91${e.mobile}`}><Phone size={18} /> Call {displayMobile(e.mobile)}</a>
          <WhatsAppQuick mobile={e.mobile} name={e.customerName} reference={e.reference} label="WhatsApp" />
        </div>
      </div>

      <div className="form-grid">
        <div className="form-main">
          {e.kind === "savings" ? (
            <section className="card panel">
              <h3>💊 Monthly medicine savings — call-back request</h3>
              <p>Estimated monthly medicine bill: <b>{e.monthlySpendPaise != null ? formatINR(e.monthlySpendPaise) : "Not given"}</b></p>
              {e.message && <><p className="muted small" style={{ marginBottom: 4 }}>Medicines / details from customer:</p><p style={{ whiteSpace: "pre-wrap" }}>{e.message}</p></>}
              {e.prescriptionCount > 0 ? (
                <p>Prescriptions:{" "}{Array.from({ length: e.prescriptionCount }, (_, i) => (
                  <a key={i} className="btn btn-ghost btn-sm" style={{ marginRight: 6 }} href={`/api/admin/enquiries/${e.id}/prescriptions/${i}`} target="_blank" rel="noopener noreferrer">📄 View #{i + 1}</a>
                ))}</p>
              ) : <p className="muted small">No prescription uploaded — ask the customer to share it on WhatsApp.</p>}
              <p className="muted small">Quote the exact savings per medicine. Prescription medicines only against a valid prescription.</p>
            </section>
          ) : (
          <section className="card panel">
            <h3>Requested products</h3>
            <table className="table compact">
              <thead><tr><th>Product</th><th>SKU</th><th className="num">Unit price*</th><th className="num">Qty</th><th className="num">Subtotal</th></tr></thead>
              <tbody>
                {e.items.map((i) => (
                  <tr key={i.id}>
                    <td><b>{i.productName}</b>{i.currentSlug && <a className="ext" href={`${SITE_URL}/products/${i.currentSlug}`} target="_blank" rel="noopener noreferrer"><ExternalLink size={12} /></a>}</td>
                    <td><code>{i.productSku}</code></td>
                    <td className="num">{i.unitPricePaise != null ? formatINR(i.unitPricePaise) : "—"}</td>
                    <td className="num">{i.quantity}</td>
                    <td className="num"><b>{i.unitPricePaise != null ? formatINR(i.unitPricePaise * i.quantity) : "—"}</b></td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr><td colSpan={4}>Estimated total</td><td className="num"><b>{formatINR(total)}</b></td></tr></tfoot>
            </table>
            <p className="muted small">*Price at the time of enquiry. Verify current price, stock and any prescription requirement before confirming.</p>
          </section>
          )}

          {e.message && (
            <section className="card panel"><h3>Customer message</h3><p className="quote">{e.message}</p></section>
          )}

          <section className="card panel">
            <h3><StickyNote size={18} /> Internal notes</h3>
            <form className="note-form" onSubmit={(ev) => { ev.preventDefault(); if (note.trim()) addNote.mutate(); }}>
              <textarea rows={2} value={note} onChange={(ev) => setNote(ev.target.value)} placeholder="e.g. Called at 11:30, will visit shop tomorrow" maxLength={1000} />
              <button className="btn btn-primary" disabled={!note.trim() || addNote.isPending}>Add note</button>
            </form>
            {e.notes.length === 0 ? <p className="muted small">No notes yet. Only staff can see notes.</p> : (
              <ul className="timeline">
                {e.notes.map((n) => (
                  <li key={n.id}><div className="dot" /><div><p>{n.note}</p><small className="muted">{n.adminName ?? "Admin"} · {fmtDate(n.createdAt)}</small></div></li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="form-side">
          <section className="card panel">
            <h3>Status</h3>
            <div className="status-picker">
              {ENQUIRY_STATUSES.map((s) => (
                <button key={s} className={`${STATUS_META[s].cls} ${e.status === s ? "active" : ""}`} onClick={() => e.status !== s && setStatus.mutate(s)}>
                  <i />{STATUS_META[s].label}
                </button>
              ))}
            </div>
          </section>
          <section className="card panel">
            <h3>Customer</h3>
            <dl className="dl">
              <dt>Name</dt><dd>{e.customerName}</dd>
              <dt>Mobile</dt><dd><a href={`tel:+91${e.mobile}`}>{displayMobile(e.mobile)}</a></dd>
            </dl>
          </section>
          <section className="card panel">
            <h3>Marketing source</h3>
            <dl className="dl">
              <dt>Source</dt><dd><span className={`src src-${(e.utmSource ?? "direct").toLowerCase()}`}>{sourceLabel(e.utmSource)}</span></dd>
              <dt>Medium</dt><dd>{e.utmMedium ?? "—"}</dd>
              <dt>Campaign</dt><dd>{e.utmCampaign ?? "—"}</dd>
              <dt>Landing page</dt><dd className="break">{e.landingPage ?? "—"}</dd>
              <dt>Referrer</dt><dd className="break">{e.referrer ?? "—"}</dd>
            </dl>
          </section>
          <section className="card panel danger-zone">
            <button className="btn btn-danger-ghost btn-block" onClick={() => setConfirmDel(true)}><Trash2 size={16} /> Delete enquiry</button>
          </section>
        </aside>
      </div>

      <ConfirmDialog open={confirmDel} title="Delete enquiry?" busy={del.isPending}
        message={<>Enquiry <b>{e.reference}</b> from {e.customerName} will be removed. Use this for spam or when a customer asks to delete their data.</>}
        onConfirm={() => del.mutate()} onClose={() => setConfirmDel(false)} />
    </>
  );
}
