import type { FastAPIErrorPayload, TokenResponse } from "@/types/auth";

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "https://works24-backend.onrender.com/"
).replace(/\/$/, "");

export class ApiError extends Error {
  public readonly status: number;
  public readonly detail: string;
  public readonly raw: unknown;

  constructor(status: number, detail: string, raw?: unknown) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
    this.raw = raw;
  }
}

function extractErrorMessage(payload: unknown, fallbackStatus: number): string {
  if (!payload || typeof payload !== "object") {
    return `Request failed with status ${fallbackStatus}`;
  }
  const detail = (payload as FastAPIErrorPayload).detail;
  if (typeof detail === "string") {
    return detail;
  }
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((item) => item.msg).join(" • ");
  }
  return `Request failed with status ${fallbackStatus}`;
}

// In-memory RS256 access token & reactive hooks wired by Zustand auth-store
interface TokenBridge {
  getAccessToken: () => string | null;
  onTokensRefreshed: (payload: TokenResponse) => void;
  onSessionExpired: () => void;
}

let bridge: TokenBridge = {
  getAccessToken: () => null,
  onTokensRefreshed: () => {},
  onSessionExpired: () => {},
};

export function bindAuthTokenBridge(nextBridge: TokenBridge): void {
  bridge = nextBridge;
}

// Single-flight mutex + 2s cooldown preventing Strict-Mode double-mount from replaying rotated refresh cookies
let activeRefreshPromise: Promise<string | null> | null = null;
let lastRefreshedToken: string | null = null;
let lastRefreshSucceededAt = 0;

export async function refreshAccessTokenSingleFlight(): Promise<string | null> {
  // Reuse freshly rotated token if called again within 2 seconds (prevents Redis token-theft revocation)
  if (
    lastRefreshedToken &&
    Date.now() - lastRefreshSucceededAt < 2_000 &&
    bridge.getAccessToken() === lastRefreshedToken
  ) {
    return lastRefreshedToken;
  }

  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  activeRefreshPromise = (async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/token/refresh`, {
        method: "POST",
        credentials: "include",
        headers: {
          Accept: "application/json",
        },
      });

      if (response.status === 401 || response.status === 403) {
        lastRefreshedToken = null;
        bridge.onSessionExpired();
        return null;
      }

      if (!response.ok) {
        // Transient 5xx error — do not wipe valid user session
        return null;
      }

      const data = (await response.json()) as TokenResponse;
      lastRefreshedToken = data.access_token;
      lastRefreshSucceededAt = Date.now();
      bridge.onTokensRefreshed(data);
      return data.access_token;
    } catch {
      // Network offline or aborted navigation — preserve in-memory state
      return null;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}

export interface ApiRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  skipAuth?: boolean;
  retryOn401?: boolean;
}

export async function apiRequest<T>(
  endpoint: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const {
    body,
    skipAuth = false,
    retryOn401 = true,
    headers: customHeaders,
    ...restInit
  } = options;

  const url = `${API_BASE_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;
  const headers = new Headers(customHeaders);
  headers.set("Accept", "application/json");

  if (body !== undefined && !(body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (!skipAuth) {
    const token = bridge.getAccessToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const response = await fetch(url, {
    ...restInit,
    headers,
    credentials: "include",
    body:
      body === undefined
        ? undefined
        : body instanceof FormData
          ? body
          : JSON.stringify(body),
  });

  if (response.status === 401 && !skipAuth && retryOn401) {
    const newToken = await refreshAccessTokenSingleFlight();
    if (newToken) {
      return apiRequest<T>(endpoint, {
        ...options,
        retryOn401: false,
      });
    }
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const parsedBody = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    throw new ApiError(
      response.status,
      extractErrorMessage(parsedBody, response.status),
      parsedBody
    );
  }

  return parsedBody as T;
}