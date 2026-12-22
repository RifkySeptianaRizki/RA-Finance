import * as React from "react";
import { Download, Share } from "lucide-react";
import { cn } from "@/lib/utils";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

// Keep captured event at module level so lazy route navigation never misses it.
let cachedDeferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function notify() {
  for (const fn of listeners) fn();
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    cachedDeferredPrompt = e as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    cachedDeferredPrompt = null;
    notify();
  });
}

function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean(
      (window.navigator as Navigator & { standalone?: boolean }).standalone,
    )
  );
}

function isIOSSafari(): boolean {
  if (typeof window === "undefined") return false;
  const ua = window.navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isWebkit = /WebKit/i.test(ua);
  const isOtherIOSBrowser = /CriOS|FxiOS|OPiOS|EdgiOS/i.test(ua);
  return isIOS && isWebkit && !isOtherIOSBrowser;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] =
    React.useState<BeforeInstallPromptEvent | null>(cachedDeferredPrompt);
  const [installed, setInstalled] = React.useState(isStandaloneMode);
  const [installing, setInstalling] = React.useState(false);

  React.useEffect(() => {
    const sync = () => {
      setDeferredPrompt(cachedDeferredPrompt);
      setInstalled(isStandaloneMode());
    };
    listeners.add(sync);

    const mq = window.matchMedia("(display-mode: standalone)");
    const onDisplayChange = () => sync();
    mq.addEventListener?.("change", onDisplayChange);

    return () => {
      listeners.delete(sync);
      mq.removeEventListener?.("change", onDisplayChange);
    };
  }, []);

  const install = React.useCallback(async () => {
    const promptEvent = cachedDeferredPrompt ?? deferredPrompt;
    if (!promptEvent || installing) return;
    setInstalling(true);
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === "accepted") {
        cachedDeferredPrompt = null;
        setInstalled(true);
        notify();
      }
    } finally {
      setInstalling(false);
    }
  }, [deferredPrompt, installing]);

  return {
    installed,
    canPrompt: !installed && Boolean(deferredPrompt),
    showIOSHint: !installed && !deferredPrompt && isIOSSafari(),
    installing,
    install,
  };
}

export function InstallPWAButton({
  variant = "pill",
  className,
}: {
  variant?: "pill" | "menu" | "card";
  className?: string;
}) {
  const { installed, canPrompt, showIOSHint, installing, install } =
    usePWAInstall();

  if (installed || (!canPrompt && !showIOSHint)) {
    return null;
  }

  if (variant === "pill") {
    if (!canPrompt) return null;
    return (
      <button
        type="button"
        onClick={() => void install()}
        disabled={installing}
        aria-label="Install Aplikasi"
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/15 px-3 py-1.5 text-xs font-semibold text-primary backdrop-blur-md transition-all hover:bg-primary/25 active:scale-95 disabled:opacity-60",
          className,
        )}
      >
        <Download className="h-3.5 w-3.5" />
        <span>{installing ? "Memasang..." : "Install Aplikasi"}</span>
      </button>
    );
  }

  if (variant === "menu") {
    if (canPrompt) {
      return (
        <button
          type="button"
          onClick={() => void install()}
          disabled={installing}
          className={cn(
            "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-primary transition-colors hover:bg-primary/10 disabled:opacity-60",
            className,
          )}
        >
          <Download className="h-4 w-4 shrink-0" />
          <span>{installing ? "Memasang..." : "Install Aplikasi"}</span>
        </button>
      );
    }

    return (
      <div
        className={cn(
          "flex items-start gap-2.5 rounded-xl bg-primary/10 px-3 py-2.5 text-xs text-white/85",
          className,
        )}
      >
        <Share className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <p className="leading-relaxed">
          Install di iPhone: tekan ikon <span className="font-semibold">Bagikan</span> lalu pilih{" "}
          <span className="font-semibold text-primary">Tambah ke Layar Utama</span>.
        </p>
      </div>
    );
  }

  if (canPrompt) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        disabled={installing}
        className={cn(
          "flex w-full items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-left transition-all hover:bg-primary/15 active:scale-[0.99] disabled:opacity-60",
          className,
        )}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/20 text-primary">
            <Download className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">
              Install Aplikasi
            </p>
            <p className="truncate text-xs text-muted-foreground">
              Buka RA Finance langsung dari layar utama
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-primary px-3 py-1 text-xs font-bold text-slate-950">
          {installing ? "..." : "Install"}
        </span>
      </button>
    );
  }

  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-2xl border border-primary/25 bg-primary/[0.08] px-4 py-3 text-xs text-white/85",
        className,
      )}
    >
      <Share className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
      <p className="leading-relaxed">
        Install di Safari iOS: ketuk <span className="font-semibold">Bagikan</span> lalu pilih{" "}
        <span className="font-semibold text-primary">Tambah ke Layar Utama</span>.
      </p>
    </div>
  );
}
