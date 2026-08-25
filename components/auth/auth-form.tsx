"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2, Mail, Lock, Eye, EyeOff, ShieldCheck, Sparkles } from "lucide-react";
import { login, signup, type AuthResult } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ResponsiveModal } from "@/components/ui/responsive-modal";

type Mode = "login" | "signup";

export function AuthForm({ mode }: { mode: Mode }) {
  const isSignup = mode === "signup";
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [remember, setRemember] = React.useState(true);
  const [agreedToTerms, setAgreedToTerms] = React.useState(true);
  const [showPw, setShowPw] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [info, setInfo] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();

  function handleResult(res: AuthResult | void) {
    if (!res) return;
    if (res.error) setError(res.error);
    if (res.message) setInfo(res.message);
  }

  function runLogin() {
    setError(null);
    setInfo(null);
    startTransition(async () => {
      handleResult(await login({ email, password }));
    });
  }

  function runSignup() {
    setError(null);
    setInfo(null);
    startTransition(async () => {
      handleResult(await signup({ email, password, confirm }));
    });
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isSignup) {
      if (!email || !password)
        return setError("Email dan kata sandi wajib diisi.");
      if (password.length < 6)
        return setError("Kata sandi minimal 6 karakter.");
      if (password !== confirm)
        return setError("Konfirmasi kata sandi tidak cocok.");
      if (!agreedToTerms)
        return setError("Kamu harus menyetujui Ketentuan Layanan & Kebijakan Privasi.");
      runSignup();
    } else {
      runLogin();
    }
  }

  return (
    <>
      <form onSubmit={onSubmit} className="space-y-4">
        {/* Full Name field matching reference image (Signup) */}
        {isSignup && (
          <div className="space-y-1.5 text-left">
            <label className="text-xs font-semibold text-white/80">Nama Lengkap*</label>
            <input
              type="text"
              placeholder="Alex Smith"
              className="w-full rounded-2xl border border-primary/40 bg-[#121512] px-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/50 transition-all shadow-[0_0_12px_rgba(194,241,60,0.1)]"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
        )}

        {/* Email Address field matching reference image */}
        <div className="space-y-1.5 text-left">
          <label className="text-xs font-semibold text-white/80">Alamat Email*</label>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="kamu@email.com"
            className="w-full rounded-2xl border border-primary/40 bg-[#121512] px-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/50 transition-all shadow-[0_0_12px_rgba(194,241,60,0.1)]"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        {/* Password field matching reference image */}
        <div className="space-y-1.5 text-left">
          <label className="text-xs font-semibold text-white/80">Kata Sandi*</label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPw ? "text" : "password"}
              autoComplete={isSignup ? "new-password" : "current-password"}
              placeholder="••••••••"
              className="w-full rounded-2xl border border-primary/40 bg-[#121512] pl-4 pr-11 py-3 text-sm text-white placeholder:text-white/30 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/50 transition-all shadow-[0_0_12px_rgba(194,241,60,0.1)]"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowPw((s) => !s)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/40 hover:text-white transition-colors"
              aria-label={showPw ? "Sembunyikan sandi" : "Tampilkan sandi"}
            >
              {showPw ? (
                <EyeOff className="h-4.5 w-4.5" />
              ) : (
                <Eye className="h-4.5 w-4.5" />
              )}
            </button>
          </div>
        </div>

        {/* Confirm password field for Signup */}
        {isSignup && (
          <div className="space-y-1.5 text-left">
            <label className="text-xs font-semibold text-white/80">Konfirmasi Kata Sandi*</label>
            <input
              id="confirm"
              name="confirm"
              type={showPw ? "text" : "password"}
              autoComplete="new-password"
              placeholder="••••••••"
              className="w-full rounded-2xl border border-primary/40 bg-[#121512] px-4 py-3 text-sm text-white placeholder:text-white/30 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary/50 transition-all shadow-[0_0_12px_rgba(194,241,60,0.1)]"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />
          </div>
        )}

        {/* Consent checkbox for Signup mode matching Login 'Ingat saya' checkbox */}
        {isSignup && (
          <div className="flex items-center pt-0.5 pb-1 text-xs">
            <label className="flex items-start gap-2 text-white/70 cursor-pointer select-none text-left">
              <input
                type="checkbox"
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-black/40 text-primary focus:ring-0 cursor-pointer accent-primary mt-0.5 flex-shrink-0"
              />
              <span className="leading-snug text-white/70">
                Saya menyetujui <span className="font-semibold text-white hover:text-primary transition-colors">Ketentuan Layanan</span> & <span className="font-semibold text-white hover:text-primary transition-colors">Kebijakan Privasi</span>
              </span>
            </label>
          </div>
        )}

        {/* Remember Me & Forgot Password row matching reference image (Login mode) */}
        {!isSignup && (
          <div className="flex items-center justify-between pt-0.5 pb-1 text-xs">
            <label className="flex items-center gap-2 text-white/70 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-black/40 text-primary focus:ring-0 cursor-pointer accent-primary"
              />
              <span>Ingat saya</span>
            </label>
            <Link href="#" className="font-medium text-white/80 hover:text-primary transition-colors">
              Lupa Kata Sandi?
            </Link>
          </div>
        )}

        {error && (
          <p className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-400 text-left">
            {error}
          </p>
        )}
        {info && (
          <p className="rounded-2xl border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs font-medium text-primary text-left">
            {info}
          </p>
        )}

        {/* Primary Action Button matching reference image (Pill button with Sparkle Icon) */}
        <button
          type="submit"
          disabled={pending}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3.5 text-sm font-extrabold text-slate-950 shadow-[0_6px_20px_rgba(194,241,60,0.35)] transition-all hover:scale-[1.01] hover:brightness-105 active:scale-[0.98] disabled:opacity-50"
        >
          {pending ? (
            <Loader2 className="h-5 w-5 animate-spin text-slate-950" />
          ) : (
            isSignup ? "Daftar" : "Masuk"
          )}
        </button>
      </form>

      {/* Social Login Divider matching reference image */}
      <div className="my-5 flex items-center justify-center gap-3">
        <div className="h-px flex-1 bg-white/10" />
        <span className="text-[11px] font-medium text-white/50">Atau masuk dengan</span>
        <div className="h-px flex-1 bg-white/10" />
      </div>

      {/* Google & Apple Social Login Buttons matching reference image */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          className="flex items-center justify-center gap-2 rounded-full border border-white/10 bg-[#121512] py-2.5 text-xs font-bold text-white transition-all hover:bg-white/10 active:scale-95"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24">
            <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.2 9 5 12 5z"/>
            <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"/>
            <path fill="#FBBC05" d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 12.4 0 15.3c0 2.9.7 5.6 1.9 8l3.7-2.9z"/>
            <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.2-6.4-5.2L1.9 16C3.7 19.7 7.5 23 12 23z"/>
          </svg>
          Google
        </button>

        <button
          type="button"
          className="flex items-center justify-center gap-2 rounded-full border border-white/10 bg-[#121512] py-2.5 text-xs font-bold text-white transition-all hover:bg-white/10 active:scale-95"
        >
          <svg className="h-4 w-4 fill-current text-white" viewBox="0 0 24 24">
            <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.32c.67-.82 1.13-1.96.99-3.12-1 .04-2.2.67-2.9 1.49-.62.72-1.16 1.88-1.01 3.02 1.11.09 2.24-.56 2.92-1.39z"/>
          </svg>
          Apple
        </button>
      </div>

      {/* Bottom Link text matching reference image */}
      <p className="mt-6 text-center text-xs text-white/60">
        {isSignup ? (
          <>
            Sudah punya akun?{" "}
            <Link
              href="/login"
              className="font-bold text-white hover:text-primary transition-colors underline"
            >
              Masuk
            </Link>
          </>
        ) : (
          <>
            Belum punya akun?{" "}
            <Link
              href="/signup"
              className="font-bold text-white hover:text-primary transition-colors underline"
            >
              Buat akun
            </Link>
          </>
        )}
      </p>
    </>
  );
}
