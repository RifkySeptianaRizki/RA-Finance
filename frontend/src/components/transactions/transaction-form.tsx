import * as React from "react";
import { toast } from "sonner";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronDown,
  Layers,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import type {
  Account,
  Category,
  TransactionType,
  TransactionWithRelations,
} from "@/types/database";
import {
  useCreateTransaction,
  useDeleteTransaction,
  useUpdateTransaction,
} from "@/hooks/useFinanceQueries";
import { useSubmitGuard } from "@/hooks/use-submit-guard";
import { cn } from "@/lib/utils";
import { formatIDR, todayISO } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Icon } from "@/components/icon";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const TYPE_TABS: {
  value: TransactionType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  active: string;
  amountAccent: string;
}[] = [
  {
    value: "expense",
    label: "Pengeluaran",
    icon: ArrowUpRight,
    active:
      "border-rose-400/35 bg-rose-500/20 text-rose-300 shadow-[inset_0_1px_1px_rgba(255,220,225,0.2)]",
    amountAccent: "text-rose-400",
  },
  {
    value: "income",
    label: "Pemasukan",
    icon: ArrowDownLeft,
    active:
      "border-primary/35 bg-primary/20 text-primary shadow-[inset_0_1px_1px_rgba(255,255,255,0.24)]",
    amountAccent: "text-primary",
  },
  {
    value: "transfer",
    label: "Transfer",
    icon: ArrowLeftRight,
    active:
      "border-sky-400/35 bg-sky-500/20 text-sky-300 shadow-[inset_0_1px_1px_rgba(220,240,255,0.2)]",
    amountAccent: "text-sky-400",
  },
];

const TENOR_REGEX = /\((\d{1,4})\s*\/\s*(\d{1,4})\)/;
const MAX_NOTE_RUNES = 250;

function runeLength(value: string): number {
  return Array.from(value).length;
}

function parseTenorFromNote(
  note?: string | null,
): { current: number; total: number } | null {
  if (!note) return null;
  const match = TENOR_REGEX.exec(note);
  if (!match) return null;
  const current = Number.parseInt(match[1], 10);
  const total = Number.parseInt(match[2], 10);
  if (!Number.isFinite(current) || !Number.isFinite(total) || total <= 0) {
    return null;
  }
  return { current, total };
}

function incrementTenorInNote(note?: string | null): string {
  const trimmed = (note ?? "").trim();
  if (!trimmed) return "";
  return trimmed.replace(
    TENOR_REGEX,
    (full, curStr: string, totStr: string) => {
      const current = Number.parseInt(curStr, 10);
      const total = Number.parseInt(totStr, 10);
      if (
        Number.isFinite(current) &&
        Number.isFinite(total) &&
        total > 0 &&
        current >= 0 &&
        current < total
      ) {
        return `(${current + 1}/${total})`;
      }
      return full;
    },
  );
}

function applyTenorToNote(
  rawNote: string,
  current: number,
  total: number,
): string {
  const suffix = `(${current}/${total})`;
  const trimmed = rawNote.trim();
  if (!trimmed) return suffix;
  if (TENOR_REGEX.test(trimmed)) {
    return trimmed.replace(TENOR_REGEX, suffix);
  }
  return `${trimmed} ${suffix}`;
}

