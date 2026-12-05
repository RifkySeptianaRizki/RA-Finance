import * as React from "react";
import type { EmailOtpType } from "@supabase/supabase-js";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Logo } from "@/components/brand/logo";

export function AuthConfirmPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  React.useEffect(() => {
    let active = true;

    async function confirm() {
      const tokenHash = searchParams.get("token_hash");
      const type = searchParams.get("type") as EmailOtpType | null;
      const code = searchParams.get("code");
      const rawNext = searchParams.get("next") ?? "/";
      const safeNext =
        rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";

      if (tokenHash && type) {
        const { error } = await supabase.auth.verifyOtp({
          type,
          token_hash: tokenHash,
        });
        if (!active) return;
        if (!error) {
          navigate(safeNext, { replace: true });
          return;
        }
        navigate("/error", { replace: true });
        return;
      }

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!active) return;
        if (!error) {
          navigate(safeNext, { replace: true });
          return;
        }
        navigate("/error", { replace: true });
        return;
      }

      // Handle hash-based session redirects automatically parsed by Supabase client.
      const { data } = await supabase.auth.getSession();
      if (!active) return;
      if (data.session) {
        navigate(safeNext, { replace: true });
      } else {
        navigate("/error", { replace: true });
      }
    }

    void confirm();
    return () => {
      active = false;
    };
  }, [searchParams, navigate]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-background px-6 text-center">
      <Logo />
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        <span>Memverifikasi tautan akun...</span>
      </div>
    </main>
  );
}
