import * as React from "react";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";
import type { BudgetWithSpend, Category } from "@/types/database";
import {
  useCreateBudget,
  useDeleteBudget,
  useUpdateBudget,
} from "@/hooks/useFinanceQueries";
import { useSubmitGuard } from "@/hooks/use-submit-guard";
import { formatIDR } from "@/lib/format";
import { Button } from "@/components/ui/button";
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

export function BudgetForm({
  initial,
  availableCategories,
  onSuccess,
}: {
  initial?: BudgetWithSpend | null;
  availableCategories: Category[];
  onSuccess?: () => void;
}) {
  const editing = Boolean(initial);
  const [categoryId, setCategoryId] = React.useState(
    initial?.category_id ?? availableCategories[0]?.id ?? "",
  );
  const [limit, setLimit] = React.useState<number>(initial?.limit_amount ?? 0);
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  const createMutation = useCreateBudget();
  const updateMutation = useUpdateBudget();
  const deleteMutation = useDeleteBudget();
  const submitGuard = useSubmitGuard();
  const pending =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!submitGuard.canAttempt()) return;
    if (!editing && !categoryId) {
      submitGuard.lockFor(submitGuard.toastProps("budget-form-toast").duration);
      toast.warning("Data Belum Lengkap", {
        ...submitGuard.toastProps("budget-form-toast"),
        description: "Pilih kategori sebelum menyimpan anggaran.",
      });
      return;
    }
    if (!limit || limit <= 0) {
      submitGuard.lockFor(submitGuard.toastProps("budget-form-toast").duration);
      toast.warning("Batas Tidak Valid", {
        ...submitGuard.toastProps("budget-form-toast"),
        description: "Batas anggaran harus lebih dari Rp0.",
      });
      return;
    }

    const catName =
      initial?.category?.name ??
      availableCategories.find((c) => c.id === categoryId)?.name ??
      "kategori";

    await submitGuard.run(async () => {
      try {
        if (editing && initial) {
          await updateMutation.mutateAsync({
            id: initial.id,
            limit_amount: limit,
          });
        } else {
          await createMutation.mutateAsync({
            category_id: categoryId,
            limit_amount: limit,
          });
        }
        toast.success(
          editing ? "Anggaran Diperbarui" : "Anggaran Ditambahkan",
          {
            id: "budget-form-toast",
            description: `Batas ${catName}: ${formatIDR(limit)}.`,
          },
        );
        onSuccess?.();
      } catch (err) {
        submitGuard.handleError(err);
        toast.error("Gagal Menyimpan", {
          ...submitGuard.toastProps("budget-form-toast"),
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
        toast.success("Anggaran Dihapus", {
          id: "budget-form-toast",
          description: `Batas ${initial.category?.name ?? "kategori"} telah dihapus.`,
        });
        onSuccess?.();
      } catch (err) {
        submitGuard.handleError(err);
        toast.error("Gagal Menghapus", {
          ...submitGuard.toastProps("budget-form-toast"),
          description:
            err instanceof Error
              ? err.message
              : "Koneksi bermasalah. Coba lagi sebentar.",
        });
      }
    });
  }

  if (!editing && availableCategories.length === 0) {
    return (
      <p className="rounded-2xl bg-secondary/50 p-4 text-sm text-muted-foreground">
        Semua kategori pengeluaran sudah punya anggaran.
      </p>
    );
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-5">
      <div className="space-y-2">
        <Label>Kategori</Label>
        {editing && initial ? (
          <div className="flex items-center gap-2 rounded-2xl bg-secondary/40 px-4 py-3">
            <Icon
              name={initial.category?.icon_name ?? "circle-dollar-sign"}
              className="h-5 w-5 text-muted-foreground"
            />
            <span className="font-medium">
              {initial.category?.name ?? "Kategori"}
            </span>
          </div>
        ) : (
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
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="budget-limit">Batas per bulan</Label>
        <CurrencyInput
          id="budget-limit"
          big
          value={limit}
          onValueChange={setLimit}
        />
      </div>

      {editing && confirmDelete && (
        <div className="rounded-2xl border border-destructive/40 bg-destructive/10 p-4 text-sm">
          <p className="font-medium text-destructive">Hapus anggaran ini?</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Batas pengeluaran untuk {initial?.category?.name ?? "kategori ini"}{" "}
            akan dihapus, namun riwayat transaksi Anda tetap aman.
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
            aria-label="Hapus anggaran"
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
              : "Simpan anggaran"}
        </Button>
      </div>
    </form>
  );
}
