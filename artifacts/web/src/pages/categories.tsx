import { AppLayout } from "@/components/layout";
import { useListCategories, useCreateCategory, useDeleteCategory, getListCategoriesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Trash2, Tags } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function CategoriesPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: categories, isLoading } = useListCategories();
  const createMutation = useCreateCategory();
  const deleteMutation = useDeleteCategory();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState("expense");
  const [color, setColor] = useState("#3b82f6");
  const [taxDeductible, setTaxDeductible] = useState(false);

  const handleCreate = async () => {
    if (!name.trim()) return;
    await createMutation.mutateAsync({ data: { name, type: type as "income" | "expense" | "both", color, taxDeductible } });
    queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });
    toast({ title: "Category created" });
    setOpen(false);
    setName("");
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this category?")) return;
    await deleteMutation.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListCategoriesQueryKey() });
    toast({ title: "Deleted" });
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Categories</h1>
            <p className="text-muted-foreground text-sm">Organize transactions into tax-relevant categories</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button><Plus className="h-4 w-4 mr-1" />New Category</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New Category</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div><Label>Name</Label><Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Office Supplies" /></div>
                <div>
                  <Label>Type</Label>
                  <Select value={type} onValueChange={setType}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="income">Income</SelectItem>
                      <SelectItem value="expense">Expense</SelectItem>
                      <SelectItem value="both">Both</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>Color</Label><Input type="color" value={color} onChange={e => setColor(e.target.value)} className="h-10 w-20" /></div>
                <div className="flex items-center gap-2">
                  <Switch checked={taxDeductible} onCheckedChange={setTaxDeductible} />
                  <Label>Tax deductible</Label>
                </div>
                <Button onClick={handleCreate} disabled={createMutation.isPending} className="w-full">
                  {createMutation.isPending ? "Creating..." : "Create"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? <p className="text-muted-foreground">Loading...</p> : !categories?.length ? (
          <Card><CardContent className="py-16 text-center text-muted-foreground">
            <Tags className="h-10 w-10 mx-auto mb-3 opacity-40" />
            <p>No categories yet.</p>
          </CardContent></Card>
        ) : (
          <div className="grid md:grid-cols-2 gap-3">
            {categories.map(cat => (
              <Card key={cat.id} data-testid={`card-category-${cat.id}`}>
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-4 h-4 rounded-full shrink-0" style={{ backgroundColor: cat.color ?? "#3b82f6" }} />
                  <div className="flex-1">
                    <p className="font-medium text-sm">{cat.name}</p>
                    <div className="flex gap-1 mt-1">
                      <Badge variant="secondary" className="text-xs">{cat.type}</Badge>
                      {cat.taxDeductible && <Badge className="text-xs bg-accent/10 text-accent border-accent/20">Deductible</Badge>}
                      {cat.isDefault && <Badge variant="outline" className="text-xs">Default</Badge>}
                    </div>
                  </div>
                  {!cat.isDefault && (
                    <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" onClick={() => handleDelete(cat.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
