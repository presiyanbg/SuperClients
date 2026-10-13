import { toast } from "sonner";

export class ApiError extends Error {
  status?: number;
  data?: unknown;
  method?: string;
  path?: string;

  constructor(
    message: string,
    options: {
      status?: number;
      data?: unknown;
      method?: string;
      path?: string;
    } = {},
  ) {
    super(message);
    this.name = "ApiError";
    Object.assign(this, options);
  }
}

function errorMessage(data: unknown, fallback: string): string {
  if (!data || typeof data !== "object") return fallback;
  const response = data as {
    message?: unknown;
    errors?: Record<string, unknown>;
  };
  if (typeof response.errors === "object" && response.errors) {
    const first = Object.values(response.errors)
      .flatMap((value) => (Array.isArray(value) ? value : [value]))
      .find((value) => typeof value === "string");
    if (typeof first === "string") return first;
  }
  return typeof response.message === "string" ? response.message : fallback;
}

function notifyError(error: ApiError) {
  const id = `api-error:${error.status ?? "network"}:${error.method}:${error.path}:${error.message}`;
  toast.error(error.message, { id });
}

function reportClientError(error: ApiError) {
  if (typeof window === "undefined" || error.path === "/v1/client-errors")
    return;

  void request(
    "POST",
    "/v1/client-errors",
    {
      source: "api",
      message: error.message,
      status: error.status,
      method: error.method,
      api_path: error.path,
      route: window.location.pathname,
    },
    false,
  ).catch(() => undefined);
}

export function captureRuntimeError(
  error: unknown,
  source: "window" | "unhandled_rejection" | "react_boundary",
  context: Record<string, unknown> = {},
) {
  if (typeof window === "undefined") return;
  const runtimeError =
    error instanceof Error ? error : new Error(String(error));

  void request(
    "POST",
    "/v1/client-errors",
    {
      source,
      message: runtimeError.message || "An unexpected frontend error occurred.",
      route: window.location.pathname,
      stack: runtimeError.stack,
      context,
    },
    false,
  ).catch(() => undefined);
}

export function getToken(): string | null {
  return typeof window !== "undefined"
    ? localStorage.getItem("api_token")
    : null;
}

export function setToken(token: string | null) {
  if (typeof window !== "undefined") {
    if (token) localStorage.setItem("api_token", token);
    else localStorage.removeItem("api_token");
  }
}

const pendingGetRequests = new Map();

async function request(
  method: string,
  path: string,
  body?: unknown,
  reportFailures = true,
  responseType: "json" | "blob" = "json",
) {
  // Prefer explicit API base from env for dev/prod, fallback to same-origin relative path.
  const apiBase = (import.meta.env.VITE_API_BASE as string) || "";
  const relativePath = path.startsWith("/api")
    ? path
    : `/api${path.startsWith("/") ? path : "/" + path}`;
  const url = apiBase
    ? `${apiBase.replace(/\/$/, "")}${relativePath}`
    : relativePath;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  const token = getToken();
  const publicPaths = new Set([
    "/v1/login",
    "/v1/register",
    "/v1/forgot-password",
    "/v1/client-errors",
  ]);
  if (
    !token &&
    !publicPaths.has(path) &&
    (path.startsWith("/v1/") || path.startsWith("/admin/"))
  ) {
    throw new ApiError("You have been signed out.", {
      status: 401,
      method,
      path,
    });
  }
  if (token) headers["Authorization"] = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    const error = new ApiError(
      "Couldn’t reach the server. Check your connection and try again.",
      { method, path },
    );
    if (reportFailures) {
      notifyError(error);
      reportClientError(error);
    }
    throw error;
  }

  if (responseType === "blob" && res.ok) {
    return await res.blob();
  }

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    if (text) {
      const error = new ApiError(
        "The server returned an invalid response. Please try again.",
        { status: res.status, method, path },
      );
      if (reportFailures) {
        notifyError(error);
        reportClientError(error);
      }
      throw error;
    }
  }

  if (!res.ok) {
    const error = new ApiError(
      errorMessage(
        data,
        res.statusText || "The request could not be completed.",
      ),
      { status: res.status, data, method, path },
    );
    if (res.status === 401 && token) setToken(null);
    if (reportFailures && res.status !== 401) {
      notifyError(error);
      reportClientError(error);
    }
    throw error;
  }

  return data;
}

