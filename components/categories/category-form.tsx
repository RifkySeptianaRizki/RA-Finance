"use client";

import * as React from "react";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";
import type { Category, CategoryKind } from "@/types/database";
import {
  createCategory,
  updateCategory,
  deleteCategory,
  type CategoryInput,
} from "@/app/(dashboard)/settings/actions";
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
  const [type, setType] = React.useState<CategoryKind>(initial?.type ?? "expense");
  const [icon, setIcon] = React.useState<string>(initial?.icon_name ?? CATEGORY_ICON_OPTIONS[0]);
  const [pending, startTransition] = React.useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const input: CategoryInput = { name, type, icon_name: icon };
    
    startTransition(async () => {
      const res = editing
        ? await updateCategory(initial!.id, input)
        : await createCategory(input);
        
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(editing ? "Kategori diperbarui" : "Kategori ditambahkan");
      onSuccess?.();
    });
  }

  function onDelete() {
    if (!initial) return;
    startTransition(async () => {
      const res = await deleteCategory(initial.id);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Kategori dihapus");
      onSuccess?.();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {/* Type selection */}
      <div className="space-y-2">
        <Label>Jenis</Label>
        <div className="flex gap-2">
          <Button
            type="button"
            variant={type === "expense" ? "default" : "outline"}
            className={cn("flex-1", type === "expense" && "bg-destructive text-destructive-foreground hover:bg-destructive/90")}
            onClick={() => setType("expense")}
          >
            Pengeluaran
          </Button>
          <Button
            type="button"
            variant={type === "income" ? "default" : "outline"}
            className={cn("flex-1", type === "income" && "bg-primary text-primary-foreground")}
            onClick={() => setType("income")}
          >
            Pemasukan
          </Button>
        </div>
      </div>

      {/* Name */}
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

      {/* Icon picker */}
      <div className="space-y-2">
        <Label>Ikon</Label>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_ICON_OPTIONS.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setIcon(name)}
              className={cn(
                "flex h-11 w-11 items-center justify-center rounded-full border transition-colors",
                icon === name
                  ? type === "expense"
                    ? "border-destructive bg-destructive/10 text-destructive"
                    : "border-primary bg-primary/10 text-primary"
                  : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground",
              )}
              aria-label={name}
            >
              <Icon name={name} className="h-5 w-5" />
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
            onClick={onDelete}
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
