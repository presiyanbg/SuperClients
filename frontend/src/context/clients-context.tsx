import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { demoClients, type Client } from "@/data/clients";

type ClientsContextValue = {
  clients: Client[];
  addClient: (client: Omit<Client, "id" | "payments">) => void;
  /** Position of a client in the master list — drives its theme palette shade. */
  paintIndex: (clientId: string) => number;
};

const ClientsContext = createContext<ClientsContextValue | null>(null);

export function ClientsProvider({ children }: { children: ReactNode }) {
  const [clients, setClients] = useState<Client[]>(demoClients);

  const value = useMemo<ClientsContextValue>(
    () => ({
      clients,
      addClient: (client) =>
        setClients((prev) => [
          { ...client, id: `c${Date.now()}`, payments: [] },
          ...prev,
        ]),
      paintIndex: (clientId) => Math.max(0, clients.findIndex((c) => c.id === clientId)),
    }),
    [clients],
  );

  return <ClientsContext.Provider value={value}>{children}</ClientsContext.Provider>;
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