export function TransactionForm({
  accounts,
  categories,
  initial,
  duplicateFrom,
  defaultType = "expense",
  onSuccess,
}: {
  accounts: Account[];
  categories: Category[];
  initial?: TransactionWithRelations | null;
  duplicateFrom?: TransactionWithRelations | null;
  defaultType?: TransactionType;
  onSuccess?: () => void;
}) {
  const editing = Boolean(initial);
  const seed = initial ?? duplicateFrom ?? null;
  const [type, setType] = React.useState<TransactionType>(
    seed?.type ?? defaultType,
  );
  const [amount, setAmount] = React.useState<number>(seed?.amount ?? 0);
  const [accountId, setAccountId] = React.useState<string>(() => {
    if (seed?.account_id && accounts.some((a) => a.id === seed.account_id)) {
      return seed.account_id;
    }
    const activeType = seed?.type ?? defaultType;
    if (activeType === "income") return accounts[0]?.id ?? "";
    return accounts.find((a) => a.balance > 0)?.id ?? accounts[0]?.id ?? "";
  });
  const [toAccountId, setToAccountId] = React.useState<string>(() => {
    if (
      seed?.type === "transfer" &&
      seed.to_account_id &&
      accounts.some((a) => a.id === seed.to_account_id)
    ) {
      return seed.to_account_id;
    }
    return "";
  });
  const [categoryId, setCategoryId] = React.useState<string>(() => {
    if (seed?.type !== "transfer" && seed?.category_id) {
      return seed.category_id;
    }
    return "";
  });
  const [date, setDate] = React.useState<string>(initial?.date ?? todayISO());
  const [note, setNote] = React.useState<string>(() => {
    if (initial) return initial.note ?? "";
    if (duplicateFrom) return incrementTenorInNote(duplicateFrom.note);
    return "";
  });
  const [tenorOpen, setTenorOpen] = React.useState(false);
  const [tenorCurrent, setTenorCurrent] = React.useState("");
  const [tenorTotal, setTenorTotal] = React.useState("");

  const createMutation = useCreateTransaction();
  const updateMutation = useUpdateTransaction();
  const deleteMutation = useDeleteTransaction();
  const submitGuard = useSubmitGuard();
  const pending =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending;

  const selectedAccount = React.useMemo(
    () => accounts.find((a) => a.id === accountId) ?? null,
    [accounts, accountId],
  );

  // Compute true available balance on selectedAccount after reversing `initial` when editing
  const availableBalance = React.useMemo(() => {
    if (!selectedAccount) return 0;
    let available = selectedAccount.balance;
    if (editing && initial) {
      if (initial.account_id === selectedAccount.id) {
        if (initial.type === "income") available -= initial.amount;
        else available += initial.amount;
      }
      if (
        initial.type === "transfer" &&
        initial.to_account_id === selectedAccount.id
      ) {
        available -= initial.amount;
      }
    }
    return Math.round(available * 100) / 100;
  }, [selectedAccount, editing, initial]);

  const requiresBalanceCheck = type === "expense" || type === "transfer";
  const insufficientBalance =
    requiresBalanceCheck &&
    Boolean(selectedAccount) &&
    (availableBalance <= 0 || amount > availableBalance);

  const availableCategories = React.useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type],
  );

  const detectedTenor = React.useMemo(() => parseTenorFromNote(note), [note]);
  const tenorCurNum = tenorCurrent ? Number.parseInt(tenorCurrent, 10) : null;
  const tenorTotNum = tenorTotal ? Number.parseInt(tenorTotal, 10) : null;
  const hasAnyTenorInput =
    type === "expense" && (tenorCurrent !== "" || tenorTotal !== "");
  const hasCompleteTenor =
    type === "expense" && tenorCurNum !== null && tenorTotNum !== null;
  const tenorValid =
    hasCompleteTenor &&
    tenorCurNum >= 1 &&
    tenorTotNum >= 1 &&
    tenorCurNum <= tenorTotNum;

  const previewNote = React.useMemo(() => {
    if (type === "expense" && tenorValid && tenorCurNum && tenorTotNum) {
      return applyTenorToNote(note, tenorCurNum, tenorTotNum);
    }
    return note.trim();
  }, [type, tenorValid, tenorCurNum, tenorTotNum, note]);

  const previewRuneCount = runeLength(previewNote);
  const noteExceedsLimit = previewRuneCount > MAX_NOTE_RUNES;
  const maxInputLength = React.useMemo(() => {
    if (
      type === "expense" &&
      tenorValid &&
      tenorCurNum &&
      tenorTotNum &&
      !TENOR_REGEX.test(note)
    ) {
      const reserved = ` (${tenorCurNum}/${tenorTotNum})`.length;
      return Math.max(0, MAX_NOTE_RUNES - reserved);
    }
    return MAX_NOTE_RUNES;
  }, [type, tenorValid, tenorCurNum, tenorTotNum, note]);

  React.useEffect(() => {
    if (type === "transfer") return;
    if (categoryId && !availableCategories.some((c) => c.id === categoryId)) {
      setCategoryId("");
    }
  }, [type, availableCategories, categoryId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!submitGuard.canAttempt()) return;
    if (!accountId) {
      submitGuard.lockFor(submitGuard.toastProps("tx-form-toast").duration);
      toast.warning("Data Belum Lengkap", {
        ...submitGuard.toastProps("tx-form-toast"),
        description: "Pilih sumber dana terlebih dahulu.",
      });
      return;
    }
    if (!amount || amount <= 0) {
      submitGuard.lockFor(submitGuard.toastProps("tx-form-toast").duration);
      toast.warning("Nominal Tidak Valid", {
        ...submitGuard.toastProps("tx-form-toast"),
        description: "Nominal harus lebih dari Rp0.",
      });
      return;
    }
    if (!date) {
      submitGuard.lockFor(submitGuard.toastProps("tx-form-toast").duration);
      toast.warning("Tanggal Wajib Diisi", {
        ...submitGuard.toastProps("tx-form-toast"),
        description: "Pilih tanggal transaksi terlebih dahulu.",
      });
      return;
    }
    if (type === "transfer") {
      if (!toAccountId) {
        submitGuard.lockFor(submitGuard.toastProps("tx-form-toast").duration);
        toast.warning("Data Belum Lengkap", {
          ...submitGuard.toastProps("tx-form-toast"),
          description: "Pilih dompet tujuan transfer.",
        });
        return;
      }
      if (toAccountId === accountId) {
        submitGuard.lockFor(submitGuard.toastProps("tx-form-toast").duration);
        toast.warning("Dompet Tujuan Sama", {
          ...submitGuard.toastProps("tx-form-toast"),
          description: "Pilih dompet tujuan yang berbeda.",
        });
        return;
      }
    }
    if (requiresBalanceCheck && selectedAccount) {
      if (availableBalance <= 0) {
        submitGuard.lockFor(submitGuard.toastProps("tx-form-toast").duration);
        toast.error(
          availableBalance < 0
            ? "Saldo Dompet Negatif"
            : "Saldo Dompet Kosong",
          {
            ...submitGuard.toastProps("tx-form-toast"),
            description:
              availableBalance < 0
                ? `Saldo ${selectedAccount.name} minus (${formatIDR(availableBalance)}).`
                : `Saldo ${selectedAccount.name} Rp0. Pilih dompet lain atau isi saldo.`,
          },
        );
        return;
      }
      if (amount > availableBalance) {
        submitGuard.lockFor(submitGuard.toastProps("tx-form-toast").duration);
        toast.error("Saldo Tidak Cukup", {
          ...submitGuard.toastProps("tx-form-toast"),
          description: `Tersedia di ${selectedAccount.name}: ${formatIDR(availableBalance)}.`,
        });
        return;
      }
    }

    if (type === "expense" && hasAnyTenorInput) {
      if (!hasCompleteTenor || tenorCurNum === null || tenorTotNum === null) {
        submitGuard.lockFor(submitGuard.toastProps("tx-form-toast").duration);
        toast.warning("Tenor Belum Lengkap", {
          ...submitGuard.toastProps("tx-form-toast"),
          description:
            "Isi 'Cicilan ke-' dan 'Dari total' keduanya, atau kosongkan keduanya.",
        });
        return;
      }
      if (tenorCurNum < 1 || tenorTotNum < 1) {
        submitGuard.lockFor(submitGuard.toastProps("tx-form-toast").duration);
        toast.warning("Tenor Tidak Valid", {
          ...submitGuard.toastProps("tx-form-toast"),
          description: "Angka cicilan ke- dan total tenor minimal 1.",
        });
        return;
      }
      if (tenorCurNum > tenorTotNum) {
        submitGuard.lockFor(submitGuard.toastProps("tx-form-toast").duration);
        toast.warning("Tenor Tidak Valid", {
          ...submitGuard.toastProps("tx-form-toast"),
          description:
            "Cicilan ke- tidak boleh lebih besar dari total tenor.",
        });
        return;
      }
    }

    const finalNote =
      type === "expense" && tenorValid && tenorCurNum && tenorTotNum
        ? applyTenorToNote(note, tenorCurNum, tenorTotNum)
        : note.trim();

    if (runeLength(finalNote) > MAX_NOTE_RUNES) {
      submitGuard.lockFor(submitGuard.toastProps("tx-form-toast").duration);
      toast.warning("Catatan Terlalu Panjang", {
        ...submitGuard.toastProps("tx-form-toast"),
        description: `Catatan maksimal ${MAX_NOTE_RUNES} karakter.`,
      });
      return;
    }

    const input = {
      type,
      amount,
      account_id: accountId,
      to_account_id: type === "transfer" ? toAccountId : null,
      category_id: type === "transfer" ? null : categoryId || null,
      date,
      note: finalNote,
    };

    await submitGuard.run(async () => {
      try {
        if (editing && initial) {
          await updateMutation.mutateAsync({ id: initial.id, input });
        } else {
          await createMutation.mutateAsync(input);
        }
        const sourceName = selectedAccount?.name ?? "dompet";
        const destName =
          accounts.find((a) => a.id === toAccountId)?.name ?? "tujuan";
        const description =
          type === "transfer"
            ? `Transfer ${formatIDR(amount)}: ${sourceName} → ${destName}.`
            : type === "income"
              ? `Masuk ${formatIDR(amount)} ke ${sourceName}.`
              : `Keluar ${formatIDR(amount)} dari ${sourceName}.`;

        toast.success(
          editing ? "Transaksi Diperbarui" : "Transaksi Disimpan",
          { id: "tx-form-toast", description },
        );
        onSuccess?.();
      } catch (err) {
        submitGuard.handleError(err);
        toast.error("Gagal Menyimpan", {
          ...submitGuard.toastProps("tx-form-toast"),
          description:
            err instanceof Error
              ? err.message
              : "Koneksi bermasalah. Coba lagi sebentar.",
        });
      }
    });
  }

  async function onDelete() {
    if (!initial || !submitGuard.canAttempt()) return;
    await submitGuard.run(async () => {
      try {
        await deleteMutation.mutateAsync(initial.id);
        toast.success("Transaksi Dihapus", {
          id: "tx-form-toast",
          description: "Catatan dan saldo dompet telah disesuaikan.",
        });
        onSuccess?.();
      } catch (err) {
        submitGuard.handleError(err);
        toast.error("Gagal Menghapus", {
          ...submitGuard.toastProps("tx-form-toast"),
          description:
            err instanceof Error
              ? err.message
              : "Koneksi bermasalah. Coba lagi sebentar.",
        });
      }
    });
  }

  if (accounts.length === 0) {
    return (
      <p className="rounded-2xl bg-secondary/50 p-4 text-sm text-muted-foreground">
        Buat dompet terlebih dahulu di menu Dompet sebelum menambah transaksi.
      </p>
    );
  }

  const activeTabMeta =
    TYPE_TABS.find((t) => t.value === type) ?? TYPE_TABS[0];

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-3.5 sm:space-y-4">
      <div className="grid grid-cols-3 gap-1 rounded-full border border-white/15 bg-white/[0.04] p-1 backdrop-blur-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.14)]">
        {TYPE_TABS.map((t) => {
          const TabIcon = t.icon;
          const isActive = type === t.value;
          return (
            <button
              key={t.value}
              type="button"
              onClick={() => setType(t.value)}
              className={cn(
                "flex items-center justify-center gap-1 sm:gap-1.5 rounded-full border py-1.5 px-1.5 text-[11px] sm:text-xs font-semibold transition-all",
                isActive
                  ? t.active
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              <TabIcon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      <div className="space-y-0.5 text-center">
        <Label
          htmlFor="amount"
          className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground"
        >
          Nominal
        </Label>
        <CurrencyInput
          id="amount"
          variant="hero"
          accentClassName={activeTabMeta.amountAccent}
          value={amount}
          onValueChange={setAmount}
        />
      </div>

      <div className="space-y-1.5">
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
          <div className="min-w-0 space-y-1.5">
            <Label className="text-xs text-muted-foreground">
              {type === "transfer"
                ? "Dari dompet"
                : type === "income"
                  ? "Masuk ke dompet"
                  : "Sumber dana"}
            </Label>
            <Select value={accountId} onValueChange={setAccountId}>
              <SelectTrigger className="px-3 sm:px-3.5">
                <SelectValue placeholder="Pilih dompet" />
              </SelectTrigger>
              <SelectContent>
                {accounts.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    <span className="flex min-w-0 items-center gap-2">
                      <Icon
                        name={a.icon_name}
                        className="h-4 w-4 shrink-0"
                        style={{ color: a.color ?? undefined }}
                      />
                      <span className="truncate">{a.name}</span>
                      <span
                        className={cn(
                          "shrink-0 text-[11px] tabular-nums",
                          a.balance <= 0
                            ? "text-rose-400"
                            : "text-muted-foreground",
                        )}
                      >
                        · {formatIDR(a.balance)}
                      </span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {type === "transfer" ? (
            <div className="min-w-0 space-y-1.5">
              <Label className="text-xs text-muted-foreground">Ke dompet</Label>
              <Select value={toAccountId} onValueChange={setToAccountId}>
                <SelectTrigger className="px-3 sm:px-3.5">
                  <SelectValue placeholder="Pilih tujuan" />
                </SelectTrigger>
                <SelectContent>
                  {accounts
                    .filter((a) => a.id !== accountId)
                    .map((a) => (
                      <SelectItem key={a.id} value={a.id}>
                        <span className="flex min-w-0 items-center gap-2">
                          <Icon
                            name={a.icon_name}
                            className="h-4 w-4 shrink-0"
                            style={{ color: a.color ?? undefined }}
                          />
                          <span className="truncate">{a.name}</span>
                          <span
                            className={cn(
                              "shrink-0 text-[11px] tabular-nums",
                              a.balance <= 0
                                ? "text-rose-400"
                                : "text-muted-foreground",
                            )}
                          >
                            · {formatIDR(a.balance)}
                          </span>
                        </span>
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <div className="min-w-0 space-y-1.5">
              <Label className="text-xs text-muted-foreground">Kategori</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger className="px-3 sm:px-3.5">
                  <SelectValue placeholder="Pilih kategori" />
                </SelectTrigger>
                <SelectContent>
                  {availableCategories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      <span className="flex items-center gap-2">
                        <Icon
                          name={c.icon_name}
                          className="h-4 w-4 shrink-0"
                        />
                        <span className="truncate">{c.name}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        {requiresBalanceCheck && selectedAccount && (
          <p
            className={cn(
              "px-0.5 text-[11px] leading-snug",
              insufficientBalance
                ? "text-rose-400 font-medium"
                : "text-muted-foreground",
            )}
          >
            {availableBalance <= 0
              ? availableBalance < 0
                ? `Saldo ${selectedAccount.name} minus (${formatIDR(availableBalance)}). Tambah pemasukan terlebih dahulu.`
                : `Saldo ${selectedAccount.name} kosong (Rp0). Tidak bisa mencatat pengeluaran/transfer.`
              : amount > availableBalance
                ? `Melebihi saldo tersedia (${formatIDR(availableBalance)}).`
                : `Saldo tersedia: ${formatIDR(availableBalance)}`}
          </p>
        )}
      </div>

      <div className="space-y-2.5">
        <div
          className={cn(
            "grid gap-2.5 sm:gap-3",
            type === "expense" ? "grid-cols-2" : "grid-cols-1",
          )}
        >
          <div className="min-w-0 space-y-1.5">
            <Label htmlFor="date" className="text-xs text-muted-foreground">
              Tanggal
            </Label>
            <Input
              id="date"
              type="date"
              value={date}
              max={todayISO()}
              onChange={(e) => setDate(e.target.value)}
              className="min-w-0 px-2.5 sm:px-3.5 [color-scheme:dark] [&::-webkit-date-and-time-value]:text-left"
            />
          </div>

          {type === "expense" && (
            <div className="min-w-0 space-y-1.5">
              <Label className="text-xs text-muted-foreground">
                Cicilan / Tenor
              </Label>
              <button
                type="button"
                onClick={() => setTenorOpen((prev) => !prev)}
                aria-expanded={tenorOpen}
                className={cn(
                  "flex h-11 w-full min-w-0 items-center justify-between gap-1.5 rounded-2xl border px-3 text-left text-xs sm:text-sm font-medium transition-colors",
                  tenorOpen || tenorValid
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-white/15 bg-secondary/40 text-muted-foreground hover:border-white/25 hover:text-foreground",
                )}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 shrink-0 text-primary" />
                  <span className="truncate tabular-nums">
                    {tenorValid && tenorCurNum && tenorTotNum
                      ? `(${tenorCurNum}/${tenorTotNum})`
                      : detectedTenor
                        ? `(${detectedTenor.current}/${detectedTenor.total})`
                        : "Opsional"}
                  </span>
                </span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 shrink-0 transition-transform duration-200",
                    tenorOpen && "rotate-180",
                  )}
                />
              </button>
            </div>
          )}
        </div>

        {type === "expense" && tenorOpen && (
          <div className="space-y-2.5 rounded-2xl border border-white/15 bg-white/[0.04] p-3 backdrop-blur-md">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <Label
                  htmlFor="tenor-current"
                  className="text-xs text-muted-foreground"
                >
                  Cicilan ke-
                </Label>
                <Input
                  id="tenor-current"
                  inputMode="numeric"
                  value={tenorCurrent}
                  onChange={(e) =>
                    setTenorCurrent(
                      e.target.value.replace(/\D/g, "").slice(0, 4),
                    )
                  }
                  placeholder={
                    detectedTenor ? String(detectedTenor.current) : "mis. 4"
                  }
                  className="h-10"
                />
              </div>
              <div className="space-y-1">
                <Label
                  htmlFor="tenor-total"
                  className="text-xs text-muted-foreground"
                >
                  Dari total
                </Label>
                <Input
                  id="tenor-total"
                  inputMode="numeric"
                  value={tenorTotal}
                  onChange={(e) =>
                    setTenorTotal(e.target.value.replace(/\D/g, "").slice(0, 4))
                  }
                  placeholder={
                    detectedTenor ? String(detectedTenor.total) : "mis. 12"
                  }
                  className="h-10"
                />
              </div>
            </div>

            {hasAnyTenorInput && (
              <div className="flex items-start justify-between gap-2 text-[11px]">
                <div className="min-w-0 flex-1">
                  {!hasCompleteTenor ? (
                    <p className="text-amber-300">
                      Isi kedua kolom atau kosongkan keduanya.
                    </p>
                  ) : tenorCurNum !== null &&
                    tenorTotNum !== null &&
                    (tenorCurNum < 1 || tenorTotNum < 1) ? (
                    <p className="text-rose-400">
                      Angka cicilan dan total minimal 1.
                    </p>
                  ) : tenorCurNum !== null &&
                    tenorTotNum !== null &&
                    tenorCurNum > tenorTotNum ? (
                    <p className="text-rose-400">
                      Cicilan ke- tidak boleh melebihi total tenor.
                    </p>
                  ) : noteExceedsLimit ? (
                    <p className="text-rose-400">
                      Melebihi batas {MAX_NOTE_RUNES} karakter (
                      {previewRuneCount}/{MAX_NOTE_RUNES}).
                    </p>
                  ) : (
                    <p className="truncate text-muted-foreground">
                      Catatan tersimpan:{" "}
                      <span className="font-semibold text-foreground">
                        {previewNote}
                      </span>
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTenorCurrent("");
                    setTenorTotal("");
                  }}
                  className="inline-flex shrink-0 items-center gap-0.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-3 w-3" />
                  Reset
                </button>
              </div>
            )}

            {!hasAnyTenorInput && detectedTenor && (
              <p className="text-[11px] text-muted-foreground">
                Tenor saat ini:{" "}
                <span className="font-semibold text-white/80">
                  ({detectedTenor.current}/{detectedTenor.total})
                </span>
                . Isi kolom di atas jika ingin mengubahnya.
              </p>
            )}
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="note" className="text-xs text-muted-foreground">
            Catatan (opsional)
          </Label>
          {previewRuneCount > 180 && (
            <span
              className={cn(
                "text-[11px] tabular-nums",
                noteExceedsLimit
                  ? "font-semibold text-rose-400"
                  : "text-muted-foreground",
              )}
            >
              {previewRuneCount}/{MAX_NOTE_RUNES}
            </span>
          )}
        </div>
        <Input
          id="note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="mis. Cicilan laptop / makan siang"
          maxLength={maxInputLength}
        />
      </div>

      <div className="flex gap-3 pt-1">
        {editing && (
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => void onDelete()}
            disabled={pending || submitGuard.locked}
            className="text-destructive hover:bg-destructive/10"
            aria-label="Hapus transaksi"
          >
            <Trash2 className="h-5 w-5" />
          </Button>
        )}
        <Button
          type="submit"
          size="lg"
          className="flex-1"
          disabled={pending || submitGuard.locked}
        >
          {pending && <Loader2 className="h-5 w-5 animate-spin" />}
          {submitGuard.cooldownSec > 0
            ? `Tunggu ${submitGuard.cooldownSec} dtk...`
            : editing
              ? "Simpan perubahan"
              : "Simpan transaksi"}
        </Button>
      </div>
    </form>
  );
}
