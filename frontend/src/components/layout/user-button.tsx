import * as React from "react";
import { LogOut, Settings } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useIsDesktop } from "@/hooks/use-media-query";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { InstallPWAButton } from "@/components/pwa/install-pwa-button";
import { cn } from "@/lib/utils";

function initials(email: string, fullName?: string | null) {
  const clean = fullName?.trim();
  if (clean) {
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }
  return email.slice(0, 2).toUpperCase();
}

export function SidebarUser({
  email,
  fullName,
  isCollapsed = false,
}: {
  email: string;
  fullName?: string | null;
  isCollapsed?: boolean;
}) {
  const { signOut } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    navigate("/login", { replace: true });
  }

  return (
    <div
      className={cn(
        "rounded-2xl border border-border/60 bg-secondary/40 p-3",
        isCollapsed && "p-2",
      )}
    >
      <div
        className={cn(
          "flex items-center gap-3",
          isCollapsed && "justify-center gap-0",
        )}
      >
        <Avatar>
          <AvatarFallback>{initials(email, fullName)}</AvatarFallback>
        </Avatar>
        {!isCollapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">
              {fullName?.trim() || email}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {fullName?.trim() ? email : "Akun gratis"}
            </p>
          </div>
        )}
      </div>
      {!isCollapsed && (
        <div className="mt-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void handleSignOut()}
            className="w-full justify-start text-muted-foreground hover:text-destructive"
          >
            <LogOut className="h-4 w-4" />
            Keluar
          </Button>
        </div>
      )}
    </div>
  );
}

/**
 * Profile avatar trigger in the top navbar (used on both mobile and desktop).
 * Opens a compact dropdown menu on desktop and a bottom sheet on mobile,
 * housing user identity, Settings (/settings), and Sign Out.
 */
export function AccountMenuButton({
  email,
  fullName,
}: {
  email: string;
  fullName?: string | null;
}) {
  const [open, setOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const isDesktop = useIsDesktop();
  const { signOut } = useAuth();
  const navigate = useNavigate();

  React.useEffect(() => {
    if (!open || !isDesktop) return;
    function onPointerDown(e: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, isDesktop]);

  async function handleSignOut() {
    setOpen(false);
    await signOut();
    navigate("/login", { replace: true });
  }

  const displayTitle = fullName?.trim() || email;
  const displaySub = fullName?.trim() ? email : "Akun gratis";

  if (isDesktop) {
    return (
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Profil dan pengaturan"
          aria-expanded={open}
          className="flex items-center rounded-full outline-none ring-offset-background transition-transform hover:scale-105 active:scale-95 focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Avatar className="h-8 w-8 border border-border/60">
            <AvatarFallback className="text-xs">
              {initials(email, fullName)}
            </AvatarFallback>
          </Avatar>
        </button>

        {open && (
          <div className="absolute right-0 top-11 z-50 w-64 rounded-2xl border border-white/[0.1] bg-card/95 p-2 shadow-[0_12px_36px_rgba(0,0,0,0.45)] backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center gap-3 rounded-xl px-2.5 py-2">
                <Avatar className="h-9 w-9 border border-border/60 shrink-0">
                  <AvatarFallback className="text-xs">
                    {initials(email, fullName)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{displayTitle}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {displaySub}
                  </p>
                </div>
              </div>

              <div className="my-1.5 h-px bg-white/[0.06]" />

              <Link
                to="/settings"
                onClick={() => setOpen(false)}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-white/[0.06] hover:text-primary"
              >
                <Settings className="h-4 w-4 text-muted-foreground" />
                Pengaturan
              </Link>

              <InstallPWAButton variant="menu" className="mt-0.5" />

              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="mt-0.5 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
              >
                <LogOut className="h-4 w-4" />
                Keluar
              </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Akun"
        className="rounded-full outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Avatar className="h-8 w-8">
          <AvatarFallback className="text-xs">
            {initials(email, fullName)}
          </AvatarFallback>
        </Avatar>
      </button>

      <ResponsiveModal open={open} onOpenChange={setOpen} title="Akun">
        <div className="space-y-5 pb-6">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12">
              <AvatarFallback>{initials(email, fullName)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate font-semibold">{displayTitle}</p>
              <p className="truncate text-sm text-muted-foreground">
                {displaySub}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-border/60 bg-secondary/30">
            <Link
              to="/settings"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 p-4 text-sm text-foreground transition-colors hover:bg-secondary/50 hover:text-primary rounded-2xl"
            >
              <Settings className="h-5 w-5 text-muted-foreground" />
              Pengaturan
            </Link>
          </div>

          <InstallPWAButton variant="card" />

          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => void handleSignOut()}
            className="w-full text-destructive hover:bg-destructive/10"
          >
            <LogOut className="h-5 w-5" />
            Keluar
          </Button>
        </div>
      </ResponsiveModal>
    </>
  );
}

export const MobileAccountButton = AccountMenuButton;
