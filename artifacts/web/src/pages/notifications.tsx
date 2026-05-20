import { AppLayout } from "@/components/layout";
import { useListNotifications, useIngestNotification, getListNotificationsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Bell, CheckCircle, Clock, Plus } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

function fmt(n: number) {
  return `₦${n.toLocaleString("en-NG", { minimumFractionDigits: 2 })}`;
}

export default function NotificationsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: notifications, isLoading } = useListNotifications();
  const ingestMutation = useIngestNotification();
  const [source, setSource] = useState("sms");
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);

  const handleIngest = async () => {
    if (!text.trim()) return;
    const res = await ingestMutation.mutateAsync({ data: { source: source as "sms" | "email" | "bank_notification", text } });
    queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() });
    toast({
      title: res.processed ? "Transaction created from notification" : "Notification saved (could not parse)",
      description: res.parsedAmount ? `Amount: ${fmt(res.parsedAmount)}` : undefined,
    });
    setOpen(false);
    setText("");
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Notifications</h1>
            <p className="text-muted-foreground text-sm">SMS, email, and bank notifications auto-parsed into transactions</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="h-4 w-4 mr-1" />Ingest Notification</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Ingest Notification</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Source</Label>
                  <Select value={source} onValueChange={setSource}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sms">SMS</SelectItem>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="bank_notification">Bank Notification</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Notification text</Label>
                  <Textarea
                    value={text}
                    onChange={e => setText(e.target.value)}
                    placeholder="e.g. Your GTB account has been debited with NGN 25,000.00..."
                    className="min-h-28"
                  />
                </div>
                <Button onClick={handleIngest} disabled={ingestMutation.isPending} className="w-full">
                  {ingestMutation.isPending ? "Processing..." : "Parse & Save"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <p className="text-muted-foreground">Loading...</p>
        ) : !notifications?.length ? (
          <Card>
            <CardContent className="py-16 text-center text-muted-foreground">
              <Bell className="h-10 w-10 mx-auto mb-3 opacity-40" />
              <p className="mb-3">No notifications yet. Paste an SMS or bank alert to get started.</p>
              <Button onClick={() => setOpen(true)}>Ingest your first notification</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {notifications.map(n => (
              <Card key={n.id} data-testid={`card-notification-${n.id}`}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      {n.processed
                        ? <CheckCircle className="h-4 w-4 text-accent" />
                        : <Clock className="h-4 w-4 text-muted-foreground" />
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-mono text-muted-foreground line-clamp-2">{n.rawText}</p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        <Badge variant="outline" className="text-xs">{n.source}</Badge>
                        {n.parsedAmount != null && (
                          <Badge className="text-xs">{n.parsedType === "income" ? "Income" : "Expense"}: {fmt(n.parsedAmount)}</Badge>
                        )}
                        <span className="text-xs text-muted-foreground">{new Date(n.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
