import { Repeat2, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { useTransactionModal } from "@/components/transactions/transaction-modal-context";
import { LiquidGlassSurface } from "@/components/ui/liquid-glass-surface";

export function QuickActions() {
  const { open } = useTransactionModal();

  const actions = [
    {
      label: "Masuk",
      icon: TrendingUp,
      onClick: () => open({ type: "income" }),
      glassColor: "rgba(209, 254, 23, 0.14)",
      borderColor: "rgba(209, 254, 23, 0.55)",
      iconClass: "text-primary",
    },
    {
      label: "Keluar",
      icon: TrendingDown,
      onClick: () => open({ type: "expense" }),
      glassColor: "rgba(244, 63, 94, 0.14)",
      borderColor: "rgba(251, 113, 133, 0.55)",
      iconClass: "text-rose-400",
    },
    {
      label: "Transfer",
      icon: Repeat2,
      onClick: () => open({ type: "transfer" }),
      glassColor: "rgba(14, 165, 233, 0.16)",
      borderColor: "rgba(125, 211, 252, 0.55)",
      iconClass: "text-sky-300",
    },
  ];

  return (
    <Card className="rounded-[42px] px-5 py-3.5 sm:px-7 sm:py-4">
      <div className="mx-auto grid w-full max-w-[380px] sm:max-w-[440px] grid-cols-3 gap-4">
        {actions.map((action) => (
          <button
            key={action.label}
            type="button"
            onClick={action.onClick}
            className="group flex flex-col items-center justify-center gap-2 rounded-2xl py-1 text-center transition-transform duration-150 active:scale-[0.96] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
          >
            <span
              aria-hidden="true"
              className="relative flex h-14 w-14 sm:h-[60px] sm:w-[60px] items-center justify-center overflow-hidden rounded-full transition-transform duration-150 group-hover:scale-105"
            >
              <span className="pointer-events-none absolute inset-0">
                <LiquidGlassSurface
                  radius={999}
                  glassColor={action.glassColor}
                  borderColor={action.borderColor}
                />
              </span>
              <action.icon
                className={cn("relative z-10 h-6 w-6", action.iconClass)}
                strokeWidth={2.15}
              />
            </span>
            <span className="text-xs sm:text-[13px] font-semibold text-white/90 group-hover:text-white leading-none">
              {action.label}
            </span>
          </button>
        ))}
      </div>
    </Card>
  );
}
