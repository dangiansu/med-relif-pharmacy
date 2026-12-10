"use client";
import { Clock, Facebook, Instagram, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { Logo } from "./Logo";
import { useSettings } from "./Providers";
import { WhatsAppButton } from "./WhatsAppButton";

export function Footer() {
  const s = useSettings();
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div>
          <Logo name={s.shopName} logoUrl={s.logoUrl} />
          <p className="footer-about">{s.tagline ?? "Your trusted neighbourhood pharmacy."}</p>
          <WhatsAppButton placement="footer" label="Message us on WhatsApp" size="sm" />
        </div>
        <div>
          <h4>Shop</h4>
          <Link href="/products">All products</Link>
          <Link href="/enquiry">My enquiry list</Link>
          <Link href="/about">About us</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/privacy">Privacy policy</Link>
        </div>
        <div>
          <h4>Visit us</h4>
          {s.address && <p><MapPin size={16} /> {s.address}</p>}
          {s.phone && <p><Phone size={16} /> <a href={`tel:${s.phone.replace(/\s/g, "")}`}>{s.phone}</a></p>}
          {s.openingHours && <p><Clock size={16} /> {s.openingHours}</p>}
        </div>
        <div>
          <h4>Follow us</h4>
          <div className="socials">
            {s.instagramUrl && <a href={s.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram"><Instagram size={20} /></a>}
            {s.facebookUrl && <a href={s.facebookUrl} target="_blank" rel="noopener noreferrer" aria-label="Facebook"><Facebook size={20} /></a>}
          </div>
          <p className="footer-note">
            Enquiries are not orders. Prescription medicines are supplied only against a valid prescription, at the shop.
          </p>
        </div>
      </div>
      <div className="footer-bottom">
        <div className="container">© {new Date().getFullYear()} {s.shopName}. All rights reserved.</div>
      </div>
    </footer>
  );
}
