"use client";
import { ENQUIRY_STATUSES, type EnquiryStatus } from "@mrp/shared";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, ArrowRight, CheckCircle2, ExternalLink, FolderTree, Inbox, Package, PackageX, PhoneCall, Plus, XCircle } from "lucide-react";
import Link from "next/link";
import { Empty, STATUS_META, StatusBadge } from "@/components/ui";
import { api, SITE_URL, type AdminProduct } from "@/lib/api";
import { displayMobile, sourceLabel, timeAgo } from "@/lib/format";

interface Stats {
  products: { total: number; active: number; outOfStock: number; lowStock: number; hidden: number };
  enquiries: Record<EnquiryStatus | "total" | "last7Days", number>;
  sources: { source: string; enquiries: number }[];
  whatsappClicks: { source: string; clicks: number }[];
  daily: { day: string; enquiries: number }[];
  recentEnquiries: { id: number; reference: string; customerName: string; mobile: string; status: EnquiryStatus; utmSource: string | null; createdAt: string; itemCount: number }[];
  recentProducts: AdminProduct[];
  lowStockProducts: AdminProduct[];
}

function Stat({ label, value, icon, tone, href }: { label: string; value: number | undefined; icon: React.ReactNode; tone: string; href?: string }) {
  const body = (
    <>
      <div className={`stat-icon ${tone}`}>{icon}</div>
      <div><span>{label}</span><b>{value ?? <i className="sk sk-num" />}</b></div>
    </>
  );
  return href ? <Link href={href} className="stat card hoverable">{body}</Link> : <div className="stat card">{body}</div>;
}

