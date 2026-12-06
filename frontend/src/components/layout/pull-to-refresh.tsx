import * as React from "react";
import { onlineManager, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { withTimeout } from "@/lib/fetch-with-timeout";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const PULL_DEADZONE_PX = 10;
const TRIGGER_THRESHOLD_PX = 68;
const MAX_PULL_PX = 96;
const REFRESH_HOLD_PX = 52;
const REFRESH_TIMEOUT_MS = 12_000;

function hasScrolledVerticalAncestor(
  target: EventTarget | null,
  boundary: HTMLElement | null,
): boolean {
  let node = target instanceof HTMLElement ? target : null;
  while (node && node !== boundary) {
    if (node.scrollTop > 0 && node.scrollHeight > node.clientHeight) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}

function isInteractiveTouchTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest(
      'input, textarea, select, [role="dialog"], [data-radix-popper-content-wrapper], [data-no-ptr="true"]',
    ),
  );
}

/** Applies rubber-band resistance so long pulls feel responsive without overshooting. */
function dampPull(rawDeltaY: number): number {
  const effective = Math.max(0, rawDeltaY - PULL_DEADZONE_PX);
  if (effective === 0) return 0;
  return Math.min(MAX_PULL_PX, Math.round(effective * 0.48));
}

export function PullToRefresh({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const containerRef = React.useRef<HTMLDivElement | null>(null);

  const [pullY, setPullY] = React.useState(0);
  const [dragging, setDragging] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);
  const [animatingReset, setAnimatingReset] = React.useState(false);

  const pullYRef = React.useRef(0);
  const refreshingRef = React.useRef(false);
  const resetTimerRef = React.useRef<number | null>(null);

  const updatePull = React.useCallback((next: number, animateBack = false) => {
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
    if (animateBack && pullYRef.current > 0 && next === 0) {
      setAnimatingReset(true);
      resetTimerRef.current = window.setTimeout(() => {
        setAnimatingReset(false);
        resetTimerRef.current = null;
      }, 280);
    } else if (next > 0) {
      setAnimatingReset(false);
    }
    pullYRef.current = next;
    setPullY(next);
  }, []);

  React.useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const triggerRefresh = React.useCallback(async () => {
    if (refreshingRef.current) return;
    refreshingRef.current = true;
    setRefreshing(true);
    setDragging(false);
    updatePull(REFRESH_HOLD_PX);

    try {
      onlineManager.setOnline(
        typeof navigator === "undefined" ? true : navigator.onLine !== false,
      );

      // Silently check for updated Service Worker builds in PWA mode.
      if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
        void navigator.serviceWorker
          .getRegistration()
          .then((reg) => reg?.update())
          .catch(() => undefined);
      }

      const minDelay = new Promise((r) => window.setTimeout(r, 450));
      const syncSession = withTimeout(
        supabase.auth.getSession(),
        8_000,
        "Pembaruan sesi habis waktu.",
      ).catch(() => undefined);

      const refetchActive = withTimeout(
        queryClient.invalidateQueries(),
        REFRESH_TIMEOUT_MS,
        "Muat ulang data habis waktu.",
      );

      const [, , refetchRes] = await Promise.allSettled([
        minDelay,
        syncSession,
        refetchActive,
      ]);

      if (refetchRes.status === "rejected") {
        toast.error("Gagal Menyegarkan", {
          id: "ptr-toast",
          description:
            refetchRes.reason instanceof Error
              ? refetchRes.reason.message
              : "Periksa koneksi internet Anda lalu tarik ulang.",
        });
      }
    } finally {
      refreshingRef.current = false;
      setRefreshing(false);
      updatePull(0, true);
    }
  }, [queryClient, updatePull]);

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let active = false;
    let lockedAxis: "vertical" | "horizontal" | null = null;
    let startX = 0;
    let startY = 0;

    const resetGesture = () => {
      active = false;
      lockedAxis = null;
      setDragging(false);
      if (!refreshingRef.current && pullYRef.current !== 0) {
        updatePull(0, true);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (refreshingRef.current) return;
      if (e.touches.length !== 1) return;
      if (document.body.hasAttribute("data-scroll-locked")) return;
      if (window.scrollY > 1 || document.documentElement.scrollTop > 1) return;
      if (isInteractiveTouchTarget(e.target)) return;
      if (hasScrolledVerticalAncestor(e.target, el)) return;

      active = true;
      lockedAxis = null;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!active || refreshingRef.current) return;
      if (e.touches.length !== 1) {
        resetGesture();
        return;
      }

      const touch = e.touches[0];
      const deltaX = touch.clientX - startX;
      const deltaY = touch.clientY - startY;

      if (lockedAxis === null) {
        if (Math.abs(deltaX) < 6 && Math.abs(deltaY) < 6) return;
        if (deltaY <= 0 || Math.abs(deltaX) > Math.abs(deltaY)) {
          resetGesture();
          return;
        }
        lockedAxis = "vertical";
      }

      if (window.scrollY > 1 || document.documentElement.scrollTop > 1) {
        resetGesture();
        return;
      }

      const damped = dampPull(deltaY);
      if (damped > 0) {
        if (e.cancelable) e.preventDefault();
        setDragging(true);
        updatePull(damped);
      }
    };

    const onTouchEnd = () => {
      if (!active) return;
      const pulled = pullYRef.current;
      active = false;
      lockedAxis = null;
      setDragging(false);

      if (pulled >= TRIGGER_THRESHOLD_PX) {
        void triggerRefresh();
      } else if (pulled > 0) {
        updatePull(0, true);
      }
    };

    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd, { passive: true });
    el.addEventListener("touchcancel", resetGesture, { passive: true });

    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", resetGesture);
    };
  }, [triggerRefresh, updatePull]);

  const readyToTrigger = pullY >= TRIGGER_THRESHOLD_PX;
  const visible = refreshing || pullY > 4;
  const progress = Math.min(1, pullY / TRIGGER_THRESHOLD_PX);

  return (
    <div ref={containerRef} className="relative min-w-0">
      {/* Floating Liquid Glass Pull-to-Refresh indicator */}
      <div
        aria-live="polite"
        className={cn(
          "pointer-events-none absolute inset-x-0 top-2 z-20 flex justify-center transition-opacity duration-200",
          visible ? "opacity-100" : "opacity-0",
        )}
        style={{
          transform: `translateY(${Math.max(0, pullY - 40)}px) scale(${
            refreshing ? 1 : 0.85 + progress * 0.15
          })`,
        }}
      >
        <div
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold backdrop-blur-xl shadow-[0_10px_24px_-6px_rgba(0,0,0,0.65),inset_0_1px_1px_rgba(255,255,255,0.2)] transition-colors duration-200",
            refreshing || readyToTrigger
              ? "border-primary/40 bg-[#12190c]/90 text-primary"
              : "border-white/15 bg-[#101310]/85 text-white/80",
          )}
        >
          {refreshing ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
              <span>Menyegarkan data...</span>
            </>
          ) : readyToTrigger ? (
            <>
              <RefreshCw className="h-3.5 w-3.5 text-primary transition-transform duration-200 rotate-180" />
              <span>Lepaskan untuk segarkan</span>
            </>
          ) : (
            <>
              <ArrowDown
                className="h-3.5 w-3.5 text-white/75 transition-transform duration-150"
                style={{ transform: `rotate(${Math.round(progress * 180)}deg)` }}
              />
              <span>Tarik untuk segarkan</span>
            </>
          )}
        </div>
      </div>

      <div
        style={{
          transform:
            pullY > 0 || animatingReset
              ? `translate3d(0, ${pullY}px, 0)`
              : undefined,
          transition: dragging
            ? "none"
            : "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {children}
      </div>
    </div>
  );
}
