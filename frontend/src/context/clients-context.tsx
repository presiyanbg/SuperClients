import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  type Client,
  type ClientExpense,
  type ClientStatus,
  type Payment,
} from "@/data/clients";
import {
  archiveRecords,
  fetchClientStatuses,
  fetchClients,
  createClient,
  updateClient as updateClientApi,
} from "@/lib/api";
import {
  cachedQueryOptions,
  invalidateDeletedResourceQueries,
  invalidateStatisticsQueries,
  queryKeys,
} from "@/lib/query-cache";

type ApiClient = {
  id: string;
  name?: string;
  company?: string;
  email?: string;
  phone?: string;
  status?: ClientStatus | { id?: string; name?: ClientStatus };
  project?: string;
  about?: string;
  payments?: Array<Payment & { amount?: number | string }>;
  expenses?: Array<ClientExpense & { amount?: number | string }>;
  timeDreamer?: boolean;
  color?: number;
};

type ClientsContextValue = {
  clients: Client[];
  loading: boolean;
  addClient: (client: Omit<Client, "id" | "payments">) => Promise<void>;
  updateClient: (client: Client) => Promise<void>;
  refreshClients: () => Promise<void>;
  archiveClient: (clientId: string) => Promise<void>;
  /** Persisted client color identity. */
  paintIndex: (clientId: string) => number;
};

const ClientsContext = createContext<ClientsContextValue | null>(null);

function normalizeClient(c: ApiClient): Client {
  return {
    id: c.id,
    name: c.name || "Untitled Client",
    company: c.company || "Independent",
    email: c.email || "",
    phone: c.phone || "",
    status:
      (typeof c.status === "string" ? c.status : c.status?.name) || "Lead",
    project: c.project || "General Work",
    about: c.about || "",
    payments: (c.payments || []).map((payment) => ({
      ...payment,
      amount: Number(payment.amount) || 0,
    })),
    expenses: (c.expenses || []).map((expense) => ({
      ...expense,
      amount: Number(expense.amount) || 0,
    })),
    timeDreamer: c.timeDreamer ?? false,
    color: c.color ?? 0,
    archived: false,
  };
}

export function ClientsProvider({
  children,
  enabled = true,
}: {
  children: ReactNode;
  enabled?: boolean;
}) {
  const queryClient = useQueryClient();
  const clientsQuery = useQuery(
    cachedQueryOptions("clients", {
      queryKey: queryKeys.clients(false),
      queryFn: () => fetchClients(),
      enabled,
    }),
  );
  const clients = useMemo(
    () =>
      Array.isArray(clientsQuery.data)
        ? clientsQuery.data.map((client) => normalizeClient(client))
        : [],
    [clientsQuery.data],
  );
  const loading =
    enabled && clientsQuery.isPending && clientsQuery.data === undefined;

  const refreshClients = async () => {
    const queryKey = queryKeys.clients(false);
    await queryClient.invalidateQueries({ queryKey });
    await queryClient.refetchQueries({ queryKey });
  };

  const addClient = async (clientData: Omit<Client, "id" | "payments">) => {
    const statuses = await queryClient.fetchQuery(
      cachedQueryOptions("statuses", {
        queryKey: queryKeys.statuses("client-statuses"),
        queryFn: fetchClientStatuses,
      }),
    );
    const defaultStatus =
      statuses.find(
        (status: { name: string }) => status.name === clientData.status,
      ) || statuses[0];
    const created = await createClient({
      name: clientData.name,
      email: clientData.email,
      phone: clientData.phone,
      about: clientData.about,
      client_status_id: defaultStatus?.id,
      color: clientData.color,
    });
    if (created?.id) {
      queryClient.setQueryData<ApiClient[]>(
        queryKeys.clients(false),
        (current = []) => [{ ...created, ...clientData }, ...current],
      );
    }
    await queryClient.invalidateQueries({ queryKey: ["clients"] });
    await invalidateStatisticsQueries(queryClient);
  };

  const updateClient = async (clientData: Client) => {
    const statuses = await queryClient.fetchQuery(
      cachedQueryOptions("statuses", {
        queryKey: queryKeys.statuses("client-statuses"),
        queryFn: fetchClientStatuses,
      }),
    );
    const status = statuses.find(
      (item: { name: string }) => item.name === clientData.status,
    );
    const updated = await updateClientApi(clientData.id, {
      name: clientData.name,
      email: clientData.email,
      phone: clientData.phone,
      about: clientData.about,
      client_status_id: status?.id,
      color: clientData.color,
    });
    if (updated?.id) {
      queryClient.setQueriesData<ApiClient[]>(
        { queryKey: ["clients"] },
        (current) =>
          current?.map((client) =>
            client.id === clientData.id
              ? { ...client, ...updated, ...clientData }
              : client,
          ),
      );
    }
    await queryClient.invalidateQueries({ queryKey: ["clients"] });
    await invalidateStatisticsQueries(queryClient);
  };

  const archiveClient = async (clientId: string) => {
    await archiveRecords("client", [clientId]);
    queryClient.setQueryData<ApiClient[]>(
      queryKeys.clients(false),
      (current = []) => current.filter((client) => client.id !== clientId),
    );
    await invalidateDeletedResourceQueries(queryClient, [
      ["clients"],
      ["tasks"],
      queryKeys.expenses,
      queryKeys.payments,
      ["finance"],
      ["statistics"],
      queryKeys.balance,
    ]);
  };

  const value = useMemo<ClientsContextValue>(
    () => ({
      clients,
      loading,
      archiveClient,
      addClient,
      updateClient,
      refreshClients,
      paintIndex: (clientId) =>
        clients.find((c) => c.id === clientId)?.color ?? 0,
    }),
    [clients, loading],
  );

  return (
    <ClientsContext.Provider value={value}>{children}</ClientsContext.Provider>
  );
}

export function useClients() {
  const ctx = useContext(ClientsContext);
  if (!ctx) throw new Error("useClients must be used inside ClientsProvider");
  return ctx;
}

/** Card colours come from each client's persisted colour identity. */
export function useClientPaintIndex(clientId: string) {
  return useClients().paintIndex(clientId);
}