function get(path: string) {
  const key = `${getToken() ?? ""}:${path}`;
  const pending = pendingGetRequests.get(key);
  if (pending) return pending;

  const requestPromise = request("GET", path);
  pendingGetRequests.set(key, requestPromise);
  void requestPromise.then(
    () => pendingGetRequests.delete(key),
    () => pendingGetRequests.delete(key),
  );
  return requestPromise;
}

async function getBlob(path: string): Promise<Blob> {
  return await request("GET", path, undefined, true, "blob") as Blob;
}

export const api = {
  get,
  getBlob,
  post: (path: string, body?: unknown) => request("POST", path, body),
  put: (path: string, body?: unknown) => request("PUT", path, body),
  patch: (path: string, body?: unknown) => request("PATCH", path, body),
  del: (path: string, body?: unknown) => request("DELETE", path, body),
  setToken,
  getToken,
};

export interface StatisticsMonth {
  month: number;
  payments: number;
  revenue: number;
  expenses: number;
}

export interface Statistics {
  year: number;
  total_clients: number;
  total_tasks: number;
  total_payments: number;
  total_revenue: number;
  total_expenses: number;
  monthly_breakdown: StatisticsMonth[];
}

export interface BalanceSummary {
  week: {
    from: string;
    to: string;
    task_hours: number;
    moment_hours: number;
    moments_count: number;
  };
  recap: {
    month: string;
    completed_tasks: number;
    timed_tasks: number;
    within_planned_percent: number | null;
    over_or_under_percent: number | null;
    moments_count: number;
    time_dreamer_badges: number;
  };
  nudges: {
    no_moments: boolean;
    daily_limit_streak: boolean;
    recurring_payments: Array<{ payment_id: string; client_id: string; task_id: string | null; label: string; amount: number; due_date: string }>;
    overdue_payments: Array<{ payment_id: string; client_id: string; label: string; amount: number; due_date: string }>;
    weekly_digest: { pending_tasks: number; overdue_payments: number } | null;
  };
  thresholds: { moment_days: number; daily_limit_streak_days: number; recurring_payment_days: number };
}

export async function fetchBalance(): Promise<BalanceSummary> {
  const res = await api.get("/v1/balance");
  return res?.data || res;
}

export async function fetchStatistics(year: number): Promise<Statistics> {
  const res = await api.get(`/v1/statistics?year=${encodeURIComponent(year)}`);
  return res?.data || res;
}

export async function login(email: string, password: string) {
  const data = await api.post("/v1/login", { email, password });
  if (data?.token) setToken(data.token);
  return data;
}

export async function register(
  name: string,
  email: string,
  password: string,
  password_confirmation: string,
) {
  const data = await api.post("/v1/register", {
    name,
    email,
    password,
    password_confirmation,
  });
  if (data?.token) setToken(data.token);
  return data;
}

export async function logout() {
  try {
    await api.post("/v1/logout");
  } finally {
    setToken(null);
  }
}

export async function fetchCurrentUser() {
  try {
    return await api.get("/v1/user");
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "status" in error &&
      (error.status === 401 || error.status === 403)
    ) {
      setToken(null);
      return null;
    }

    throw error;
  }
}

export async function completeOnboarding() {
  await api.post("/v1/user/onboarding/complete");
}

function notifyOnboardingAction(kind: string, payload: unknown) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("stickly:onboarding-action", { detail: { kind, payload } }),
    );
  }
}

export type AdminUser = {
  id: number;
  name: string;
  email: string;
  isAdmin: boolean;
  isActive: boolean;
  subscriptionStatus: string;
};

export type AdminPayments = {
  total_users: number;
  active_users: number;
  suspended_users: number;
  client_payment_status_breakdown: Array<{
    status: string;
    count: number;
    amount: number;
  }>;
  subscription_status_breakdown: Array<{
    subscription_status: string;
    count: number;
  }>;
};

