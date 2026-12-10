"use client";
import type { Utm } from "@mrp/shared";

const KEY = "mrp_utm_v1";

/** First-touch attribution for this visit: captured once, sent with the enquiry. */
export function captureUtm() {
  if (sessionStorage.getItem(KEY)) return;
  const p = new URLSearchParams(location.search);
  const utm: Utm = {
    utmSource: p.get("utm_source")?.slice(0, 100) || undefined,
    utmMedium: p.get("utm_medium")?.slice(0, 100) || undefined,
    utmCampaign: p.get("utm_campaign")?.slice(0, 100) || undefined,
    landingPage: (location.pathname + location.search).slice(0, 500),
    referrer: document.referrer && !document.referrer.startsWith(location.origin) ? document.referrer.slice(0, 500) : undefined,
  };
  // Instagram/Facebook in-app browsers often send a recognisable referrer even without UTM tags.
  if (!utm.utmSource && utm.referrer) {
    if (/instagram\./i.test(utm.referrer)) utm.utmSource = "instagram";
    else if (/facebook\.|fb\.com/i.test(utm.referrer)) utm.utmSource = "facebook";
  }
  sessionStorage.setItem(KEY, JSON.stringify(utm));
}

export function getUtm(): Utm {
  try { return JSON.parse(sessionStorage.getItem(KEY) ?? "{}"); } catch { return {}; }
}
