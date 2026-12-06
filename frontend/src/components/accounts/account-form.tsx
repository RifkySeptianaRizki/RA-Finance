import * as React from "react";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";
import type { Account, AccountType } from "@/types/database";
import {
  useCreateAccount,
  useDeleteAccount,
  useUpdateAccount,
} from "@/hooks/useFinanceQueries";
import { useSubmitGuard } from "@/hooks/use-submit-guard";
import {
  ACCOUNT_TYPE_OPTIONS,
  ACCOUNT_TYPE_META,
  ACCOUNT_COLORS,
} from "@/lib/constants";
import { cn } from "@/lib/utils";
import { formatIDR } from "@/lib/format";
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

export function AccountForm({
  initial,
  txCount = 0,
  onSuccess,
}: {
  initial?: Account | null;
  txCount?: number;
  onSuccess?: () => void;
}) {
  const editing = Boolean(initial);
  const [name, setName] = React.useState(initial?.name ?? "");
  const [accountNumber, setAccountNumber] = React.useState(
    initial?.account_number ?? "",
  );
  const [type, setType] = React.useState<AccountType>(initial?.type ?? "cash");
  const [icon, setIcon] = React.useState<string>(
    initial?.icon_name ?? ACCOUNT_TYPE_META.cash.icon,
  );
  const [color, setColor] = React.useState<string>(
    initial?.color ?? ACCOUNT_COLORS[0],
  );
  const [balance, setBalance] = React.useState<number>(initial?.balance ?? 0);
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  const createMutation = useCreateAccount();
  const updateMutation = useUpdateAccount();
  const deleteMutation = useDeleteAccount();
  const submitGuard = useSubmitGuard();
  const pending =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending;

  const iconTouched = React.useRef(Boolean(initial?.icon_name));
  function onTypeChange(next: AccountType) {
    setType(next);
    if (!iconTouched.current) setIcon(ACCOUNT_TYPE_META[next].icon);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!submitGuard.canAttempt()) return;
    const trimmedName = name.trim();
    if (!trimmedName) {
      submitGuard.lockFor(submitGuard.toastProps("acc-form-toast").duration);
      toast.warning("Nama Dompet Wajib Diisi", {
        ...submitGuard.toastProps("acc-form-toast"),
        description: "Isi nama dompet sebelum menyimpan.",
      });
      return;
    }
    if (trimmedName.length > 60) {
      submitGuard.lockFor(submitGuard.toastProps("acc-form-toast").duration);
      toast.warning("Nama Terlalu Panjang", {
        ...submitGuard.toastProps("acc-form-toast"),
        description: "Maksimal 60 karakter untuk nama dompet.",
      });
      return;
    }

    await submitGuard.run(async () => {
      try {
        if (editing && initial) {
          await updateMutation.mutateAsync({
            id: initial.id,
            input: {
              name: trimmedName,
              account_number: accountNumber.trim() || null,
              type,
              icon_name: icon,
              color,
            },
          });
        } else {
          await createMutation.mutateAsync({
            name: trimmedName,
            account_number: accountNumber.trim() || null,
            type,
            icon_name: icon,
            color,
            balance,
          });
        }
        toast.success(
          editing ? "Dompet Diperbarui" : "Dompet Ditambahkan",
          {
            id: "acc-form-toast",
            description: editing
              ? `Perubahan "${trimmedName}" disimpan.`
              : `Dompet "${trimmedName}" (${formatIDR(balance)}) dibuat.`,
          },
        );
        onSuccess?.();
      } catch (err) {
        submitGuard.handleError(err);
        toast.error("Gagal Menyimpan", {
          ...submitGuard.toastProps("acc-form-toast"),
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
        toast.success("Dompet Dihapus", {
          id: "acc-form-toast",
          description: `Dompet "${initial.name}" telah dihapus.`,
        });
        onSuccess?.();
      } catch (err) {
        submitGuard.handleError(err);
        toast.error("Gagal Menghapus", {
          ...submitGuard.toastProps("acc-form-toast"),
          description:
            err instanceof Error
              ? err.message
              : "Koneksi bermasalah. Coba lagi sebentar.",
        });
      }
    });
  }

  const iconChoices = React.useMemo(() => {
    const base = ACCOUNT_TYPE_OPTIONS.map((o) => o.icon);
    return Array.from(
      new Set([
        ...base,
        "banknote",
        "hand-coins",
        "sparkles",
        "bca",
        "bjb",
        "bni",
        "bri",
        "bsi",
        "gopay",
        "ovo",
        "dana",
        "shopeepay",
        "seabank",
        "mastercard",
        "visa",
      ]),
    );
  }, []);

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-5">
      <div className="flex items-center gap-3 rounded-2xl bg-secondary/40 p-4">
        <span
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
          style={{ backgroundColor: `${color}22`, color }}
        >
          <Icon name={icon} className="h-6 w-6" />
        </span>
        <div className="min-w-0">
          <p className="truncate font-semibold">{name || "Nama dompet"}</p>
          <p className="text-xs text-muted-foreground">
            {ACCOUNT_TYPE_META[type].label}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="acc-name">Nama dompet</Label>
        <Input
          id="acc-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="mis. BCA, GoPay, Dompet"
          maxLength={60}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="acc-number">Nomor Rekening / E-Wallet (opsional)</Label>
        <Input
          id="acc-number"
          value={accountNumber}
          onChange={(e) => setAccountNumber(e.target.value)}
          placeholder="mis. 1234567890 / 08123456789"
          maxLength={60}
        />
      </div>

      <div className="space-y-2">
        <Label>Jenis</Label>
        <Select
          value={type}
          onValueChange={(v) => onTypeChange(v as AccountType)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ACCOUNT_TYPE_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                <span className="flex items-center gap-2">
                  <Icon name={o.icon} className="h-4 w-4" />
                  {o.label}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {!editing && (
        <div className="space-y-2">
          <Label htmlFor="acc-balance">Saldo awal (opsional)</Label>
          <CurrencyInput
            id="acc-balance"
            value={balance}
            onValueChange={setBalance}
          />
        </div>
      )}

      <div className="space-y-2">
        <Label>Ikon</Label>
        <div className="flex flex-wrap gap-2">
          {iconChoices.map((choice) => (
            <button
              key={choice}
              type="button"
              onClick={() => {
                iconTouched.current = true;
                setIcon(choice);
              }}
              className={cn(
                "flex h-11 w-11 items-center justify-center rounded-full border transition-colors",
                icon === choice
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground",
              )}
              aria-label={choice}
            >
              <Icon name={choice} className="h-5 w-5" />
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label>Warna</Label>
        <div className="flex flex-wrap gap-2">
          {ACCOUNT_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              className={cn(
                "h-9 w-9 rounded-full ring-offset-2 ring-offset-card transition-transform hover:scale-110",
                color === c && "ring-2 ring-white",
              )}
              style={{ backgroundColor: c }}
              aria-label={`Warna ${c}`}
            />
          ))}
        </div>
      </div>

      {editing && confirmDelete && (
        <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
          <p className="font-medium text-destructive">Hapus dompet ini?</p>
          <p className="mt-1 text-muted-foreground">
            {txCount > 0
              ? `${txCount} transaksi terkait juga akan dihapus dan saldo dompet lain yang terhubung akan disesuaikan. Tindakan ini tidak bisa dibatalkan.`
              : "Tindakan ini tidak bisa dibatalkan."}
          </p>
          <div className="mt-3 flex gap-2">
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => void onDelete()}
              disabled={pending || submitGuard.locked}
            >
              {pending && <Loader2 className="h-4 w-4 animate-spin" />}
              Ya, hapus
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setConfirmDelete(false)}
              disabled={pending || submitGuard.locked}
            >
              Batal
            </Button>
          </div>
        </div>
      )}

      <div className="flex gap-3 pt-1">
        {editing && !confirmDelete && (
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => setConfirmDelete(true)}
            disabled={pending || submitGuard.locked}
            className="text-destructive hover:bg-destructive/10"
            aria-label="Hapus dompet"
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
              : "Simpan dompet"}
        </Button>
      </div>

      {editing && initial && (
        <p className="text-center text-xs text-muted-foreground">
          Saldo saat ini {formatIDR(initial.balance)} · ubah lewat transaksi
        </p>
      )}
    </form>
  );
}
