import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import {
  ArrowRight,
  CalendarHeart,
  ChartNoAxesCombined,
  CircleDollarSign,
  ClipboardList,
  NotebookTabs,
  Palette,
  Sparkles,
  Users,
} from "lucide-react";
import { GooglyEyes } from "@/components/GooglyEyes";
import { useAuth } from "@/context/auth-context";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Stickly - Stick to your schedule" },
      {
        name: "description",
        content:
          "Stickly helps freelancers manage clients, tasks, notes, and finances in one place — with work-life balance built in.",
      },
      {
        property: "og:title",
        content: "Stickly - Stick to your schedule",
      },
      {
        property: "og:description",
        content:
          "Stickly helps freelancers manage clients, tasks, notes, and finances in one place — with work-life balance built in.",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "/favicon.ico" },
      {
        name: "twitter:title",
        content: "Stickly - Stick to your schedule",
      },
      {
        name: "twitter:description",
        content:
          "Stickly helps freelancers manage clients, tasks, notes, and finances in one place — with work-life balance built in.",
      },
      { name: "twitter:image", content: "/favicon.ico" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingPage,
});

function LandingPage() {
  const navigate = useNavigate({ from: "/" });
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && user) {
      navigate({ to: user.isAdmin ? "/admin" : "/dashboard", replace: true });
    }
  }, [loading, navigate, user]);

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background">
      <div
        aria-hidden
        className="h-3 w-full bg-gradient-to-r from-sage via-mustard to-rose"
      />

      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Link
          to="/"
          className="flex items-center gap-3"
          aria-label="Stickly home"
        >
          <span className="grid h-10 w-8 shrink-0 place-items-start rounded-t-lg rounded-b-2xl bg-primary pt-1.5 craft-shadow">
            <GooglyEyes size="xs" />
          </span>
          <span className="min-w-0">
            <span className="block font-display text-lg font-bold tracking-[0.08em] text-foreground">
              Stickly
            </span>
            <span
              data-testid="landing-nav-slogan"
              className="hidden text-xs text-muted-foreground sm:block"
            >
              Stick to your schedule
            </span>
          </span>
        </Link>

        <Link
          to="/auth"
          className="text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
        >
          Sign in
        </Link>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-14 sm:px-8 sm:pb-20">
        <section className="mx-auto max-w-3xl pt-10 text-center sm:pt-16">
          <div className="mx-auto mb-6 flex w-fit items-center justify-center rounded-t-xl rounded-b-3xl bg-terracotta px-5 pt-3 pb-5 craft-shadow">
            <GooglyEyes size="md" />
          </div>

          <h1 className="font-display text-5xl font-bold tracking-[0.04em] text-foreground sm:text-6xl">
            Client management built for freelancers
          </h1>

          <p className="mt-3 text-lg font-medium text-muted-foreground">
            Stick to your schedule
          </p>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Manage clients, tasks, notes, and finances from one focused place.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              to="/auth"
              search={{ mode: "register" }}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3 text-base font-semibold text-primary-foreground transition-all hover:bg-primary/90 hover:craft-shadow-lift"
            >
              Get started
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              to="/auth"
              className="inline-flex items-center gap-2 rounded-full border border-input bg-card px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-accent"
            >
              <Sparkles className="h-4 w-4" />
              Sign in
            </Link>
          </div>
        </section>

        <section
          className="mt-20"
          aria-labelledby="features-heading"
        >
          <div className="mx-auto max-w-2xl text-center">
            <h2
              id="features-heading"
              className="font-display text-3xl font-bold text-foreground"
            >
              Everything for the work. Space for life.
            </h2>

            <p className="mt-3 text-muted-foreground">
              Keep the details of freelance work clear, connected, and easy to
              revisit.
            </p>
          </div>

          <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <article
                key={feature.title}
                className="rounded-[1.75rem] bg-card p-5 craft-shadow"
              >
                <feature.icon className="h-5 w-5 text-primary" />

                <h3 className="mt-4 text-base font-bold text-foreground">
                  {feature.title}
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </article>
            ))}
          </div>
        </section>

        <section
          className="mt-20 overflow-hidden rounded-[2rem] bg-secondary p-7 sm:p-10"
          aria-labelledby="balance-heading"
        >
          <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,0.7fr)]">
            <div>
              <span className="inline-flex rounded-full bg-card px-3 py-1 text-xs font-bold text-muted-foreground craft-shadow">
                Work-life balance, built in
              </span>

              <h2
                id="balance-heading"
                className="mt-4 font-display text-3xl font-bold text-foreground"
              >
                Most client tools stop at your to-do list. Stickly also makes
                sure you actually take a break.
              </h2>

              <p className="mt-4 max-w-xl leading-relaxed text-muted-foreground">
                Plan work in the calendar alongside Moments for rest,
                meditation, exercise, or anything that helps you recharge. Time
                limits make it easier to see when a week is getting too full
                before it does.
              </p>
            </div>

            <div className="rounded-[1.75rem] bg-card p-6 craft-shadow">
              <CalendarHeart className="h-8 w-8 text-primary" />

              <p className="mt-4 font-display text-lg font-bold text-foreground">
                A calendar that makes room for you.
              </p>

              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Schedule client work with confidence, then reserve the time that
                keeps your practice sustainable.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="px-5 py-6 text-center text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          <span>© {new Date().getFullYear()} Stickly.</span>
          <Link
            to="/auth"
            className="transition-colors hover:text-foreground"
          >
            Sign in
          </Link>
          <Link
            to="/auth"
            className="transition-colors hover:text-foreground"
          >
            Create an account
          </Link>
        </div>
      </footer>
    </div>
  );
}

const features = [
  {
    title: "Clients at a glance",
    description:
      "Use custom statuses and a unique color for every client, including a 50-color picker.",
    icon: Users,
  },
  {
    title: "Tasks that fit your workflow",
    description:
      "Set custom priorities, create work in bulk, and spread due dates over time.",
    icon: ClipboardList,
  },
  {
    title: "Notes in one place",
    description:
      "Keep client context, decisions, and follow-ups close to the work they support.",
    icon: NotebookTabs,
  },
  {
    title: "Client-connected finances",
    description:
      "Track payments and expenses alongside the clients and work they belong to.",
    icon: CircleDollarSign,
  },
  {
    title: "Yearly clarity",
    description:
      "Review a simple yearly picture of clients, work, income, and expenses.",
    icon: ChartNoAxesCombined,
  },
  {
    title: "A setup that works for you",
    description:
      "Choose light or dark colors, high contrast, and larger text without losing the craft feel.",
    icon: Palette,
  },
  {
    title: "Smarter scheduling",
    description:
      "Use calendar planning and time suggestions informed by each client's task history.",
    icon: CalendarHeart,
  },
  {
    title: "Estimates with perspective",
    description:
      "Time Dreamer badges and lightweight stats show how estimates compare with reality.",
    icon: ChartNoAxesCombined,
  },
] as const;
