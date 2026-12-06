import {
  createTimeoutFetch,
  RequestTimeoutError,
  withTimeout,
} from "@/lib/fetch-with-timeout";
import { supabase } from "@/lib/supabase";
import type { ApiErrorResponse, ApiSuccessResponse } from "@/types/database";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "/api/v1"
).replace(/\/+$/, "");

const AUTH_TIMEOUT_MS = 10_000;
const API_TIMEOUT_MS = 20_000;
const apiFetch = createTimeoutFetch(API_TIMEOUT_MS);

export class ApiError extends Error {
  status: number;
  retryAfter?: number;

  constructor(message: string, status: number, retryAfter?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

async function getAccessToken(): Promise<string | null> {
  try {
    const { data } = await withTimeout(
      supabase.auth.getSession(),
      AUTH_TIMEOUT_MS,
      "Verifikasi sesi terlalu lama. Silakan coba lagi.",
    );
    return data.session?.access_token ?? null;
  } catch (err) {
    if (err instanceof RequestTimeoutError) {
      throw new ApiError(err.message, 408);
    }
    return null;
  }
}

async function refreshAccessToken(): Promise<string | null> {
  try {
    const { data } = await withTimeout(
      supabase.auth.refreshSession(),
      AUTH_TIMEOUT_MS,
      "Pembaruan sesi terlalu lama. Silakan coba lagi.",
    );
    return data.session?.access_token ?? null;
  } catch (err) {
    if (err instanceof RequestTimeoutError) {
      throw new ApiError(err.message, 408);
    }
    return null;
  }
}

async function performRequest<T, M = undefined>(
  path: string,
  init: RequestInit,
  token: string | null,
): Promise<{ res: Response; payload: ApiSuccessResponse<T, M> | ApiErrorResponse | null }> {
  const headers = new Headers(init.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let res: Response;
  try {
    res = await apiFetch(`${API_BASE_URL}${path}`, {
      ...init,
      cache: init.cache ?? "no-store",
      headers,
    });
  } catch (err) {
    if (init.signal?.aborted) {
      throw err;
    }
    if (err instanceof RequestTimeoutError) {
      throw new ApiError(err.message, 408);
    }
    throw new ApiError(
      "Tidak dapat terhubung ke server. Periksa koneksi internet Anda.",
      0,
    );
  }

  let payload: ApiSuccessResponse<T, M> | ApiErrorResponse | null = null;
  const contentType = res.headers.get("Content-Type") ?? "";
  if (contentType.includes("application/json")) {
    payload = await res.json().catch(() => null);
  }

  return { res, payload };
}

export async function apiRequestWithMeta<T, M = undefined>(
  path: string,
  init: RequestInit = {},
): Promise<ApiSuccessResponse<T, M>> {
  let attemptedRefresh = false;
  let token = await getAccessToken();
  if (!token) {
    attemptedRefresh = true;
    token = await refreshAccessToken();
  }
  let { res, payload } = await performRequest<T, M>(path, init, token);

  // If the token expired just before the call, try refreshing once.
  if (res.status === 401 && !attemptedRefresh) {
    const refreshedToken = await refreshAccessToken();
    if (refreshedToken && refreshedToken !== token) {
      token = refreshedToken;
      ({ res, payload } = await performRequest<T, M>(path, init, token));
    }
  }

  if (!res.ok) {
    const errMsg =
      (payload && "error" in payload && payload.error) ||
      `Permintaan gagal (${res.status})`;
    const retryHeader = res.headers.get("Retry-After");
    const parsedRetry = retryHeader ? Number.parseInt(retryHeader, 10) : NaN;
    const retryAfter =
      Number.isFinite(parsedRetry) && parsedRetry > 0 ? parsedRetry : undefined;
    throw new ApiError(errMsg, res.status, retryAfter);
  }

  if (!payload || !("data" in payload)) {
    throw new ApiError("Format respons server tidak valid.", res.status);
  }

  return payload;
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await apiRequestWithMeta<T>(path, init);
  return response.data;
}