export async function fetchAdminUsers(search = "", page = 1) {
  const response = await api.get(
    `/admin/users?search=${encodeURIComponent(search)}&page=${page}`,
  );
  return response as {
    data: AdminUser[];
    meta?: { current_page: number; last_page: number };
  };
}

export async function fetchAdminPayments(): Promise<AdminPayments> {
  const response = await api.get("/admin/payments");
  return response?.data || response;
}

export async function fetchAdminUserStatistics(id: number, year: number) {
  const response = await api.get(`/admin/users/${id}/statistics?year=${year}`);
  return response?.data || response;
}

export async function resetAdminUserPassword(id: number) {
  return await api.post(`/admin/users/${id}/reset-password`);
}

export async function setAdminUserActive(id: number, active: boolean) {
  return await api.post(
    `/admin/users/${id}/${active ? "reactivate" : "suspend"}`,
  );
}

export type ReportMessage = {
  id: string;
  senderId: number;
  senderName: string | null;
  message: string;
  createdAt: string;
  readAt: string | null;
};

export type Report = {
  id: string;
  description: string;
  screenshotUrl: string;
  route: string;
  deviceInfo: string | null;
  appVersion: string | null;
  status: "open" | "in_progress" | "resolved" | "answered";
  adminUnread?: boolean;
  createdAt: string;
  user?: { id: number; name: string; email: string };
  messages: ReportMessage[];
};

export type ClientError = {
  id: string;
  source: string;
  message: string;
  status: number | null;
  method: string | null;
  apiPath: string | null;
  route: string | null;
  stack: string | null;
  createdAt: string;
  user: { id: number; name: string; email: string } | null;
};

export async function createReport(payload: {
  description: string;
  screenshot: string;
  route: string;
  device_info: string;
  app_version: string;
}) {
  const response = await api.post("/v1/reports", payload);
  return response?.data || response;
}

export async function fetchReportNotifications(): Promise<Report[]> {
  const response = await api.get("/v1/report-notifications");
  return response?.data || [];
}

export async function replyToReport(id: string, message: string) {
  const response = await api.post(`/v1/reports/${id}/messages`, { message });
  return response?.data || response;
}

export async function markReportNotificationsRead(id: string) {
  return await api.patch(`/v1/reports/${id}/notifications/read`);
}

export async function fetchAdminReports(
  filters: {
    status?: string;
    from?: string;
    to?: string;
    sort?: string;
  } = {},
): Promise<Report[]> {
  const params = new URLSearchParams(
    Object.entries(filters).filter(([, value]) => Boolean(value)) as [
      string,
      string,
    ][],
  );
  const response = await api.get(`/admin/reports?${params}`);
  return response?.data || [];
}

export async function updateAdminReport(
  id: string,
  payload: { status?: string; message?: string },
) {
  const response = await api.patch(`/admin/reports/${id}`, payload);
  return response?.data || response;
}

export async function fetchAdminReportNotifications(): Promise<Report[]> {
  const response = await api.get("/admin/report-notifications");
  return response?.data || [];
}

export async function markAdminReportNotificationsRead(id: string) {
  return await api.patch(`/admin/reports/${id}/notifications/read`);
}

export async function fetchAdminClientErrors() {
  const response = await api.get("/admin/client-errors");
  return response as { data: ClientError[] };
}

export type OauthProvider = {
  id: string;
  provider: "google" | "apple" | "yahoo";
  linkedAt: string | null;
};

export async function fetchOauthProviders(): Promise<OauthProvider[]> {
  const response = await api.get("/v1/oauth-providers");
  return response?.data || [];
}

export async function beginOauthLink(provider: OauthProvider["provider"]) {
  return await api.post(`/v1/oauth-providers/${provider}/link`);
}

export async function unlinkOauthProvider(id: string) {
  return await api.del(`/v1/oauth-providers/${id}`);
}

export async function fetchClients(archived = false) {
  const params = new URLSearchParams({ per_page: "100" });
  if (archived) params.set("archived", "true");
  const res = await api.get(`/v1/clients?${params.toString()}`);
  return res?.data || res || [];
}

