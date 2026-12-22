import * as React from "react";
import { useAccounts } from "@/hooks/useFinanceQueries";
import { AccountsView } from "@/components/accounts/accounts-view";
import { AccountsPageSkeleton } from "@/components/ui/page-skeletons";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function AccountsPage() {
  const { data: accounts = [], isLoading, isError, error, refetch } = useAccounts();

  const totalBalance = React.useMemo(
    () => accounts.reduce((sum, a) => sum + a.balance, 0),
    [accounts],
  );

  const txCounts = React.useMemo(() => {
    const map: Record<string, number> = {};
    for (const acc of accounts) {
      map[acc.id] = acc.tx_count ?? 0;
    }
    return map;
  }, [accounts]);

  if (isLoading) {
    return <AccountsPageSkeleton />;
  }

  if (isError) {
    return (
      <Card className="mx-auto max-w-xl p-6 text-center space-y-3">
        <p className="font-semibold text-destructive">Gagal memuat dompet</p>
        <p className="text-sm text-muted-foreground">
          {error instanceof Error ? error.message : "Terjadi kesalahan."}
        </p>
        <Button onClick={() => void refetch()} size="sm">
          Coba lagi
        </Button>
      </Card>
    );
  }

  return (
    <AccountsView
      accounts={accounts}
      totalBalance={totalBalance}
      txCounts={txCounts}
    />
  );
}
