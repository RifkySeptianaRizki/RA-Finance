import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";

type Mode = "login" | "signup";

const ENABLE_GOOGLE_OAUTH =
  import.meta.env.VITE_ENABLE_OAUTH_GOOGLE !== "false";
const ENABLE_APPLE_OAUTH =
  import.meta.env.VITE_ENABLE_OAUTH_APPLE === "true";

function translateAuthError(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes("invalid login")) return "Email atau kata sandi salah.";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "Email ini sudah terdaftar. Silakan masuk.";
  if (m.includes("email not confirmed"))
    return "Email belum diverifikasi. Cek kotak masuk kamu.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.";
  if (m.includes("provider is not enabled"))
    return "Metode masuk ini belum diaktifkan pada proyek Supabase.";
  if (m.includes("password"))
    return "Kata sandi tidak valid (minimal 6 karakter).";
  return msg;
}

export function AuthForm({ mode }: { mode: Mode }) {
  const isSignup = mode === "signup";
  const navigate = useNavigate();

  const [resetMode, setResetMode] = React.useState(false);
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [agreedToTerms, setAgreedToTerms] = React.useState(true);
  const [showPw, setShowPw] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [info, setInfo] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [pending, setPending] = React.useState(false);

  async function runLogin() {
    setError(null);
    setInfo(null);
    setNotice(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      const msg = "Email dan kata sandi wajib diisi.";
      setError(msg);
      toast.warning("Data Belum Lengkap", { description: msg });
      return;
    }

    setPending(true);
    try {
      const { error: authErr } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });
      if (authErr) {
        const msg = translateAuthError(authErr.message);
        setError(msg);
        toast.error("Gagal Masuk ke Akun", { description: msg });
        return;
      }
      toast.success("Berhasil Masuk", {
        description: "Selamat datang kembali.",
      });
      navigate("/", { replace: true });
    } finally {
      setPending(false);
    }
  }

  async function runSignup() {
    setError(null);
    setInfo(null);
    setNotice(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      const msg = "Email dan kata sandi wajib diisi.";
      setError(msg);
      toast.warning("Data Belum Lengkap", { description: msg });
      return;
    }
    if (password.length < 6) {
      const msg = "Kata sandi minimal 6 karakter.";
      setError(msg);
      toast.warning("Sandi Terlalu Pendek", { description: msg });
      return;
    }
    if (!agreedToTerms) {
      const msg = "Setujui Ketentuan Layanan & Privasi dulu.";
      setError(msg);
      toast.warning("Persetujuan Diperlukan", { description: msg });
      return;
    }

    setPending(true);
    try {
      const trimmedName = fullName.trim();
      const { data, error: authErr } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/confirm`,
          data: trimmedName ? { full_name: trimmedName } : undefined,
        },
      });
      if (authErr) {
        const msg = translateAuthError(authErr.message);
        setError(msg);
        toast.error("Gagal Mendaftar", { description: msg });
        return;
      }
      if (!data.session) {
        const msg =
          "Akun berhasil dibuat! Cek email kamu untuk verifikasi, lalu masuk.";
        setInfo(msg);
        toast.success("Pendaftaran Berhasil", {
          description: "Cek email untuk verifikasi akun.",
        });
        return;
      }
      toast.success("Akun Dibuat", {
        description: "Selamat datang di RA Finance.",
      });
      navigate("/", { replace: true });
    } finally {
      setPending(false);
    }
  }

  async function runPasswordReset(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setNotice(null);
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      const msg = "Masukkan alamat email akun kamu terlebih dahulu.";
      setError(msg);
      toast.warning("Email Wajib Diisi", { description: msg });
      return;
    }

    setPending(true);
    try {
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(
        trimmedEmail,
        {
          redirectTo: `${window.location.origin}/auth/confirm`,
        },
      );
      if (resetErr) {
        const msg = translateAuthError(resetErr.message);
        setError(msg);
        toast.error("Gagal Mengirim Email Reset", { description: msg });
        return;
      }
      const msg =
        "Tautan atur ulang kata sandi telah dikirim. Periksa kotak masuk atau folder spam email kamu.";
      setInfo(msg);
      toast.success("Email Terkirim", {
        description: "Cek kotak masuk email kamu untuk mengatur ulang sandi.",
      });
    } finally {
      setPending(false);
    }
  }

  // TODO: Aktifkan kembali supabase.auth.signInWithOAuth setelah callback Google/Apple OAuth selesai dikonfigurasi.
  function runOAuth(provider: "google" | "apple") {
    setError(null);
    setInfo(null);
    const providerLabel = provider === "google" ? "Google" : "Apple";
    const description = isSignup
      ? `Pendaftaran dengan ${providerLabel} sedang dalam tahap pengembangan. Silakan daftar menggunakan email dan kata sandi untuk sementara waktu.`
      : `Masuk dengan ${providerLabel} sedang dalam tahap pengembangan. Silakan gunakan email dan kata sandi untuk sementara waktu.`;
    setNotice(description);
    toast.info("Fitur Dalam Pengembangan", {
      id: `oauth-dev-${provider}`,
      description,
    });
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isSignup) {
      void runSignup();
    } else {
      void runLogin();
    }
  }

  if (!isSignup && resetMode) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-white/[0.07] bg-[#1A1A1A] p-3.5 text-left">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#C2F13C]">
            <Mail className="h-4 w-4 shrink-0" />
            Atur Ulang Kata Sandi
          </div>
          <p className="mt-1 text-xs leading-relaxed text-white/55">
            Masukkan email yang terdaftar. Kami akan mengirimkan tautan untuk
            membuat kata sandi baru.
          </p>
        </div>

        <form onSubmit={(e) => void runPasswordReset(e)} className="space-y-4">
          <div className="space-y-1.5 text-left">
            <label
              htmlFor="reset-email"
              className="text-xs font-medium text-white/85"
            >
              Email
            </label>
            <input
              id="reset-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="Masukkan email"
              className="h-11 w-full rounded-xl border border-white/[0.07] bg-[#1A1A1A] px-3.5 text-sm text-[#FAFAFA] placeholder:text-white/30 focus:border-[#C2F13C]/60 focus:outline-none focus:ring-1 focus:ring-[#C2F13C]/30 transition-colors"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {error && (
            <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-400 text-left">
              {error}
            </p>
          )}
          {info && (
            <p className="rounded-xl border border-[#C2F13C]/30 bg-[#C2F13C]/10 px-3.5 py-2.5 text-xs font-medium text-[#C2F13C] text-left">
              {info}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#C2F13C] text-sm font-semibold text-[#121212] transition-all hover:brightness-105 active:scale-[0.99] disabled:opacity-50"
          >
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#121212]" />
            ) : (
              "Kirim tautan reset"
            )}
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setError(null);
            setInfo(null);
            setResetMode(false);
          }}
          className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-white/55 transition-colors hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke halaman masuk
        </button>
      </div>
    );
  }

  const showAnyOAuth = ENABLE_GOOGLE_OAUTH || ENABLE_APPLE_OAUTH;

  return (
    <>
      <form onSubmit={onSubmit} className="space-y-4">
        {isSignup && (
          <div className="space-y-1.5 text-left">
            <label className="text-xs font-medium text-white/85">
              Nama Lengkap
            </label>
            <input
              type="text"
              placeholder="Masukkan nama lengkap"
              className="h-11 w-full rounded-xl border border-white/[0.07] bg-[#1A1A1A] px-3.5 text-base md:text-sm text-[#FAFAFA] placeholder:text-white/30 focus:border-[#C2F13C]/60 focus:outline-none focus:ring-1 focus:ring-[#C2F13C]/30 transition-colors"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </div>
        )}

        <div className="space-y-1.5 text-left">
          <label className="text-xs font-medium text-white/85">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="Masukkan email"
            className="h-11 w-full rounded-xl border border-white/[0.07] bg-[#1A1A1A] px-3.5 text-base md:text-sm text-[#FAFAFA] placeholder:text-white/30 focus:border-[#C2F13C]/60 focus:outline-none focus:ring-1 focus:ring-[#C2F13C]/30 transition-colors"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5 text-left">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-medium text-white/85">
              Kata Sandi
            </label>
            {!isSignup && (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setInfo(null);
                  setResetMode(true);
                }}
                className="text-xs font-medium text-white/45 transition-colors hover:text-white/85"
              >
                Lupa Kata Sandi?
              </button>
            )}
          </div>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPw ? "text" : "password"}
              autoComplete={isSignup ? "new-password" : "current-password"}
              placeholder="Masukkan kata sandi"
              className="h-11 w-full rounded-xl border border-white/[0.07] bg-[#1A1A1A] pl-3.5 pr-11 text-base md:text-sm text-[#FAFAFA] placeholder:text-white/30 focus:border-[#C2F13C]/60 focus:outline-none focus:ring-1 focus:ring-[#C2F13C]/30 transition-colors"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowPw((s) => !s)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-white/35 hover:text-white/80 transition-colors"
              aria-label={showPw ? "Sembunyikan sandi" : "Tampilkan sandi"}
            >
              {showPw ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {isSignup && (
          <div className="flex items-center pt-0.5 text-xs">
            <label className="flex items-start gap-2.5 text-white/60 cursor-pointer select-none text-left">
              <input
                type="checkbox"
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
                className="h-4 w-4 rounded border-white/20 bg-[#1A1A1A] text-[#C2F13C] focus:ring-0 cursor-pointer accent-[#C2F13C] mt-0.5 flex-shrink-0"
              />
              <span className="leading-snug text-white/55">
                Saya menyetujui{" "}
                <span className="font-medium text-white/85">
                  Ketentuan Layanan
                </span>{" "}
                &{" "}
                <span className="font-medium text-white/85">
                  Kebijakan Privasi
                </span>
              </span>
            </label>
          </div>
        )}

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-400 text-left"
          >
            {error}
          </p>
        )}
        {info && (
          <p
            role="status"
            className="rounded-xl border border-[#C2F13C]/30 bg-[#C2F13C]/10 px-3.5 py-2.5 text-xs font-medium text-[#C2F13C] text-left"
          >
            {info}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="mt-2 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#C2F13C] text-sm font-semibold text-[#121212] transition-all hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#121212]" />
          ) : isSignup ? (
            "Daftar"
          ) : (
            "Masuk"
          )}
        </button>
      </form>

      {showAnyOAuth && (
        <>
          <div className="my-5 flex items-center justify-center gap-3">
            <div className="h-px flex-1 bg-white/[0.08]" />
            <span className="text-[11px] font-medium text-white/40">atau</span>
            <div className="h-px flex-1 bg-white/[0.08]" />
          </div>

          <div
            className={
              ENABLE_GOOGLE_OAUTH && ENABLE_APPLE_OAUTH
                ? "grid grid-cols-2 gap-3"
                : "grid grid-cols-1 gap-3"
            }
          >
            {ENABLE_GOOGLE_OAUTH && (
              <button
                type="button"
                disabled={pending}
                onClick={() => runOAuth("google")}
                className="flex h-11 cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-white/[0.08] bg-[#1A1A1A] px-3.5 text-xs font-semibold text-white/90 transition-colors hover:bg-white/[0.06] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <svg
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0"
                  viewBox="0 0 24 24"
                >
                  <path
                    fill="#EA4335"
                    d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.2 9 5 12 5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 12.4 0 15.3c0 2.9.7 5.6 1.9 8l3.7-2.9z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.2-6.4-5.2L1.9 16C3.7 19.7 7.5 23 12 23z"
                  />
                </svg>
                <span>Lanjutkan dengan Google</span>
              </button>
            )}

            {ENABLE_APPLE_OAUTH && (
              <button
                type="button"
                disabled={pending}
                onClick={() => runOAuth("apple")}
                className="flex h-11 cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-white/[0.08] bg-[#1A1A1A] px-3.5 text-xs font-semibold text-white/90 transition-colors hover:bg-white/[0.06] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <svg
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 fill-current text-white"
                  viewBox="0 0 24 24"
                >
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.32c.67-.82 1.13-1.96.99-3.12-1 .04-2.2.67-2.9 1.49-.62.72-1.16 1.88-1.01 3.02 1.11.09 2.24-.56 2.92-1.39z" />
                </svg>
                <span>Apple</span>
              </button>
            )}
          </div>

          {notice && (
            <p
              role="status"
              aria-live="polite"
              className="mt-3 rounded-xl border border-sky-400/25 bg-sky-400/10 px-3.5 py-2.5 text-center text-xs leading-relaxed text-sky-200"
            >
              {notice}
            </p>
          )}
        </>
      )}

      <p className="mt-7 text-center text-xs text-white/45">
        {isSignup ? (
          <>
            Sudah punya akun?{" "}
            <Link
              to="/login"
              className="font-semibold text-white transition-colors hover:text-[#C2F13C]"
            >
              Masuk
            </Link>
          </>
        ) : (
          <>
            Belum punya akun?{" "}
            <Link
              to="/signup"
              className="font-semibold text-white transition-colors hover:text-[#C2F13C]"
            >
              Daftar
            </Link>
          </>
        )}
      </p>
    </>
  );
}