export async function fetchClientStatuses() {
  const res = await api.get("/v1/client-statuses");
  return res?.data || res || [];
}

export type ApiStatus = { id: string; name: string; sortOrder: number };

export async function createStatus(payload: Pick<ApiStatus, "name">) {
  const res = await api.post("/v1/client-statuses", payload);
  return res?.data || res;
}

export async function updateStatus(
  id: string,
  payload: Partial<Pick<ApiStatus, "name" | "sortOrder">>,
) {
  const res = await api.patch(`/v1/client-statuses/${id}`, {
    ...payload,
    ...(payload.sortOrder === undefined
      ? {}
      : { sort_order: payload.sortOrder }),
  });
  return res?.data || res;
}

export async function deleteStatus(id: string) {
  return await api.del(`/v1/client-statuses/${id}`);
}

export async function fetchTaskPriorities() {
  const res = await api.get("/v1/task-priorities");
  return res?.data || res || [];
}

export async function createTaskPriority(payload: Pick<ApiStatus, "name">) {
  const res = await api.post("/v1/task-priorities", payload);
  return res?.data || res;
}

export async function updateTaskPriority(
  id: string,
  payload: Partial<Pick<ApiStatus, "name" | "sortOrder">>,
) {
  const res = await api.patch(`/v1/task-priorities/${id}`, {
    ...payload,
    ...(payload.sortOrder === undefined
      ? {}
      : { sort_order: payload.sortOrder }),
  });
  return res?.data || res;
}

export async function deleteTaskPriority(id: string) {
  return await api.del(`/v1/task-priorities/${id}`);
}

export type ApiExpenseCategory = {
  id: string;
  name: string;
  sortOrder: number;
};

export async function fetchExpenseCategories() {
  const res = await api.get("/v1/expense-categories");
  return res?.data || res || [];
}

export async function createExpenseCategory(
  payload: Pick<ApiExpenseCategory, "name">,
) {
  const res = await api.post("/v1/expense-categories", payload);
  return res?.data || res;
}

export async function updateExpenseCategory(
  id: string,
  payload: Partial<Pick<ApiExpenseCategory, "name" | "sortOrder">>,
) {
  const res = await api.patch(`/v1/expense-categories/${id}`, {
    ...payload,
    ...(payload.sortOrder === undefined
      ? {}
      : { sort_order: payload.sortOrder }),
  });
  return res?.data || res;
}

export async function deleteExpenseCategory(id: string) {
  return await api.del(`/v1/expense-categories/${id}`);
}

export async function fetchPayments() {
  const res = await api.get("/v1/payments");
  return res?.data || res || [];
}

export async function fetchPaymentsPage(month: string, page: number, clientId?: string) {
  const params = new URLSearchParams({ month, page: String(page) });
  if (clientId) params.set("client_id", clientId);
  const res = await api.get(`/v1/payments?${params.toString()}`);
  return {
    payments: res?.data || [],
    currentPage: res?.meta?.current_page || page,
    lastPage: res?.meta?.last_page || 1,
    totalAmount: Number(res?.summary?.total_amount) || 0,
  };
}

export async function fetchPaymentsForMonth(month: string) {
  const res = await api.get(`/v1/payments?month=${encodeURIComponent(month)}`);
  return res?.data || res || [];
}

export async function createPayment(payload: {
  client_id: string;
  task_id?: string | null;
  task_occurrence_date?: string | null;
  label: string;
  amount: number;
  date?: string;
  status?: "due" | "paid";
  notes?: string;
  is_recurring?: boolean;
  recurrence_frequency?: "weekly" | "biweekly" | "monthly" | null;
  recurrence_ends_at?: string | null;
  recurring_payment_id?: string | null;
}) {
  const res = await api.post("/v1/payments", payload);
  const created = res?.data || res;
  notifyOnboardingAction("payment", created);
  return created;
}

export async function updatePaymentApi(
  id: string,
  payload: Partial<{
    label: string;
    amount: number;
    date: string;
    status: "due" | "paid";
    notes: string;
    is_recurring: boolean;
    recurrence_frequency: "weekly" | "biweekly" | "monthly" | null;
    recurrence_ends_at: string | null;
  }>,
) {
  const res = await api.patch(`/v1/payments/${id}`, payload);
  return res?.data || res;
}

