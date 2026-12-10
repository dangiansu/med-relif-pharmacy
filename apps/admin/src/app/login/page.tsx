"use client";
import { requestOtpSchema } from "@mrp/shared";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, Mail, ShieldCheck } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { LogoMark } from "@/components/Logo";
import { send } from "@/lib/api";

function Login() {
  const router = useRouter();
  const next = useSearchParams().get("next") || "/";
  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState("");
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const request = useMutation({
    mutationFn: () => send("/admin/auth/request-otp", "POST", { email }),
    onSuccess: () => {
      setStep("otp"); setCooldown(60); setError(""); setDigits(Array(6).fill(""));
      setTimeout(() => inputs.current[0]?.focus(), 50);
    },
    onError: (e: Error) => setError(e.message),
  });

  const verify = useMutation({
    mutationFn: (otp: string) => send("/admin/auth/verify-otp", "POST", { email, otp }),
    onSuccess: () => router.replace(next.startsWith("/") ? next : "/"),
    onError: (e: Error) => {
      setError(e.message);
      setDigits(Array(6).fill(""));
      inputs.current[0]?.focus();
    },
  });

  const setDigit = (i: number, v: string) => {
    const clean = v.replace(/\D/g, "");
    if (clean.length > 1) { // paste
      const arr = clean.slice(0, 6).split("");
      const nextD = Array(6).fill("").map((_, k) => arr[k] ?? "");
      setDigits(nextD);
      if (arr.length === 6) verify.mutate(arr.join(""));
      else inputs.current[arr.length]?.focus();
      return;
    }
    const nextD = [...digits];
    nextD[i] = clean;
    setDigits(nextD);
    if (clean && i < 5) inputs.current[i + 1]?.focus();
    if (nextD.every(Boolean)) verify.mutate(nextD.join(""));
  };

  const submitEmail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestOtpSchema.safeParse({ email }).success) return setError("Enter a valid email address");
    request.mutate();
  };

  return (
    <div className="login-wrap">
      <div className="login-side">
        <LogoMark size={52} />
        <h1>Med Relief Pharmacy</h1>
        <p>Manage your catalogue, respond to enquiries and track which campaigns bring customers in.</p>
        <ul>
          <li><ShieldCheck size={18} /> Passwordless sign-in with a one-time code</li>
          <li><ShieldCheck size={18} /> Only pre-approved emails can access</li>
        </ul>
      </div>
      <div className="login-main">
        <div className="login-card">
          {step === "email" ? (
            <form onSubmit={submitEmail} className="fade-in">
              <h2>Sign in</h2>
              <p className="muted">We&apos;ll email you a 6-digit code.</p>
              <label className="field">
                <span>Email address</span>
                <div className="input-icon"><Mail size={18} />
                  <input type="email" autoFocus autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} placeholder="owner@yourshop.in" />
                </div>
              </label>
              {error && <div className="alert">{error}</div>}
              <button className="btn btn-primary btn-lg btn-block" disabled={request.isPending}>{request.isPending ? "Sending code…" : "Send code"}</button>
            </form>
          ) : (
            <div className="fade-in">
              <button className="back" onClick={() => { setStep("email"); setError(""); }}><ArrowLeft size={16} /> Change email</button>
              <h2>Enter your code</h2>
              <p className="muted">If <b>{email}</b> is registered, a code is on its way. It expires in 5 minutes.</p>
              <div className="otp" onPaste={(e) => { e.preventDefault(); setDigit(0, e.clipboardData.getData("text")); }}>
                {digits.map((d, i) => (
                  <input key={i} ref={(el) => { inputs.current[i] = el; }} value={d} inputMode="numeric" maxLength={6} aria-label={`Digit ${i + 1}`}
                    onChange={(e) => setDigit(i, e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Backspace" && !d && i > 0) inputs.current[i - 1]?.focus(); }}
                    disabled={verify.isPending} className={error ? "shake" : ""} />
                ))}
              </div>
              {error && <div className="alert">{error}</div>}
              {verify.isPending && <p className="muted center">Verifying…</p>}
              <button className="btn btn-ghost btn-block" disabled={cooldown > 0 || request.isPending} onClick={() => request.mutate()}>
                {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend code"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return <Suspense><Login /></Suspense>;
}
