"use client";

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
  Calendar,
  Loader2,
  Circle,
  Cigarette,
  type LucideProps,
} from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Central icon registry. Components reference icons by string name (as stored
 * in the DB, e.g. `icon_name = "wallet"`) which keeps data serializable and
 * avoids passing React components through Server Component boundaries.
 */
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
};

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
};

export type IconName = keyof typeof REGISTRY | keyof typeof BRAND_IMAGES | (string & {});

export function Icon({
  name,
  className,
  style,
  ...props
}: { name?: IconName | null } & Omit<LucideProps, "name">) {
  if (name && BRAND_IMAGES[name as string]) {
    // Brand images have built-in padding and white backgrounds, so they need to be rendered
    // larger than generic Lucide icons. We override the small sizes with larger explicit ones.
    const isSmall = className?.includes("h-4") || className?.includes("h-5");
    const isMedium = className?.includes("h-6");
    const sizeOverride = isSmall ? "h-8 w-8" : isMedium ? "h-10 w-10" : "h-12 w-12";
    const cleanedClassName = className?.replace(/h-\d+/g, "")?.replace(/w-\d+/g, "");

    return (
      <img
        src={BRAND_IMAGES[name as string]}
        alt={name as string}
        className={cn(
          "object-contain rounded-full bg-white shadow-sm ring-1 ring-black/5",
          cleanedClassName,
          sizeOverride
        )}
        style={style}
      />
    );
  }

  const Cmp = (name && REGISTRY[name as string]) || Circle;
  return <Cmp className={className} style={style} {...props} />;
}