export async function deletePaymentApi(id: string) {
  return await api.del(`/v1/payments/${id}`);
}

export async function createClient(payload: {
  name: string;
  email?: string;
  phone?: string;
  about?: string;
  client_status_id?: string;
  color?: number;
}) {
  const res = await api.post("/v1/clients", payload);
  const created = res?.data || res;
  notifyOnboardingAction("client", created);
  return created;
}

export async function updateClient(
  id: string,
  payload: {
    name: string;
    email?: string;
    phone?: string;
    about?: string;
    client_status_id?: string;
    color?: number;
  },
) {
  const res = await api.patch(`/v1/clients/${id}`, payload);
  return res?.data || res;
}

export async function archiveClient(id: string) {
  return await api.del(`/v1/clients/${id}`);
}

export async function restoreClient(id: string) {
  const res = await api.post(`/v1/clients/${id}/restore`);
  return res?.data || res;
}

export async function fetchTasks() {
  const res = await api.get("/v1/tasks?per_page=100");
  return res?.data || res || [];
}

export async function fetchTasksPage(
  page: number,
  clientId?: string,
  dueMonth?: string,
  scheduledMonth?: string,
) {
  const clientQuery = clientId ? `&client_id=${clientId}` : "";
  const dueMonthQuery = dueMonth
    ? `&due_month=${encodeURIComponent(dueMonth)}`
    : "";
  const scheduledMonthQuery = scheduledMonth
    ? `&scheduled_month=${encodeURIComponent(scheduledMonth)}`
    : "";
  const res = await api.get(
    `/v1/tasks?page=${page}${clientQuery}${dueMonthQuery}${scheduledMonthQuery}`,
  );
  return {
    tasks: res?.data || [],
    lastPage: res?.meta?.last_page || 1,
    total: res?.meta?.total || 0,
  };
}

export async function fetchCalendarTasks(week: string) {
  const res = await api.get(`/v1/tasks/calendar?week=${week}`);
  return res?.data || res || [];
}

export async function fetchCalendarTasksRange(from: string, to: string) {
  const res = await api.get(`/v1/tasks/calendar?from=${from}&to=${to}`);
  return res?.data || res || [];
}

export async function fetchUnassignedTasks(page: number) {
  const res = await api.get(`/v1/tasks/unassigned?page=${page}`);
  return {
    tasks: res?.data || [],
    currentPage: res?.meta?.current_page || page,
    lastPage: res?.meta?.last_page || 1,
    total: res?.meta?.total || 0,
  };
}

export async function createTask(payload: {
  client_id: string;
  number?: number;
  title: string;
  info?: string;
  status?: "not_started" | "in_progress" | "done";
  task_priority_id?: string;
  scheduled_date: string;
  due_date: string;
  hour?: number | null;
  duration?: number;
  recurrence_frequency?: "daily" | "weekly" | "monthly" | "yearly" | null;
  recurrence_interval?: number | null;
  recurrence_weekdays?: number[] | null;
  recurrence_ends_on?: string | null;
  recurrence_count?: number | null;
}) {
  const res = await api.post("/v1/tasks", payload);
  const created = res?.data || res;
  notifyOnboardingAction("task", created);
  return created;
}

function occurrenceParts(id: string) {
  const match = id.match(/^([0-9a-f-]{36}):(\d{4}-\d{2}-\d{2})$/i);
  return match ? { seriesId: match[1], occurrenceDate: match[2] } : null;
}

export async function updateTaskOccurrenceApi(
  id: string,
  payload: Partial<Parameters<typeof createTask>[0]> & {
    scope?: "occurrence" | "following" | "all";
    is_skipped?: boolean;
  },
) {
  const occurrence = occurrenceParts(id);
  if (!occurrence) return updateTaskApi(id, payload);
  const res = await api.patch(
    `/v1/tasks/${occurrence.seriesId}/occurrences/${occurrence.occurrenceDate}`,
    { scope: payload.scope ?? "occurrence", ...payload },
  );
  return res?.data || res;
}

