import { useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutGrid,
  Users,
  CalendarClock,
  ClipboardList,
  Wallet,
  ChartNoAxesCombined,
  Settings,
  Menu,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAuth } from "@/context/auth-context";

const items = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutGrid },
  { title: "Clients", url: "/clients", icon: Users },
  { title: "Calendar", url: "/calendar", icon: CalendarClock },
  { title: "Jobs", url: "/jobs", icon: ClipboardList },
  { title: "Finances", url: "/finances", icon: Wallet },
  { title: "Statistics", url: "/statistics", icon: ChartNoAxesCombined },
  { title: "Settings", url: "/settings", icon: Settings },
] as const;

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    if (onNavigate) onNavigate();
    navigate({ to: "/auth" });
  };

  return (
    <nav className="flex flex-col gap-1.5 flex-1">
      {items.map((item) => {
        const active = pathname === item.url;
        return (
          <Link
            key={item.url}
            to={item.url}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors",
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground craft-shadow"
                : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
            )}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{item.title}</span>
          </Link>
        );
      })}

      <div className="mt-auto pt-4 border-t border-sidebar-border">
        {user && (
          <div className="mb-2 px-4 py-1 text-xs text-muted-foreground truncate">
            {user.name}
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-full px-4 py-2.5 text-sm font-semibold text-rose-500 hover:bg-rose-500/10 transition-colors"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span className="truncate">Sign out</span>
        </button>
      </div>
    </nav>
  );
}

function Brand() {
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
      <span className="min-w-0">
        <span className="block truncate font-display text-base font-bold tracking-[0.08em]">
          Stickly
        </span>
        <span className="block truncate text-[11px] text-muted-foreground">
          client care, crafted
        </span>
      </span>
    </div>
  );
}

export function AppSidebar() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col gap-8 bg-sidebar px-4 py-7 craft-shadow md:flex">
        <Brand />
        <NavList />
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
        <span className="font-display text-base font-bold tracking-[0.08em]">
          Stickly
        </span>
      </div>
    </>
  );
}
