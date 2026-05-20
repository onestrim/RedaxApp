import { AppLayout } from "@/components/layout";
import { useListAdminTransactions, getListAdminTransactionsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";

function fmt(n: number) {
  return `₦${n.toLocaleString("en-NG", { minimumFractionDigits: 2 })}`;
}

export default function AdminTransactionsPage() {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useListAdminTransactions(
    { page, limit: 20 },
    { query: { queryKey: getListAdminTransactionsQueryKey({ page, limit: 20 }) } }
  );

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">All Transactions</h1>
          <p className="text-muted-foreground text-sm">Platform-wide transaction ledger</p>
        </div>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
            ) : !data?.transactions?.length ? (
              <div className="text-center py-12 text-muted-foreground">No transactions.</div>
            ) : (
              <>
                <div className="divide-y divide-border">
                  {data.transactions.map(tx => (
                    <div key={tx.id} className="flex items-center gap-4 px-6 py-4">
                      <div className={`w-2 h-8 rounded-full shrink-0 ${tx.type === "income" ? "bg-accent" : "bg-destructive"}`} />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{tx.description}</p>
                        <p className="text-xs text-muted-foreground">{tx.date} · User #{tx.userId}</p>
                      </div>
                      <span className={`font-semibold ${tx.type === "income" ? "text-accent" : "text-destructive"}`}>
                        {tx.type === "income" ? "+" : "-"}{fmt(tx.amount)}
                      </span>
                      <Badge variant="outline" className="text-xs">{tx.source ?? "manual"}</Badge>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between px-6 py-4 border-t border-border text-sm text-muted-foreground">
                  <span>{data.total} total</span>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
                    <Button variant="outline" size="sm" disabled={page * 20 >= data.total} onClick={() => setPage(p => p + 1)}>Next</Button>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
