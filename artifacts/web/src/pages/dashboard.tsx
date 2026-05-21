import { AppLayout } from "@/components/layout";
import { useAuth } from "@/hooks/use-auth";
import { useGetDashboardSummary, useGetMonthlyBreakdown, useGetCategoryBreakdown, useGetRecentTransactions, useGetTaxLiability, getGetDashboardSummaryQueryKey, getGetRecentTransactionsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, TrendingDown, Wallet, Receipt, FileText, AlertTriangle, Copy, CheckCheck } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { useState } from "react";

function fmt(n: number) {
  return `₦${n.toLocaleString("en-NG", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444", "#06b6d4"];

export default function DashboardPage() {
  const { user } = useAuth();
  const { data: summary, isLoading: sumLoading } = useGetDashboardSummary(undefined, { query: { queryKey: getGetDashboardSummaryQueryKey(), refetchInterval: 15_000 } });
  const { data: monthly, isLoading: monthlyLoading } = useGetMonthlyBreakdown();
  const { data: categories } = useGetCategoryBreakdown();
  const { data: recent } = useGetRecentTransactions({ query: { queryKey: getGetRecentTransactionsQueryKey(), refetchInterval: 15_000 } });
  const { data: taxLiability } = useGetTaxLiability();
  const [copiedField, setCopiedField] = useState<"username" | "account" | null>(null);

  const copyToClipboard = (text: string, field: "username" | "account") => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Good day, {user?.name?.split(" ")[0]} 👋</h1>
            <p className="text-muted-foreground text-sm mt-1">Here's your financial overview</p>
          </div>
          {(user?.username || user?.accountNumber) && (
            <div className="flex gap-3 text-sm">
              {user?.username && (
                <button
                  onClick={() => copyToClipboard(user.username!, "username")}
                  className="flex items-center gap-2 bg-primary/8 border border-primary/20 rounded-xl px-3 py-2 hover:bg-primary/12 transition-colors"
                >
                  <span className="text-muted-foreground text-xs font-medium">@</span>
                  <span className="font-semibold text-foreground">{user.username}</span>
                  {copiedField === "username" ? <CheckCheck className="h-3 w-3 text-accent" /> : <Copy className="h-3 w-3 text-muted-foreground" />}
                </button>
              )}
              {user?.accountNumber && (
                <button
                  onClick={() => copyToClipboard(user.accountNumber!, "account")}
                  className="flex items-center gap-2 bg-primary/8 border border-primary/20 rounded-xl px-3 py-2 hover:bg-primary/12 transition-colors"
                >
                  <span className="text-muted-foreground text-xs font-medium">Acct</span>
                  <span className="font-semibold font-mono text-foreground">{user.accountNumber}</span>
                  {copiedField === "account" ? <CheckCheck className="h-3 w-3 text-accent" /> : <Copy className="h-3 w-3 text-muted-foreground" />}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Income", key: "totalIncome", icon: TrendingUp, color: "text-accent" },
            { label: "Total Expenses", key: "totalExpense", icon: TrendingDown, color: "text-destructive" },
            { label: "Net Income", key: "netIncome", icon: Receipt, color: "text-primary" },
            { label: "Wallet Balance", key: "walletBalance", icon: Wallet, color: "text-chart-3" },
          ].map(({ label, key, icon: Icon, color }) => (
            <Card key={key}>
              <CardContent className="p-5">
                {sumLoading ? <Skeleton className="h-10 w-full" /> : (
                  <>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{label}</span>
                      <Icon className={`h-4 w-4 ${color}`} />
                    </div>
                    <div className="text-2xl font-bold" data-testid={`text-${key}`}>
                      {fmt(summary?.[key as keyof typeof summary] as number ?? 0)}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Tax Liability Alert */}
        {taxLiability && taxLiability.estimatedTax > 0 && (
          <Card className="border-chart-3/30 bg-chart-3/5">
            <CardContent className="p-4 flex items-center gap-4">
              <AlertTriangle className="h-5 w-5 text-chart-3 shrink-0" />
              <div className="flex-1">
                <p className="font-medium text-sm">Estimated Tax Liability — {taxLiability.year}</p>
                <p className="text-muted-foreground text-xs">Taxable income: {fmt(taxLiability.taxableIncome)} | Effective rate: {taxLiability.effectiveRate}%</p>
              </div>
              <span className="text-xl font-bold text-chart-3">{fmt(taxLiability.estimatedTax)}</span>
            </CardContent>
          </Card>
        )}

        {/* Charts */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Income vs Expenses (12 months)</CardTitle></CardHeader>
            <CardContent>
              {monthlyLoading ? <Skeleton className="h-48 w-full" /> : (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={monthly ?? []} barCategoryGap="30%">
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} tickFormatter={v => v.slice(5)} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₦${(v/1000).toFixed(0)}k`} />
                    <Tooltip formatter={(v: number) => fmt(v)} />
                    <Bar dataKey="income" fill="hsl(168 76% 36%)" radius={[3,3,0,0]} name="Income" />
                    <Bar dataKey="expense" fill="hsl(0 84% 60%)" radius={[3,3,0,0]} name="Expenses" />
                    <Legend />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Spending by Category</CardTitle></CardHeader>
            <CardContent>
              {!categories || categories.length === 0 ? (
                <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No category data yet</div>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={categories.slice(0, 6)} dataKey="amount" nameKey="categoryName" cx="50%" cy="50%" outerRadius={70} label={({ categoryName, percentage }) => `${categoryName} ${percentage}%`} labelLine={false}>
                      {categories.slice(0, 6).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v: number) => fmt(v)} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Recent Transactions */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Recent Transactions</CardTitle>
            <Link href="/transactions"><Button variant="ghost" size="sm" className="text-xs">View all</Button></Link>
          </CardHeader>
          <CardContent>
            {!recent || recent.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Receipt className="h-8 w-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">No transactions yet. <Link href="/transactions/new" className="text-primary hover:underline">Add your first one.</Link></p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {recent.map(tx => (
                  <div key={tx.id} data-testid={`row-transaction-${tx.id}`} className="flex items-center justify-between py-3 gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{tx.description}</p>
                      <p className="text-xs text-muted-foreground">{tx.date} · {tx.categoryName ?? "Uncategorized"}</p>
                    </div>
                    <div className="text-right">
                      <span className={`text-sm font-semibold ${tx.type === "income" ? "text-accent" : "text-destructive"}`}>
                        {tx.type === "income" ? "+" : "-"}{fmt(tx.amount)}
                      </span>
                      <Badge variant="outline" className="ml-2 text-xs hidden sm:inline-flex">{tx.source}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Tax Info Bar */}
        {summary && (
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            <Card><CardContent className="p-4">
              <p className="text-xs text-muted-foreground mb-1">Taxable Income</p>
              <p className="text-lg font-bold text-primary">{fmt(summary.taxableIncome)}</p>
            </CardContent></Card>
            <Card><CardContent className="p-4">
              <p className="text-xs text-muted-foreground mb-1">Deductible Expenses</p>
              <p className="text-lg font-bold text-accent">{fmt(summary.deductibleExpenses)}</p>
            </CardContent></Card>
            <Card className="col-span-2 lg:col-span-1"><CardContent className="p-4">
              <p className="text-xs text-muted-foreground mb-1">Total Transactions</p>
              <p className="text-lg font-bold">{summary.transactionCount}</p>
            </CardContent></Card>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
