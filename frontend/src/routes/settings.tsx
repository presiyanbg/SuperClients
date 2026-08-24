import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageShell } from "@/components/PageShell";
import { Switch } from "@/components/ui/switch";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";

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
  const [displayName, setDisplayName] = useState("Wilma Crafts");
  const [paymentNudges, setPaymentNudges] = useState(true);
  const [weeklyDigest, setWeeklyDigest] = useState(false);

  return (
    <PageShell title="Settings" subtitle="Tidy up your corner of the craft table.">
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-3xl bg-card p-6 craft-shadow">
          <h2 className="font-display text-base font-bold tracking-wide">Your details</h2>
          <label className="mt-4 block space-y-1.5">
            <span className="text-xs font-semibold text-muted-foreground">Display name</span>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-2xl border-none bg-secondary px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring/40"
            />
          </label>
        </section>

        <section className="rounded-3xl bg-card p-6 craft-shadow">
          <h2 className="font-display text-base font-bold tracking-wide">Theme</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Sets the app accents and the fixed palette every client stick is painted with.
          </p>
          <ThemeSwitcher />
        </section>

        <section className="rounded-3xl bg-card p-6 craft-shadow lg:col-span-2">
          <h2 className="font-display text-base font-bold tracking-wide">Gentle reminders</h2>
          <div className="mt-4 space-y-4">
            <Toggle
              label="Payment nudges"
              hint="Remind me when an invoice has been due for a week."
              checked={paymentNudges}
              onChange={setPaymentNudges}
            />
            <Toggle
              label="Weekly digest"
              hint="A Monday summary of pending work across all clients."
              checked={weeklyDigest}
              onChange={setWeeklyDigest}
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
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
