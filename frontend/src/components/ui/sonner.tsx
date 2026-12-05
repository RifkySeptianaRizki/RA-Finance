import { Toaster as Sonner, type ToasterProps } from "sonner";
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Loader2,
} from "lucide-react";

export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="dark"
      position="top-right"
      gap={10}
      offset={{ top: 16, right: 20 }}
      mobileOffset={{ top: 12, left: 16, right: 16 }}
      duration={3200}
      swipeDirections={["top", "right"]}
      icons={{
        success: (
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-primary/30 bg-primary/20 text-primary shadow-[0_0_12px_-3px_rgba(194,241,60,0.5)]">
            <CheckCircle2 className="h-4 w-4" strokeWidth={2.4} />
          </span>
        ),
        error: (
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-rose-500/35 bg-rose-500/20 text-rose-400 shadow-[0_0_12px_-3px_rgba(244,63,94,0.45)]">
            <AlertCircle className="h-4 w-4" strokeWidth={2.4} />
          </span>
        ),
        warning: (
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-amber-400/35 bg-amber-400/20 text-amber-300 shadow-[0_0_12px_-3px_rgba(251,191,36,0.4)]">
            <AlertTriangle className="h-4 w-4" strokeWidth={2.4} />
          </span>
        ),
        info: (
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-sky-400/35 bg-sky-400/15 text-sky-300">
            <Bell className="h-4 w-4" strokeWidth={2.4} />
          </span>
        ),
        loading: (
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-primary">
            <Loader2 className="h-4 w-4 animate-spin" />
          </span>
        ),
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-full max-w-[390px] items-center gap-3 rounded-2xl border border-white/15 bg-[#151715]/92 px-3.5 py-2.5 text-foreground backdrop-blur-xl shadow-[0_14px_34px_-6px_rgba(0,0,0,0.65),inset_0_1px_1px_rgba(255,255,255,0.18)]",
          success:
            "border-primary/35 shadow-[0_14px_34px_-6px_rgba(0,0,0,0.65),0_0_24px_-8px_rgba(194,241,60,0.35),inset_0_1px_1px_rgba(255,255,255,0.2)]",
          error:
            "border-rose-500/35 shadow-[0_14px_34px_-6px_rgba(0,0,0,0.65),0_0_24px_-8px_rgba(244,63,94,0.35),inset_0_1px_1px_rgba(255,255,255,0.16)]",
          warning:
            "border-amber-400/35 shadow-[0_14px_34px_-6px_rgba(0,0,0,0.65),0_0_24px_-8px_rgba(251,191,36,0.3),inset_0_1px_1px_rgba(255,255,255,0.16)]",
          info: "border-sky-400/35",
          icon: "m-0 flex shrink-0 items-center justify-center",
          content: "min-w-0 flex-1",
          title: "text-[13px] sm:text-sm font-semibold leading-snug text-foreground",
          description: "mt-0.5 text-xs leading-snug text-muted-foreground",
          actionButton:
            "shrink-0 rounded-full bg-primary px-3 py-1 text-xs font-bold text-slate-950 transition-opacity hover:opacity-90",
          cancelButton:
            "shrink-0 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/80 hover:bg-white/10",
        },
      }}
      {...props}
    />
  );
}
