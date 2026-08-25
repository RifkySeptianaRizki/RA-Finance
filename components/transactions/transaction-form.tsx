"use client";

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
  createTransaction,
  updateTransaction,
  deleteTransaction,
  type TransactionInput,
} from "@/app/(dashboard)/transactions/actions";
import { cn } from "@/lib/utils";
import { todayISO } from "@/lib/format";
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
  const [accountId, setAccountId] = React.useState<string>(
    initial?.account_id ?? accounts[0]?.id ?? "",
  );
  const [toAccountId, setToAccountId] = React.useState<string>(
    initial?.to_account_id ?? "",
  );
  const [categoryId, setCategoryId] = React.useState<string>(
    initial?.category_id ?? "",
  );
  const [date, setDate] = React.useState<string>(initial?.date ?? todayISO());
  const [note, setNote] = React.useState<string>(initial?.note ?? "");
  const [pending, startTransition] = React.useTransition();

  const availableCategories = React.useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type],
  );

  // Keep the selected category consistent with the chosen type.
  React.useEffect(() => {
    if (type === "transfer") return;
    if (categoryId && !availableCategories.some((c) => c.id === categoryId)) {
      setCategoryId("");
    }
  }, [type, availableCategories, categoryId]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const input: TransactionInput = {
      type,
      amount,
      account_id: accountId,
      to_account_id: type === "transfer" ? toAccountId : null,
      category_id: type === "transfer" ? null : categoryId || null,
      date,
      note,
    };

    startTransition(async () => {
      const res = editing
        ? await updateTransaction(initial!.id, input)
        : await createTransaction(input);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(editing ? "Transaksi diperbarui" : "Transaksi ditambahkan");
      onSuccess?.();
    });
  }

  function onDelete() {
    if (!initial) return;
    startTransition(async () => {
      const res = await deleteTransaction(initial.id);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Transaksi dihapus");
      onSuccess?.();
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
    <form onSubmit={submit} className="space-y-5">
      {/* Type switch */}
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

      {/* Amount */}
      <div className="space-y-2">
        <Label htmlFor="amount">Nominal</Label>
        <CurrencyInput
          id="amount"
          big
          autoFocus
          value={amount}
          onValueChange={setAmount}
        />
      </div>

      {/* Accounts */}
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
                  <span className="flex items-center gap-2">
                    <Icon
                      name={a.icon_name}
                      className="h-4 w-4"
                      style={{ color: a.color ?? undefined }}
                    />
                    {a.name}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
                      <span className="flex items-center gap-2">
                        <Icon
                          name={a.icon_name}
                          className="h-4 w-4"
                          style={{ color: a.color ?? undefined }}
                        />
                        {a.name}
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

      {/* Date */}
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

      {/* Note */}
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
            onClick={onDelete}
            disabled={pending}
            className="text-destructive hover:bg-destructive/10"
            aria-label="Hapus transaksi"
          >
            <Trash2 className="h-5 w-5" />
          </Button>
        )}
        <Button type="submit" size="lg" className="flex-1" disabled={pending}>
          {pending && <Loader2 className="h-5 w-5 animate-spin" />}
          {editing ? "Simpan perubahan" : "Simpan transaksi"}
        </Button>
      </div>
    </form>
  );
}
