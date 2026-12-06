import * as React from "react";
import {
  Wallet,
  Landmark,
  Smartphone,
  CreditCard,
  PiggyBank,
  CircleDollarSign,
  Utensils,
  Car,
  ShoppingBag,
  Receipt,
  Clapperboard,
  HeartPulse,
  GraduationCap,
  Briefcase,
  Gift,
  TrendingUp,
  TrendingDown,
  Ellipsis,
  CirclePlus,
  Home,
  Plane,
  Coffee,
  Gamepad2,
  Shirt,
  Dumbbell,
  PawPrint,
  Baby,
  LayoutDashboard,
  ArrowLeftRight,
  Target,
  ArrowUpRight,
  ArrowDownLeft,
  Plus,
  Minus,
  X,
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  Check,
  Eye,
  EyeOff,
  Trash2,
  Pencil,
  LogOut,
  Settings,
  User,
  HelpCircle,
  ArrowUp,
  ArrowDown,
  Banknote,
  Send,
  HandCoins,
  MoreHorizontal,
  Sparkles,
  ShieldCheck,
  Cigarette,
  Coins,
  DollarSign,
  Tag,
  Tags,
  Building,
  Building2,
  Bed,
  Flame,
  Zap,
  Wifi,
  Tv,
  Music,
  BookOpen,
  Wrench,
  Scissors,
  Pill,
  Bus,
  Fuel,
  ShoppingCart,
  KeyRound,
  type LucideProps,
} from "lucide-react";

import { cn } from "@/lib/utils";

const REGISTRY: Record<string, React.ComponentType<LucideProps>> = {
  wallet: Wallet,
  landmark: Landmark,
  smartphone: Smartphone,
  "credit-card": CreditCard,
  "piggy-bank": PiggyBank,
  "circle-dollar-sign": CircleDollarSign,
  utensils: Utensils,
  car: Car,
  "shopping-bag": ShoppingBag,
  receipt: Receipt,
  clapperboard: Clapperboard,
  "heart-pulse": HeartPulse,
  "graduation-cap": GraduationCap,
  briefcase: Briefcase,
  gift: Gift,
  "trending-up": TrendingUp,
  "trending-down": TrendingDown,
  ellipsis: Ellipsis,
  "circle-plus": CirclePlus,
  home: Home,
  plane: Plane,
  coffee: Coffee,
  "gamepad-2": Gamepad2,
  shirt: Shirt,
  dumbbell: Dumbbell,
  "paw-print": PawPrint,
  baby: Baby,
  "layout-dashboard": LayoutDashboard,
  "arrow-left-right": ArrowLeftRight,
  target: Target,
  "arrow-up-right": ArrowUpRight,
  "arrow-down-left": ArrowDownLeft,
  plus: Plus,
  minus: Minus,
  x: X,
  "chevron-right": ChevronRight,
  "chevron-down": ChevronDown,
  "chevron-left": ChevronLeft,
  check: Check,
  eye: Eye,
  "eye-off": EyeOff,
  "trash-2": Trash2,
  pencil: Pencil,
  "log-out": LogOut,
  settings: Settings,
  user: User,
  "help-circle": HelpCircle,
  "arrow-up": ArrowUp,
  "arrow-down": ArrowDown,
  banknote: Banknote,
  send: Send,
  "hand-coins": HandCoins,
  "more-horizontal": MoreHorizontal,
  sparkles: Sparkles,
  "shield-check": ShieldCheck,
  cigarette: Cigarette,
  coins: Coins,
  "dollar-sign": DollarSign,
  tag: Tag,
  tags: Tags,
  building: Building,
  "building-2": Building2,
  bed: Bed,
  flame: Flame,
  zap: Zap,
  wifi: Wifi,
  tv: Tv,
  music: Music,
  "book-open": BookOpen,
  book: BookOpen,
  wrench: Wrench,
  scissors: Scissors,
  pill: Pill,
  bus: Bus,
  fuel: Fuel,
  "shopping-cart": ShoppingCart,
  "key-round": KeyRound,
  key: KeyRound,
};

function normalizeIconName(name: string): string {
  return name
    .trim()
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/[_\s]+/g, "-")
    .toLowerCase();
}

export const BRAND_IMAGES: Record<string, string> = {
  mastercard: "/Card Payment/Mastercard.png",
  visa: "/Card Payment/VISA.png",
  dana: "/E-Wallet/DANA.svg",
  gopay: "/E-Wallet/Gopay.png",
  ovo: "/E-Wallet/OVO.png",
  shopeepay: "/E-Wallet/Shopee-Pay.png",
  seabank: "/E-Wallet/seabank.png",
  bca: "/bank/bca.png",
  bjb: "/bank/bjb.png",
  bni: "/bank/bni.png",
  bri: "/bank/bri.png",
  bsi: "/bank/bsi.png",
};

export type IconName = keyof typeof REGISTRY | keyof typeof BRAND_IMAGES | (string & {});

export function Icon({
  name,
  className,
  style,
  ...props
}: { name?: IconName | null } & Omit<LucideProps, "name">) {
  const normalized = typeof name === "string" ? normalizeIconName(name) : "";
  if (normalized && BRAND_IMAGES[normalized]) {
    const isTiny = className?.includes("h-3");
    const isSelect = className?.includes("h-4");
    const isSmall = className?.includes("h-5");
    const isMedium = className?.includes("h-6");
    const sizeOverride = isTiny
      ? "h-4 w-4"
      : isSelect
        ? "h-5 w-5"
        : isSmall
          ? "h-7 w-7"
          : isMedium
            ? "h-9 w-9"
            : "h-11 w-11";
    const cleanedClassName = className
      ?.replace(/h-[\d.]+/g, "")
      ?.replace(/w-[\d.]+/g, "");

    return (
      <img
        src={BRAND_IMAGES[normalized]}
        alt={normalized}
        loading="lazy"
        decoding="async"
        className={cn(
          "shrink-0 object-contain rounded-full bg-white p-0.5 shadow-sm ring-1 ring-black/5",
          cleanedClassName,
          sizeOverride,
        )}
        style={style}
      />
    );
  }

  const Cmp = (normalized && REGISTRY[normalized]) || CircleDollarSign;
  return (
    <Cmp
      className={cn("shrink-0", className)}
      style={style}
      {...props}
    />
  );
}
