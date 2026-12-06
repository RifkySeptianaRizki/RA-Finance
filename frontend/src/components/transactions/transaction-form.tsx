import * as React from "react";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";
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

const TYPE_TABS: { value: TransactionType; label: string; active: string }[] = [
  {
    value: "expense",
    label: "Pengeluaran",
    active: "bg-destructive text-destructive-foreground",
  },
  {
    value: "income",
    label: "Pemasukan",
    active: "bg-primary text-primary-foreground",
  },
  {
    value: "transfer",
    label: "Transfer",
    active: "bg-blue-500 text-white",
  },
];

export function TransactionForm({
  accounts,
  categories,
  initial,
  defaultType = "expense",
  onSuccess,
}: {
  accounts: Account[];
  categories: Category[];
  initial?: TransactionWithRelations | null;
  defaultType?: TransactionType;
  onSuccess?: () => void;
}) {
  const editing = Boolean(initial);
  const [type, setType] = React.useState<TransactionType>(
    initial?.type ?? defaultType,
  );
  const [amount, setAmount] = React.useState<number>(initial?.amount ?? 0);
  const [accountId, setAccountId] = React.useState<string>(() => {
    if (initial?.account_id) return initial.account_id;
    if (defaultType === "income") return accounts[0]?.id ?? "";
    return accounts.find((a) => a.balance > 0)?.id ?? accounts[0]?.id ?? "";
  });
  const [toAccountId, setToAccountId] = React.useState<string>(
    initial?.to_account_id ?? "",
  );
  const [categoryId, setCategoryId] = React.useState<string>(
    initial?.category_id ?? "",
  );
  const [date, setDate] = React.useState<string>(initial?.date ?? todayISO());
  const [note, setNote] = React.useState<string>(initial?.note ?? "");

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

    const input = {
      type,
      amount,
      account_id: accountId,
      to_account_id: type === "transfer" ? toAccountId : null,
      category_id: type === "transfer" ? null : categoryId || null,
      date,
      note,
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

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-5">
      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-secondary/60 p-1">
        {TYPE_TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setType(t.value)}
            className={cn(
              "rounded-xl py-2 text-sm font-semibold transition-colors",
              type === t.value
                ? t.active
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="space-y-2">
        <Label htmlFor="amount">Nominal</Label>
        <CurrencyInput
          id="amount"
          big
          value={amount}
          onValueChange={setAmount}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>
            {type === "transfer"
              ? "Dari dompet"
              : type === "income"
                ? "Masuk ke dompet"
                : "Sumber dana"}
          </Label>
          <Select value={accountId} onValueChange={setAccountId}>
            <SelectTrigger>
              <SelectValue placeholder="Pilih dompet" />
            </SelectTrigger>
            <SelectContent>
              {accounts.map((a) => (
                <SelectItem key={a.id} value={a.id}>
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon
                      name={a.icon_name}
                      className="h-4 w-4 shrink-0"
                      style={{ color: a.color ?? undefined }}
                    />
                    <span className="truncate">{a.name}</span>
                    <span
                      className={cn(
                        "shrink-0 text-xs tabular-nums",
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
          {requiresBalanceCheck && selectedAccount && (
            <p
              className={cn(
                "text-xs",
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

        {type === "transfer" ? (
          <div className="space-y-2">
            <Label>Ke dompet</Label>
            <Select value={toAccountId} onValueChange={setToAccountId}>
              <SelectTrigger>
                <SelectValue placeholder="Pilih dompet tujuan" />
              </SelectTrigger>
              <SelectContent>
                {accounts
                  .filter((a) => a.id !== accountId)
                  .map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          name={a.icon_name}
                          className="h-4 w-4 shrink-0"
                          style={{ color: a.color ?? undefined }}
                        />
                        <span className="truncate">{a.name}</span>
                        <span
                          className={cn(
                            "shrink-0 text-xs tabular-nums",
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
          <div className="space-y-2">
            <Label>Kategori</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger>
                <SelectValue placeholder="Pilih kategori" />
              </SelectTrigger>
              <SelectContent>
                {availableCategories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    <span className="flex items-center gap-2">
                      <Icon name={c.icon_name} className="h-4 w-4" />
                      {c.name}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="date">Tanggal</Label>
        <Input
          id="date"
          type="date"
          value={date}
          max={todayISO()}
          onChange={(e) => setDate(e.target.value)}
          className="[color-scheme:dark]"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="note">Catatan (opsional)</Label>
        <Input
          id="note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="mis. Makan siang bareng tim"
          maxLength={140}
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
