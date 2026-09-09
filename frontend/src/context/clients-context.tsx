import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { type Client } from "@/data/clients";
import {
  archiveClient as archiveClientApi,
  fetchClientStatuses,
  fetchClients,
  createClient,
  restoreClient as restoreClientApi,
  updateClient as updateClientApi,
} from "@/lib/api";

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
  /** Position of a client in the master list — drives its theme palette shade. */
  paintIndex: (clientId: string) => number;
};

const ClientsContext = createContext<ClientsContextValue | null>(null);

function normalizeClient(c: any, archived = false): Client {
  return {
    id: c.id,
    name: c.name || "Untitled Client",
    company: c.company || "Independent",
    email: c.email || "",
    phone: c.phone || "",
    status:
      (typeof c.status === "string" ? c.status : c.status?.key) ||
      "pending-work",
    project: c.project || "General Work",
    notes: c.notes || "",
    payments: c.payments || [],
    archived,
  };
}

export function ClientsProvider({ children }: { children: ReactNode }) {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [archived, setArchivedState] = useState(false);

  const refreshClients = async (archivedOverride = archived) => {
    try {
      setLoading(true);
      const apiData = await fetchClients(archivedOverride);
      setClients(
        Array.isArray(apiData)
          ? apiData.map((client) => normalizeClient(client, archivedOverride))
          : [],
      );
    } catch {
      setClients([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshClients();
  }, []);

  const addClient = async (clientData: Omit<Client, "id" | "payments">) => {
    const statuses = await fetchClientStatuses();
    const defaultStatus =
      statuses.find((status: any) => status.key === "active") || statuses[0];
    const created = await createClient({
      name: clientData.name,
      email: clientData.email,
      phone: clientData.phone,
      notes: clientData.notes,
      client_status_id: defaultStatus?.id,
    });
    if (created?.id) {
      const normalized = normalizeClient({ ...created, ...clientData });
      setClients((prev) => [normalized, ...prev]);
    }
  };

  const updateClient = async (clientData: Client) => {
    const statuses = await fetchClientStatuses();
    const status = statuses.find((item: any) => item.key === clientData.status);
    const updated = await updateClientApi(clientData.id, {
      name: clientData.name,
      email: clientData.email,
      phone: clientData.phone,
      notes: clientData.notes,
      client_status_id: status?.id,
    });
    if (updated?.id) {
      const normalized = normalizeClient({ ...updated, ...clientData });
      setClients((prev) =>
        prev.map((client) =>
          client.id === normalized.id ? normalized : client,
        ),
      );
    }
  };

  const setArchived = async (nextArchived: boolean) => {
    setArchivedState(nextArchived);
    await refreshClients(nextArchived);
  };

  const archiveClient = async (clientId: string) => {
    await archiveClientApi(clientId);
    await refreshClients(false);
  };

  const restoreClient = async (clientId: string) => {
    await restoreClientApi(clientId);
    await refreshClients(true);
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
      paintIndex: (clientId) =>
        Math.max(
          0,
          clients.findIndex((c) => c.id === clientId),
        ),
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

/** Card colours come only from the active theme palette, cycled by list order. */
export function useClientPaintIndex(clientId: string) {
  return useClients().paintIndex(clientId);
}
