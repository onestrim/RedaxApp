import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { setAuthTokenGetter } from "@workspace/api-client-react";
import LandingPage from "@/pages/landing";
import LoginPage from "@/pages/login";
import RegisterPage from "@/pages/register";
import DashboardPage from "@/pages/dashboard";
import TransactionsPage from "@/pages/transactions";
import NewTransactionPage from "@/pages/new-transaction";
import WalletPage from "@/pages/wallet";
import ReportsPage from "@/pages/reports";
import ReportDetailPage from "@/pages/report-detail";
import NotificationsPage from "@/pages/notifications";
import CategoriesPage from "@/pages/categories";
import SettingsPage from "@/pages/settings";
import AdminDashboardPage from "@/pages/admin/dashboard";
import AdminUsersPage from "@/pages/admin/users";
import AdminTransactionsPage from "@/pages/admin/transactions";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
});

setAuthTokenGetter(() => localStorage.getItem("taxtrackr_token"));

function ProtectedRoute({ component: Component, adminOnly = false, ...props }: { component: React.ComponentType<Record<string, unknown>>; adminOnly?: boolean; [key: string]: unknown }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <div className="min-h-screen flex items-center justify-center bg-background"><div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  if (!user) return <Redirect to="/login" />;
  if (adminOnly && !user.isAdmin) return <Redirect to="/dashboard" />;
  return <Component {...props} />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/login" component={LoginPage} />
      <Route path="/register" component={RegisterPage} />
      <Route path="/dashboard" component={() => <ProtectedRoute component={DashboardPage as React.ComponentType<Record<string, unknown>>} />} />
      <Route path="/transactions" component={() => <ProtectedRoute component={TransactionsPage as React.ComponentType<Record<string, unknown>>} />} />
      <Route path="/transactions/new" component={() => <ProtectedRoute component={NewTransactionPage as React.ComponentType<Record<string, unknown>>} />} />
      <Route path="/wallet" component={() => <ProtectedRoute component={WalletPage as React.ComponentType<Record<string, unknown>>} />} />
      <Route path="/reports" component={() => <ProtectedRoute component={ReportsPage as React.ComponentType<Record<string, unknown>>} />} />
      <Route path="/reports/:id">{(params) => <ProtectedRoute component={ReportDetailPage as React.ComponentType<Record<string, unknown>>} params={params} />}</Route>
      <Route path="/notifications" component={() => <ProtectedRoute component={NotificationsPage as React.ComponentType<Record<string, unknown>>} />} />
      <Route path="/categories" component={() => <ProtectedRoute component={CategoriesPage as React.ComponentType<Record<string, unknown>>} />} />
      <Route path="/settings" component={() => <ProtectedRoute component={SettingsPage as React.ComponentType<Record<string, unknown>>} />} />
      <Route path="/admin" component={() => <ProtectedRoute component={AdminDashboardPage as React.ComponentType<Record<string, unknown>>} adminOnly />} />
      <Route path="/admin/users" component={() => <ProtectedRoute component={AdminUsersPage as React.ComponentType<Record<string, unknown>>} adminOnly />} />
      <Route path="/admin/transactions" component={() => <ProtectedRoute component={AdminTransactionsPage as React.ComponentType<Record<string, unknown>>} adminOnly />} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
