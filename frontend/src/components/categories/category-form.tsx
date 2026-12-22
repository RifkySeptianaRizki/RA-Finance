import * as React from "react";
import { toast } from "sonner";
import { CalendarCheck, Gauge, Loader2, Trash2 } from "lucide-react";
import type { Category, CategoryKind, ExpenseNature } from "@/types/database";
import {
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from "@/hooks/useFinanceQueries";
import { useSubmitGuard } from "@/hooks/use-submit-guard";
import { CATEGORY_ICON_OPTIONS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Icon } from "@/components/icon";

export function CategoryForm({
  initial,
  onSuccess,
}: {
  initial?: Category | null;
  onSuccess?: () => void;
}) {
  const editing = Boolean(initial);
  const [name, setName] = React.useState(initial?.name ?? "");
  const [type, setType] = React.useState<CategoryKind>(
    initial?.type ?? "expense",
  );
  const [expenseNature, setExpenseNature] = React.useState<ExpenseNature>(
    initial?.expense_nature ?? "spending_limit",
  );
  const [icon, setIcon] = React.useState<string>(
    initial?.icon_name ?? CATEGORY_ICON_OPTIONS[0],
  );
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const deleteMutation = useDeleteCategory();
  const submitGuard = useSubmitGuard();
  const pending =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!submitGuard.canAttempt()) return;
    const trimmed = name.trim();
    if (!trimmed) {
      submitGuard.lockFor(submitGuard.toastProps("cat-form-toast").duration);
      toast.warning("Nama Kategori Wajib", {
        ...submitGuard.toastProps("cat-form-toast"),
        description: "Isi nama kategori sebelum menyimpan.",
      });
      return;
    }

    const effectiveNature: ExpenseNature =
      type === "expense" ? expenseNature : "spending_limit";

    await submitGuard.run(async () => {
      try {
        if (editing && initial) {
          await updateMutation.mutateAsync({
            id: initial.id,
            input: {
              name: trimmed,
              type,
              expense_nature: effectiveNature,
              icon_name: icon,
            },
          });
        } else {
          await createMutation.mutateAsync({
            name: trimmed,
            type,
            expense_nature: effectiveNature,
            icon_name: icon,
          });
        }
        toast.success(
          editing ? "Kategori Diperbarui" : "Kategori Ditambahkan",
          {
            id: "cat-form-toast",
            description: `Kategori "${trimmed}" berhasil disimpan.`,
          },
        );
        onSuccess?.();
      } catch (err) {
        submitGuard.handleError(err);
        toast.error("Gagal Menyimpan", {
          ...submitGuard.toastProps("cat-form-toast"),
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
        toast.success("Kategori Dihapus", {
          id: "cat-form-toast",
          description: `Kategori "${initial.name}" telah dihapus.`,
        });
        onSuccess?.();
      } catch (err) {
        submitGuard.handleError(err);
        toast.error("Gagal Menghapus", {
          ...submitGuard.toastProps("cat-form-toast"),
          description:
            err instanceof Error
              ? err.message
              : "Koneksi bermasalah. Coba lagi sebentar.",
        });
      }
    });
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-4">
      <div className="space-y-2">
        <Label>Jenis</Label>
        <div className="flex gap-2">
          <Button
            type="button"
            variant={type === "expense" ? "default" : "outline"}
            className={cn(
              "flex-1",
              type === "expense" &&
                "bg-destructive text-destructive-foreground hover:bg-destructive/90",
            )}
            onClick={() => setType("expense")}
          >
            Pengeluaran
          </Button>
          <Button
            type="button"
            variant={type === "income" ? "default" : "outline"}
            className={cn(
              "flex-1",
              type === "income" && "bg-primary text-primary-foreground",
            )}
            onClick={() => setType("income")}
          >
            Pemasukan
          </Button>
        </div>
      </div>

      {type === "expense" && (
        <div className="space-y-2">
          <Label>Sifat Pengeluaran</Label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setExpenseNature("spending_limit")}
              aria-pressed={expenseNature === "spending_limit"}
              className={cn(
                "flex items-start gap-2.5 rounded-2xl border p-3 text-left transition-all",
                expenseNature === "spending_limit"
                  ? "border-primary/50 bg-primary/15 text-foreground shadow-[inset_0_1px_1px_rgba(255,255,255,0.18)]"
                  : "border-white/15 bg-secondary/40 text-muted-foreground hover:border-white/25 hover:text-foreground",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border",
                  expenseNature === "spending_limit"
                    ? "border-primary/40 bg-primary/20 text-primary"
                    : "border-white/10 bg-white/[0.04] text-muted-foreground",
                )}
              >
                <Gauge className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-bold text-foreground">
                  Kebutuhan / Batas Jatah
                </span>
                <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">
                  Pantau sisa anggaran harian/bulanan
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setExpenseNature("fixed_bill")}
              aria-pressed={expenseNature === "fixed_bill"}
              className={cn(
                "flex items-start gap-2.5 rounded-2xl border p-3 text-left transition-all",
                expenseNature === "fixed_bill"
                  ? "border-sky-400/50 bg-sky-500/15 text-foreground shadow-[inset_0_1px_1px_rgba(220,240,255,0.18)]"
                  : "border-white/15 bg-secondary/40 text-muted-foreground hover:border-white/25 hover:text-foreground",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border",
                  expenseNature === "fixed_bill"
                    ? "border-sky-400/40 bg-sky-500/20 text-sky-300"
                    : "border-white/10 bg-white/[0.04] text-muted-foreground",
                )}
              >
                <CalendarCheck className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-bold text-foreground">
                  Kewajiban / Tagihan Tetap
                </span>
                <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">
                  Pantau status terbayar &amp; pelunasan
                </span>
              </span>
            </button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="cat-name">Nama kategori</Label>
        <Input
          id="cat-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="mis. Makan & Minum"
          maxLength={60}
        />
      </div>

      <div className="space-y-2">
        <Label>Ikon</Label>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_ICON_OPTIONS.map((choice) => (
            <button
              key={choice}
              type="button"
              onClick={() => setIcon(choice)}
              className={cn(
                "flex h-11 w-11 items-center justify-center rounded-full border transition-colors",
                icon === choice
                  ? type === "expense"
                    ? "border-destructive bg-destructive/10 text-destructive"
                    : "border-primary bg-primary/10 text-primary"
                  : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground",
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
          <p className="font-medium text-destructive">Hapus kategori ini?</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Kategori yang sudah digunakan pada transaksi atau anggaran aktif
            tidak dapat dihapus demi menjaga keutuhan riwayat keuangan Anda.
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
            aria-label="Hapus kategori"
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
              : "Simpan kategori"}
        </Button>
      </div>
    </form>
  );
}
