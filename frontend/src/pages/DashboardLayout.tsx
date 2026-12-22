import * as React from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  useAccounts,
  useCategories,
  useDashboard,
  useProfile,
} from "@/hooks/useFinanceQueries";
import { AppShell } from "@/components/layout/app-shell";
import { RouteSuspenseSkeleton } from "@/components/ui/page-skeletons";
import { NotificationProvider } from "@/contexts/NotificationContext";
import { TransactionModalProvider } from "@/components/transactions/transaction-modal-context";

export function DashboardLayout() {
  const { user } = useAuth();
  const { pathname } = useLocation();

  // Avoid firing a duplicate /accounts request on `/` because /dashboard already returns active accounts.
  const dashboardQuery = useDashboard();
  const accountsQuery = useAccounts({ enabled: pathname !== "/" });
  const categoriesQuery = useCategories();
  const { data: profile } = useProfile();

  const accounts = React.useMemo(
    () => accountsQuery.data ?? dashboardQuery.data?.accounts ?? [],
    [accountsQuery.data, dashboardQuery.data?.accounts],
  );
  const categories = categoriesQuery.data ?? [];

  const isReferenceLoading =
    (accounts.length === 0 &&
      (dashboardQuery.isLoading || accountsQuery.isLoading)) ||
    (categories.length === 0 && categoriesQuery.isLoading);

  const metaName =
    typeof user?.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name.trim()
      : "";
  const fullName = profile?.full_name?.trim() || metaName || null;

  return (
    <NotificationProvider>
      <TransactionModalProvider
        accounts={accounts}
        categories={categories}
        isLoading={isReferenceLoading}
      >
        <AppShell email={user?.email ?? "Pengguna"} fullName={fullName}>
          <React.Suspense
            fallback={<RouteSuspenseSkeleton pathname={pathname} />}
          >
            <Outlet />
          </React.Suspense>
        </AppShell>
      </TransactionModalProvider>
    </NotificationProvider>
  );
}
