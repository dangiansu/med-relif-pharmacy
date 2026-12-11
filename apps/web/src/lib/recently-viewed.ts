"use client";
import type { PublicProduct } from "@mrp/shared";
import { useSyncExternalStore } from "react";

const KEY = "mrp_recent_v1";
const MAX = 8;
const listeners = new Set<() => void>();
let cache: PublicProduct[] | null = null;
const EMPTY: PublicProduct[] = [];

function read(): PublicProduct[] {
  if (cache) return cache;
  try { cache = JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { cache = []; }
  return cache!;
}

export function recordView(p: PublicProduct) {
  const next = [p, ...read().filter((x) => x.id !== p.id)].slice(0, MAX);
  cache = next;
  localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

export function useRecentlyViewed() {
  return useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, read, () => EMPTY);
}
