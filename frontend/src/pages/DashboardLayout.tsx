import { Outlet } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  useAccounts,
  useCategories,
  useProfile,
} from "@/hooks/useFinanceQueries";
import { AppShell } from "@/components/layout/app-shell";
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
          <Outlet />
        </AppShell>
      </TransactionModalProvider>
    </NotificationProvider>
  );
}
