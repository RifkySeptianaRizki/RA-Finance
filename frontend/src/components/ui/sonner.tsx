import { Toaster as Sonner, type ToasterProps } from "sonner";
import { TOAST_DURATION_MS } from "@/hooks/use-submit-guard";
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Loader2,
  X,
} from "lucide-react";

export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="dark"
      position="top-right"
      closeButton
      visibleToasts={2}
      gap={10}
      offset={{ top: 16, right: 16 }}
      mobileOffset={{ top: 16, right: 16 }}
      duration={TOAST_DURATION_MS}
      swipeDirections={["top", "right"]}
      className="z-[100]"
      style={{
        top: "calc(env(safe-area-inset-top, 0px) + 16px)",
        right: "16px",
        left: "auto",
        zIndex: 100,
      }}
      icons={{
        close: <X className="h-3.5 w-3.5" strokeWidth={2.4} />,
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
            "relative flex w-full items-start gap-3.5 rounded-3xl border border-white/15 bg-[#141814]/80 pl-4 pr-10 py-3.5 text-foreground backdrop-blur-2xl shadow-[0_16px_36px_-8px_rgba(0,0,0,0.65),inset_0_1px_1px_rgba(255,255,255,0.2)]",
          success: "text-[#efffc4]",
          error: "text-rose-100",
          warning: "text-amber-100",
          info: "text-sky-100",
          icon: "!m-0 !mt-0.5 !h-8 !w-8 flex shrink-0 items-center justify-center",
          content: "min-w-0 flex-1",
          title: "text-[13px] sm:text-sm font-semibold leading-snug text-current",
          description: "mt-0.5 text-xs leading-snug text-white/75",
          closeButton:
            "!absolute !right-3 !top-3 !left-auto !transform-none flex h-6 w-6 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/60 transition-colors hover:bg-white/15 hover:text-white",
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
