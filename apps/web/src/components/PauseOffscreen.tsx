"use client";
import { useEffect } from "react";

/** Adds `.is-offscreen` to the element matching `selector` while it's out of view,
 *  so CSS can pause its animations (saves CPU/battery while scrolling). */
export function PauseOffscreen({ selector }: { selector: string }) {
  useEffect(() => {
    const el = document.querySelector(selector);
    if (!el) return;
    const io = new IntersectionObserver(([e]) => el.classList.toggle("is-offscreen", !e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [selector]);
  return null;
}
