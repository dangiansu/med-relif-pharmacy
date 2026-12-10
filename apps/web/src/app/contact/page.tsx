import type { Metadata } from "next";
import { Clock, MapPin, Phone } from "lucide-react";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { getSettings } from "@/lib/api";

export const metadata: Metadata = { title: "Contact Us" };

export default async function Contact() {
  const s = await getSettings();
  const mapQ = encodeURIComponent(`${s.shopName}, ${s.address ?? "Bhavnagar"}`);
  return (
    <div className="container section fade-in">
      <span className="eyebrow">Contact</span>
      <h1>We&apos;re here to help</h1>
      <p className="muted lead">Message us on WhatsApp, call, or visit the shop.</p>
      <div className="contact-grid">
        <div className="card contact-card">
          {s.address && <div className="contact-row"><MapPin /><div><b>Address</b><p>{s.address}</p>
            <a className="link-arrow" href={`https://www.google.com/maps/search/?api=1&query=${mapQ}`} target="_blank" rel="noopener noreferrer">Get directions</a></div></div>}
          {s.phone && <div className="contact-row"><Phone /><div><b>Phone</b><p><a href={`tel:${s.phone.replace(/\s/g, "")}`}>{s.phone}</a></p></div></div>}
          {s.openingHours && <div className="contact-row"><Clock /><div><b>Opening hours</b><p>{s.openingHours}</p></div></div>}
          <WhatsAppButton placement="contact" label="Chat on WhatsApp" size="lg" className="btn-block" />
        </div>
        <div className="card map-card">
          <iframe title="Map" loading="lazy" src={`https://www.google.com/maps?q=${mapQ}&output=embed`} />
        </div>
      </div>
    </div>
  );
}
