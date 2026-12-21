import type {
  Contract,
  ContractRecommendation,
  ContractRequest,
  DashboardData,
  HiveStatus,
  OperationsDashboard,
  PeiResponse,
  SprayEvent,
  ToxicityClass,
} from "../types";

export interface AuthUser {
  name: string;
  email: string;
  role: string;
}

function authHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const token = window.localStorage.getItem("hive-auth-token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...authHeaders(),
      ...init?.headers,
    },
  });
  const text = await response.text();
  let body: unknown;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(
      response.ok
        ? "The server returned an invalid response."
        : response.status >= 500
          ? `The API is unavailable (${response.status}). Check the Express server and MongoDB Atlas connection.`
          : `The API returned an unreadable response (${response.status}).`,
    );
  }

  if (!response.ok) {
    const message =
      typeof body === "object" &&
      body !== null &&
      "error" in body &&
      typeof body.error === "string"
        ? body.error
        : `Request failed with status ${response.status}.`;
    throw new Error(message);
  }
  return body as T;
}

export const api = {
  signup: (name: string, email: string, password: string) =>
    request<{ token: string; user: AuthUser }>("/api/v1/auth/signup", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    }),
  login: (email: string, password: string) =>
    request<{ token: string; user: AuthUser }>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  session: () =>
    request<{ user: AuthUser }>("/api/v1/auth/session"),
  logout: () =>
    request<{ loggedOut: boolean }>("/api/v1/auth/logout", { method: "POST" }),
  dashboard: () => request<DashboardData>("/api/v1/dashboard"),
  operations: () => request<OperationsDashboard>("/api/v1/operations"),
  updateHive: (id: string, input: { status: HiveStatus; orchardId: string | null }) =>
    request<{ hive: OperationsDashboard["hives"][number] }>(
      `/api/v1/operations/hives/${encodeURIComponent(id)}`,
      { method: "PATCH", body: JSON.stringify(input) },
    ),
  acknowledgeAlert: (id: string) =>
    request<{ id: string; status: "ACKNOWLEDGED" }>(
      `/api/v1/operations/alerts/${encodeURIComponent(id)}/acknowledge`,
      { method: "PATCH" },
    ),
  pei: (orchardId: string) =>
    request<PeiResponse>(`/api/v1/orchards/${encodeURIComponent(orchardId)}/pei`),
  createContract: (input: ContractRequest) =>
    request<{ contract: Contract; recommendation: ContractRecommendation }>(
      "/api/v1/contracts",
      { method: "POST", body: JSON.stringify(input) },
    ),
  createSpray: (
    orchardId: string,
    input: {
      chemicalName: string;
      activeIngredient: string;
      toxicityClass: ToxicityClass;
      scheduledStart: string;
      scheduledEnd: string;
    },
  ) =>
    request<{
      spray: SprayEvent;
      noticeHours: number;
      noticeWarning: string | null;
      notificationMode: "SIMULATED";
    }>(`/api/v1/orchards/${encodeURIComponent(orchardId)}/sprays`, {
      method: "POST",
      body: JSON.stringify(input),
    }),
};
