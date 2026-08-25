"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, Wallet } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransactionModal } from "@/components/transactions/transaction-modal-context";

/**
 * Circular QuickActions matching reference image with sidebar primary lime gradient:
 * - Masuk: ArrowDown (↓)
 * - Keluar: ArrowUp (↑)
 * - Transfer: ArrowUpDown (⇅)
 * - Dompet: Wallet
 * Styled with 3D dark glass circles and text-primary icons.
 */
export function QuickActions() {
  const { open } = useTransactionModal();
  const router = useRouter();

  const actions = [
    {
      label: "Masuk",
      icon: ArrowDown,
      onClick: () => open({ type: "income" }),
    },
    {
      label: "Keluar",
      icon: ArrowUp,
      onClick: () => open({ type: "expense" }),
    },
    {
      label: "Transfer",
      icon: ArrowUpDown,
      onClick: () => open({ type: "transfer" }),
    },
    {
      label: "Dompet",
      icon: Wallet,
      onClick: () => router.push("/accounts"),
    },
  ];

  return (
    <div className="grid grid-cols-4 gap-2 sm:gap-4 py-2">
      {actions.map((action) => (
        <button
          key={action.label}
          onClick={action.onClick}
          className="group flex flex-col items-center gap-2 text-center focus:outline-none"
        >
          {/* 3D Circular Glass Button with Sidebar Primary Lime Green Gradient */}
          <div className="relative flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full border border-primary/30 bg-gradient-to-b from-primary/20 via-emerald-950/40 to-[#0c140d] shadow-[0_8px_20px_-4px_rgba(0,0,0,0.5)] backdrop-blur-xl transition-all duration-200 group-hover:border-primary/50 group-hover:from-primary/30 group-hover:scale-105 group-active:scale-95">
            <action.icon className="h-5.5 w-5.5 sm:h-6 sm:w-6 text-primary transition-transform group-hover:scale-110" strokeWidth={2.4} />
          </div>

          {/* Text Label Directly Below */}
          <span className="text-xs font-semibold tracking-wide text-white/90 transition-colors group-hover:text-primary">
            {action.label}
          </span>
        </button>
      ))}
    </div>
  );
}
