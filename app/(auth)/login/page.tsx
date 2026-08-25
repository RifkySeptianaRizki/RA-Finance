import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Aperture } from "lucide-react";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Welcome Back" };

export default function LoginPage() {
  return (
    <div>

      {/* 3D Glowing Green Sphere / Orb Logo matching reference image */}
      <div className="relative mx-auto mb-5 flex h-24 w-24 items-center justify-center">
        <div className="absolute inset-0 rounded-full bg-primary/25 blur-2xl animate-pulse" />
        <div className="relative h-20 w-20 rounded-full bg-gradient-to-b from-[#d2ff4d] via-primary to-[#0f2e08] shadow-[inset_0_4px_10px_rgba(255,255,255,0.7),inset_0_-8px_16px_rgba(0,0,0,0.85),0_12px_28px_rgba(0,0,0,0.7)] border border-white/30 flex items-center justify-center overflow-hidden">
          <div className="absolute top-2 left-4 h-4 w-7 rounded-full bg-white/50 blur-[2px]" />
          <div className="absolute bottom-1 right-2 h-6 w-10 rounded-full bg-black/60 blur-[3px]" />
        </div>
      </div>

      {/* Centered Title & Subtitle matching reference image */}
      <div className="mb-6 space-y-1.5 text-center">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
          Selamat Datang Kembali!
        </h1>
        <p className="text-xs sm:text-sm text-white/60 mx-auto max-w-[280px]">
          Masuk untuk kelola keuanganmu.
        </p>
      </div>

      <AuthForm mode="login" />
    </div>
  );
}
