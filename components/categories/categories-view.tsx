"use client";

import * as React from "react";
import { Plus, Tags } from "lucide-react";
import type { Category } from "@/types/database";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { CategoryForm } from "./category-form";

export function CategoriesView({
  categories,
}: {
  categories: Category[];
}) {
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Category | null>(null);

  function openAdd() {
    setEditing(null);
    setOpen(true);
  }
  function openEdit(c: Category) {
    setEditing(c);
    setOpen(true);
  }

  const expenses = categories.filter((c) => c.type === "expense");
  const incomes = categories.filter((c) => c.type === "income");

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Pengaturan</h1>
          <p className="text-sm text-muted-foreground">Kelola kategori transaksi Anda</p>
        </div>
        <Button onClick={openAdd} size="sm">
          <Plus className="h-4 w-4" />
          Tambah
        </Button>
      </div>

      {categories.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 px-6 py-12 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/15 text-primary">
            <Tags className="h-7 w-7" />
          </span>
          <div>
            <p className="font-semibold">Belum ada kategori</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Buat kategori untuk mengelompokkan transaksi Anda.
            </p>
          </div>
          <Button onClick={openAdd} className="mt-1">
            <Plus className="h-4 w-4" />
            Buat kategori
          </Button>
        </Card>
      ) : (
        <div className="space-y-6">
          {expenses.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground">Pengeluaran</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {expenses.map((c) => (
                  <CategoryCard key={c.id} category={c} onClick={() => openEdit(c)} />
                ))}
              </div>
            </div>
          )}

          {incomes.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-muted-foreground">Pemasukan</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {incomes.map((c) => (
                  <CategoryCard key={c.id} category={c} onClick={() => openEdit(c)} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <ResponsiveModal
        open={open}
        onOpenChange={setOpen}
        title={editing ? "Ubah kategori" : "Tambah kategori"}
        description={editing ? "Ubah nama atau ikon kategori ini." : "Buat kategori baru untuk transaksi Anda."}
      >
        <CategoryForm
          initial={editing}
          onSuccess={() => setOpen(false)}
        />
      </ResponsiveModal>
    </div>
  );
}

function CategoryCard({
  category,
  onClick,
}: {
  category: Category;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-2xl border border-border/60 bg-card p-4 text-left transition-colors hover:bg-secondary/40"
    >
      <span
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground",
          category.type === "expense" ? "text-destructive" : "text-primary"
        )}
      >
        <Icon
          name={category.icon_name ?? "circle-dollar-sign"}
          className="h-5 w-5"
        />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{category.name}</p>
        <p className="text-xs text-muted-foreground capitalize">
          {category.type === "expense" ? "Pengeluaran" : "Pemasukan"}
        </p>
      </div>
    </button>
  );
}
