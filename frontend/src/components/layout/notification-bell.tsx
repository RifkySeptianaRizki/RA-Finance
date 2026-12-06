import * as React from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  BellOff,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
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
import { cn } from "@/lib/utils";

function formatRelativeTime(ts: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return "Baru saja";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} mnt lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hari lalu`;
  return new Date(ts).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
  });
}

function ToneIcon({ tone }: { tone: NotificationTone }) {
  switch (tone) {
    case "danger":
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/15 text-rose-400">
          <AlertCircle className="h-4 w-4" />
        </span>
      );
    case "warning":
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-400/15 text-amber-300">
          <AlertTriangle className="h-4 w-4" />
        </span>
      );
    case "info":
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-sky-400/30 bg-sky-400/15 text-sky-300">
          <Info className="h-4 w-4" />
        </span>
      );
    default:
      return (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary/15 text-primary">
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
        "group flex w-full items-start gap-3.5 rounded-2xl border p-3.5 text-left transition-colors",
        item.read
          ? "border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.06]"
          : "border-white/10 bg-white/[0.05] hover:bg-white/[0.08]",
      )}
    >
      <ToneIcon tone={item.tone} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[13px] font-semibold text-foreground group-hover:text-primary transition-colors">
            {item.title}
          </p>
          {!item.read && (
            <span
              className={cn(
                "h-2 w-2 shrink-0 rounded-full",
                dotColor(item.tone),
              )}
            />
          )}
        </div>
        <p className="mt-0.5 text-xs leading-snug text-muted-foreground line-clamp-2">
          {item.message}
        </p>
        <div className="mt-1 flex items-center justify-between text-[11px] text-white/45">
          <span>
            {item.source === "alert" ? "Aktif" : formatRelativeTime(item.createdAt)}
          </span>
          {item.href && (
            <ChevronRight className="h-3.5 w-3.5 opacity-60 group-hover:translate-x-0.5 group-hover:text-primary transition-all" />
          )}
        </div>
      </div>
    </button>
  );
}

function NotificationPanelBody({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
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
    <div className="space-y-3.5">
      {(unreadCount > 0 || activities.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
          <span className="text-xs font-medium text-muted-foreground">
            {unreadCount > 0
              ? `${unreadCount} notifikasi belum dibaca`
              : "Semua sudah dibaca"}
          </span>
          <div className="flex items-center gap-3">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:opacity-80"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Tandai dibaca
              </button>
            )}
            {activities.length > 0 && (
              <button
                type="button"
                onClick={clearActivity}
                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-destructive transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus
              </button>
            )}
          </div>
        </div>
      )}

      {notifications.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-5 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-muted-foreground">
            <BellOff className="h-5 w-5" />
          </span>
          <p className="text-sm font-semibold text-foreground">
            Belum ada notifikasi
          </p>
          <p className="max-w-[230px] text-xs text-muted-foreground">
            Peringatan anggaran, pengingat siklus, dan aktivitas terbaru akan muncul di sini.
          </p>
        </div>
      ) : (
        <div className="max-h-[60vh] md:max-h-[380px] space-y-4 overflow-y-auto pr-0.5 scrollbar-thin">
          {alerts.length > 0 && (
            <div className="space-y-2">
              <p className="px-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Peringatan & Siklus ({alerts.length})
              </p>
              <div className="space-y-2.5">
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
              <p className="px-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Aktivitas Terbaru
              </p>
              <div className="space-y-2.5">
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

  // Close desktop popover on click anywhere outside or Escape key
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
          <div className="absolute right-0 top-11 z-50 w-80 sm:w-96 rounded-3xl border border-white/[0.12] bg-card/95 p-4 shadow-[0_16px_40px_rgba(0,0,0,0.55)] backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150">
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="text-sm font-bold tracking-tight">Notifikasi</h3>
            </div>
            <NotificationPanelBody onClose={() => setOpen(false)} />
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
