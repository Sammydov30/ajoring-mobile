// Typed client for the AjoRing API (React Native). Same contract as the web
// app. The base URL comes from EXPO_PUBLIC_API_BASE_URL (inlined by Expo).
//
// Device note: `localhost` means the device itself. Use:
//   iOS simulator  -> http://localhost:8080/api/v1
//   Android emul.  -> http://10.0.2.2:8080/api/v1
//   physical phone -> http://<your-computer-LAN-IP>:8080/api/v1

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1";

export interface TokenResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  refreshToken: string;
}

export interface UserResponse {
  id: number;
  email: string;
  phone: string | null;
  status: string;
  roles: string[];
  createdAt: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly detail: string;
  readonly errors?: Record<string, string>;

  constructor(status: number, code: string, detail: string, errors?: Record<string, string>) {
    super(detail || code);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.detail = detail;
    this.errors = errors;
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  accessToken?: string | null;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, accessToken } = options;

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (accessToken) headers["Authorization"] = `Bearer ${accessToken}`;

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", "Could not reach the server. Check EXPO_PUBLIC_API_BASE_URL.");
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new ApiError(
      response.status,
      data?.code ?? "UNKNOWN",
      data?.detail ?? "Request failed",
      data?.errors,
    );
  }
  return data as T;
}

export const authApi = {
  register: (email: string, password: string, phone?: string) =>
    request<UserResponse>("/auth/register", {
      method: "POST",
      body: { email, password, phone: phone || undefined },
    }),

  login: (email: string, password: string) =>
    request<TokenResponse>("/auth/login", { method: "POST", body: { email, password } }),

  refresh: (refreshToken: string) =>
    request<TokenResponse>("/auth/refresh", { method: "POST", body: { refreshToken } }),

  logout: (refreshToken: string) =>
    request<void>("/auth/logout", { method: "POST", body: { refreshToken } }),

  me: (accessToken: string) => request<UserResponse>("/auth/me", { accessToken }),
};
