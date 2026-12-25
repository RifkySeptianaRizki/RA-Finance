const ENTRANCE_DURATION_MS = 720;
const STRICT_MODE_WINDOW_MS = 32;

let bootOpacity = 0;
let entranceStartedAt: number | null = null;

/**
 * Reads the initial HTML boot brand opacity before React replaces `#root`,
 * so the fade-in continues seamlessly without restarting or blinking.
 */
export function captureBootOpacity() {
  if (typeof document === "undefined") return;
  const el = document.getElementById("boot-brand");
  if (!el) return;
  const parsed = Number.parseFloat(window.getComputedStyle(el).opacity);
  bootOpacity = Number.isFinite(parsed) ? Math.min(1, Math.max(0, parsed)) : 0;
}

export function getBrandEntrance() {
  const now = typeof performance !== "undefined" ? performance.now() : Date.now();

  if (entranceStartedAt === null || now - entranceStartedAt <= STRICT_MODE_WINDOW_MS) {
    if (entranceStartedAt === null) {
      entranceStartedAt = now;
    }
    const progress = bootOpacity;
    return {
      progress,
      durationSec: Math.max(0, (ENTRANCE_DURATION_MS * (1 - progress)) / 1000),
    };
  }

  const elapsed = Math.max(0, now - entranceStartedAt);
  const progress = Math.min(
    1,
    bootOpacity + (elapsed / ENTRANCE_DURATION_MS) * (1 - bootOpacity),
  );

  return {
    progress: progress >= 0.98 ? 1 : progress,
    durationSec:
      progress >= 0.98
        ? 0
        : Math.max(0, (ENTRANCE_DURATION_MS * (1 - progress)) / 1000),
  };
}
