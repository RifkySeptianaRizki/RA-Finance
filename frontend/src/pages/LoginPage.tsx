import { AuthForm } from "@/components/auth/auth-form";
import { LogoMark } from "@/components/brand/logo";

export function LoginPage() {
  return (
    <div className="flex flex-1 flex-col justify-between">
      <div className="flex flex-1 items-start justify-center pt-[18dvh] md:pt-8 pb-8">
        <div className="flex items-center justify-center gap-3.5">
          <LogoMark className="h-14 w-14 rounded-2xl" />
          <span className="font-brand text-[36px] sm:text-[40px] leading-none tracking-wide text-[#D1FE17]">
            finance
          </span>
        </div>
      </div>

      <div className="pb-2 md:pb-0">
        <div className="mb-5 text-left">
          <h1 className="text-[22px] font-semibold tracking-tight text-[#FAFAFA]">
            Masuk ke RA Finance
          </h1>
          <p className="mt-1 text-[13px] text-white/50">
            Masukkan email dan kata sandi untuk melanjutkan.
          </p>
        </div>

        <AuthForm mode="login" />
      </div>
    </div>
  );
}