export default function Dashboard() {
  const { data: s } = useQuery({ queryKey: ["dashboard"], queryFn: () => api<Stats>("/admin/dashboard/stats"), refetchInterval: 60_000 });
  const maxDaily = Math.max(1, ...(s?.daily.map((d) => d.enquiries) ?? [1]));
  const totalSrc = s?.sources.reduce((n, x) => n + x.enquiries, 0) ?? 0;
  const hour = new Date().getHours();

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Good {hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening"} 👋</h1>
          <p className="muted">{s ? `${s.enquiries.new} new enquir${s.enquiries.new === 1 ? "y" : "ies"} waiting for a call-back.` : "Loading your overview…"}</p>
        </div>
        <div className="head-actions">
          <Link href="/products/new" className="btn btn-primary"><Plus size={18} /> Add product</Link>
        </div>
      </div>

      <div className="stats">
        <Stat label="New enquiries" value={s?.enquiries.new} icon={<Inbox size={20} />} tone="t-blue" href="/enquiries?status=new" />
        <Stat label="Contacted" value={s?.enquiries.contacted} icon={<PhoneCall size={20} />} tone="t-amber" href="/enquiries?status=contacted" />
        <Stat label="Confirmed" value={s?.enquiries.confirmed} icon={<CheckCircle2 size={20} />} tone="t-green" href="/enquiries?status=confirmed" />
        <Stat label="Cancelled" value={s?.enquiries.cancelled} icon={<XCircle size={20} />} tone="t-grey" href="/enquiries?status=cancelled" />
        <Stat label="Total products" value={s?.products.total} icon={<Package size={20} />} tone="t-cyan" href="/products" />
        <Stat label="Live on website" value={s?.products.active} icon={<ExternalLink size={20} />} tone="t-green" href="/products?status=active" />
        <Stat label="Low stock" value={s?.products.lowStock} icon={<AlertTriangle size={20} />} tone="t-amber" href="/products?status=low_stock" />
        <Stat label="Out of stock" value={s?.products.outOfStock} icon={<PackageX size={20} />} tone="t-red" href="/products?status=out_of_stock" />
      </div>

      <div className="grid-2-1">
        <section className="card panel">
          <div className="panel-head"><h3>Recent enquiries</h3><Link href="/enquiries" className="link">View all <ArrowRight size={14} /></Link></div>
          {s && s.recentEnquiries.length === 0 ? (
            <Empty title="No enquiries yet" text="Share product links on Instagram and Facebook to start receiving enquiries." />
          ) : (
            <ul className="feed">
              {(s?.recentEnquiries ?? []).map((e) => (
                <li key={e.id}>
                  <Link href={`/enquiries/${e.id}`}>
                    <div className="avatar sm">{e.customerName.charAt(0)}</div>
                    <div className="feed-main"><b>{e.customerName}</b><small>{displayMobile(e.mobile)} · {e.itemCount} item{e.itemCount === 1 ? "" : "s"} · {sourceLabel(e.utmSource)}</small></div>
                    <StatusBadge s={e.status} />
                    <small className="muted feed-time">{timeAgo(e.createdAt)}</small>
                  </Link>
                </li>
              ))}
              {!s && Array.from({ length: 4 }, (_, i) => <li key={i} className="feed-sk"><div className="sk" /></li>)}
            </ul>
          )}
        </section>

        <section className="card panel">
          <div className="panel-head"><h3>Enquiry status</h3></div>
          <div className="status-bars">
            {ENQUIRY_STATUSES.map((st) => {
              const n = s?.enquiries[st] ?? 0;
              const pct = s?.enquiries.total ? (n / s.enquiries.total) * 100 : 0;
              return (
                <div key={st} className="sbar">
                  <div className="sbar-label"><span>{STATUS_META[st].label}</span><b>{n}</b></div>
                  <div className="sbar-track"><div className={`sbar-fill ${STATUS_META[st].cls}`} style={{ width: `${pct}%` }} /></div>
                </div>
              );
            })}
          </div>
          <div className="panel-head mt"><h3>Last 14 days</h3><small className="muted">{s?.enquiries.last7Days ?? 0} this week</small></div>
          <div className="spark">
            {(s?.daily ?? []).map((d) => (
              <div key={d.day} className="spark-col" title={`${d.day}: ${d.enquiries}`}>
                <div className="spark-bar" style={{ height: `${(d.enquiries / maxDaily) * 100}%` }} />
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="grid-3">
        <section className="card panel">
          <div className="panel-head"><h3>Where enquiries come from</h3><small className="muted">30 days</small></div>
          {s && s.sources.length === 0 ? <p className="muted small">No data yet.</p> : (
            <div className="status-bars">
              {(s?.sources ?? []).map((x) => (
                <div key={x.source} className="sbar">
                  <div className="sbar-label"><span>{sourceLabel(x.source)}</span><b>{x.enquiries}</b></div>
                  <div className="sbar-track"><div className="sbar-fill src" style={{ width: `${(x.enquiries / Math.max(1, totalSrc)) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          )}
          {s && s.whatsappClicks.length > 0 && (
            <p className="muted small mt">WhatsApp button clicks: {s.whatsappClicks.map((w) => `${sourceLabel(w.source)} ${w.clicks}`).join(" · ")}</p>
          )}
        </section>

        <section className="card panel">
          <div className="panel-head"><h3>Low stock</h3><Link href="/products?status=low_stock" className="link">Manage <ArrowRight size={14} /></Link></div>
          {s && s.lowStockProducts.length === 0 ? <p className="muted small">All products are well stocked. 🎉</p> : (
            <ul className="mini-list">
              {(s?.lowStockProducts ?? []).map((p) => (
                <li key={p.id}><Link href={`/products/${p.id}`}><span>{p.name}</span><em className={p.stockQuantity === 0 ? "red" : "amber"}>{p.stockQuantity === 0 ? "Out" : `${p.stockQuantity} left`}</em></Link></li>
              ))}
            </ul>
          )}
        </section>

        <section className="card panel">
          <div className="panel-head"><h3>Quick actions</h3></div>
          <div className="quick">
            <Link href="/products/new"><Plus size={18} /> Add product</Link>
            <Link href="/enquiries"><Inbox size={18} /> View enquiries</Link>
            <Link href="/categories"><FolderTree size={18} /> Manage categories</Link>
            <a href={SITE_URL} target="_blank" rel="noopener noreferrer"><ExternalLink size={18} /> View website</a>
          </div>
          <div className="panel-head mt"><h3>Recently added</h3></div>
          <ul className="mini-list">
            {(s?.recentProducts ?? []).map((p) => (
              <li key={p.id}><Link href={`/products/${p.id}`}><span>{p.name}</span><small className="muted">{timeAgo(p.createdAt)}</small></Link></li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
