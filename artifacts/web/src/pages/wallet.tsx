import { AppLayout } from "@/components/layout";
import { useGetWallet, useGetWalletHistory, useFundWallet, useWithdrawFromWallet, getGetWalletQueryKey, getGetWalletHistoryQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Wallet, ArrowUpRight, ArrowDownLeft, CreditCard } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";

function fmt(n: number) {
  return `₦${n.toLocaleString("en-NG", { minimumFractionDigits: 2 })}`;
}

export default function WalletPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: wallet, isLoading } = useGetWallet({ query: { queryKey: getGetWalletQueryKey(), refetchInterval: 15_000 } });
  const { data: history } = useGetWalletHistory(undefined, { query: { queryKey: getGetWalletHistoryQueryKey(), refetchInterval: 15_000 } });
  const fundMutation = useFundWallet();
  const withdrawMutation = useWithdrawFromWallet();

  const [fundAmount, setFundAmount] = useState("");
  const [gateway, setGateway] = useState("paystack");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");

  const handleFund = async () => {
    if (!fundAmount || !user) return;
    const res = await fundMutation.mutateAsync({ data: { amount: parseFloat(fundAmount), gateway: gateway as "paystack" | "flutterwave", currency: "NGN" } });
    toast({ title: "Payment initiated", description: `Reference: ${res.reference}` });
    window.open(res.paymentUrl, "_blank");
  };

  const handleWithdraw = async () => {
    if (!withdrawAmount || !bankCode || !accountNumber || !accountName) return;
    await withdrawMutation.mutateAsync({ data: { amount: parseFloat(withdrawAmount), bankCode, accountNumber, accountName } });
    queryClient.invalidateQueries({ queryKey: getGetWalletQueryKey() });
    toast({ title: "Withdrawal initiated" });
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Wallet</h1>
          <p className="text-muted-foreground text-sm">Manage your Redax balance</p>
        </div>

        {/* Balance Card */}
        <Card className="bg-primary text-primary-foreground">
          <CardContent className="p-8">
            <div className="flex items-center gap-3 mb-4">
              <Wallet className="h-6 w-6 opacity-80" />
              <span className="text-primary-foreground/70 text-sm font-medium uppercase tracking-wide">Available Balance</span>
            </div>
            {isLoading ? <Skeleton className="h-14 w-48 bg-primary-foreground/10" /> : (
              <div className="text-5xl font-bold" data-testid="text-wallet-balance">{fmt(wallet?.balance ?? 0)}</div>
            )}
            <p className="text-primary-foreground/60 text-sm mt-2">{wallet?.currency ?? "NGN"} · Redax Wallet</p>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="grid md:grid-cols-2 gap-4">
          <Dialog>
            <DialogTrigger asChild>
              <Button size="lg" className="w-full h-14" data-testid="button-fund-wallet">
                <ArrowDownLeft className="h-5 w-5 mr-2" />Fund Wallet
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Fund Wallet</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Payment Gateway</Label>
                  <Select value={gateway} onValueChange={setGateway}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="paystack">Paystack</SelectItem>
                      <SelectItem value="flutterwave">Flutterwave</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Amount (NGN)</Label>
                  <Input type="number" placeholder="5000" value={fundAmount} onChange={e => setFundAmount(e.target.value)} />
                </div>
                <Button onClick={handleFund} disabled={fundMutation.isPending} className="w-full">
                  <CreditCard className="h-4 w-4 mr-2" />
                  {fundMutation.isPending ? "Initiating..." : "Pay with " + gateway.charAt(0).toUpperCase() + gateway.slice(1)}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog>
            <DialogTrigger asChild>
              <Button size="lg" variant="outline" className="w-full h-14">
                <ArrowUpRight className="h-5 w-5 mr-2" />Withdraw
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Withdraw to Bank</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div><Label>Amount (NGN)</Label><Input type="number" placeholder="1000" value={withdrawAmount} onChange={e => setWithdrawAmount(e.target.value)} /></div>
                <div><Label>Bank Code</Label><Input placeholder="e.g. 057" value={bankCode} onChange={e => setBankCode(e.target.value)} /></div>
                <div><Label>Account Number</Label><Input placeholder="0123456789" value={accountNumber} onChange={e => setAccountNumber(e.target.value)} /></div>
                <div><Label>Account Name</Label><Input placeholder="Adebayo Okafor" value={accountName} onChange={e => setAccountName(e.target.value)} /></div>
                <Button onClick={handleWithdraw} disabled={withdrawMutation.isPending} className="w-full">
                  {withdrawMutation.isPending ? "Processing..." : "Withdraw"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Transaction History */}
        <Card>
          <CardHeader><CardTitle className="text-base">Transaction History</CardTitle></CardHeader>
          <CardContent>
            {!history || history.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-sm">No wallet transactions yet.</div>
            ) : (
              <div className="divide-y divide-border">
                {history.map(tx => (
                  <div key={tx.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="text-sm font-medium">{tx.description}</p>
                      <p className="text-xs text-muted-foreground">{new Date(tx.createdAt).toLocaleDateString()}</p>
                    </div>
                    <div className="text-right flex items-center gap-2">
                      <span className={`font-semibold ${tx.type === "credit" ? "text-accent" : "text-destructive"}`}>
                        {tx.type === "credit" ? "+" : "-"}{fmt(tx.amount)}
                      </span>
                      <Badge variant={tx.status === "completed" ? "default" : "secondary"} className="text-xs">{tx.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
