"use client";

import * as React from "react";
import { LogOut, Settings } from "lucide-react";
import Link from "next/link";
import { signOut } from "@/app/(auth)/actions";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { cn } from "@/lib/utils";

function initials(email: string) {
  return email.slice(0, 2).toUpperCase();
}

/** Persistent user card shown at the bottom of the desktop sidebar. */
export function SidebarUser({ email, isCollapsed = false }: { email: string; isCollapsed?: boolean }) {
  return (
    <div className={cn("rounded-2xl border border-border/60 bg-secondary/40 p-3", isCollapsed && "p-2")}>
      <div className={cn("flex items-center gap-3", isCollapsed && "justify-center gap-0")}>
        <Avatar>
          <AvatarFallback>{initials(email)}</AvatarFallback>
        </Avatar>
        {!isCollapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{email}</p>
            <p className="text-xs text-muted-foreground">Akun gratis</p>
          </div>
        )}
      </div>
      {!isCollapsed && (
        <form action={signOut} className="mt-3">
          <Button
            type="submit"
            variant="ghost"
            size="sm"
            className="w-full justify-start text-muted-foreground hover:text-destructive"
          >
            <LogOut className="h-4 w-4" />
            Keluar
          </Button>
        </form>
      )}
    </div>
  );
}

/** Avatar button in the mobile top bar; opens an account sheet. */
export function MobileAccountButton({ email }: { email: string }) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Akun"
        className="rounded-full outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Avatar className="h-9 w-9">
          <AvatarFallback>{initials(email)}</AvatarFallback>
        </Avatar>
      </button>

      <ResponsiveModal open={open} onOpenChange={setOpen} title="Akun">
        <div className="space-y-5 pb-6">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12">
              <AvatarFallback>{initials(email)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate font-semibold">{email}</p>
              <p className="text-sm text-muted-foreground">Akun gratis</p>
            </div>
          </div>

          <div className="rounded-2xl border border-border/60 bg-secondary/30">
            <Link href="/settings" onClick={() => setOpen(false)} className="flex items-center gap-3 p-4 text-sm text-foreground transition-colors hover:bg-secondary/50 hover:text-primary rounded-2xl">
              <Settings className="h-5 w-5 text-muted-foreground" />
              Pengaturan
            </Link>
          </div>

          <form action={signOut}>
            <Button
              type="submit"
              variant="outline"
              size="lg"
              className="w-full text-destructive hover:bg-destructive/10"
            >
              <LogOut className="h-5 w-5" />
              Keluar
            </Button>
          </form>
        </div>
      </ResponsiveModal>
    </>
  );
}
