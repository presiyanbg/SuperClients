import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, ShieldCheck, UserCheck, UserX, Users } from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/PageShell";
import { StatCard } from "@/components/StatCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  fetchAdminPayments,
  fetchAdminUserStatistics,
  fetchAdminUsers,
  resetAdminUserPassword,
  setAdminUserActive,
} from "@/lib/api";
import { useAuth } from "@/context/auth-context";

export const Route = createFileRoute("/admin")({
  component: AdminPage,
});

function AdminPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate({ from: "/admin" });
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [statisticsUserId, setStatisticsUserId] = useState<number | null>(null);

  useEffect(() => {
    if (!loading && !user?.isAdmin) {
      navigate({ to: "/dashboard", replace: true });
    }
  }, [loading, navigate, user?.isAdmin]);

  const usersQuery = useQuery({
    queryKey: ["admin", "users", submittedSearch, page],
    queryFn: () => fetchAdminUsers(submittedSearch, page),
    enabled: user?.isAdmin === true,
  });
  const paymentsQuery = useQuery({
    queryKey: ["admin", "payments"],
    queryFn: fetchAdminPayments,
    enabled: user?.isAdmin === true,
  });
  const statisticsQuery = useQuery({
    queryKey: ["admin", "statistics", statisticsUserId],
    queryFn: () =>
      fetchAdminUserStatistics(statisticsUserId!, new Date().getFullYear()),
    enabled: statisticsUserId !== null && user?.isAdmin === true,
  });
  const action = useMutation({
    mutationFn: ({ id, active }: { id: number; active: boolean }) =>
      setAdminUserActive(id, active),
    onSuccess: () => {
      toast.success("Account access updated.");
      void queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });
  const reset = useMutation({
    mutationFn: resetAdminUserPassword,
    onSuccess: () => toast.success("Password reset email sent."),
    onError: (error: Error) => toast.error(error.message),
  });

  if (loading || !user?.isAdmin) return null;

  const stats = paymentsQuery.data;
  const users = usersQuery.data?.data || [];
  const meta = usersQuery.data?.meta;

  return (
    <PageShell
      title="Admin"
      subtitle="Platform access and operational client-payment totals."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total users"
          value={String(stats?.total_users ?? 0)}
          icon={Users}
          tint="bg-bluebell/45"
        />

        <StatCard
          label="Active users"
          value={String(stats?.active_users ?? 0)}
          icon={UserCheck}
          tint="bg-sage/45"
        />

        <StatCard
          label="Suspended users"
          value={String(stats?.suspended_users ?? 0)}
          icon={UserX}
          tint="bg-rose/45"
        />
      </div>

      <section className="mt-8 rounded-3xl bg-card p-5 craft-shadow">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold">Users</h2>

            <p className="text-sm text-muted-foreground">
              Suspend access without deleting tenant data.
            </p>
          </div>

          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              setPage(1);
              setSubmittedSearch(search);
            }}
          >
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search users"
              aria-label="Search users"
            />

            <Button
              type="submit"
              size="icon"
              aria-label="Search users"
            >
              <Search className="h-4 w-4" />
            </Button>
          </form>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-muted-foreground">
              <tr>
                <th className="p-3">User</th>
                <th className="p-3">Subscription</th>
                <th className="p-3">Access</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((account) => (
                <tr
                  key={account.id}
                  className="border-b last:border-0"
                >
                  <td className="p-3">
                    <div className="font-semibold">{account.name}</div>
                    <div className="text-muted-foreground">
                      {account.email}
                      {account.isAdmin ? " · Admin" : ""}
                    </div>
                  </td>
                  <td className="p-3 capitalize">
                    {account.subscriptionStatus}
                  </td>
                  <td className="p-3">
                    {account.isActive ? "Active" : "Suspended"}
                  </td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setStatisticsUserId(account.id)}
                      >
                        View stats
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => reset.mutate(account.id)}
                        disabled={reset.isPending}
                      >
                        Reset password
                      </Button>
                      <Button
                        variant={account.isActive ? "destructive" : "default"}
                        size="sm"
                        onClick={() =>
                          action.mutate({
                            id: account.id,
                            active: !account.isActive,
                          })
                        }
                        disabled={action.isPending || account.id === user.id}
                      >
                        {account.isActive ? "Suspend" : "Reactivate"}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!meta || meta.current_page <= 1}
            onClick={() => setPage((current) => current - 1)}
          >
            Previous
          </Button>

          <Button
            variant="outline"
            size="sm"
            disabled={!meta || meta.current_page >= meta.last_page}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </Button>
        </div>
      </section>

      {statisticsUserId !== null && (
        <section className="mt-6 rounded-3xl bg-card p-5 craft-shadow">
          <h2 className="font-display text-xl font-bold">User statistics</h2>

          {statisticsQuery.isPending ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Loading statistics…
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-5">
              <div>Clients: {statisticsQuery.data?.total_clients ?? 0}</div>
              <div>Tasks: {statisticsQuery.data?.total_tasks ?? 0}</div>
              <div>Payments: ${statisticsQuery.data?.total_payments ?? 0}</div>
              <div>Revenue: ${statisticsQuery.data?.total_revenue ?? 0}</div>
              <div>Expenses: ${statisticsQuery.data?.total_expenses ?? 0}</div>
            </div>
          )}
        </section>
      )}

      <section className="mt-6 rounded-3xl bg-card p-5 craft-shadow">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold">
          <ShieldCheck className="h-5 w-5" /> Access status
        </h2>

        <div className="mt-3 flex flex-wrap gap-3 text-sm text-muted-foreground">
          {(stats?.subscription_status_breakdown || []).map((item) => (
            <span key={item.subscription_status}>
              {item.subscription_status}: {item.count}
            </span>
          ))}
        </div>
      </section>
    </PageShell>
  );
}
