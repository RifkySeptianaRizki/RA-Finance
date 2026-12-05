import * as React from "react";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";
import type { Category, CategoryKind } from "@/types/database";
import {
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from "@/hooks/useFinanceQueries";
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
  const [icon, setIcon] = React.useState<string>(
    initial?.icon_name ?? CATEGORY_ICON_OPTIONS[0],
  );

  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const deleteMutation = useDeleteCategory();
  const pending =
    createMutation.isPending ||
    updateMutation.isPending ||
    deleteMutation.isPending;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("Nama kategori tidak boleh kosong.");
      return;
    }

    try {
      if (editing && initial) {
        await updateMutation.mutateAsync({
          id: initial.id,
          input: { name: trimmed, type, icon_name: icon },
        });
      } else {
        await createMutation.mutateAsync({
          name: trimmed,
          type,
          icon_name: icon,
        });
      }
      toast.success(editing ? "Kategori diperbarui" : "Kategori ditambahkan");
      onSuccess?.();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menyimpan kategori.",
      );
    }
  }

  async function onDelete() {
    if (!initial) return;
    try {
      await deleteMutation.mutateAsync(initial.id);
      toast.success("Kategori dihapus");
      onSuccess?.();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menghapus kategori.",
      );
    }
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-5">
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

      <div className="space-y-2">
        <Label htmlFor="cat-name">Nama kategori</Label>
        <Input
          id="cat-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="mis. Makan & Minum"
          maxLength={60}
          autoFocus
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

      <div className="flex gap-3 pt-1">
        {editing && (
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => void onDelete()}
            disabled={pending}
            className="text-destructive hover:bg-destructive/10"
            aria-label="Hapus kategori"
          >
            <Trash2 className="h-5 w-5" />
          </Button>
        )}
        <Button type="submit" size="lg" className="flex-1" disabled={pending}>
          {pending && <Loader2 className="h-5 w-5 animate-spin" />}
          {editing ? "Simpan perubahan" : "Simpan kategori"}
        </Button>
      </div>
    </form>
  );
}
