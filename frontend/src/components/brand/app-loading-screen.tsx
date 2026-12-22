import { LogoMark } from "./logo";
import { GrainyBackdrop } from "./grainy-backdrop";

interface AppLoadingScreenProps {
  message?: string;
}

export function AppLoadingScreen({
  message = "Menyiapkan ruang keuanganmu...",
}: AppLoadingScreenProps) {
  return (
    <div className="relative flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden bg-[#090909] px-6 text-foreground">
      <GrainyBackdrop />

      <div className="relative z-10 flex flex-col items-center">
        {/* Liquid glass orb pedestal */}
        <div className="relative flex h-24 w-24 items-center justify-center rounded-[2rem] border border-white/15 bg-gradient-to-b from-white/[0.09] to-white/[0.02] shadow-[0_20px_50px_-12px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.22)] backdrop-blur-xl">
          <div className="pointer-events-none absolute -inset-1 rounded-[2.2rem] bg-primary/10 blur-md" />
          <LogoMark className="relative h-14 w-14 drop-shadow-[0_0_24px_rgba(194,241,60,0.45)]" />
        </div>

        {/* Brand wordmark */}
        <div className="mt-5 text-center">
          <h1 className="font-brand text-2xl tracking-wide text-[#C2F13C]">
            Finance
          </h1>
          <p className="mt-1 text-xs font-medium tracking-wide text-white/55">
            {message}
          </p>
        </div>

        {/* Sleek indeterminate liquid progress bar */}
        <div className="mt-6 h-1.5 w-40 overflow-hidden rounded-full border border-white/10 bg-white/[0.06] p-[1px]">
          <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-primary/60 via-primary to-[#e8ff9c] shadow-[0_0_12px_rgba(194,241,60,0.75)] animate-loading-sweep" />
        </div>
      </div>
    </div>
  );
}
