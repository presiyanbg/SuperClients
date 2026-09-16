import React, { createContext, useContext, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter, useRouterState } from "@tanstack/react-router";
import {
  fetchCurrentUser,
  getToken,
  login as apiLogin,
  register as apiRegister,
  logout as apiLogout,
} from "@/lib/api";
import {
  cachedQueryOptions,
  clearPersistedQueryCache,
  queryKeys,
} from "@/lib/query-cache";

export type User = {
  id: number;
  name: string;
  email: string;
  calendarStartTime: string;
  calendarEndTime: string;
  maxDailyWorkHours: number;
  passwordLoginEnabled: boolean;
  isAdmin: boolean;
  isActive: boolean;
  subscriptionStatus: string;
  theme: string;
  paymentNudgesEnabled: boolean;
  weeklyDigestEnabled: boolean;
  onboardingCompletedAt: string | null;
};

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (
    name: string,
    email: string,
    password: string,
    password_confirmation: string,
  ) => Promise<unknown>;
  logout: () => Promise<void>;
  refresh: () => Promise<User>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const clearedUnauthenticatedState = useRef(false);
  const userQuery = useQuery(
    cachedQueryOptions("user", {
      queryKey: queryKeys.user,
      queryFn: fetchCurrentUser,
      enabled: Boolean(getToken()),
    }),
  );
  const user = userQuery.data ?? null;
  const isPublicRoute =
    ["/", "/auth", "/login", "/register", "/reset-password"].includes(
      pathname,
    ) || pathname.startsWith("/oauth/");
  const authResolved =
    !getToken() || (!userQuery.isPending && userQuery.data !== undefined);

  useEffect(() => {
    if (!authResolved || user) {
      if (user) clearedUnauthenticatedState.current = false;
      return;
    }

    if (!clearedUnauthenticatedState.current) {
      clearPersistedQueryCache();
      void queryClient.cancelQueries();
      queryClient.removeQueries({ type: "inactive" });
      clearedUnauthenticatedState.current = true;
    }

    if (!isPublicRoute) {
      void router.navigate({ to: "/", replace: true });
    }
  }, [authResolved, isPublicRoute, queryClient, router, user]);

  async function loadCurrentUser() {
    return await queryClient.fetchQuery(
      cachedQueryOptions("user", {
        queryKey: queryKeys.user,
        queryFn: fetchCurrentUser,
      }),
    );
  }

  async function login(email: string, password: string) {
    await apiLogin(email, password);
    queryClient.removeQueries({ queryKey: queryKeys.user });
    return await loadCurrentUser();
  }

  async function register(
    name: string,
    email: string,
    password: string,
    password_confirmation: string,
  ) {
    const res = await apiRegister(name, email, password, password_confirmation);
    queryClient.removeQueries({ queryKey: queryKeys.user });
    await loadCurrentUser();
    return res;
  }

  async function logout() {
    try {
      await apiLogout();
    } catch {
      // A local logout still succeeds when the server session has expired.
    } finally {
      window.dispatchEvent(new Event("stickly-theme-reset"));
      queryClient.setQueryData(queryKeys.user, null);
      await router.navigate({ to: "/", replace: true });
      clearPersistedQueryCache();
      queryClient.clear();
    }
  }

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: queryKeys.user });
    return await loadCurrentUser();
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading: userQuery.isPending && userQuery.data === undefined,
        login,
        register,
        logout,
        refresh,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export default AuthContext;
