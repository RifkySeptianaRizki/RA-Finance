import { Outlet } from "react-router-dom";
import { GrainyBackdrop } from "@/components/brand/grainy-backdrop";
import { LiquidGlassSurface } from "@/components/ui/liquid-glass-surface";

export function AuthLayout() {
  return (
    <div className="relative isolate min-h-dvh bg-[#090909] flex flex-col md:items-center md:justify-center overflow-x-hidden pt-[calc(env(safe-area-inset-top,0px)+1.5rem)] pb-[calc(env(safe-area-inset-bottom,0px)+2rem)] px-6 md:py-10">
      <GrainyBackdrop />

      <div className="relative z-10 mx-auto flex w-full max-w-[380px] md:max-w-[430px] md:min-h-[620px] flex-1 md:flex-none flex-col md:rounded-3xl md:px-9 md:py-11 md:shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute inset-0 overflow-hidden rounded-3xl"
        >
          <LiquidGlassSurface radius={24} />
        </div>
        <div className="relative z-10 flex flex-1 flex-col">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
