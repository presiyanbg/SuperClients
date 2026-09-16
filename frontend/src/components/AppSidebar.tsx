import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutGrid,
  Users,
  CalendarClock,
  ClipboardList,
  BookOpen,
  Wallet,
  ChartNoAxesCombined,
  Archive,
  Settings,
  ShieldCheck,
  Menu,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  CircleHelp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAuth } from "@/context/auth-context";
import { ReportControls } from "@/components/ReportControls";
import { useOnboarding } from "@/components/OnboardingProvider";

const items = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutGrid },
  { title: "Clients", url: "/clients", icon: Users },
  { title: "Calendar", url: "/calendar", icon: CalendarClock },
  { title: "Tasks", url: "/tasks", icon: ClipboardList },
  { title: "Notebook", url: "/notebook", icon: BookOpen },
  { title: "Finances", url: "/finances", icon: Wallet },
  { title: "Statistics", url: "/statistics", icon: ChartNoAxesCombined },
  { title: "Archive", url: "/archive", icon: Archive },
  { title: "Settings", url: "/settings", icon: Settings },
] as const;

const NAV_COLLAPSE_BREAKPOINT = 1100;

const NavigationContext = createContext<{ collapsed: boolean } | null>(null);

export function NavigationProvider({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia(
      `(max-width: ${NAV_COLLAPSE_BREAKPOINT - 1}px)`,
    );
    const updateCollapsedState = () => setCollapsed(mediaQuery.matches);

    updateCollapsedState();
    mediaQuery.addEventListener("change", updateCollapsedState);

    return () => mediaQuery.removeEventListener("change", updateCollapsedState);
  }, []);

  return (
    <NavigationContext.Provider value={{ collapsed }}>
      <AppSidebar
        collapsed={collapsed}
        onCollapsedChange={setCollapsed}
      />

      {children}
    </NavigationContext.Provider>
  );
}

export function useNavigation() {
  return useContext(NavigationContext);
}

function NavList({
  collapsed = false,
  onNavigate,
}: {
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { logout, user } = useAuth();
  const { restart } = useOnboarding();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    if (onNavigate) onNavigate();
    navigate({ to: "/" });
  };

  return (
    <nav className="flex flex-col gap-1.5 flex-1">
      {[
        ...(user?.isAdmin
          ? [{ title: "Admin", url: "/admin", icon: ShieldCheck }]
          : []),
        ...items,
      ].map((item) => {
        const active = pathname === item.url;
        return (
          <Link
            key={item.url}
            to={item.url}
            onClick={onNavigate}
            aria-label={collapsed ? item.title : undefined}
            title={collapsed ? item.title : undefined}
            className={cn(
              "flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors",
              collapsed && "justify-center px-2",
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground craft-shadow"
                : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
            )}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            <span className={cn("truncate", collapsed && "sr-only")}>
              {item.title}
            </span>
          </Link>
        );
      })}

      <div className="mt-auto pt-4 border-t border-sidebar-border">
        {user && !collapsed && (
          <div className="mb-2 px-4 py-1 text-xs text-muted-foreground truncate">
            {user.name}
          </div>
        )}

        <div className={cn("mb-2", collapsed ? "flex justify-center" : "px-3")}>
          <div className={collapsed ? "flex flex-col items-center gap-1" : "flex gap-1"}>
            <button
              type="button"
              onClick={restart}
              aria-label="Restart onboarding tour"
              title="Restart onboarding tour"
              className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
            >
              <CircleHelp className="h-4 w-4" />
            </button>

            <ReportControls collapsed={collapsed} />
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          aria-label={collapsed ? "Sign out" : undefined}
          title={collapsed ? "Sign out" : undefined}
          className={cn(
            "flex w-full items-center gap-3 rounded-full px-4 py-2.5 text-sm font-semibold text-rose-500 hover:bg-rose-500/10 transition-colors",
            collapsed && "justify-center px-2",
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span className={cn("truncate", collapsed && "sr-only")}>
            Sign out
          </span>
        </button>
      </div>
    </nav>
  );
}

function Brand({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-3 px-2">
      <span className="grid h-10 w-8 shrink-0 place-items-start rounded-t-lg rounded-b-2xl bg-primary pt-1.5">
        <span className="flex gap-[3px]">
          <span className="grid h-2.5 w-2.5 place-items-center rounded-full bg-card">
            <span className="h-1 w-1 rounded-full bg-foreground" />
          </span>
          <span className="grid h-2.5 w-2.5 place-items-center rounded-full bg-card">
            <span className="h-1 w-1 rounded-full bg-foreground" />
          </span>
        </span>
      </span>
      <span className={cn("min-w-0", collapsed && "sr-only")}>
        <span className="block truncate font-display text-base font-bold tracking-[0.08em]">
          Stickly
        </span>
      </span>
    </div>
  );
}

export function AppSidebar({
  collapsed = false,
  onCollapsedChange,
}: {
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <aside
        className={cn(
          "fixed inset-y-0 left-0 hidden flex-col gap-8 bg-sidebar py-7 craft-shadow transition-[width,padding] duration-200 md:flex",
          collapsed ? "w-20 px-3" : "w-60 px-4",
        )}
      >
        <div
          className={cn(
            "flex items-center",
            collapsed ? "flex-col gap-3" : "justify-between",
          )}
        >
          <Brand collapsed={collapsed} />

          <button
            type="button"
            onClick={() => onCollapsedChange?.(!collapsed)}
            aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
            title={collapsed ? "Expand navigation" : "Collapse navigation"}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <NavList collapsed={collapsed} />
      </aside>

      <div className="sticky top-0 z-30 flex items-center gap-3 bg-sidebar px-4 py-3 craft-shadow md:hidden">
        <Sheet
          open={open}
          onOpenChange={setOpen}
        >
          <SheetTrigger
            aria-label="Open navigation"
            className="grid h-10 w-10 place-items-center rounded-full bg-card craft-shadow"
          >
            <Menu className="h-5 w-5" />
          </SheetTrigger>
          <SheetContent
            side="left"
            className="w-64 border-none bg-sidebar px-4 py-7"
          >
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <div className="flex flex-col gap-8">
              <Brand />
              <NavList onNavigate={() => setOpen(false)} />
            </div>
          </SheetContent>
        </Sheet>
        <span className="min-w-0">
          <span className="block truncate font-display text-base font-bold tracking-[0.08em]">
            Stickly
          </span>
        </span>
      </div>
    </>
  );
}
