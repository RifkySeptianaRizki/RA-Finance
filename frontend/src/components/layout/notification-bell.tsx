import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  BellOff,
  CheckCheck,
  CheckCircle2,
  Info,
  Trash2,
} from "lucide-react";
import {
  useNotifications,
  type AppNotification,
  type NotificationTone,
} from "@/contexts/NotificationContext";
import { useIsDesktop } from "@/hooks/use-media-query";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { NotificationListSkeleton } from "@/components/ui/page-skeletons";
import { cn } from "@/lib/utils";

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Baru saja";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} mnt`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hr`;
  return new Date(ts).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
  });
}

function ToneIcon({ tone }: { tone: NotificationTone }) {
  switch (tone) {
    case "danger":
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
          <AlertCircle className="h-4 w-4" />
        </span>
      );
    case "warning":
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300">
          <AlertTriangle className="h-4 w-4" />
        </span>
      );
    case "info":
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-400/15 text-sky-300">
          <Info className="h-4 w-4" />
        </span>
      );
    default:
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
          <CheckCircle2 className="h-4 w-4" />
        </span>
      );
  }
}

function dotColor(tone: NotificationTone): string {
  if (tone === "danger") return "bg-rose-400";
  if (tone === "warning") return "bg-amber-400";
  if (tone === "info") return "bg-sky-400";
  return "bg-primary";
}

function NotificationRow({
  item,
  onSelect,
}: {
  item: AppNotification;
  onSelect: (item: AppNotification) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className={cn(
        "group flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors",
        item.read
          ? "opacity-70 hover:bg-white/[0.04] hover:opacity-100"
          : "bg-white/[0.05] hover:bg-white/[0.09]",
      )}
    >
      <ToneIcon tone={item.tone} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[13px] font-semibold text-foreground group-hover:text-primary transition-colors">
            {item.title}
          </p>
          <div className="flex shrink-0 items-center gap-1.5">
            <span className="text-[10.5px] text-white/45 tabular-nums">
              {item.source === "alert"
                ? "Aktif"
                : formatRelativeTime(item.createdAt)}
            </span>
            {!item.read && (
              <span
                className={cn("h-1.5 w-1.5 rounded-full", dotColor(item.tone))}
              />
            )}
          </div>
        </div>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {item.message}
        </p>
      </div>
    </button>
  );
}

function NotificationPanelBody({
  onClose,
  showTitle = false,
}: {
  onClose: () => void;
  showTitle?: boolean;
}) {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    isLoading,
    markAsRead,
    markAllRead,
    clearActivity,
  } = useNotifications();

  const alerts = notifications.filter((n) => n.source === "alert");
  const activities = notifications.filter((n) => n.source === "activity");

  function handleSelect(item: AppNotification) {
    markAsRead(item.id);
    onClose();
    if (item.href) {
      navigate(item.href);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-2.5">
        <div className="flex items-center gap-2">
          {showTitle && (
            <h3 className="text-sm font-bold tracking-tight">Notifikasi</h3>
          )}
          {unreadCount > 0 && (
            <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold text-primary tabular-nums">
              {unreadCount} baru
            </span>
          )}
          {!showTitle && unreadCount === 0 && (
            <span className="text-xs text-muted-foreground">
              Semua terbaca
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:opacity-80"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Baca semua
            </button>
          )}
          {activities.length > 0 && (
            <button
              type="button"
              onClick={clearActivity}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-destructive transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus
            </button>
          )}
        </div>
      </div>

      {isLoading && notifications.length === 0 ? (
        <NotificationListSkeleton rows={3} />
      ) : notifications.length === 0 ? (
        <div className="flex flex-col items-center gap-1.5 py-6 text-center">
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/[0.05] text-muted-foreground">
            <BellOff className="h-4 w-4" />
          </span>
          <p className="text-sm font-semibold text-foreground">
            Tidak ada notifikasi
          </p>
          <p className="max-w-[210px] text-xs text-muted-foreground">
            Info anggaran & aktivitas terbaru muncul di sini.
          </p>
        </div>
      ) : (
        <div className="max-h-[60vh] md:max-h-[360px] space-y-4 overflow-y-auto pr-0.5 scrollbar-thin">
          {alerts.length > 0 && (
            <div className="space-y-2">
              <p className="px-1 text-[10px] font-bold uppercase tracking-wider text-white/45">
                Anggaran & Siklus
              </p>
              <div className="space-y-2">
                {alerts.map((item) => (
                  <NotificationRow
                    key={item.id}
                    item={item}
                    onSelect={handleSelect}
                  />
                ))}
              </div>
            </div>
          )}

          {activities.length > 0 && (
            <div className="space-y-2">
              <p className="px-1 text-[10px] font-bold uppercase tracking-wider text-white/45">
                Aktivitas
              </p>
              <div className="space-y-2">
                {activities.map((item) => (
                  <NotificationRow
                    key={item.id}
                    item={item}
                    onSelect={handleSelect}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function NotificationBell({
  variant = "desktop",
}: {
  variant?: "mobile" | "desktop";
}) {
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const isDesktop = useIsDesktop();
  const { unreadCount, hasUrgentUnread } = useNotifications();

  React.useEffect(() => {
    if (!open || !isDesktop) return;
    function onPointerDown(e: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, isDesktop]);

  const triggerClass =
    variant === "mobile"
      ? "relative flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white/85 transition-all hover:bg-white/15 active:scale-95"
      : "relative flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground";

  const badgeDot = unreadCount > 0 && (
    <span
      className={cn(
        "pointer-events-none absolute flex items-center justify-center rounded-full border-[1.5px] border-[#121212] text-[9px] font-extrabold leading-none shadow-sm",
        unreadCount > 1
          ? "-right-1 -top-1 h-4 min-w-[16px] px-1"
          : "right-0.5 top-0.5 h-2.5 w-2.5",
        hasUrgentUnread
          ? "bg-destructive text-white"
          : "bg-primary text-slate-950",
      )}
    >
      {unreadCount > 1 ? (unreadCount > 9 ? "9+" : unreadCount) : null}
    </span>
  );

  if (isDesktop) {
    return (
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Notifikasi"
          aria-expanded={open}
          title="Notifikasi"
          className={triggerClass}
        >
          <Bell className="h-4 w-4" />
          {badgeDot}
        </button>

        {open && (
          <div className="absolute right-0 top-11 z-50 w-80 sm:w-[360px] rounded-3xl border border-white/[0.14] bg-[#121512]/[0.97] p-3.5 shadow-[0_20px_50px_rgba(0,0,0,0.85),inset_0_1px_1px_rgba(255,255,255,0.14)] backdrop-blur-2xl animate-in fade-in zoom-in-95 duration-150">
            <NotificationPanelBody
              showTitle
              onClose={() => setOpen(false)}
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Notifikasi"
        className={triggerClass}
      >
        <Bell className="h-4 w-4" />
        {badgeDot}
      </button>

      <ResponsiveModal
        open={open}
        onOpenChange={setOpen}
        title="Notifikasi"
      >
        <div className="pb-4">
          <NotificationPanelBody onClose={() => setOpen(false)} />
        </div>
      </ResponsiveModal>
    </>
  );
}
