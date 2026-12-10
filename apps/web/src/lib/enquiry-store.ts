"use client";
import { useSyncExternalStore } from "react";

/** Temporary enquiry list kept in the browser — no login needed. */
export interface EnquiryLine {
  productId: number;
  slug: string;
  name: string;
  imageUrl: string | null;
  pricePaise: number | null;
  category: string;
  quantity: number;
}

const KEY = "mrp_enquiry_list_v1";
const MAX_QTY = 20;
const listeners = new Set<() => void>();
let cache: EnquiryLine[] | null = null;
const EMPTY: EnquiryLine[] = [];

function read(): EnquiryLine[] {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(cache)) cache = [];
  } catch {
    cache = [];
  }
  return cache!;
}

function write(next: EnquiryLine[]) {
  cache = next;
  localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) { cache = null; listeners.forEach((l) => l()); }
  });
}

export const enquiryList = {
  add(line: Omit<EnquiryLine, "quantity">, qty = 1) {
    const cur = read();
    const ex = cur.find((l) => l.productId === line.productId);
    write(ex
      ? cur.map((l) => (l.productId === line.productId ? { ...l, quantity: Math.min(MAX_QTY, l.quantity + qty) } : l))
      : [...cur, { ...line, quantity: Math.min(MAX_QTY, qty) }]);
  },
  setQty(productId: number, qty: number) {
    write(read().map((l) => (l.productId === productId ? { ...l, quantity: Math.max(1, Math.min(MAX_QTY, qty)) } : l)));
  },
  remove(productId: number) { write(read().filter((l) => l.productId !== productId)); },
  clear() { write([]); },
};

export function useEnquiryList() {
  return useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    read,
    () => EMPTY,
  );
}
