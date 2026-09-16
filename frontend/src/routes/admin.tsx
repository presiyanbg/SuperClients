import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Search, ShieldCheck, UserCheck, UserX, Users } from "lucide-react";
import { toast } from "sonner";
import { PageShell } from "@/components/PageShell";
import { StatCard } from "@/components/StatCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  fetchAdminPayments,
  fetchAdminUserStatistics,
  fetchAdminUsers,
  resetAdminUserPassword,
  setAdminUserActive,
  fetchAdminReports,
  updateAdminReport,
  fetchAdminClientErrors,
  type ClientError,
  type Report,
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
  const [reportStatus, setReportStatus] = useState("");
  const [reportFrom, setReportFrom] = useState("");
  const [reportTo, setReportTo] = useState("");
  const [reportSort, setReportSort] = useState("newest");
  const [reportResponses, setReportResponses] = useState<
    Record<string, string>
  >({});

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
  const reportsQuery = useQuery({
    queryKey: [
      "admin",
      "reports",
      reportStatus,
      reportFrom,
      reportTo,
      reportSort,
    ],
    queryFn: () =>
      fetchAdminReports({
        status: reportStatus,
        from: reportFrom,
        to: reportTo,
        sort: reportSort,
      }),
    enabled: user?.isAdmin === true,
  });
  const clientErrorsQuery = useQuery({
    queryKey: ["admin", "client-errors"],
    queryFn: fetchAdminClientErrors,
    enabled: user?.isAdmin === true,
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
  const updateReport = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: { status?: string; message?: string };
    }) => updateAdminReport(id, payload),
    onSuccess: () => {
      setReportResponses({});
      void queryClient.invalidateQueries({ queryKey: ["admin", "reports"] });
      toast.success("Report updated.");
    },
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
                        disabled={
                          reset.isPending && reset.variables === account.id
                        }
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

      <ReportsPanel
        reports={reportsQuery.data || []}
        status={reportStatus}
        from={reportFrom}
        to={reportTo}
        sort={reportSort}
        responses={reportResponses}
        saving={updateReport.isPending}
        onStatusChange={setReportStatus}
        onFromChange={setReportFrom}
        onToChange={setReportTo}
        onSortChange={setReportSort}
        onResponseChange={setReportResponses}
        onUpdate={(id, payload) => updateReport.mutate({ id, payload })}
      />

      <ClientErrorsPanel errors={clientErrorsQuery.data?.data || []} />
    </PageShell>
  );
}

function ClientErrorsPanel({ errors }: { errors: ClientError[] }) {
  return (
    <section className="mt-6 rounded-3xl bg-card p-5 craft-shadow">
      <div>
        <h2 className="font-display text-xl font-bold">Application errors</h2>

        <p className="text-sm text-muted-foreground">
          Recent API and unhandled frontend errors.
        </p>
      </div>

      {errors.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">
          No errors recorded.
        </p>
      ) : (
        <div className="mt-4 max-h-[32rem] space-y-3 overflow-y-auto">
          {errors.map((error) => (
            <article
              key={error.id}
              className="rounded-xl border border-border p-3 text-sm"
            >
              <div className="flex flex-wrap gap-x-2 font-semibold">
                <span>{error.source}</span>

                {error.status && <span>HTTP {error.status}</span>}

                <span>{new Date(error.createdAt).toLocaleString()}</span>
              </div>

              <p className="mt-1 break-words">{error.message}</p>

              <p className="mt-1 break-all text-xs text-muted-foreground">
                {[error.user?.email, error.method, error.apiPath, error.route]
                  .filter(Boolean)
                  .join(" · ")}
              </p>

              {error.stack && (
                <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded-lg bg-muted p-2 text-xs">
                  {error.stack}
                </pre>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function ReportsPanel({
  reports,
  status,
  from,
  to,
  sort,
  responses,
  saving,
  onStatusChange,
  onFromChange,
  onToChange,
  onSortChange,
  onResponseChange,
  onUpdate,
}: {
  reports: Report[];
  status: string;
  from: string;
  to: string;
  sort: string;
  responses: Record<string, string>;
  saving: boolean;
  onStatusChange: (value: string) => void;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  onSortChange: (value: string) => void;
  onResponseChange: (value: Record<string, string>) => void;
  onUpdate: (
    id: string,
    payload: { status?: string; message?: string },
  ) => void;
}) {
  return (
    <section className="mt-6 rounded-3xl bg-card p-5 craft-shadow">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold">Problem reports</h2>

          <p className="text-sm text-muted-foreground">
            User issues and follow-up conversations.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            className="rounded-md border bg-background px-3 py-2 text-sm"
            value={status}
            onChange={(event) => onStatusChange(event.target.value)}
            aria-label="Filter reports by status"
          >
            <option value="">All statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In progress</option>
            <option value="answered">Answered</option>
            <option value="resolved">Resolved</option>
          </select>

          <Input
            type="date"
            value={from}
            onChange={(event) => onFromChange(event.target.value)}
            aria-label="Reports from date"
          />

          <select
            className="rounded-md border bg-background px-3 py-2 text-sm"
            value={sort}
            onChange={(event) => onSortChange(event.target.value)}
            aria-label="Sort reports by date"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>

          <Input
            type="date"
            value={to}
            onChange={(event) => onToChange(event.target.value)}
            aria-label="Reports to date"
          />
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {reports.length === 0 ? (
          <p className="text-sm text-muted-foreground">No reports found.</p>
        ) : (
          reports.map((report) => (
            <article
              key={report.id}
              className="grid gap-4 rounded-2xl border p-4 lg:grid-cols-[12rem_1fr]"
            >
              <a
                href={report.screenshotUrl}
                target="_blank"
                rel="noreferrer"
              >
                <img
                  src={report.screenshotUrl}
                  alt={`Screenshot for report from ${report.user?.name || "user"}`}
                  className="aspect-video w-full rounded-lg object-cover"
                />
              </a>

              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold">
                      {report.user?.name} · {report.user?.email}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(report.createdAt).toLocaleString()} ·{" "}
                      {report.route}
                    </p>
                  </div>
                  <select
                    className="rounded-md border bg-background px-2 py-1 text-sm"
                    value={report.status}
                    onChange={(event) =>
                      onUpdate(report.id, { status: event.target.value })
                    }
                    disabled={saving}
                    aria-label="Report status"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In progress</option>
                    <option value="answered">Answered</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>

                <p className="mt-3 whitespace-pre-wrap text-sm">
                  {report.description}
                </p>

                {report.messages.length > 0 && (
                  <div className="mt-3 space-y-2 border-t pt-3">
                    {report.messages.map((message) => (
                      <p
                        key={message.id}
                        className="rounded-lg bg-muted p-2 text-sm"
                      >
                        {message.message}
                      </p>
                    ))}
                  </div>
                )}

                <div className="mt-3 flex gap-2">
                  <Textarea
                    className="min-h-10"
                    value={responses[report.id] || ""}
                    onChange={(event) =>
                      onResponseChange({
                        ...responses,
                        [report.id]: event.target.value,
                      })
                    }
                    placeholder="Reply to user"
                  />
                  <Button
                    size="sm"
                    disabled={saving || !responses[report.id]?.trim()}
                    onClick={() =>
                      onUpdate(report.id, { message: responses[report.id] })
                    }
                  >
                    Send reply
                  </Button>
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
