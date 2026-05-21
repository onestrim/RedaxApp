import { AppLayout } from "@/components/layout";
import { useListAdminUsers, useDeleteAdminUser, useUpdateAdminUser, getListAdminUsersQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Trash2, Search, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function AdminUsersPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [userType, setUserType] = useState("all");
  const [page, setPage] = useState(1);

  const { data, isLoading } = useListAdminUsers(
    { page, limit: 20, search: search || undefined, userType: userType !== "all" ? userType : undefined },
    { query: { queryKey: getListAdminUsersQueryKey({ page, limit: 20, search: search || undefined, userType: userType !== "all" ? userType : undefined }) } }
  );

  const deleteMutation = useDeleteAdminUser();
  const updateMutation = useUpdateAdminUser();

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this user permanently?")) return;
    await deleteMutation.mutateAsync({ id });
    queryClient.invalidateQueries({ queryKey: getListAdminUsersQueryKey() });
    toast({ title: "User deleted" });
  };

  const toggleAdmin = async (id: number, isAdmin: boolean | undefined) => {
    await updateMutation.mutateAsync({ id, data: { isAdmin: !isAdmin } });
    queryClient.invalidateQueries({ queryKey: getListAdminUsersQueryKey() });
    toast({ title: !isAdmin ? "Admin granted" : "Admin revoked" });
  };

  const toggleActive = async (id: number, isActive: boolean | undefined) => {
    await updateMutation.mutateAsync({ id, data: { isActive: !isActive } });
    queryClient.invalidateQueries({ queryKey: getListAdminUsersQueryKey() });
    toast({ title: !isActive ? "User activated" : "User deactivated" });
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Manage Users</h1>
          <p className="text-muted-foreground text-sm">View and manage all platform users</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search by email..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} className="pl-8" />
          </div>
          <Select value={userType} onValueChange={v => { setUserType(v); setPage(1); }}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="personal">Personal</SelectItem>
              <SelectItem value="business">Business</SelectItem>
              <SelectItem value="freelancer">Freelancer</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
            ) : !data?.users?.length ? (
              <div className="text-center py-12 text-muted-foreground">No users found.</div>
            ) : (
              <>
                <div className="divide-y divide-border">
                  {data.users.map(u => (
                    <div key={u.id} data-testid={`row-user-${u.id}`} className="flex items-center gap-4 px-6 py-4">
                      <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0">
                        {u.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm truncate">{u.name}</p>
                          {u.isAdmin && <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />}
                        </div>
                        <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                        <div className="flex gap-1 mt-1">
                          <Badge variant="secondary" className="text-xs">{u.userType}</Badge>
                          {!u.isActive && <Badge variant="destructive" className="text-xs">Inactive</Badge>}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="flex flex-col gap-1 items-center text-xs text-muted-foreground">
                          <Switch checked={u.isActive ?? false} onCheckedChange={() => toggleActive(u.id, u.isActive)} />
                          <span>Active</span>
                        </div>
                        <div className="flex flex-col gap-1 items-center text-xs text-muted-foreground">
                          <Switch checked={u.isAdmin ?? false} onCheckedChange={() => toggleAdmin(u.id, u.isAdmin)} />
                          <span>Admin</span>
                        </div>
                        <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" onClick={() => handleDelete(u.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between px-6 py-4 border-t border-border text-sm text-muted-foreground">
                  <span>{data.total} users</span>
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
