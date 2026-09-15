import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { X } from "lucide-react";
import { completeOnboarding } from "@/lib/api";
import { useAuth } from "@/context/auth-context";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type Step = "welcome" | "balance" | "statistics" | "client" | "task" | "schedule" | "moment" | "completion" | "finance" | "finish";

type TourStep = {
  id: Step;
  title: string;
  body: string;
  target?: string;
  skippable?: boolean;
};

// Targets intentionally follow the app's rendered order, rather than a second onboarding-only order.
const steps: TourStep[] = [
  { id: "balance", title: "Balance first", body: "Stickly is primarily built around work-life balance. Keep an eye on your capacity before the supporting business stats.", target: '[data-onboarding="balance"]' },
  { id: "statistics", title: "Supporting statistics", body: "Clients, work, payments, expenses, and revenue are here when you need the wider picture.", target: '[data-onboarding="statistics"]' },
  { id: "client", title: "Add a client", body: "Start with a client. Create a real one to continue.", target: '[data-onboarding="add-client"]' },
  { id: "task", title: "Plan a task", body: "On Calendar, add a task for your client. It will begin in Unassigned.", target: '[data-onboarding="add-task"]' },
  { id: "schedule", title: "Put it on your calendar", body: "Drag the new task from Unassigned into a time slot. This reserves room for the work.", target: '[aria-label="Task calendar"]', skippable: true },
  { id: "moment", title: "Make room for life", body: "Work is not all of life. Add a Moment right here to protect something personal.", target: '[data-onboarding="add-moment"]', skippable: true },
  { id: "completion", title: "Reflect when work is done", body: "Mark the scheduled task done, then save its reflection. Your notes make future work easier.", target: '[aria-label="Task calendar"]', skippable: true },
  { id: "finance", title: "Track the money", body: "Add both a payment and an expense for your client to complete the ledger setup.", target: '[data-onboarding="finances-actions"]' },
  { id: "finish", title: "You are ready", body: "If anything goes wrong, use Report a Problem. An admin can respond live in that chat session.", target: '[data-onboarding="report-problem"]' },
];

const OnboardingContext = createContext<{ restart: () => void; activeStep: Step | null } | null>(null);

export function useOnboarding() {
  const context = useContext(OnboardingContext);
  if (!context) throw new Error("useOnboarding must be used inside OnboardingProvider");
  return context;
}

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const { user, refresh } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [step, setStep] = useState<Step | null>(null);
  const [tourClientId, setTourClientId] = useState<string | null>(null);
  const [hasPayment, setHasPayment] = useState(false);
  const [hasExpense, setHasExpense] = useState(false);

  const finish = async () => {
    setStep(null);
    if (!user) return;
    sessionStorage.setItem(`stickly-onboarding-seen-${user.id}`, "1");
    if (!user.onboardingCompletedAt) {
      await completeOnboarding();
      await refresh();
    }
  };

  const restart = () => {
    setTourClientId(null);
    setHasPayment(false);
    setHasExpense(false);
    void navigate({ to: "/dashboard" });
    setStep("welcome");
  };

  useEffect(() => {
    if (!user || pathname !== "/dashboard" || user.onboardingCompletedAt) return;
    const key = `stickly-onboarding-seen-${user.id}`;
    if (!sessionStorage.getItem(key)) setStep("welcome");
  }, [pathname, user]);

  useEffect(() => {
    const onAction = (event: Event) => {
      const { kind, payload } = (event as CustomEvent<{ kind: string; payload: { id?: string; clientId?: string; client_id?: string } }>).detail;
      if (step === "client" && kind === "client") {
        setTourClientId(payload.id || null);
        setStep("task");
        void navigate({ to: "/calendar" });
      } else if (step === "task" && kind === "task" && (!tourClientId || payload.clientId === tourClientId || payload.client_id === tourClientId)) {
        setStep("schedule");
      } else if (step === "schedule" && kind === "task-scheduled") {
        setStep("moment");
      } else if (step === "moment" && kind === "moment") {
        setStep("completion");
      } else if (step === "completion" && kind === "note") {
        setStep("finance");
        void navigate({ to: "/finances" });
      } else if (step === "finance") {
        if (kind === "payment") setHasPayment(true);
        if (kind === "expense") setHasExpense(true);
      }
    };
    window.addEventListener("stickly:onboarding-action", onAction);
    return () => window.removeEventListener("stickly:onboarding-action", onAction);
  }, [navigate, step, tourClientId]);

  useEffect(() => {
    if (step === "finance" && hasPayment && hasExpense) setStep("finish");
  }, [hasExpense, hasPayment, step]);

  const active = useMemo(() => steps.find((item) => item.id === step), [step]);
  const advance = () => {
    if (step === "welcome") setStep("balance");
    else if (step === "balance") setStep("statistics");
    else if (step === "statistics") {
      setStep("client");
      void navigate({ to: "/clients" });
    } else if (step === "finish") void finish();
    else if (active?.skippable) {
      const next: Record<Step, Step> = { welcome: "balance", balance: "statistics", statistics: "client", client: "task", task: "schedule", schedule: "moment", moment: "completion", completion: "finance", finance: "finish", finish: "finish" };
      const following = next[step];
      setStep(following);
      if (following === "task") void navigate({ to: "/calendar" });
      if (following === "finance") void navigate({ to: "/finances" });
    }
  };

  return (
    <OnboardingContext.Provider value={{ restart, activeStep: step }}>
      {children}

      {step === "welcome" && (
        <Dialog open onOpenChange={(open) => !open && void finish()}>
          <DialogContent className="rounded-3xl border-none bg-card sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-display tracking-wide">Welcome to Stickly</DialogTitle>
              <DialogDescription>Stay organized. Stay balanced. Let’s take a quick tour of your craft table.</DialogDescription>
            </DialogHeader>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => void finish()} className="rounded-full px-4 py-2 text-sm font-semibold text-muted-foreground hover:bg-secondary">Close</button>
              <button type="button" onClick={advance} className="rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground craft-shadow">Continue</button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {active && step !== "welcome" && (
        <Spotlight step={active} onClose={() => void finish()} onAdvance={advance} />
      )}
    </OnboardingContext.Provider>
  );
}

