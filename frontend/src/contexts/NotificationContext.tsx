import * as React from "react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { useDashboard } from "@/hooks/useFinanceQueries";
import { supabase } from "@/lib/supabase";
import {
  computeCycleProgress,
  formatIDR,
  formatPeriodRange,
} from "@/lib/format";

export type NotificationTone = "success" | "warning" | "danger" | "info";

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  tone: NotificationTone;
  createdAt: number;
  href?: string;
  source: "alert" | "activity";
  read: boolean;
}

interface ActivityPayload {
  id?: string;
  title: string;
  message: string;
  tone?: NotificationTone;
  href?: string;
}

type ActivityListener = (item: AppNotification) => void;
const activityListeners = new Set<ActivityListener>();
const pendingActivityBuffer: AppNotification[] = [];

/** Records an action notification into the Bell Notification Center. */
export function emitActivityNotification(payload: ActivityPayload): void {
  const entry: AppNotification = {
    id:
      payload.id ??
      `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: payload.title,
    message: payload.message,
    tone: payload.tone ?? "success",
    createdAt: Date.now(),
    href: payload.href,
    source: "activity",
    read: false,
  };
  if (activityListeners.size === 0) {
    pendingActivityBuffer.unshift(entry);
    if (pendingActivityBuffer.length > 20) pendingActivityBuffer.length = 20;
    return;
  }
  for (const listener of activityListeners) {
    listener(entry);
  }
}

interface NotificationContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  hasUrgentUnread: boolean;
  isLoading: boolean;
  markAsRead: (id: string) => void;
  markAllRead: () => void;
  clearActivity: () => void;
}

const NotificationContext = React.createContext<NotificationContextValue>({
  notifications: [],
  unreadCount: 0,
  hasUrgentUnread: false,
  isLoading: false,
  markAsRead: () => {},
  markAllRead: () => {},
  clearActivity: () => {},
});

const MAX_ACTIVITY_ITEMS = 20;

function readStorageJSON<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function NotificationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const { data: dashboard, isLoading: dashboardLoading } = useDashboard();

  const userKey = user?.id ?? "anon";
  const activityKey = `mfinance_notifs_activity_${userKey}`;
  const readKey = `mfinance_notifs_read_${userKey}`;
  const clearedAtKey = `mfinance_notifs_cleared_at_${userKey}`;

  const hydratedKeyRef = React.useRef<string>(userKey);
  const remoteClearedAt =
    typeof user?.user_metadata?.notif_cleared_at === "number"
      ? user.user_metadata.notif_cleared_at
      : 0;
  const remoteReadIds = Array.isArray(user?.user_metadata?.notif_read_ids)
    ? (user.user_metadata.notif_read_ids as string[]).filter(
        (id) => typeof id === "string",
      )
    : [];

  const [activityItems, setActivityItems] = React.useState<AppNotification[]>(
    () => readStorageJSON<AppNotification[]>(activityKey, []),
  );
  const [readIds, setReadIds] = React.useState<string[]>(() =>
    Array.from(
      new Set([
        ...readStorageJSON<string[]>(readKey, []),
        ...remoteReadIds,
      ]),
    ).slice(-100),
  );
  const [clearedAt, setClearedAt] = React.useState<number>(() =>
    Math.max(readStorageJSON<number>(clearedAtKey, 0), remoteClearedAt),
  );

  // Sync storage & Supabase user_metadata when authenticated user or remote metadata changes
  React.useEffect(() => {
    hydratedKeyRef.current = userKey;
    const localCleared = readStorageJSON<number>(clearedAtKey, 0);
    const mergedCleared = Math.max(localCleared, remoteClearedAt);
    const localRead = readStorageJSON<string[]>(readKey, []);
    const mergedRead = Array.from(
      new Set([...localRead, ...remoteReadIds]),
    ).slice(-100);

    setActivityItems((prev) => {
      const base =
        prev.length > 0
          ? prev
          : readStorageJSON<AppNotification[]>(activityKey, []);
      return base.filter((item) => item.createdAt > mergedCleared);
    });
    setReadIds(mergedRead);
    setClearedAt(mergedCleared);
  }, [userKey, activityKey, readKey, clearedAtKey, remoteClearedAt, remoteReadIds.join(",")]);

  React.useEffect(() => {
    prevAlertIdsRef.current = null;
  }, [userKey]);

  const syncNotifMetaToCloud = React.useCallback(
    (patch: { notif_cleared_at?: number; notif_read_ids?: string[] }) => {
      if (!user) return;
      void supabase.auth.updateUser({ data: patch }).catch(() => undefined);
    },
    [user],
  );

  React.useEffect(() => {
    if (hydratedKeyRef.current !== userKey) return;
    try {
      window.localStorage.setItem(activityKey, JSON.stringify(activityItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [userKey, activityKey, activityItems]);

  React.useEffect(() => {
    if (hydratedKeyRef.current !== userKey) return;
    try {
      window.localStorage.setItem(readKey, JSON.stringify(readIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [userKey, readKey, readIds]);

  React.useEffect(() => {
    if (hydratedKeyRef.current !== userKey) return;
    try {
      window.localStorage.setItem(clearedAtKey, JSON.stringify(clearedAt));
    } catch {
      // Ignore storage quota errors
    }
  }, [userKey, clearedAtKey, clearedAt]);

  // Subscribe to live mutation activity emissions
  React.useEffect(() => {
    const onActivity: ActivityListener = (entry) => {
      setActivityItems((prev) => {
        const filtered = prev.filter((item) => item.id !== entry.id);
        return [entry, ...filtered].slice(0, MAX_ACTIVITY_ITEMS);
      });
    };
    activityListeners.add(onActivity);
    if (pendingActivityBuffer.length > 0) {
      const drained = pendingActivityBuffer.splice(0, MAX_ACTIVITY_ITEMS);
      setActivityItems((prev) =>
        [...drained, ...prev].slice(0, MAX_ACTIVITY_ITEMS),
      );
    }
    return () => {
      activityListeners.delete(onActivity);
    };
  }, []);

  // Derive smart proactive alerts from live dashboard summary
  const alerts = React.useMemo<AppNotification[]>(() => {
    if (!dashboard) return [];
    const list: AppNotification[] = [];
    const nowTs = Date.now();
    const readSet = new Set(readIds);

    for (const b of dashboard.budgets) {
      if (b.limit_amount <= 0) continue;
      const nature =
        b.expense_nature ?? b.category?.expense_nature ?? "spending_limit";
      const ratio = b.spent / b.limit_amount;
      const pct = Math.round(ratio * 100);
      const catName = b.category?.name ?? "Kategori";

      if (nature === "fixed_bill") {
        if (b.spent >= b.limit_amount) {
          const id = `alert-paid-${b.id}`;
          list.push({
            id,
            title: `${catName} lunas`,
            message: `Terbayar ${formatIDR(b.spent)} (${pct}%)`,
            tone: "success",
            createdAt: nowTs,
            href: "/budgets",
            source: "alert",
            read: readSet.has(id),
          });
        }
        continue;
      }

      if (b.spent > b.limit_amount) {
        const id = `alert-over-${b.id}-${Math.floor(ratio * 10)}`;
        list.push({
          id,
          title: `${catName} terlampaui`,
          message: `${formatIDR(b.spent)} / ${formatIDR(b.limit_amount)} (${pct}%)`,
          tone: "danger",
          createdAt: nowTs,
          href: "/budgets",
          source: "alert",
          read: readSet.has(id),
        });
      } else if (ratio >= 0.85) {
        const id = `alert-near-${b.id}`;
        list.push({
          id,
          title: `${catName} hampir habis`,
          message: `Terpakai ${pct}% · Sisa ${formatIDR(b.limit_amount - b.spent)}`,
          tone: "warning",
          createdAt: nowTs,
          href: "/budgets",
          source: "alert",
          read: readSet.has(id),
        });
      }
    }

    if (dashboard.month_income > 0 && dashboard.month_expense > dashboard.month_income) {
      const id = `alert-deficit-${dashboard.period_start}`;
      list.push({
        id,
        title: "Pengeluaran > pemasukan",
        message: `Selisih -${formatIDR(dashboard.month_expense - dashboard.month_income)} periode ini`,
        tone: "warning",
        createdAt: nowTs,
        href: "/transactions",
        source: "alert",
        read: readSet.has(id),
      });
    }

    const { dayIndex, daysRemaining } = computeCycleProgress(
      dashboard.period_start,
      dashboard.period_end,
    );
    const periodLabel = formatPeriodRange(
      dashboard.period_start,
      dashboard.period_end,
      dashboard.cycle_start_day,
    );

    if (dayIndex === 1 && dashboard.cycle_start_day > 1) {
      const id = `alert-cycle-start-${dashboard.period_start}`;
      list.push({
        id,
        title: "Siklus baru dimulai",
        message: `Periode ${periodLabel}`,
        tone: "info",
        createdAt: nowTs,
        href: "/",
        source: "alert",
        read: readSet.has(id),
      });
    } else if (daysRemaining <= 3) {
      const id = `alert-cycle-end-${dashboard.period_start}-${daysRemaining === 0 ? "last" : "soon"}`;
      list.push({
        id,
        title:
          daysRemaining === 0
            ? "Hari terakhir siklus"
            : `Siklus berakhir ${daysRemaining} hari lagi`,
        message: `Reset tiap tanggal ${dashboard.cycle_start_day}`,
        tone: "info",
        createdAt: nowTs,
        href: "/budgets",
        source: "alert",
        read: readSet.has(id),
      });
    }

    return list;
  }, [dashboard, readIds]);

  // Fire a non-spammy warning toast only when a live update crosses a new budget threshold
  // (wait until `dashboard` is loaded before seeding `prevAlertIdsRef` so page refresh never spams alerts)
  const prevAlertIdsRef = React.useRef<Set<string> | null>(null);
  React.useEffect(() => {
    if (!dashboard) return;
    const currentUrgent = alerts.filter(
      (a) => (a.tone === "danger" || a.tone === "warning") && !a.read,
    );
    if (prevAlertIdsRef.current === null) {
      prevAlertIdsRef.current = new Set(currentUrgent.map((a) => a.id));
      return;
    }
    for (const a of currentUrgent) {
      if (!prevAlertIdsRef.current.has(a.id)) {
        if (a.tone === "danger") {
          toast.error(a.title, { id: a.id, description: a.message });
        } else {
          toast.warning(a.title, { id: a.id, description: a.message });
        }
      }
    }
    prevAlertIdsRef.current = new Set(currentUrgent.map((a) => a.id));
  }, [dashboard, alerts]);

  const syncedTxActivities = React.useMemo<AppNotification[]>(() => {
    const recent = dashboard?.recent_transactions ?? [];
    const readSet = new Set(readIds);
    return recent
      .map((tx) => {
        const ts = Date.parse(tx.created_at) || Date.parse(tx.date) || 0;
        const kind =
          tx.type === "income"
            ? "Pemasukan"
            : tx.type === "expense"
              ? "Pengeluaran"
              : "Transfer";
        const target =
          tx.type === "transfer"
            ? `${tx.account?.name ?? "Dompet"} → ${tx.to_account?.name ?? "Tujuan"}`
            : (tx.category?.name ?? tx.account?.name ?? "Transaksi");
        const id = `sync-tx-${tx.id}`;
        return {
          id,
          title: `${kind} · ${target}`,
          message: formatIDR(tx.amount),
          tone: "success" as NotificationTone,
          createdAt: ts,
          href: "/transactions",
          source: "activity" as const,
          read: readSet.has(id),
        };
      })
      .filter((item) => item.createdAt > clearedAt);
  }, [dashboard?.recent_transactions, readIds, clearedAt]);

  const notifications = React.useMemo(() => {
    const readSet = new Set(readIds);
    const mergedMap = new Map<string, AppNotification>();
    for (const item of syncedTxActivities) {
      mergedMap.set(item.id, item);
    }
    for (const item of activityItems) {
      mergedMap.set(item.id, {
        ...item,
        read: item.read || readSet.has(item.id),
      });
    }
    const mergedActivity = Array.from(mergedMap.values())
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, MAX_ACTIVITY_ITEMS);
    return [...alerts, ...mergedActivity];
  }, [alerts, activityItems, syncedTxActivities, readIds]);

  const unreadCount = React.useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );

  const hasUrgentUnread = React.useMemo(
    () =>
      notifications.some(
        (n) => !n.read && (n.tone === "danger" || n.tone === "warning"),
      ),
    [notifications],
  );

  const markAsRead = React.useCallback(
    (id: string) => {
      setReadIds((prev) => {
        if (prev.includes(id)) return prev;
        const next = [...prev.slice(-99), id];
        syncNotifMetaToCloud({ notif_read_ids: next });
        return next;
      });
      setActivityItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, read: true } : item)),
      );
    },
    [syncNotifMetaToCloud],
  );

  const markAllRead = React.useCallback(() => {
    const allIds = notifications.map((n) => n.id);
    setReadIds((prev) => {
      const next = Array.from(new Set([...prev, ...allIds])).slice(-100);
      syncNotifMetaToCloud({ notif_read_ids: next });
      return next;
    });
    setActivityItems((prev) => prev.map((item) => ({ ...item, read: true })));
  }, [notifications, syncNotifMetaToCloud]);

  const clearActivity = React.useCallback(() => {
    const now = Date.now();
    setActivityItems([]);
    setClearedAt(now);
    syncNotifMetaToCloud({ notif_cleared_at: now });
  }, [syncNotifMetaToCloud]);

  const value = React.useMemo<NotificationContextValue>(
    () => ({
      notifications,
      unreadCount,
      hasUrgentUnread,
      isLoading: dashboardLoading,
      markAsRead,
      markAllRead,
      clearActivity,
    }),
    [
      notifications,
      unreadCount,
      hasUrgentUnread,
      dashboardLoading,
      markAsRead,
      markAllRead,
      clearActivity,
    ],
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications(): NotificationContextValue {
  return React.useContext(NotificationContext);
}
