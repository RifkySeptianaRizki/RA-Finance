import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge Tailwind class names while resolving conflicts.
 * Standard shadcn/ui helper: `cn("p-2", condition && "p-4")`.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
