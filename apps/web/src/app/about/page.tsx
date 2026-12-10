import type { Metadata } from "next";
import { HeartHandshake, MapPin, ShieldCheck } from "lucide-react";
import { getSettings } from "@/lib/api";

export const metadata: Metadata = { title: "About Us" };

export default async function About() {
  const s = await getSettings();
  return (
    <div className="container section prose fade-in">
      <span className="eyebrow">About us</span>
      <h1>{s.shopName}</h1>
      <p className="lead">
        A neighbourhood pharmacy in Bhidbhanjan, Bhavnagar, serving families with medicines, healthcare essentials,
        cosmetics, skincare, surgical and ayurvedic products.
      </p>
      <div className="why-grid three">
        <div className="why"><MapPin /><b>Rooted locally</b><p>{s.address ?? "Bhidbhanjan, Bhavnagar, Gujarat"}</p></div>
        <div className="why"><HeartHandshake /><b>Personal service</b><p>Every enquiry is handled by a real person from our shop.</p></div>
        <div className="why"><ShieldCheck /><b>Responsible pharmacy</b><p>Prescription medicines are supplied only against a valid prescription, in line with applicable regulations.</p></div>
      </div>
    </div>
  );
}
