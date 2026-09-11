import { useEffect, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { initializeQueryCachePersistence } from "@/lib/query-cache";

export function PageShell({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const queryClient = useQueryClient();

  // PageShell lives inside each lazy route boundary. Restoring the browser cache
  // here guarantees that boundary has hydrated before cached data can render.
  useEffect(() => initializeQueryCachePersistence(queryClient), [queryClient]);

  return (
    <div className="min-h-screen md:pl-60">
      <div
        aria-hidden
        className="h-2 w-full bg-gradient-to-r from-sage via-mustard to-rose"
      />
      <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-12">
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 sm:flex sm:flex-wrap sm:justify-between">
          <div className="min-w-0">
            <h1 className="truncate font-display text-2xl font-bold tracking-[0.04em] sm:text-3xl">
              {title}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          </div>
          {action}
        </header>
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}
