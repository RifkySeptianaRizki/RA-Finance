import { cn } from "@/lib/utils";

/** Simple shimmer placeholder for loading states. */
function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-2xl bg-secondary/70", className)}
      {...props}
    />
  );
}

export { Skeleton };
