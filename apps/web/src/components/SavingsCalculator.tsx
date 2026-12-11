"use client";
import { formatINR } from "@mrp/shared";
import { Calculator, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useSettings } from "./Providers";
import { WhatsAppButton } from "./WhatsAppButton";

/** Smoothly animates a number towards its target (only the text changes — cheap). */
function useCountUp(target: number, ms = 450) {
  const [v, setV] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = performance.now(), a = from.current, b = target;
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - start) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      setV(Math.round(a + (b - a) * e));
      if (k < 1) raf = requestAnimationFrame(tick); else from.current = b;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

const PRESETS = [1000, 2500, 5000, 10000];

export function SavingsCalculator({ onSpendChange, compact = false }: { onSpendChange?: (rupees: number) => void; compact?: boolean }) {
  const s = useSettings();
  const [spend, setSpend] = useState(3000);
  const min = Math.round((spend * s.savingsMinPct) / 100);
  const max = Math.round((spend * s.savingsMaxPct) / 100);
  const aMin = useCountUp(min), aMax = useCountUp(max), yMin = useCountUp(min * 12), yMax = useCountUp(max * 12);
  const pct = ((spend - 500) / (20000 - 500)) * 100;

  useEffect(() => { onSpendChange?.(spend); }, [spend, onSpendChange]);

  const rs = (r: number) => formatINR(r * 100);

  return (
    <div className={`calc ${compact ? "calc-compact" : ""}`}>
      <div className="calc-head"><Calculator size={18} /> Savings calculator</div>
      <label className="calc-label" htmlFor="spend">My monthly medicine bill</label>
      <div className="calc-amount">{rs(spend)}<small>/month</small></div>
      <input id="spend" type="range" min={500} max={20000} step={100} value={spend}
        onChange={(e) => setSpend(Number(e.target.value))} className="calc-range" style={{ ["--p" as string]: `${pct}%` }} />
      <div className="calc-presets">
        {PRESETS.map((p) => <button key={p} type="button" className={spend === p ? "on" : ""} onClick={() => setSpend(p)}>{rs(p)}</button>)}
      </div>

      <div className="calc-result">
        <div>
          <span>You could save every month</span>
          <b>{rs(aMin)} – {rs(aMax)}</b>
        </div>
        <div className="calc-year">
          <Sparkles size={16} />
          <span>That&apos;s <b>{rs(yMin)} – {rs(yMax)}</b> a year!</span>
        </div>
      </div>

      {!compact && (
        <WhatsAppButton placement="savings_calc" size="lg" className="btn-block" label="Get my exact savings on WhatsApp"
          message={`Hello ${s.shopName}, my monthly medicine bill is about ${rs(spend)}. I'd like to know how much I can save. I will share my prescription / medicine list.`} />
      )}
      <p className="calc-note">Estimate based on {s.savingsMinPct}–{s.savingsMaxPct}% off MRP. Actual savings depend on the medicines and brands. Prescription medicines are supplied only against a valid prescription.</p>
    </div>
  );
}
