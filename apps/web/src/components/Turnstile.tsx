"use client";
import Script from "next/script";
import { useEffect, useRef } from "react";

declare global {
  interface Window { turnstile?: { render: (el: HTMLElement, o: Record<string, unknown>) => string; remove: (id: string) => void } }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

/** Cloudflare Turnstile bot check. Renders nothing when no site key is configured (dev). */
export function Turnstile({ onToken }: { onToken: (t: string | undefined) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!SITE_KEY) return;
    let id: string | undefined;
    const tryRender = () => {
      if (!window.turnstile || !ref.current) return false;
      id = window.turnstile.render(ref.current, {
        sitekey: SITE_KEY, callback: onToken, "expired-callback": () => onToken(undefined), theme: "light",
      });
      return true;
    };
    const t = setInterval(() => tryRender() && clearInterval(t), 200);
    return () => { clearInterval(t); if (id) window.turnstile?.remove(id); };
  }, [onToken]);
  if (!SITE_KEY) return null;
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive" />
      <div ref={ref} className="turnstile" />
    </>
  );
}
