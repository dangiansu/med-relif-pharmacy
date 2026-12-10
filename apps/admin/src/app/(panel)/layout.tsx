"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ExternalLink, FolderTree, Inbox, LayoutDashboard, LogOut, Menu, Package, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { LogoMark } from "@/components/Logo";
import { api, send, SITE_URL, type Admin } from "@/lib/api";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/enquiries", label: "Enquiries", icon: Inbox, badge: true },
  { href: "/products", label: "Products", icon: Package },
  { href: "/categories", label: "Categories", icon: FolderTree },
  { href: "/settings", label: "Shop settings", icon: Settings },
];

export default function PanelLayout({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<{ admin: Admin }>("/admin/auth/me"), retry: false });
  const stats = useQuery({ queryKey: ["dashboard"], queryFn: () => api<any>("/admin/dashboard/stats"), enabled: me.isSuccess, refetchInterval: 60_000 });
  const logout = useMutation({
    mutationFn: () => send("/admin/auth/logout", "POST"),
    onSettled: () => { qc.clear(); router.replace("/login"); },
  });

  useEffect(() => setOpen(false), [path]);
  useEffect(() => { if (me.isError) router.replace(`/login?next=${encodeURIComponent(path)}`); }, [me.isError, path, router]);

  if (!me.isSuccess) {
    return <div className="boot"><LogoMark size={44} /><div className="boot-bar" /></div>;
  }
  const admin = me.data.admin;
  const newCount = stats.data?.enquiries?.new ?? 0;

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="brand"><LogoMark /><div><b>Med Relief</b><small>Admin panel</small></div></div>
        <nav>
          {NAV.map(({ href, label, icon: Icon, badge }) => {
            const active = href === "/" ? path === "/" : path.startsWith(href);
            return (
              <Link key={href} href={href} className={active ? "active" : ""}>
                <Icon size={19} /> <span>{label}</span>
                {badge && newCount > 0 && <em className="nav-badge">{newCount}</em>}
              </Link>
            );
          })}
        </nav>
        <a className="site-link" href={SITE_URL} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} /> View customer website</a>
        <div className="me">
          <div className="avatar">{admin.name.charAt(0)}</div>
          <div className="me-info"><b>{admin.name}</b><small>{admin.email}</small></div>
          <button className="icon-btn" title="Sign out" onClick={() => logout.mutate()}><LogOut size={18} /></button>
        </div>
      </aside>
      {open && <div className="sidebar-scrim" onClick={() => setOpen(false)} />}
      <div className="main">
        <div className="mobile-bar">
          <button className="icon-btn" onClick={() => setOpen(true)} aria-label="Menu"><Menu size={22} /></button>
          <b>Med Relief Admin</b>
        </div>
        <div className="content fade-in" key={path}>{children}</div>
      </div>
    </div>
  );
}
