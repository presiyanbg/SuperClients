import { useEffect, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { initializeQueryCachePersistence } from "@/lib/query-cache";
import { useNavigation } from "@/components/AppSidebar";

export function PageShell({
  title,
  subtitle,
  action,
  children,
  contentClassName,
  hideHeader = false,
}: {
  title: string;
  subtitle: string;
  action?: ReactNode;
  children: ReactNode;
  contentClassName?: string;
  hideHeader?: boolean;
}) {
  const queryClient = useQueryClient();
  const navigation = useNavigation();

  // PageShell lives inside each lazy route boundary. Restoring the browser cache
  // here guarantees that boundary has hydrated before cached data can render.
  useEffect(() => initializeQueryCachePersistence(queryClient), [queryClient]);

  return (
    <div
      className={`min-h-screen transition-[padding] duration-200 ${navigation?.collapsed ? "md:pl-20" : "md:pl-60"}`}
    >
      <div
        aria-hidden
        className="h-2 w-full bg-gradient-to-r from-sage via-mustard to-rose"
      />
      <div
        className={`mx-auto w-full max-w-5xl px-5 py-8 transition-[padding] duration-500 ease-in-out sm:px-8 sm:py-12 ${contentClassName ?? ""}`}
      >
        <div
          className={`grid overflow-hidden transition-all duration-500 ease-in-out ${hideHeader ? "-translate-y-2 grid-rows-[minmax(0,0fr)] opacity-0" : "translate-y-0 grid-rows-[minmax(0,1fr)] opacity-100"}`}
        >
          <header className="grid min-h-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-4 sm:flex sm:flex-wrap sm:justify-between">
            <div className="min-w-0">
              <h1 className="truncate font-display text-2xl font-bold tracking-[0.04em] sm:text-3xl">
                {title}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
            </div>
            {action}
          </header>
        </div>
        <div
          className={`transition-[margin] duration-500 ease-in-out ${hideHeader ? "mt-0" : "mt-8"}`}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
