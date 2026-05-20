import { AppLayout } from "@/components/layout";
import { useListReports, useGenerateReport, getListReportsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { FileText, Plus, TrendingUp, TrendingDown, DollarSign } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

function fmt(n: number) {
  return `₦${n.toLocaleString("en-NG", { minimumFractionDigits: 0 })}`;
}

export default function ReportsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: reports, isLoading } = useListReports();
  const generateMutation = useGenerateReport();
  const [period, setPeriod] = useState(new Date().toISOString().slice(0, 7));
  const [notes, setNotes] = useState("");
  const [open, setOpen] = useState(false);

  const handleGenerate = async () => {
    await generateMutation.mutateAsync({ data: { period, notes: notes || undefined } });
    queryClient.invalidateQueries({ queryKey: getListReportsQueryKey() });
    toast({ title: `Report generated for ${period}` });
    setOpen(false);
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Tax Audit Reports</h1>
            <p className="text-muted-foreground text-sm">Generate and manage monthly tax audit reports</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="h-4 w-4 mr-1" />Generate Report</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Generate Tax Report</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Period (Month)</Label>
                  <Input type="month" value={period} onChange={e => setPeriod(e.target.value)} />
                </div>
                <div>
                  <Label>Notes (optional)</Label>
                  <Textarea placeholder="Additional notes for this report..." value={notes} onChange={e => setNotes(e.target.value)} />
                </div>
                <Button onClick={handleGenerate} disabled={generateMutation.isPending} className="w-full">
                  {generateMutation.isPending ? "Generating..." : "Generate Report"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="space-y-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}</div>
        ) : !reports?.length ? (
          <Card>
            <CardContent className="py-16 text-center text-muted-foreground">
              <FileText className="h-10 w-10 mx-auto mb-3 opacity-40" />
              <p className="mb-3">No reports generated yet.</p>
              <Button onClick={() => setOpen(true)}>Generate your first report</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {reports.map(report => (
              <Link key={report.id} href={`/reports/${report.id}`}>
                <Card className="hover:border-primary/40 transition-colors cursor-pointer" data-testid={`card-report-${report.id}`}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <FileText className="h-5 w-5 text-primary" />
                        <div>
                          <p className="font-semibold">{report.period}</p>
                          <p className="text-xs text-muted-foreground">{new Date(report.createdAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <Badge variant={report.status === "final" ? "default" : "secondary"}>{report.status}</Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1"><TrendingUp className="h-3 w-3" />Income</div>
                        <p className="font-semibold text-accent">{fmt(report.totalIncome)}</p>
                      </div>
                      <div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1"><TrendingDown className="h-3 w-3" />Expenses</div>
                        <p className="font-semibold text-destructive">{fmt(report.totalExpense)}</p>
                      </div>
                      <div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1"><DollarSign className="h-3 w-3" />Est. Tax</div>
                        <p className="font-semibold text-chart-3">{fmt(report.estimatedTax)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
