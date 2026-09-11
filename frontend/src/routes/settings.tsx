import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { PageShell } from "@/components/PageShell";
import { Switch } from "@/components/ui/switch";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { useAuth } from "@/context/auth-context";
import { updateUser } from "@/lib/api";
import { LogOut } from "lucide-react";
import { StatusManager } from "@/components/StatusManager";
import { JobPriorityManager } from "@/components/JobPriorityManager";
import { ExpenseCategoryManager } from "@/components/ExpenseCategoryManager";
import { queryKeys } from "@/lib/query-cache";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Stickly Client Manager" },
      {
        name: "description",
        content:
          "Set your display name, pick one of five app themes and choose which gentle reminders you receive.",
      },
      { property: "og:title", content: "Settings — Stickly Client Manager" },
      {
        property: "og:description",
        content: "Display name, theme presets and reminder preferences.",
      },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [displayName, setDisplayName] = useState(user?.name || "Wilma Crafts");
  const [saving, setSaving] = useState(false);
  const [paymentNudges, setPaymentNudges] = useState(true);
  const [weeklyDigest, setWeeklyDigest] = useState(false);

  useEffect(() => {
    if (user?.name) setDisplayName(user.name);
  }, [user?.name]);

  useEffect(() => {
    setPaymentNudges(localStorage.getItem("payment_nudges") !== "false");
    setWeeklyDigest(localStorage.getItem("weekly_digest") === "true");
  }, []);

  const saveDisplayName = () => {
    if (!displayName.trim() || displayName === user?.name) return;
    const name = displayName.trim();
    const previousUser = queryClient.getQueryData<typeof user>(queryKeys.user);
    queryClient.setQueryData<typeof user>(queryKeys.user, (current) =>
      current ? { ...current, name } : current,
    );
    setDisplayName(name);
    setSaving(true);
    void updateUser({ name }).then(
      () => setSaving(false),
      () => {
        queryClient.setQueryData(queryKeys.user, previousUser);
        setDisplayName(previousUser?.name || "");
        setSaving(false);
      },
    );
  };

  const togglePaymentNudges = (v: boolean) => {
    setPaymentNudges(v);
    if (typeof window !== "undefined")
      localStorage.setItem("payment_nudges", String(v));
  };

  const toggleWeeklyDigest = (v: boolean) => {
    setWeeklyDigest(v);
    if (typeof window !== "undefined")
      localStorage.setItem("weekly_digest", String(v));
  };

  const handleLogout = async () => {
    await logout();
    navigate({ to: "/auth" });
  };

  return (
    <PageShell
      title="Settings"
      subtitle="Tidy up your corner of the craft table."
    >
      <div className="grid gap-5 lg:grid-cols-2">
        <StatusManager />
        <JobPriorityManager />
        <ExpenseCategoryManager />
        <section className="rounded-3xl bg-card p-6 craft-shadow">
          <h2 className="font-display text-base font-bold tracking-wide">
            Your details
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveDisplayName();
            }}
            className="mt-4 space-y-3"
          >
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-muted-foreground">
                Display name
              </span>
              <div className="flex gap-2">
                <input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  onBlur={saveDisplayName}
                  className="w-full rounded-2xl border-none bg-secondary px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring/40"
                />
                <button
                  type="submit"
                  disabled={saving || displayName === user?.name}
                  className="rounded-2xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground craft-shadow disabled:opacity-50"
                >
                  {saving ? "Saving…" : "Save"}
                </button>
              </div>
            </label>
          </form>
          {user && (
            <p className="mt-2 text-xs text-muted-foreground">
              Signed in as{" "}
              <span className="font-semibold text-foreground">
                {user.email}
              </span>
            </p>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-500/20 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
        </section>

        <section className="rounded-3xl bg-card p-6 craft-shadow lg:col-span-2">
          <h2 className="font-display text-base font-bold tracking-wide">
            Theme
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Sets the app accents and the fixed palette every client stick is
            painted with.
          </p>
          <ThemeSwitcher />
        </section>

        <section className="rounded-3xl bg-card p-6 craft-shadow lg:col-span-2">
          <h2 className="font-display text-base font-bold tracking-wide">
            Gentle reminders
          </h2>
          <div className="mt-4 space-y-4">
            <Toggle
              label="Payment nudges"
              hint="Remind me when an invoice has been due for a week."
              checked={paymentNudges}
              onChange={togglePaymentNudges}
            />
            <Toggle
              label="Weekly digest"
              hint="A Monday summary of pending work across all clients."
              checked={weeklyDigest}
              onChange={toggleWeeklyDigest}
            />
          </div>
        </section>
      </div>
    </PageShell>
  );
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-2xl bg-secondary/60 px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold">{label}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onChange}
      />
    </div>
  );
}
