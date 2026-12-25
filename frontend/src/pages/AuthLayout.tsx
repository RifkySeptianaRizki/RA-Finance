import { Outlet } from "react-router-dom";
import { SplashScreen } from "@/components/auth/splash-screen";
import { GrainyBackdrop } from "@/components/brand/grainy-backdrop";

export function AuthLayout() {
  return (
    <div className="relative isolate min-h-dvh bg-[#090909] flex flex-col md:items-center md:justify-center overflow-x-hidden pt-[calc(env(safe-area-inset-top,0px)+1.5rem)] pb-[calc(env(safe-area-inset-bottom,0px)+2rem)] px-6 md:py-10">
      <GrainyBackdrop />

      <SplashScreen />
      <div className="relative z-10 mx-auto flex w-full max-w-[380px] md:max-w-[430px] md:min-h-[620px] flex-1 md:flex-none flex-col md:rounded-3xl md:border md:border-white/[0.14] md:bg-white/[0.04] md:backdrop-blur-2xl md:px-9 md:py-11 md:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_24px_80px_rgba(0,0,0,0.65)]">
        <Outlet />
      </div>
    </div>
  );
}
