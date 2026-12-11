"use client";
import { ENQUIRY_STATUSES, formatINR } from "@mrp/shared";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Inbox, Phone, Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { WhatsAppQuick } from "@/components/WhatsAppQuick";
import { Empty, Pager, SkeletonRows, STATUS_META, StatusBadge, useDebounced } from "@/components/ui";
import { api, type EnquiryRow, type Page } from "@/lib/api";
import { displayMobile, fmtDate, sourceLabel, timeAgo } from "@/lib/format";

function Enquiries() {
  const sp = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const status = sp.get("status") ?? "";
  const source = sp.get("source") ?? "";
  const kind = sp.get("kind") ?? "";
  const from = sp.get("from") ?? "";
  const to = sp.get("to") ?? "";
  const page = Number(sp.get("page") ?? 1);
  const [term, setTerm] = useState(sp.get("q") ?? "");
  const q = useDebounced(term);

  const setParam = (patch: Record<string, string>) => {
    const n = new URLSearchParams(sp.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k)));
    if (!("page" in patch)) n.delete("page");
    router.replace(`${pathname}?${n}`, { scroll: false });
  };
  useEffect(() => { if ((sp.get("q") ?? "") !== q) setParam({ q }); }, [q]); // eslint-disable-line

  const list = useQuery({
    queryKey: ["enquiries", { q, status, source, kind, from, to, page }],
    queryFn: () => api<Page<EnquiryRow>>(`/admin/enquiries?${new URLSearchParams({ q, ...(status && { status }), source, ...(kind && { kind }), ...(from && { from }), ...(to && { to }), page: String(page) })}`),
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
  });
  const d = list.data;

  return (
    <>
      <div className="page-head">
        <div><h1>Enquiries</h1><p className="muted">Call or WhatsApp each customer, then update the status. An enquiry is not a confirmed order.</p></div>
      </div>
      <div className="card">
        <div className="table-tools">
          <div className="tabs">
            <button className={!status ? "active" : ""} onClick={() => setParam({ status: "" })}>All</button>
            {ENQUIRY_STATUSES.map((s) => <button key={s} className={status === s ? "active" : ""} onClick={() => setParam({ status: s })}>{STATUS_META[s].label}</button>)}
          </div>
          <div className="tools-right">
            <select value={source} onChange={(e) => setParam({ source: e.target.value })}>
              <option value="">All sources</option><option value="instagram">Instagram</option><option value="facebook">Facebook</option>
              <option value="whatsapp">WhatsApp</option><option value="direct">Direct</option>
            </select>
            <select value={kind} onChange={(e) => setParam({ kind: e.target.value })}>
              <option value="">All types</option><option value="products">Product enquiries</option><option value="savings">💊 Monthly savings</option>
            </select>
            <input type="date" value={from} onChange={(e) => setParam({ from: e.target.value })} title="From date" />
            <input type="date" value={to} onChange={(e) => setParam({ to: e.target.value })} title="To date" />
            <label className="search"><Search size={16} /><input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Name, mobile or ref" /></label>
          </div>
        </div>
        <div className={`table-wrap ${list.isFetching && list.isPlaceholderData ? "dim" : ""}`}>
          <table className="table">
            <thead><tr><th>Customer</th><th>Items</th><th>Source</th><th>Received</th><th>Status</th><th>Contact</th></tr></thead>
            <tbody>
              {list.isPending ? <SkeletonRows cols={6} /> : d!.items.map((e) => (
                <tr key={e.id} className={`row-link ${e.status === "new" ? "is-new" : ""}`} onClick={() => router.push(`/enquiries/${e.id}`)}>
                  <td><b>{e.customerName}</b><small className="muted block">{displayMobile(e.mobile)} · {e.reference}</small></td>
                  <td>{e.kind === "savings"
                    ? <><span className="src src-savings">💊 Monthly savings</span>{e.monthlySpendPaise != null && <small className="muted block">Bill ~{formatINR(e.monthlySpendPaise)}/mo</small>}{e.prescriptionCount > 0 && <small className="muted block">📄 {e.prescriptionCount} prescription{e.prescriptionCount > 1 ? "s" : ""}</small>}</>
                    : <>{e.itemCount} product{e.itemCount === 1 ? "" : "s"}<small className="muted block">{e.totalQuantity} units</small></>}</td>
                  <td><span className={`src src-${(e.utmSource ?? "direct").toLowerCase()}`}>{sourceLabel(e.utmSource)}</span>{e.utmCampaign && <small className="muted block">{e.utmCampaign}</small>}</td>
                  <td title={fmtDate(e.createdAt)}>{timeAgo(e.createdAt)}</td>
                  <td><StatusBadge s={e.status} /></td>
                  <td onClick={(ev) => ev.stopPropagation()} className="row-actions">
                    <a className="icon-btn" href={`tel:+91${e.mobile}`} title="Call"><Phone size={16} /></a>
                    <WhatsAppQuick mobile={e.mobile} name={e.customerName} reference={e.reference} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {d && d.items.length === 0 && <Empty icon={<Inbox size={28} />} title="No enquiries match" text="New enquiries from the website appear here automatically." />}
        </div>
        {d && <Pager page={d.page} totalPages={d.totalPages} total={d.total} onPage={(p) => setParam({ page: String(p) })} />}
      </div>
    </>
  );
}

export default function EnquiriesPage() { return <Suspense><Enquiries /></Suspense>; }
