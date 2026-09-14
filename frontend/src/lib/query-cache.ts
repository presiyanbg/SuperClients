import {
  dehydrate,
  hydrate,
  MutationCache,
  QueryCache,
  QueryClient,
  type DehydratedState,
  type QueryKey,
} from "@tanstack/react-query";
import { getToken } from "@/lib/api";

const CACHE_BUSTER = "v4";
const CACHE_PREFIX = "stickly-query-cache:";
const PERSIST_MAX_AGE = 1000 * 60 * 60 * 24;

export const cacheTtls = {
  user: 1000 * 60 * 5,
  clients: 1000 * 60,
  statuses: 1000 * 60 * 10,
  tasks: 1000 * 60,
  finance: 1000 * 60,
  archive: 1000 * 30,
  calendar: 1000 * 30,
  statistics: 1000 * 60 * 5,
  balance: 1000 * 60,
} as const;

type CacheResource = keyof typeof cacheTtls;

export const queryKeys = {
  user: ["user"] as const,
  clients: (archived: boolean) => ["clients", { archived }] as const,
  statuses: (collection: string) => ["statuses", collection] as const,
  tasks: {
    all: ["tasks", "all"] as const,
    page: (params: {
      page: number;
      clientId?: string;
      dueMonth?: string;
      scheduledMonth?: string;
    }) => ["tasks", "page", params] as const,
    calendar: (week: string) => ["tasks", "calendar", week] as const,
    calendarRange: (from: string, to: string) =>
      ["tasks", "calendar", { from, to }] as const,
    unassigned: (page: number) => ["tasks", "unassigned", page] as const,
  },
  notes: (clientId: string) => ["notes", clientId] as const,
  notesPage: (params: { page: number; clientId?: string }) =>
    ["notes", "page", params] as const,
  moments: (week: string) => ["moments", week] as const,
  momentsRange: (from: string, to: string) =>
    ["moments", { from, to }] as const,
  expenses: ["expenses"] as const,
  payments: ["payments"] as const,
  finance: {
    expenses: (month: string, page: number) =>
      ["expenses", { month, page }] as const,
    payments: (month: string, page: number) =>
      ["payments", { month, page }] as const,
    dashboard: (month: string) => ["finance", "dashboard", month] as const,
  },
  archive: (params: {
    entityTypes: string[];
    archivedFrom: string;
    archivedTo: string;
    includeActive: boolean;
    search: string;
    page: number;
  }) => ["archive", params] as const,
  statistics: (year: number) => ["statistics", { year }] as const,
  balance: ["balance"] as const,
} as const;

export function cachedQueryOptions<T>(
  resource: CacheResource,
  options: {
    queryKey: QueryKey;
    queryFn: () => Promise<T>;
    enabled?: boolean;
  },
) {
  return {
    ...options,
    staleTime: cacheTtls[resource],
    gcTime: PERSIST_MAX_AGE,
    refetchOnMount: "always" as const,
    refetchOnWindowFocus: true,
  };
}

type PersistedQueryCache = {
  buster: string;
  timestamp: number;
  clientState: DehydratedState;
};

function storageKey() {
  const token = getToken();
  return token ? `${CACHE_PREFIX}${encodeURIComponent(token)}` : null;
}

function restoreQueryCache(queryClient: QueryClient) {
  if (typeof window === "undefined") return;
  const key = storageKey();
  if (!key) return;

  try {
    const saved = JSON.parse(
      window.localStorage.getItem(key) || "null",
    ) as PersistedQueryCache | null;
    if (
      saved?.buster !== CACHE_BUSTER ||
      Date.now() - saved.timestamp > PERSIST_MAX_AGE
    ) {
      window.localStorage.removeItem(key);
      return;
    }
    hydrate(queryClient, saved.clientState);
  } catch {
    window.localStorage.removeItem(key);
  }
}

function persistQueryCache(queryClient: QueryClient) {
  if (typeof window === "undefined") return;
  const key = storageKey();
  if (!key) return;

  try {
    const payload: PersistedQueryCache = {
      buster: CACHE_BUSTER,
      timestamp: Date.now(),
      clientState: dehydrate(queryClient, {
        shouldDehydrateQuery: (query) => query.queryKey[0] !== "user",
      }),
    };
    window.localStorage.setItem(key, JSON.stringify(payload));
  } catch {
    // Storage may be unavailable or full; in-memory caching still works.
  }
}

export function createAppQueryClient() {
  const queryClient = new QueryClient({
    queryCache: new QueryCache(),
    mutationCache: new MutationCache(),
    defaultOptions: {
      queries: {
        retry: 1,
        refetchOnReconnect: true,
      },
    },
  });

  return queryClient;
}

/**
 * Restores browser-only cached data before React mounts query consumers.
 */
export function initializeQueryCachePersistence(queryClient: QueryClient) {
  if (typeof window === "undefined") return () => undefined;

  restoreQueryCache(queryClient);
  const unsubscribe = queryClient.getQueryCache().subscribe(() => {
    persistQueryCache(queryClient);
  });
  persistQueryCache(queryClient);

  return unsubscribe;
}

export function clearPersistedQueryCache() {
  if (typeof window === "undefined") return;
  for (let index = window.localStorage.length - 1; index >= 0; index -= 1) {
    const key = window.localStorage.key(index);
    if (key?.startsWith(CACHE_PREFIX)) window.localStorage.removeItem(key);
  }
}

export async function invalidateTaskQueries(queryClient: QueryClient) {
  await queryClient.invalidateQueries({ queryKey: ["tasks"] });
  queryClient.removeQueries({ queryKey: ["tasks"], type: "inactive" });
}

export async function invalidateStatisticsQueries(queryClient: QueryClient) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ["statistics"] }),
    queryClient.invalidateQueries({ queryKey: ["finance", "dashboard"] }),
    queryClient.invalidateQueries({ queryKey: queryKeys.balance }),
  ]);
}

/**
 * Refreshes active views and removes inactive persisted results for resources
 * changed by a destructive mutation.
 */
export async function invalidateDeletedResourceQueries(
  queryClient: QueryClient,
  queryKeysToClear: QueryKey[],
) {
  await Promise.all(
    queryKeysToClear.map((queryKey) =>
      queryClient.invalidateQueries({ queryKey }),
    ),
  );
  queryKeysToClear.forEach((queryKey) => {
    queryClient.removeQueries({ queryKey, type: "inactive" });
  });
}