function Spotlight({ step, onClose, onAdvance }: { step: TourStep; onClose: () => void; onAdvance: () => void }) {
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [hasOpenAppDialog, setHasOpenAppDialog] = useState(false);
  useLayoutEffect(() => {
    const update = () => {
      setRect(step.target ? document.querySelector(step.target)?.getBoundingClientRect() || null : null);
      setHasOpenAppDialog(
        Array.from(document.querySelectorAll('[role="dialog"]')).some(
          (dialog) => !dialog.hasAttribute("data-onboarding-spotlight"),
        ),
      );
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [step.target]);
  const cutout = rect ? { left: Math.max(8, rect.left - 8), top: Math.max(8, rect.top - 8), width: rect.width + 16, height: rect.height + 16 } : undefined;
  const requiresAction = (["client", "task", "schedule", "moment", "completion", "finance"] as Step[]).includes(step.id);
  return (
    <div data-onboarding-spotlight className="pointer-events-none fixed inset-0 z-[90]" role="dialog" aria-modal="true" aria-label={step.title}>
      {!requiresAction && <div className="absolute inset-0 bg-black/65" />}
      {cutout && !hasOpenAppDialog && <div className="pointer-events-none fixed rounded-2xl ring-4 ring-primary/90" style={cutout} />}
      <div className="pointer-events-auto fixed bottom-5 left-4 right-4 rounded-3xl bg-card p-5 craft-shadow sm:left-auto sm:right-5 sm:w-[min(28rem,calc(100vw-2.5rem))]">
        <button type="button" onClick={onClose} aria-label="Close onboarding" className="absolute right-4 top-4 rounded-full p-1 text-muted-foreground hover:bg-secondary"><X className="h-4 w-4" /></button>
        <h2 className="pr-8 font-display text-lg font-bold tracking-wide">{step.title}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{step.body}</p>
        <div className="mt-4 flex justify-end gap-2">
          {step.skippable && <button type="button" onClick={onAdvance} className="rounded-full px-3 py-2 text-sm font-semibold text-muted-foreground hover:bg-secondary">Continue</button>}
          {(["balance", "statistics", "finish"] as Step[]).includes(step.id) && <button type="button" onClick={onAdvance} className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">{step.id === "finish" ? "Finish" : "Continue"}</button>}
        </div>
      </div>
    </div>
  );
}
