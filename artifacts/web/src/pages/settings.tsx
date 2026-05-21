import { AppLayout } from "@/components/layout";
import { useAuth } from "@/hooks/use-auth";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useUpdateMe, useDeleteMe, getGetMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Copy, Trash2 } from "lucide-react";
import { useState } from "react";

const schema = z.object({
  name: z.string().min(2),
  phone: z.string().optional(),
  businessName: z.string().optional(),
  taxId: z.string().optional(),
  currency: z.string(),
  userType: z.enum(["personal", "business", "freelancer"]),
});

type FormValues = z.infer<typeof schema>;

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const updateMutation = useUpdateMe();
  const deleteMutation = useDeleteMe();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: user?.name ?? "",
      phone: user?.phone ?? "",
      businessName: user?.businessName ?? "",
      taxId: user?.taxId ?? "",
      currency: user?.currency ?? "NGN",
      userType: (user?.userType as "personal" | "business" | "freelancer") ?? "personal",
    },
  });

  const onSubmit = async (data: FormValues) => {
    await updateMutation.mutateAsync({ data });
    queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
    toast({ title: "Profile updated" });
  };

  const handleDeleteAccount = async () => {
    try {
      await deleteMutation.mutateAsync();
      logout();
    } catch {
      toast({ title: "Error", description: "Failed to delete account", variant: "destructive" });
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: `${label} copied` });
  };

  return (
    <AppLayout>
      <div className="max-w-xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Settings</h1>
          <p className="text-muted-foreground text-sm">Manage your account and preferences</p>
        </div>

        {/* Account identity card */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xl font-bold">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <div>
                <CardTitle className="text-base">{user?.name}</CardTitle>
                <p className="text-sm text-muted-foreground">{user?.email}</p>
              </div>
            </div>
            <div className="flex gap-2 mt-2">
              <Badge variant="secondary">{user?.userType}</Badge>
              {user?.isAdmin && <Badge>Admin</Badge>}
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-primary/5 border border-primary/20 rounded-xl p-3">
                <p className="text-xs text-muted-foreground mb-1 font-medium">Username</p>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-foreground">@{user?.username ?? "—"}</span>
                  {user?.username && (
                    <button onClick={() => copyToClipboard(user.username!, "Username")} className="text-muted-foreground hover:text-primary transition-colors">
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <div className="bg-primary/5 border border-primary/20 rounded-xl p-3">
                <p className="text-xs text-muted-foreground mb-1 font-medium">Account Number</p>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold font-mono text-foreground">{user?.accountNumber ?? "—"}</span>
                  {user?.accountNumber && (
                    <button onClick={() => copyToClipboard(user.accountNumber!, "Account number")} className="text-muted-foreground hover:text-primary transition-colors">
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">Share your username or account number to receive money transfers</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Edit Profile</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem><FormLabel>Full name</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="phone" render={({ field }) => (
                  <FormItem><FormLabel>Phone</FormLabel>
                    <FormControl><Input placeholder="+234..." {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="userType" render={({ field }) => (
                  <FormItem><FormLabel>Account type</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="personal">Personal</SelectItem>
                        <SelectItem value="freelancer">Freelancer</SelectItem>
                        <SelectItem value="business">Business</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="businessName" render={({ field }) => (
                  <FormItem><FormLabel>Business name</FormLabel>
                    <FormControl><Input placeholder="Optional" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="taxId" render={({ field }) => (
                  <FormItem><FormLabel>Tax ID / TIN</FormLabel>
                    <FormControl><Input placeholder="Your FIRS TIN number" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="currency" render={({ field }) => (
                  <FormItem><FormLabel>Currency</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="NGN">NGN — Nigerian Naira</SelectItem>
                        <SelectItem value="USD">USD — US Dollar</SelectItem>
                        <SelectItem value="GHS">GHS — Ghanaian Cedi</SelectItem>
                        <SelectItem value="KES">KES — Kenyan Shilling</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <Button type="submit" disabled={updateMutation.isPending} className="w-full">
                  {updateMutation.isPending ? "Saving..." : "Save changes"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {/* Danger Zone */}
        <Card className="border-destructive/40">
          <CardHeader>
            <CardTitle className="text-base text-destructive">Danger Zone</CardTitle>
          </CardHeader>
          <CardContent>
            {!showDeleteConfirm ? (
              <Button variant="destructive" className="w-full gap-2" onClick={() => setShowDeleteConfirm(true)}>
                <Trash2 className="h-4 w-4" />
                Delete Account
              </Button>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-destructive font-medium">This will permanently delete your account and all data. This cannot be undone.</p>
                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1" onClick={() => setShowDeleteConfirm(false)}>Cancel</Button>
                  <Button variant="destructive" className="flex-1 gap-2" disabled={deleteMutation.isPending} onClick={handleDeleteAccount}>
                    {deleteMutation.isPending ? "Deleting..." : "Yes, Delete"}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
