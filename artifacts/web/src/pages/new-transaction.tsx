import { AppLayout } from "@/components/layout";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useCreateTransaction, useListCategories, getListTransactionsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";

const schema = z.object({
  type: z.enum(["income", "expense"]),
  amount: z.coerce.number().positive("Enter a positive amount"),
  description: z.string().min(2, "Description required"),
  date: z.string().min(1, "Date required"),
  categoryId: z.string().optional(),
  isDeductible: z.boolean(),
  isTaxable: z.boolean(),
  notes: z.string().optional(),
  source: z.string(),
});

type FormValues = z.infer<typeof schema>;

export default function NewTransactionPage() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: categories } = useListCategories();
  const createMutation = useCreateTransaction();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: "expense",
      amount: 0,
      description: "",
      date: new Date().toISOString().slice(0, 10),
      categoryId: "",
      isDeductible: false,
      isTaxable: true,
      notes: "",
      source: "manual",
    },
  });

  const onSubmit = async (data: FormValues) => {
    await createMutation.mutateAsync({
      data: {
        ...data,
        amount: data.amount,
        categoryId: data.categoryId ? parseInt(data.categoryId) : undefined,
        notes: data.notes || undefined,
      },
    });
    queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey() });
    toast({ title: "Transaction added" });
    setLocation("/transactions");
  };

  return (
    <AppLayout>
      <div className="max-w-xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">Add Transaction</h1>
          <p className="text-muted-foreground text-sm">Record a new income or expense</p>
        </div>
        <Card>
          <CardContent className="p-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                <FormField control={form.control} name="type" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl><SelectTrigger data-testid="select-type"><SelectValue /></SelectTrigger></FormControl>
                      <SelectContent>
                        <SelectItem value="income">Income</SelectItem>
                        <SelectItem value="expense">Expense</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="amount" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount (NGN)</FormLabel>
                    <FormControl><Input data-testid="input-amount" type="number" step="0.01" placeholder="0.00" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="description" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl><Input data-testid="input-description" placeholder="What was this transaction for?" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <FormField control={form.control} name="date" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date</FormLabel>
                    <FormControl><Input data-testid="input-date" type="date" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                {categories && categories.length > 0 && (
                  <FormField control={form.control} name="categoryId" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl><SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger></FormControl>
                        <SelectContent>
                          {categories.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )} />
                )}

                <div className="flex gap-6">
                  <FormField control={form.control} name="isDeductible" render={({ field }) => (
                    <FormItem className="flex items-center gap-2 space-y-0">
                      <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                      <Label>Tax deductible</Label>
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="isTaxable" render={({ field }) => (
                    <FormItem className="flex items-center gap-2 space-y-0">
                      <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                      <Label>Taxable</Label>
                    </FormItem>
                  )} />
                </div>

                <FormField control={form.control} name="notes" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes (optional)</FormLabel>
                    <FormControl><Textarea placeholder="Additional details..." {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <div className="flex gap-3 pt-2">
                  <Button type="button" variant="outline" className="flex-1" onClick={() => setLocation("/transactions")}>Cancel</Button>
                  <Button type="submit" className="flex-1" disabled={createMutation.isPending} data-testid="button-submit">
                    {createMutation.isPending ? "Saving..." : "Save transaction"}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