export async function deleteTaskOccurrenceApi(
  id: string,
  scope: "occurrence" | "following" | "all" = "occurrence",
) {
  const occurrence = occurrenceParts(id);
  if (!occurrence) return deleteTaskApi(id);
  return api.del(
    `/v1/tasks/${occurrence.seriesId}/occurrences/${occurrence.occurrenceDate}`,
    { scope },
  );
}

export async function updateTaskApi(
  id: string,
  payload: Partial<Parameters<typeof createTask>[0]>,
) {
  const res = await api.patch(`/v1/tasks/${id}`, payload);
  return res?.data || res;
}

export async function deleteTaskApi(id: string) {
  return await api.del(`/v1/tasks/${id}`);
}

export async function fetchNotes(clientId: string) {
  const res = await api.get(
    `/v1/notes?client_id=${encodeURIComponent(clientId)}`,
  );
  return res?.data || res || [];
}

export async function fetchNotesPage(page = 1, clientId?: string) {
  const params = new URLSearchParams({ page: String(page) });
  if (clientId) params.set("client_id", clientId);
  const res = await api.get(`/v1/notes?${params.toString()}`);
  const notes = res?.data || res || [];

  return {
    notes: Array.isArray(notes) ? notes : [],
    total: res?.meta?.total || 0,
    lastPage: res?.meta?.last_page || 1,
  };
}

export async function createNote(payload: {
  client_id: string;
  task_id?: string | null;
  task_occurrence_date?: string | null;
  planned_time?: number | null;
  actual_time_choice?: number | null;
  note_text?: string;
}) {
  const res = await api.post("/v1/notes", payload);
  const created = res?.data || res;
  notifyOnboardingAction("note", created);
  return created;
}

export type MomentPayload = {
  title: string;
  info?: string;
  scheduled_date: string;
  hour: number;
  duration?: number;
};

export async function getMoments(week?: string) {
  const query = week ? `?week=${encodeURIComponent(week)}` : "";
  const res = await api.get(`/v1/moments${query}`);
  return res?.data || res || [];
}

export async function getMomentsRange(from: string, to: string) {
  const res = await api.get(`/v1/moments?from=${from}&to=${to}`);
  return res?.data || res || [];
}

export async function createMoment(payload: MomentPayload) {
  const res = await api.post("/v1/moments", payload);
  const created = res?.data || res;
  notifyOnboardingAction("moment", created);
  return created;
}

export async function updateMoment(
  id: string,
  payload: Partial<MomentPayload>,
) {
  const res = await api.patch(`/v1/moments/${id}`, payload);
  return res?.data || res;
}

export async function deleteMoment(id: string) {
  return await api.del(`/v1/moments/${id}`);
}

export async function fetchExpenses() {
  const res = await api.get("/v1/expenses");
  return res?.data || res || [];
}

export async function fetchExpensesPage(month: string, page: number, clientId?: string, category?: string) {
  const params = new URLSearchParams({ month, page: String(page) });
  if (clientId) params.set("client_id", clientId);
  if (category) params.set("category", category);
  const res = await api.get(`/v1/expenses?${params.toString()}`);
  return {
    expenses: res?.data || [],
    currentPage: res?.meta?.current_page || page,
    lastPage: res?.meta?.last_page || 1,
    totalAmount: Number(res?.summary?.total_amount) || 0,
  };
}

export async function fetchExpensesForMonth(month: string) {
  const res = await api.get(`/v1/expenses?month=${encodeURIComponent(month)}`);
  return res?.data || res || [];
}

export async function createExpense(payload: {
  client_id: string;
  task_id?: string | null;
  task_occurrence_date?: string | null;
  label: string;
  amount: number;
  date: string;
  category: string;
  status?: "due" | "paid";
}) {
  const res = await api.post("/v1/expenses", payload);
  const created = res?.data || res;
  notifyOnboardingAction("expense", created);
  return created;
}

