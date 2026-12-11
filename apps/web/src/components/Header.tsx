"use client";
import { ClipboardList, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SearchSuggest } from "./SearchSuggest";
import { useEffect, useState } from "react";
import { useEnquiryList } from "@/lib/enquiry-store";
import { Logo } from "./Logo";
import { useSettings, useUi } from "./Providers";
import { WhatsAppButton } from "./WhatsAppButton";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Products" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact Us" },
];

export function Header() {
  const s = useSettings();
  const { openDrawer } = useUi();
  const list = useEnquiryList();
  const count = list.reduce((n, l) => n + l.quantity, 0);
  const path = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [bump, setBump] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setMenu(false), [path]);
  useEffect(() => {
    if (!count) return;
    setBump(true);
    const t = setTimeout(() => setBump(false), 400);
    return () => clearTimeout(t);
  }, [count]);

  const news = [
    s.savingsEnabled ? `💊 Save ${s.savingsMinPct}–${s.savingsMaxPct}% on your monthly medicines` : null,
    "💬 Ask availability on WhatsApp — no sign-up needed",
    s.openingHours ? `🕘 Open ${s.openingHours}` : null,
    "🧴 Skincare • 💄 Cosmetics • 🩺 Health devices • 🌿 Ayurvedic",
    s.address ? `📍 Visit us at ${s.address}` : null,
    "✅ Pick products, send enquiry, we call you back",
  ].filter(Boolean) as string[];

  return (
    <>
      <div className="topbar">
        <div className="container topbar-inner">
          <div className="ticker" aria-label="Announcements">
            <div className="ticker-track">
              {[...news, ...news].map((n, i) => <span key={i}>{n}</span>)}
            </div>
          </div>
          {s.phone && <a className="topbar-phone hide-sm" href={`tel:${s.phone.replace(/\s/g, "")}`}>📞 {s.phone}</a>}
        </div>
      </div>
      <header className={`header ${scrolled ? "is-scrolled" : ""}`}>
        <div className="container header-inner">
          <Link href="/" aria-label="Home"><Logo name={s.shopName} logoUrl={s.logoUrl} /></Link>

          <nav className={`nav ${menu ? "open" : ""}`}>
            {(s.savingsEnabled ? [...NAV.slice(0, 2), { href: "/monthly-savings", label: "💊 Monthly Savings" }, ...NAV.slice(2)] : NAV).map((n) => (
              <Link key={n.href} href={n.href} className={(n.href === "/" ? path === "/" : path.startsWith(n.href)) ? "active" : ""}>
                {n.label}
              </Link>
            ))}
          </nav>

          <div className="header-search"><SearchSuggest /></div>

          <div className="header-actions">
            <button className={`icon-btn enquiry-btn ${bump ? "bump" : ""}`} onClick={openDrawer} aria-label={`Enquiry list, ${count} items`}>
              <ClipboardList size={22} />
              <span className="hide-sm">Enquiry list</span>
              {count > 0 && <span className="badge">{count}</span>}
            </button>
            <WhatsAppButton placement="header" label="WhatsApp" size="sm" className="hide-sm" />
            <button className="icon-btn menu-btn" onClick={() => setMenu((m) => !m)} aria-label="Menu">
              {menu ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
