import { redirect } from "next/navigation";
import { getUser, getAccounts, getCategories } from "@/lib/data";
import { AppShell } from "@/components/layout/app-shell";
import { TransactionModalProvider } from "@/components/transactions/transaction-modal-context";

// Balances and lists update after every mutation, so never cache this subtree.
export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Second layer of protection in addition to middleware.
  const user = await getUser();
  if (!user) redirect("/login");

  // Fetched once here and shared with the app-wide transaction modal.
  const [accounts, categories] = await Promise.all([
    getAccounts(),
    getCategories(),
  ]);

  return (
    <TransactionModalProvider accounts={accounts} categories={categories}>
      <AppShell email={user.email ?? "Pengguna"}>{children}</AppShell>
    </TransactionModalProvider>
  );
}
