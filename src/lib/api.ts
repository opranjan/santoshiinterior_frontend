import { tokenStorage } from "./auth";
import { withStoreScopeQuery } from "./storeScope";

/**
 * API base URL:
 * - Local:  `.env.local` → http://localhost:5000/api
 * - Prod:   `.env.production` → http://187.127.121.252:5000/api
 * Fallback: localhost in development, production host otherwise.
 */
const PRODUCTION_API_URL = "https://api.santoshiinteriors.in/api";     // "http://187.127.121.252:5000/api";
const LOCAL_API_URL = "http://localhost:5000/api";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NODE_ENV === "production" ? PRODUCTION_API_URL : LOCAL_API_URL)
).replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

type ApiSuccess<T> = {
  success: true;
  message: string;
  data: T;
  timestamp: string;
};

type RequestOptions = {
  method?: string;
  body?: unknown;
  auth?: boolean;
  query?: Record<string, string | number | boolean | undefined | null>;
};

const apiBusyListeners = new Set<(busy: boolean) => void>();
let apiBusyCount = 0;
let apiBusyVisible = false;
let apiBusyTimer: ReturnType<typeof setTimeout> | null = null;

function emitApiBusy(busy: boolean) {
  if (apiBusyVisible === busy) return;
  apiBusyVisible = busy;
  apiBusyListeners.forEach((fn) => fn(busy));
}

function beginApiBusy() {
  apiBusyCount += 1;
  if (apiBusyCount === 1 && !apiBusyTimer) {
    apiBusyTimer = setTimeout(() => {
      apiBusyTimer = null;
      if (apiBusyCount > 0) emitApiBusy(true);
    }, 180);
  }
}

function endApiBusy() {
  apiBusyCount = Math.max(0, apiBusyCount - 1);
  if (apiBusyCount === 0) {
    if (apiBusyTimer) {
      clearTimeout(apiBusyTimer);
      apiBusyTimer = null;
    }
    emitApiBusy(false);
  }
}

export function subscribeApiLoading(listener: (busy: boolean) => void) {
  apiBusyListeners.add(listener);
  listener(apiBusyVisible);
  return () => {
    apiBusyListeners.delete(listener);
  };
}

const QUIET_API = /(messages|health|webhooks|json\/version|telephony\/status)(\/|$|\?)/i;

function buildUrl(path: string, query?: RequestOptions["query"]) {
  const url = new URL(
    path.startsWith("http") ? path : `${API_URL}${path.startsWith("/") ? path : `/${path}`}`
  );
  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    });
  }
  return url.toString();
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { method = "GET", body, auth = true, query } = options;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (auth) {
    const token = tokenStorage.getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  // Persist org store filter across CRM list/dashboard GETs.
  const scopedQuery =
    method === "GET" ? withStoreScopeQuery(path, query) : query;

  const track = typeof window !== "undefined" && !QUIET_API.test(path);
  if (track) beginApiBusy();
  let response: Response;
  try {
    response = await fetch(buildUrl(path, scopedQuery), {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } finally {
    if (track) endApiBusy();
  }

  let payload: unknown = null;
  const text = await response.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }

  if (!response.ok) {
    const errorPayload = payload as {
      error?: { message?: string; details?: unknown };
      message?: string;
    } | null;

    const message =
      errorPayload?.error?.message ||
      errorPayload?.message ||
      `Request failed (${response.status})`;

    if (response.status === 401 && typeof window !== "undefined") {
      tokenStorage.clear();
      if (!window.location.pathname.startsWith("/signin")) {
        window.location.href = "/signin";
      }
    }

    throw new ApiError(message, response.status, errorPayload?.error?.details);
  }

  const success = payload as ApiSuccess<T>;
  return success.data;
}

export function apiAbsoluteUrl(path: string) {
  return `${API_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export const api = {
  get: <T>(path: string, query?: RequestOptions["query"], auth = true) =>
    apiRequest<T>(path, { method: "GET", query, auth }),
  post: <T>(path: string, body?: unknown, auth = true) =>
    apiRequest<T>(path, { method: "POST", body, auth }),
  put: <T>(path: string, body?: unknown, auth = true) =>
    apiRequest<T>(path, { method: "PUT", body, auth }),
  patch: <T>(path: string, body?: unknown, auth = true) =>
    apiRequest<T>(path, { method: "PATCH", body, auth }),
  delete: <T>(path: string, auth = true) =>
    apiRequest<T>(path, { method: "DELETE", auth }),
};
