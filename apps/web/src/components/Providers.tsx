"use client";
import type { PublicSettings } from "@mrp/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CheckCircle2, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { captureUtm } from "@/lib/utm";

const SettingsCtx = createContext<PublicSettings | null>(null);
export const useSettings = () => useContext(SettingsCtx)!;

interface UiCtx { drawerOpen: boolean; openDrawer: () => void; closeDrawer: () => void; toast: (msg: string) => void }
const UiContext = createContext<UiCtx | null>(null);
export const useUi = () => useContext(UiContext)!;

export function Providers({ settings, children }: { settings: PublicSettings; children: ReactNode }) {
  const [qc] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: 1 } } }));
  const [drawerOpen, setDrawer] = useState(false);
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([]);

  useEffect(() => { captureUtm(); }, []);
  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
  }, [drawerOpen]);

  const toast = useCallback((msg: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, msg }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800);
  }, []);

  return (
    <QueryClientProvider client={qc}>
      <SettingsCtx.Provider value={settings}>
        <UiContext.Provider value={{ drawerOpen, openDrawer: () => setDrawer(true), closeDrawer: () => setDrawer(false), toast }}>
          {children}
          <div className="toasts" aria-live="polite">
            {toasts.map((t) => (
              <div key={t.id} className="toast">
                <CheckCircle2 size={18} /> <span>{t.msg}</span>
                <button aria-label="Dismiss" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}><X size={14} /></button>
              </div>
            ))}
          </div>
        </UiContext.Provider>
      </SettingsCtx.Provider>
    </QueryClientProvider>
  );
}
