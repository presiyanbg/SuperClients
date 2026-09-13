import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type Client, type ClientStatus } from "@/data/clients";
import {
  archiveClient as archiveClientApi,
  fetchClientStatuses,
  fetchClients,
  createClient,
  restoreClient as restoreClientApi,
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
  payments?: Client["payments"];
  timeDreamer?: boolean;
  color?: number;
};

type ClientsContextValue = {
  clients: Client[];
  loading: boolean;
  addClient: (client: Omit<Client, "id" | "payments">) => Promise<void>;
  updateClient: (client: Client) => Promise<void>;
  refreshClients: () => Promise<void>;
  archived: boolean;
  setArchived: (archived: boolean) => Promise<void>;
  archiveClient: (clientId: string) => Promise<void>;
  restoreClient: (clientId: string) => Promise<void>;
  /** Persisted client color identity. */
  paintIndex: (clientId: string) => number;
};

const ClientsContext = createContext<ClientsContextValue | null>(null);

function normalizeClient(c: ApiClient, archived = false): Client {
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
    payments: c.payments || [],
    timeDreamer: c.timeDreamer ?? false,
    color: c.color ?? 0,
    archived,
  };
}

export function ClientsProvider({
  children,
  enabled = true,
}: {
  children: ReactNode;
  enabled?: boolean;
}) {
  const [archived, setArchivedState] = useState(false);
  const queryClient = useQueryClient();
  const clientsQuery = useQuery(
    cachedQueryOptions("clients", {
      queryKey: queryKeys.clients(archived),
      queryFn: () => fetchClients(archived),
      enabled,
    }),
  );
  const clients = useMemo(
    () =>
      Array.isArray(clientsQuery.data)
        ? clientsQuery.data.map((client) => normalizeClient(client, archived))
        : [],
    [archived, clientsQuery.data],
  );
  const loading =
    enabled && clientsQuery.isPending && clientsQuery.data === undefined;

  const refreshClients = async (archivedOverride = archived) => {
    const queryKey = queryKeys.clients(archivedOverride);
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

  const setArchived = async (nextArchived: boolean) => {
    setArchivedState(nextArchived);
  };

  const archiveClient = async (clientId: string) => {
    await archiveClientApi(clientId);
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
    ]);
  };

  const restoreClient = async (clientId: string) => {
    await restoreClientApi(clientId);
    queryClient.setQueryData<ApiClient[]>(
      queryKeys.clients(true),
      (current = []) => current.filter((client) => client.id !== clientId),
    );
    await queryClient.invalidateQueries({ queryKey: ["clients"] });
    await invalidateStatisticsQueries(queryClient);
  };

  const value = useMemo<ClientsContextValue>(
    () => ({
      clients,
      loading,
      archived,
      setArchived,
      archiveClient,
      restoreClient,
      addClient,
      updateClient,
      refreshClients,
      paintIndex: (clientId) => clients.find((c) => c.id === clientId)?.color ?? 0,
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