export async function updateExpenseApi(
  id: string,
  payload: Partial<{
    label: string;
    amount: number;
    date: string;
    category: string;
    status: "due" | "paid";
  }>,
) {
  const res = await api.put(`/v1/expenses/${id}`, payload);
  return res?.data || res;
}

export async function deleteExpenseApi(id: string) {
  return await api.del(`/v1/expenses/${id}`);
}

export type ArchiveEntityType = "client" | "task" | "expense" | "payment";

export type ArchiveRecord = {
  id: string;
  entityType: ArchiveEntityType;
  label: string;
  archivedAt: string | null;
  status: "active" | "archived";
  createdAt: string | null;
};

export type ArchiveFilters = {
  entityTypes?: ArchiveEntityType[];
  archivedFrom?: string;
  archivedTo?: string;
  includeActive?: boolean;
  search?: string;
  page?: number;
};

export type ArchiveRecordDetails = {
  entityType: ArchiveEntityType;
  archiveStatus: "active" | "archived";
  record: Record<string, unknown>;
};

export async function fetchArchiveRecords(filters: ArchiveFilters = {}) {
  const params = new URLSearchParams({ page: String(filters.page ?? 1) });
  filters.entityTypes?.forEach((entityType) =>
    params.append("entity_types[]", entityType),
  );
  if (filters.archivedFrom) params.set("archived_from", filters.archivedFrom);
  if (filters.archivedTo) params.set("archived_to", filters.archivedTo);
  if (filters.includeActive) params.set("include_active", "1");
  if (filters.search) params.set("search", filters.search);

  const res = await api.get(`/v1/archive/records?${params.toString()}`);
  return {
    records: (res?.data || []) as ArchiveRecord[],
    currentPage: res?.meta?.current_page || filters.page || 1,
    lastPage: res?.meta?.last_page || 1,
    total: res?.meta?.total || 0,
  };
}

export async function fetchArchiveRecordDetails(
  entityType: ArchiveEntityType,
  id: string,
) {
  const res = await api.get(`/v1/archive/records/${entityType}/${id}`);
  return (res?.data || res) as ArchiveRecordDetails;
}

export async function archiveRecords(
  entityType: ArchiveEntityType,
  ids: string[],
) {
  return await api.post("/v1/archive/records", {
    entity_type: entityType,
    ids,
  });
}

export async function restoreArchiveRecords(
  entityType: ArchiveEntityType,
  ids: string[],
) {
  return await api.post("/v1/archive/records/restore", {
    entity_type: entityType,
    ids,
  });
}

export async function permanentlyDeleteArchiveRecords(
  entityType: ArchiveEntityType,
  ids: string[],
) {
  return await api.del("/v1/archive/records", {
    entity_type: entityType,
    ids,
    confirmed: true,
  });
}

export async function updateUser(payload: {
  name?: string;
  calendar_start_time?: string;
  calendar_end_time?: string;
  max_daily_work_hours?: number;
  theme?: string;
  payment_nudges_enabled?: boolean;
  weekly_digest_enabled?: boolean;
  current_password?: string;
  new_password?: string;
  new_password_confirmation?: string;
}) {
  return await api.put("/v1/user", payload);
}

export async function patchTaskDateApi(id: string, scheduledDate: string) {
  const res = await api.patch(`/v1/tasks/${id}/date`, {
    scheduled_date: scheduledDate,
  });
  return res?.data || res;
}

export async function patchTaskScheduleApi(
  id: string,
  scheduledDate: string,
  hour: number,
  duration?: number,
  fromUnassigned = false,
) {
  const occurrence = occurrenceParts(id);
  const payload = {
    scheduled_date: scheduledDate,
    hour,
    ...(duration === undefined ? {} : { duration }),
    ...(fromUnassigned ? { from_unassigned: true } : {}),
  };
  const res = occurrence
    ? await api.patch(
        `/v1/tasks/${occurrence.seriesId}/occurrences/${occurrence.occurrenceDate}`,
        { scope: "occurrence", ...payload },
      )
    : await api.patch(`/v1/tasks/${id}/schedule`, payload);
  const updated = res?.data || res;
  notifyOnboardingAction("task-scheduled", updated);
  return updated;
}
