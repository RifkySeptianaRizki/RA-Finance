import { Outlet } from "react-router-dom";
import { SplashScreen } from "@/components/auth/splash-screen";

export function AuthLayout() {
  return (
    <div className="relative min-h-dvh bg-[#080a08] flex flex-col justify-center overflow-x-hidden py-8 px-4 sm:px-6">
      <div className="pointer-events-none absolute left-1/2 -top-24 -translate-x-1/2 h-[450px] w-[450px] rounded-full bg-primary/20 blur-[120px]" />
      <SplashScreen />
      <div className="relative z-10 mx-auto w-full max-w-[400px] px-2">
        <Outlet />
      </div>
    </div>
  );
}
