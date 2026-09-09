import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { GooglyEyes } from "@/components/GooglyEyes";
import { useAuth } from "@/context/auth-context";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Stickly — Cozy Client Manager" },
      {
        name: "description",
        content:
          "Stickly is a handmade-feeling client manager for small creative businesses. Track clients, jobs, expenses and payments on colourful craft-stick cards.",
      },
      { property: "og:title", content: "Stickly — Cozy Client Manager" },
      {
        property: "og:description",
        content:
          "Track clients, jobs, expenses and payments on colourful craft-stick cards.",
      },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  const navigate = useNavigate({ from: "/" });
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && user) {
      navigate({ to: "/dashboard", replace: true });
    }
  }, [loading, navigate, user]);

  if (loading || user) return null;

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background">
      <div
        aria-hidden
        className="h-3 w-full bg-gradient-to-r from-sage via-mustard to-rose"
      />

      <main className="flex flex-1 items-center justify-center px-5 py-12 sm:px-8">
        <div className="mx-auto w-full max-w-xl text-center">
          <div className="mx-auto mb-6 flex w-fit items-center justify-center rounded-t-xl rounded-b-3xl bg-terracotta px-5 pt-3 pb-5 craft-shadow">
            <GooglyEyes size="md" />
          </div>

          <h1 className="font-display text-5xl font-bold tracking-[0.04em] text-foreground sm:text-6xl">
            Stickly
          </h1>
          <p className="mt-3 text-lg font-medium text-muted-foreground">
            Client care, crafted.
          </p>

          <p className="mt-6 text-base leading-relaxed text-muted-foreground">
            A cozy client manager for small creative businesses. Keep track of
            your clients, jobs, rebillable expenses and payments — all on
            colourful, googly-eyed craft-stick cards.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/auth"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3 text-base font-semibold text-primary-foreground transition-all hover:bg-primary/90 hover:craft-shadow-lift"
            >
              Login / Register
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-full border border-input bg-card px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
            >
              <Sparkles className="h-4 w-4" />
              Continue in demo mode
            </Link>
          </div>

          <div className="mt-12 flex flex-wrap items-center justify-center gap-4 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-sage" />
              Clients
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-mustard" />
              Jobs
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose" />
              Payments
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-bluebell" />
              Expenses
            </span>
          </div>
        </div>
      </main>

      <footer className="px-5 py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} Stickly. Hand-made with popsicle sticks.
      </footer>
    </div>
  );
}
