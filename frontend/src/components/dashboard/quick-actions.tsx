import { ArrowDownLeft, ArrowUpDown, ArrowUpRight, Wallet } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useTransactionModal } from "@/components/transactions/transaction-modal-context";

export function QuickActions() {
  const { open } = useTransactionModal();
  const navigate = useNavigate();

  const actions = [
    {
      label: "Masuk",
      icon: ArrowDownLeft,
      onClick: () => open({ type: "income" }),
      badgeClass:
        "border-primary/25 bg-primary/[0.14] text-primary group-hover:border-primary/45 group-hover:bg-primary/20",
    },
    {
      label: "Keluar",
      icon: ArrowUpRight,
      onClick: () => open({ type: "expense" }),
      badgeClass:
        "border-rose-400/20 bg-rose-500/[0.12] text-rose-400 group-hover:border-rose-400/40 group-hover:bg-rose-500/[0.18]",
    },
    {
      label: "Transfer",
      icon: ArrowUpDown,
      onClick: () => open({ type: "transfer" }),
      badgeClass:
        "border-white/[0.14] bg-white/[0.06] text-white/90 group-hover:border-white/25 group-hover:bg-white/[0.11]",
    },
    {
      label: "Dompet",
      icon: Wallet,
      onClick: () => navigate("/accounts"),
      badgeClass:
        "border-white/[0.14] bg-white/[0.06] text-white/90 group-hover:border-primary/35 group-hover:text-primary group-hover:bg-white/[0.10]",
    },
  ];

  return (
    <div
      className="relative overflow-hidden rounded-3xl border border-white/[0.12] px-2 py-2.5 sm:px-3 sm:py-3 backdrop-blur-xl shadow-[0_12px_30px_-10px_rgba(0,0,0,0.55),inset_0_1px_1px_rgba(255,255,255,0.16)]"
      style={{
        background:
          "linear-gradient(180deg, rgba(164, 224, 28, 0.09) 0%, rgba(18, 22, 15, 0.88) 45%, rgba(11, 13, 10, 0.94) 100%)",
      }}
    >
      <div className="grid grid-cols-4 gap-1 sm:gap-2">
        {actions.map((action) => (
          <button
            key={action.label}
            type="button"
            onClick={action.onClick}
            className="group flex flex-col items-center justify-center gap-2 rounded-2xl px-1 py-1.5 text-center transition-colors duration-200 hover:bg-white/[0.04] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            <div
              className={cn(
                "flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-2xl border backdrop-blur-md shadow-[inset_0_1px_1px_rgba(255,255,255,0.16)] transition-all duration-200 group-hover:scale-105",
                action.badgeClass,
              )}
            >
              <action.icon
                className="h-[18px] w-[18px] sm:h-5 sm:w-5"
                strokeWidth={2.15}
              />
            </div>
            <span className="text-[11px] sm:text-xs font-medium tracking-wide text-white/80 transition-colors group-hover:text-white leading-none">
              {action.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
