import { AppLayout } from "@/components/layout";
import { useGetReport } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeft, FileText } from "lucide-react";
import { Link } from "wouter";

function fmt(n: number) {
  return `₦${n.toLocaleString("en-NG", { minimumFractionDigits: 2 })}`;
}

function Row({ label, value, highlight }: { label: string; value: string; highlight?: string }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-border last:border-0">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className={`font-semibold ${highlight ?? ""}`}>{value}</span>
    </div>
  );
}

export default function ReportDetailPage({ params }: { params: { id: string } }) {
  const { data: report, isLoading } = useGetReport(parseInt(params.id), {
    query: { enabled: !!params.id, queryKey: ["/api/reports", params.id] }
  });

  return (
    <AppLayout>
      <div className="max-w-2xl space-y-6">
        <div className="flex items-center gap-3">
          <Link href="/reports"><Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4 mr-1" />Reports</Button></Link>
          <h1 className="text-2xl font-bold">Report Detail</h1>
        </div>

        {isLoading ? (
          <Skeleton className="h-96 w-full" />
        ) : !report ? (
          <div className="text-center py-16 text-muted-foreground">Report not found.</div>
        ) : (
          <>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-primary" />
                  <div>
                    <CardTitle>{report.period}</CardTitle>
                    <p className="text-xs text-muted-foreground">Generated {new Date(report.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
                <Badge variant={report.status === "final" ? "default" : "secondary"}>{report.status}</Badge>
              </CardHeader>
              <CardContent>
                <Row label="Total Income" value={fmt(report.totalIncome)} highlight="text-accent" />
                <Row label="Total Expenses" value={fmt(report.totalExpense)} highlight="text-destructive" />
                <Row label="Net Income" value={fmt(report.netIncome)} highlight={report.netIncome >= 0 ? "text-accent" : "text-destructive"} />
                <Row label="Deductible Expenses" value={fmt(report.deductibleExpenses)} highlight="text-primary" />
                <Row label="Taxable Income" value={fmt(report.taxableIncome)} />
                <Row label="Estimated Tax (FIRS)" value={fmt(report.estimatedTax)} highlight="text-chart-3" />
              </CardContent>
            </Card>

            {report.categoryBreakdown && Object.keys(report.categoryBreakdown as Record<string, number>).length > 0 && (
              <Card>
                <CardHeader><CardTitle className="text-base">Category Breakdown</CardTitle></CardHeader>
                <CardContent>
                  {Object.entries(report.categoryBreakdown as Record<string, number>).map(([cat, amount]) => (
                    <div key={cat} className="flex justify-between py-2 border-b border-border last:border-0">
                      <span className="text-sm text-muted-foreground">{cat}</span>
                      <span className="font-medium text-sm">{fmt(amount)}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {report.notes && (
              <Card><CardHeader><CardTitle className="text-base">Notes</CardTitle></CardHeader>
                <CardContent><p className="text-sm text-muted-foreground">{report.notes}</p></CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}
