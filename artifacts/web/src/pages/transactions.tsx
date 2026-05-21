import { AppLayout } from "@/components/layout";
import { useListTransactions, useDeleteTransaction, getListTransactionsQueryKey, useListCategories, useBulkImportTransactions } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Upload, Filter } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

function fmt(n: number) {
  return `₦${n.toLocaleString("en-NG", { minimumFractionDigits: 2 })}`;
}

export default function TransactionsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [monthFilter, setMonthFilter] = useState<string>("");
  const [search, setSearch] = useState<string>("");
  const [bulkText, setBulkText] = useState("");
  const [bulkSource, setBulkSource] = useState("sms");
  const [bulkOpen, setBulkOpen] = useState(false);
  const [page, setPage] = useState(1);

  const { data: categories } = useListCategories();
  const txType = typeFilter !== "all" ? (typeFilter as import("@workspace/api-client-react").ListTransactionsType) : undefined;
  const { data, isLoading } = useListTransactions(
    {
      type: txType,
      month: monthFilter || undefined,
      search: search || undefined,
      page,
      limit: 20,
    },
    { query: { queryKey: getListTransactionsQueryKey({ type: txType, month: monthFilter || undefined, search: search || undefined, page, limit: 20 }) } }
  );

  const deleteMutation = useDeleteTransaction();
  const bulkImport = useBulkImportTransactions();

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this transaction?")) return;
    await deleteMutation.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey() });
    toast({ title: "Deleted" });
  };

  const handleBulkImport = async () => {
    if (!bulkText.trim()) return;
    const res = await bulkImport.mutateAsync({ data: { text: bulkText, source: bulkSource as "sms" | "email" | "bank_notification" } });
    queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey() });
    toast({ title: `Imported ${res.imported} transactions`, description: res.failed > 0 ? `${res.failed} failed to parse` : undefined });
    setBulkOpen(false);
    setBulkText("");
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Transactions</h1>
            <p className="text-muted-foreground text-sm">All your financial records in one place</p>
          </div>
          <div className="flex gap-2">
            <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm"><Upload className="h-4 w-4 mr-1" />Import SMS/Email</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Bulk Import from SMS / Email</DialogTitle></DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Source</Label>
                    <Select value={bulkSource} onValueChange={setBulkSource}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sms">SMS</SelectItem>
                        <SelectItem value="email">Email</SelectItem>
                        <SelectItem value="bank_notification">Bank Notification</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Paste SMS / notification text (one per line)</Label>
                    <Textarea
                      value={bulkText}
                      onChange={e => setBulkText(e.target.value)}
                      placeholder="Your account has been credited with NGN 50,000.00..."
                      className="min-h-32 font-mono text-sm"
                    />
                  </div>
                  <Button onClick={handleBulkImport} disabled={bulkImport.isPending} className="w-full">
                    {bulkImport.isPending ? "Importing..." : "Import"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
            <Link href="/transactions/new">
              <Button size="sm"><Plus className="h-4 w-4 mr-1" />Add</Button>
            </Link>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3">
          <Input
            placeholder="Search transactions..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            className="max-w-xs"
            data-testid="input-search"
          />
          <Select value={typeFilter} onValueChange={v => { setTypeFilter(v); setPage(1); }}>
            <SelectTrigger className="w-36"><Filter className="h-4 w-4 mr-1" /><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="income">Income</SelectItem>
              <SelectItem value="expense">Expense</SelectItem>
            </SelectContent>
          </Select>
          <Input
            type="month"
            value={monthFilter}
            onChange={e => { setMonthFilter(e.target.value); setPage(1); }}
            className="w-40"
          />
        </div>

        {/* Table */}
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
            ) : !data?.transactions?.length ? (
              <div className="text-center py-16 text-muted-foreground">
                <p className="mb-4">No transactions found.</p>
                <Link href="/transactions/new"><Button size="sm">Add your first transaction</Button></Link>
              </div>
            ) : (
              <>
                <div className="divide-y divide-border">
                  {data.transactions.map(tx => (
                    <div key={tx.id} data-testid={`row-transaction-${tx.id}`} className="flex items-center gap-4 px-6 py-4 hover:bg-muted/30 transition-colors">
                      <div className={`w-2 h-8 rounded-full shrink-0 ${tx.type === "income" ? "bg-accent" : "bg-destructive"}`} />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">{tx.description}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-xs text-muted-foreground">{tx.date}</span>
                          {tx.categoryName && <Badge variant="secondary" className="text-xs">{tx.categoryName}</Badge>}
                          {tx.source !== "manual" && <Badge variant="outline" className="text-xs">{tx.source}</Badge>}
                          {tx.isDeductible && <Badge className="text-xs bg-accent/10 text-accent border-accent/20">Deductible</Badge>}
                        </div>
                      </div>
                      <span className={`text-base font-semibold ${tx.type === "income" ? "text-accent" : "text-destructive"}`}>
                        {tx.type === "income" ? "+" : "-"}{fmt(tx.amount)}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground hover:text-destructive shrink-0"
                        onClick={() => handleDelete(tx.id)}
                        data-testid={`button-delete-${tx.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
                {/* Pagination */}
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
