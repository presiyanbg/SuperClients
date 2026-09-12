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

async function request(method: string, path: string, body?: unknown) {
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
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch (e) {
    data = text;
  }

  if (!res.ok) {
    const err = new Error(data?.message || res.statusText || "Request failed");
    throw Object.assign(err, { status: res.status, data });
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

export const api = {
  get,
  post: (path: string, body?: unknown) => request("POST", path, body),
  put: (path: string, body?: unknown) => request("PUT", path, body),
  patch: (path: string, body?: unknown) => request("PATCH", path, body),
  del: (path: string) => request("DELETE", path),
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
  total_jobs: number;
  total_payments: number;
  total_revenue: number;
  total_expenses: number;
  monthly_breakdown: StatisticsMonth[];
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
  } catch (e) {
    return null;
  }
}

export async function fetchClients(archived = false) {
  const res = await api.get(`/v1/clients${archived ? "?archived=true" : ""}`);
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

export async function fetchJobPriorities() {
  const res = await api.get("/v1/job-priorities");
  return res?.data || res || [];
}

export async function createJobPriority(payload: Pick<ApiStatus, "name">) {
  const res = await api.post("/v1/job-priorities", payload);
  return res?.data || res;
}

export async function updateJobPriority(
  id: string,
  payload: Partial<Pick<ApiStatus, "name" | "sortOrder">>,
) {
  const res = await api.patch(`/v1/job-priorities/${id}`, {
    ...payload,
    ...(payload.sortOrder === undefined
      ? {}
      : { sort_order: payload.sortOrder }),
  });
  return res?.data || res;
}

export async function deleteJobPriority(id: string) {
  return await api.del(`/v1/job-priorities/${id}`);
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

export async function fetchPaymentsPage(month: string, page: number) {
  const res = await api.get(
    `/v1/payments?month=${encodeURIComponent(month)}&page=${page}`,
  );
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
  job_id?: string | null;
  label: string;
  amount: number;
  date?: string;
  status?: "due" | "paid";
  notes?: string;
}) {
  const res = await api.post("/v1/payments", payload);
  return res?.data || res;
}

export async function updatePaymentApi(
  id: string,
  payload: Partial<{
    label: string;
    amount: number;
    date: string;
    status: "due" | "paid";
    notes: string;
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
  notes?: string;
  client_status_id?: string;
}) {
  const res = await api.post("/v1/clients", payload);
  return res?.data || res;
}

export async function updateClient(
  id: string,
  payload: {
    name: string;
    email?: string;
    phone?: string;
    notes?: string;
    client_status_id?: string;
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

export async function fetchJobs() {
  const res = await api.get("/v1/jobs");
  return res?.data || res || [];
}

export async function fetchJobsPage(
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
    `/v1/jobs?page=${page}${clientQuery}${dueMonthQuery}${scheduledMonthQuery}`,
  );
  return {
    jobs: res?.data || [],
    lastPage: res?.meta?.last_page || 1,
    total: res?.meta?.total || 0,
  };
}

export async function fetchCalendarJobs(week: string) {
  const res = await api.get(`/v1/jobs/calendar?week=${week}`);
  return res?.data || res || [];
}

export async function fetchCalendarJobsRange(from: string, to: string) {
  const res = await api.get(`/v1/jobs/calendar?from=${from}&to=${to}`);
  return res?.data || res || [];
}

export async function fetchUnassignedJobs(page: number) {
  const res = await api.get(`/v1/jobs/unassigned?page=${page}`);
  return {
    jobs: res?.data || [],
    currentPage: res?.meta?.current_page || page,
    lastPage: res?.meta?.last_page || 1,
    total: res?.meta?.total || 0,
  };
}

export async function createJob(payload: {
  client_id: string;
  number: number;
  title: string;
  info?: string;
  status?: "not_started" | "in_progress" | "done";
  job_priority_id?: string;
  scheduled_date: string;
  due_date: string;
  hour?: number | null;
  duration?: number;
}) {
  const res = await api.post("/v1/jobs", payload);
  return res?.data || res;
}

export async function createJobGroup(payload: {
  client_id: string;
  title: string;
  quantity: number;
  distribute_due_dates?: boolean;
  info?: string;
  status?: "not_started" | "in_progress" | "done";
  job_priority_id?: string;
  scheduled_date: string;
  due_date: string;
  hour?: number | null;
  duration?: number;
}) {
  const res = await api.post("/v1/jobs/group", payload);
  return res?.data || res;
}

export async function updateJobApi(
  id: string,
  payload: Partial<Parameters<typeof createJob>[0]>,
) {
  const res = await api.patch(`/v1/jobs/${id}`, payload);
  return res?.data || res;
}

export async function deleteJobApi(id: string) {
  return await api.del(`/v1/jobs/${id}`);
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
  return res?.data || res;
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

export async function fetchExpensesPage(month: string, page: number) {
  const res = await api.get(
    `/v1/expenses?month=${encodeURIComponent(month)}&page=${page}`,
  );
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
  job_id?: string | null;
  label: string;
  amount: number;
  date: string;
  category: string;
  status?: "due" | "paid";
}) {
  const res = await api.post("/v1/expenses", payload);
  return res?.data || res;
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

export async function updateUser(payload: {
  name?: string;
  calendar_start_time?: string;
  calendar_end_time?: string;
  max_daily_work_hours?: number;
}) {
  return await api.put("/v1/user", payload);
}

export async function patchJobDateApi(id: string, scheduledDate: string) {
  const res = await api.patch(`/v1/jobs/${id}/date`, {
    scheduled_date: scheduledDate,
  });
  return res?.data || res;
}

export async function patchJobScheduleApi(
  id: string,
  scheduledDate: string,
  hour: number,
  duration?: number,
  fromUnassigned = false,
) {
  const res = await api.patch(`/v1/jobs/${id}/schedule`, {
    scheduled_date: scheduledDate,
    hour,
    ...(duration === undefined ? {} : { duration }),
    ...(fromUnassigned ? { from_unassigned: true } : {}),
  });
  return res?.data || res;
}
