import * as React from "react";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";
import type { BudgetWithSpend, Category } from "@/types/database";
import {
  useCreateBudget,
  useDeleteBudget,
  useUpdateBudget,
} from "@/hooks/useFinanceQueries";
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

  const createMutation = useCreateBudget();
  const updateMutation = useUpdateBudget();
  const deleteMutation = useDeleteBudget();
  const pending =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing && !categoryId) {
      toast.error("Pilih kategori.");
      return;
    }
    if (!limit || limit <= 0) {
      toast.error("Batas anggaran harus lebih dari 0.");
      return;
    }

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
      toast.success(editing ? "Anggaran diperbarui" : "Anggaran ditambahkan");
      onSuccess?.();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menyimpan anggaran.",
      );
    }
  }

  async function onDelete() {
    if (!initial) return;
    try {
      await deleteMutation.mutateAsync(initial.id);
      toast.success("Anggaran dihapus");
      onSuccess?.();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menghapus anggaran.",
      );
    }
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
          autoFocus
          value={limit}
          onValueChange={setLimit}
        />
      </div>

      <div className="flex gap-3 pt-1">
        {editing && (
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => void onDelete()}
            disabled={pending}
            className="text-destructive hover:bg-destructive/10"
            aria-label="Hapus anggaran"
          >
            <Trash2 className="h-5 w-5" />
          </Button>
        )}
        <Button type="submit" size="lg" className="flex-1" disabled={pending}>
          {pending && <Loader2 className="h-5 w-5 animate-spin" />}
          {editing ? "Simpan perubahan" : "Simpan anggaran"}
        </Button>
      </div>
    </form>
  );
}
