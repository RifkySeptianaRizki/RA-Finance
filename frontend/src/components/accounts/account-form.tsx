import * as React from "react";
import { toast } from "sonner";
import { Archive, Loader2, Trash2 } from "lucide-react";
import type { Account, AccountType } from "@/types/database";
import {
  useArchiveAccount,
  useCreateAccount,
  useDeleteAccount,
  useUpdateAccount,
} from "@/hooks/useFinanceQueries";
import { useSubmitGuard } from "@/hooks/use-submit-guard";
import { ACCOUNT_TYPE_OPTIONS, ACCOUNT_TYPE_META } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { formatIDR } from "@/lib/format";
import { AnimatedCurrency } from "@/components/ui/animated-currency";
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
  const [balance, setBalance] = React.useState<number>(initial?.balance ?? 0);
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  const createMutation = useCreateAccount();
  const updateMutation = useUpdateAccount();
  const archiveMutation = useArchiveAccount();
  const deleteMutation = useDeleteAccount();
  const submitGuard = useSubmitGuard();
  const pending =
    createMutation.isPending ||
    updateMutation.isPending ||
    archiveMutation.isPending ||
    deleteMutation.isPending;

  const iconTouched = React.useRef(Boolean(initial?.icon_name));
  function onTypeChange(next: AccountType) {
    setType(next);
    if (!iconTouched.current) setIcon(ACCOUNT_TYPE_META[next].icon);
  }

  const autoColor = ACCOUNT_TYPE_META[type].color;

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
              color: autoColor,
            },
          });
        } else {
          await createMutation.mutateAsync({
            name: trimmedName,
            account_number: accountNumber.trim() || null,
            type,
            icon_name: icon,
            color: autoColor,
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

  async function onArchive() {
    if (!initial || !submitGuard.canAttempt()) return;
    await submitGuard.run(async () => {
      try {
        await archiveMutation.mutateAsync(initial.id);
        toast.success("Dompet Diarsipkan", {
          id: "acc-form-toast",
          description: `Dompet "${initial.name}" diarsipkan tanpa menghapus riwayat transaksi.`,
        });
        onSuccess?.();
      } catch (err) {
        submitGuard.handleError(err);
        toast.error("Gagal Mengarsipkan", {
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
    <form onSubmit={(e) => void submit(e)} className="space-y-4">
      {/* Compact Live Preview */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/10"
            style={{ backgroundColor: `${autoColor}22`, color: autoColor }}
          >
            <Icon name={icon} className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-white">
              {name.trim() || "Nama dompet"}
            </p>
            <p className="text-xs text-muted-foreground">
              {ACCOUNT_TYPE_META[type].label}
              {accountNumber.trim() ? ` · ${accountNumber.trim()}` : ""}
            </p>
          </div>
        </div>
        {editing && initial && (
          <div className="shrink-0 text-right">
            <p className="text-[10.5px] text-muted-foreground">Saldo</p>
            <p className="text-sm font-bold text-white tabular-nums">
              <AnimatedCurrency value={initial.balance} />
            </p>
          </div>
        )}
      </div>

      {/* Name & Type */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="acc-name" className="text-xs text-muted-foreground">
            Nama dompet
          </Label>
          <Input
            id="acc-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="mis. BCA, GoPay, Cash"
            maxLength={60}
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Jenis</Label>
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
      </div>

      {/* Account Number & Optional Opening Balance */}
      <div
        className={cn(
          "grid gap-3",
          !editing ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1",
        )}
      >
        <div className="space-y-1.5">
          <Label htmlFor="acc-number" className="text-xs text-muted-foreground">
            No. Rekening / E-Wallet (opsional)
          </Label>
          <Input
            id="acc-number"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            placeholder="mis. 1234567890"
            maxLength={60}
          />
        </div>

        {!editing && (
          <div className="space-y-1.5">
            <Label
              htmlFor="acc-balance"
              className="text-xs text-muted-foreground"
            >
              Saldo awal (opsional)
            </Label>
            <CurrencyInput
              id="acc-balance"
              value={balance}
              onValueChange={setBalance}
            />
          </div>
        )}
      </div>

      {/* Icon Picker (No Color Section) */}
      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground">Ikon</Label>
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
                "flex h-10 w-10 items-center justify-center rounded-2xl border transition-colors",
                icon === choice
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-white/10 bg-white/[0.04] text-muted-foreground hover:border-white/20 hover:text-foreground",
              )}
              aria-label={choice}
            >
              <Icon name={choice} className="h-5 w-5" />
            </button>
          ))}
        </div>
      </div>

      {editing && confirmDelete && (
        <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
          <p className="font-medium text-destructive">
            {txCount > 0 ? "Arsipkan atau hapus dompet ini?" : "Hapus dompet ini?"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {txCount > 0
              ? `Dompet ini memiliki ${txCount} transaksi. Mengarsipkan dompet jauh lebih aman karena tidak menghapus riwayat transaksi maupun mengubah saldo dompet lain.`
              : "Tindakan ini tidak bisa dibatalkan."}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {txCount > 0 && (
              <Button
                type="button"
                size="sm"
                onClick={() => void onArchive()}
                disabled={pending || submitGuard.locked}
              >
                {archiveMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Archive className="h-4 w-4" />
                )}
                Arsipkan dompet
              </Button>
            )}
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => void onDelete()}
              disabled={pending || submitGuard.locked}
            >
              {deleteMutation.isPending && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              {txCount > 0 ? "Hapus permanen" : "Ya, hapus"}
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
    </form>
  );
}
