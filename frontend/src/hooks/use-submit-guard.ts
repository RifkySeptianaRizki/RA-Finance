import * as React from "react";
import { ApiError } from "@/api/client";

export const TOAST_DURATION_MS = 3600;

/**
 * Prevents synchronous double-submissions while a request is in flight.
 * - Immediately unlocks upon successful completion so users can record consecutive transactions fast.
 * - Applies cooldown strictly on validation warnings, errors, or HTTP 429 (Retry-After).
 */
export function useSubmitGuard(defaultLockMs = TOAST_DURATION_MS) {
  const inFlightRef = React.useRef(false);
  const lockedUntilRef = React.useRef(0);
  const hardLockUntilRef = React.useRef(0);
  const timerRef = React.useRef<number | null>(null);
  const intervalRef = React.useRef<number | null>(null);

  const [locked, setLocked] = React.useState(false);
  const [cooldownSec, setCooldownSec] = React.useState(0);

  const clearTimers = React.useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  React.useEffect(() => clearTimers, [clearTimers]);

  const scheduleTick = React.useCallback(() => {
    clearTimers();
    const updateRemaining = () => {
      const now = Date.now();
      const target = Math.max(lockedUntilRef.current, hardLockUntilRef.current);
      const remainingMs = target - now;
      if (remainingMs <= 0) {
        clearTimers();
        lockedUntilRef.current = 0;
        hardLockUntilRef.current = 0;
        setCooldownSec(0);
        if (!inFlightRef.current) {
          setLocked(false);
        }
        return;
      }
      setCooldownSec(remainingMs >= 1000 ? Math.ceil(remainingMs / 1000) : 0);
      timerRef.current = window.setTimeout(
        updateRemaining,
        Math.min(remainingMs + 16, 1000),
      );
    };

    updateRemaining();
    intervalRef.current = window.setInterval(updateRemaining, 250);
  }, [clearTimers]);

  const lockFor = React.useCallback(
    (ms: number, hard = false) => {
      if (ms <= 0) return;
      const target = Date.now() + ms;
      lockedUntilRef.current = Math.max(lockedUntilRef.current, target);
      if (hard) {
        hardLockUntilRef.current = Math.max(hardLockUntilRef.current, target);
      }
      setLocked(true);
      scheduleTick();
    },
    [scheduleTick],
  );

  const unlock = React.useCallback(() => {
    const now = Date.now();
    if (now < hardLockUntilRef.current) {
      lockedUntilRef.current = hardLockUntilRef.current;
      scheduleTick();
      return;
    }
    clearTimers();
    lockedUntilRef.current = 0;
    setCooldownSec(0);
    if (!inFlightRef.current) {
      setLocked(false);
    }
  }, [clearTimers, scheduleTick]);

  const toastProps = React.useCallback(
    (id: string) => ({
      id,
      duration: defaultLockMs,
      onDismiss: unlock,
      onAutoClose: unlock,
    }),
    [defaultLockMs, unlock],
  );

  const canAttempt = React.useCallback(() => {
    if (inFlightRef.current) return false;
    const now = Date.now();
    if (now < lockedUntilRef.current || now < hardLockUntilRef.current) {
      return false;
    }
    return true;
  }, []);

  const handleError = React.useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 429) {
        const ms = Math.max(defaultLockMs, (err.retryAfter ?? 3) * 1000);
        lockFor(ms, true);
        return true;
      }
      lockFor(defaultLockMs);
      return false;
    },
    [defaultLockMs, lockFor],
  );

  const run = React.useCallback(
    async (fn: () => Promise<void>) => {
      if (!canAttempt()) return;
      inFlightRef.current = true;
      setLocked(true);
      try {
        await fn();
      } finally {
        inFlightRef.current = false;
        const now = Date.now();
        if (now >= lockedUntilRef.current && now >= hardLockUntilRef.current) {
          unlock();
        } else {
          scheduleTick();
        }
      }
    },
    [canAttempt, scheduleTick, unlock],
  );

  return {
    locked,
    cooldownSec,
    canAttempt,
    lockFor,
    unlock,
    toastProps,
    handleError,
    run,
  };
}
