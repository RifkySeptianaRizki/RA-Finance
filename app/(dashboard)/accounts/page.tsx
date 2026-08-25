import { getAccounts, getAccountTxCounts } from "@/lib/data";
import { AccountsView } from "@/components/accounts/accounts-view";

// Balances change with every transaction — always render fresh.
export const dynamic = "force-dynamic";

export default async function AccountsPage() {
  const [accounts, txCounts] = await Promise.all([
    getAccounts(),
    getAccountTxCounts(),
  ]);
  const totalBalance = accounts.reduce((sum, a) => sum + a.balance, 0);

  return (
    <AccountsView
      accounts={accounts}
      totalBalance={totalBalance}
      txCounts={txCounts}
    />
  );
}
