import * as React from "react";
import { Outlet } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  useAccounts,
  useCategories,
  useProfile,
} from "@/hooks/useFinanceQueries";
import { AppShell } from "@/components/layout/app-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { NotificationProvider } from "@/contexts/NotificationContext";
import { TransactionModalProvider } from "@/components/transactions/transaction-modal-context";

export function DashboardLayout() {
  const { user } = useAuth();
  const { data: accounts = [] } = useAccounts();
  const { data: categories = [] } = useCategories();
  const { data: profile } = useProfile();

  const metaName =
    typeof user?.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name.trim()
      : "";
  const fullName = profile?.full_name?.trim() || metaName || null;

  return (
    <NotificationProvider>
      <TransactionModalProvider accounts={accounts} categories={categories}>
        <AppShell email={user?.email ?? "Pengguna"} fullName={fullName}>
          <React.Suspense
            fallback={
              <div className="mx-auto w-full max-w-3xl space-y-5 py-4">
                <Skeleton className="h-10 w-44 rounded-2xl" />
                <Skeleton className="h-44 w-full rounded-3xl" />
                <Skeleton className="h-32 w-full rounded-3xl" />
              </div>
            }
          >
            <Outlet />
          </React.Suspense>
        </AppShell>
      </TransactionModalProvider>
    </NotificationProvider>
  );
}
