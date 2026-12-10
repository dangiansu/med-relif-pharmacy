import type { Metadata } from "next";
import { getSettings } from "@/lib/api";

export const metadata: Metadata = { title: "Privacy Policy" };

export default async function Privacy() {
  const s = await getSettings();
  return (
    <div className="container section prose fade-in">
      <h1>Privacy policy</h1>
      <p className="muted">This is a starting template. Please have it reviewed before going live.</p>
      <h3>What we collect</h3>
      <p>When you send an enquiry we collect your name, mobile number, the products and quantities you selected, an optional message,
        and how you reached our website (for example an Instagram or Facebook link). We do not collect medical records or payment details.</p>
      <h3>Why we use it</h3>
      <p>Only to respond to your enquiry by phone or WhatsApp, and to understand which of our promotions are helpful. We do not sell or share your details.</p>
      <h3>How long we keep it</h3>
      <p>Enquiry records are kept for up to 12 months and then deleted, unless needed for legal or accounting reasons.</p>
      <h3>Your choices</h3>
      <p>You can ask us to delete your details at any time by contacting {s.shopName}{s.phone ? ` on ${s.phone}` : ""}.</p>
      <h3>Cookies</h3>
      <p>This website does not use advertising or tracking cookies. Your enquiry list is stored only in your own browser.</p>
    </div>
  );
}
