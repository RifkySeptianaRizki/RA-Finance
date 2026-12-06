import type { AccountType, CategoryKind } from "@/types/database";

export const ACCOUNT_TYPE_META: Record<
  AccountType,
  { label: string; icon: string; color: string }
> = {
  cash: { label: "Cash", icon: "wallet", color: "#22c55e" },
  bank: { label: "Bank", icon: "landmark", color: "#3b82f6" },
  ewallet: { label: "E-Wallet", icon: "smartphone", color: "#06b6d4" },
  credit: { label: "Kartu Kredit", icon: "credit-card", color: "#a855f7" },
  savings: { label: "Tabungan", icon: "piggy-bank", color: "#eab308" },
  other: { label: "Lainnya", icon: "circle-dollar-sign", color: "#64748b" },
};

export const ACCOUNT_TYPE_OPTIONS = (
  Object.keys(ACCOUNT_TYPE_META) as AccountType[]
).map((value) => ({ value, ...ACCOUNT_TYPE_META[value] }));

export const ACCOUNT_COLORS = [
  "#C2F13C",
  "#22c55e",
  "#06b6d4",
  "#3b82f6",
  "#6366f1",
  "#a855f7",
  "#ec4899",
  "#f43f5e",
  "#f97316",
  "#eab308",
];

export const DEFAULT_CATEGORIES: {
  name: string;
  type: CategoryKind;
  icon_name: string;
}[] = [
  { name: "Makan & Minum", type: "expense", icon_name: "utensils" },
  { name: "Transportasi", type: "expense", icon_name: "car" },
  { name: "Belanja", type: "expense", icon_name: "shopping-bag" },
  { name: "Tagihan", type: "expense", icon_name: "receipt" },
  { name: "Hiburan", type: "expense", icon_name: "clapperboard" },
  { name: "Kesehatan", type: "expense", icon_name: "heart-pulse" },
  { name: "Pendidikan", type: "expense", icon_name: "graduation-cap" },
  { name: "Lainnya", type: "expense", icon_name: "ellipsis" },
  { name: "Gaji", type: "income", icon_name: "briefcase" },
  { name: "Bonus", type: "income", icon_name: "gift" },
  { name: "Investasi", type: "income", icon_name: "trending-up" },
  { name: "Pemasukan Lain", type: "income", icon_name: "circle-plus" },
];

export const CATEGORY_ICON_OPTIONS = [
  "utensils",
  "car",
  "shopping-bag",
  "receipt",
  "clapperboard",
  "heart-pulse",
  "graduation-cap",
  "briefcase",
  "gift",
  "trending-up",
  "piggy-bank",
  "wallet",
  "coins",
  "home",
  "plane",
  "coffee",
  "gamepad-2",
  "shirt",
  "dumbbell",
  "paw-print",
  "baby",
  "cigarette",
  "zap",
  "wifi",
  "circle-plus",
  "ellipsis",
];

export const TRANSACTION_TYPE_META = {
  income: { label: "Pemasukan", color: "hsl(var(--primary))" },
  expense: { label: "Pengeluaran", color: "hsl(var(--destructive))" },
  transfer: { label: "Transfer", color: "#3b82f6" },
} as const;

export const NAV_ITEMS = [
  { href: "/", label: "Beranda", icon: "home" },
  { href: "/transactions", label: "Transaksi", icon: "arrow-left-right" },
  { href: "/accounts", label: "Dompet", icon: "wallet" },
  { href: "/budgets", label: "Anggaran", icon: "target" },
] as const;
