import { AppLayout } from "@/components/layout";
import { useGetAdminDashboard } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Receipt, FileText, Wallet, UserCheck, TrendingUp } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

function fmt(n: number) {
  return `₦${n.toLocaleString("en-NG", { minimumFractionDigits: 0 })}`;
}

const USER_TYPE_COLORS = ["#3b82f6", "#10b981", "#f59e0b"];

export default function AdminDashboardPage() {
  const { data, isLoading } = useGetAdminDashboard();

  const userTypeData = data ? [
    { name: "Personal", value: data.usersByType.personal },
    { name: "Business", value: data.usersByType.business },
    { name: "Freelancer", value: data.usersByType.freelancer },
  ] : [];

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Admin Dashboard</h1>
          <p className="text-muted-foreground text-sm">Platform-wide overview</p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { label: "Total Users", key: "totalUsers", icon: Users, format: (v: number) => v.toLocaleString() },
            { label: "Active Users", key: "activeUsers", icon: UserCheck, format: (v: number) => v.toLocaleString() },
            { label: "Total Transactions", key: "totalTransactions", icon: Receipt, format: (v: number) => v.toLocaleString() },
            { label: "Total Reports", key: "totalReports", icon: FileText, format: (v: number) => v.toLocaleString() },
            { label: "Total Wallet Balance", key: "totalWalletBalance", icon: Wallet, format: fmt },
            { label: "New Signups (30d)", key: "recentSignups", icon: TrendingUp, format: (v: number) => v.toLocaleString() },
          ].map(({ label, key, icon: Icon, format }) => (
            <Card key={key}>
              <CardContent className="p-5">
                {isLoading ? <Skeleton className="h-10 w-full" /> : (
                  <>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{label}</span>
                      <Icon className="h-4 w-4 text-primary" />
                    </div>
                    <div className="text-2xl font-bold" data-testid={`text-admin-${key}`}>
                      {format((data as unknown as Record<string, number>)?.[key] ?? 0)}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Users by Type</CardTitle></CardHeader>
            <CardContent>
              {isLoading ? <Skeleton className="h-48 w-full" /> : (
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={userTypeData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label={({ name, value }) => `${name}: ${value}`}>
                      {userTypeData.map((_, i) => <Cell key={i} fill={USER_TYPE_COLORS[i]} />)}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Quick Actions</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <Link href="/admin/users"><Button variant="outline" className="w-full justify-start"><Users className="h-4 w-4 mr-2" />Manage Users</Button></Link>
              <Link href="/admin/transactions"><Button variant="outline" className="w-full justify-start"><Receipt className="h-4 w-4 mr-2" />View All Transactions</Button></Link>
            </CardContent>
          </Card>
        </div>

        {data && (
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground uppercase font-medium mb-2">Monthly Transaction Volume</p>
              <p className="text-2xl font-bold text-primary">{fmt(data.monthlyTransactionVolume ?? 0)}</p>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
