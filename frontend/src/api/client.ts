// Thin fetch wrapper. Reads JWT from localStorage and surfaces backend error
// payloads as thrown Error objects so callers can `await` and use try/catch.

export const API_BASE = '/api';
const TOKEN_KEY = 'taskflow.token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE' | 'PUT';
  body?: unknown;
  query?: Record<string, string | number | undefined>;
}

export async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  let url = `${API_BASE}${path}`;
  if (opts.query) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(opts.query)) {
      if (v !== undefined && v !== null) qs.set(k, String(v));
    }
    const qsStr = qs.toString();
    if (qsStr) url += `?${qsStr}`;
  }

  const res = await fetch(url, {
    method: opts.method ?? 'GET',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });

  if (res.status === 204) return undefined as T;

  const text = await res.text();
  const data = text ? JSON.parse(text) : undefined;

  if (!res.ok) {
    const message = data?.error?.message ?? res.statusText ?? 'Request failed';
    const err = new Error(message) as Error & { status?: number; code?: string };
    err.status = res.status;
    err.code = data?.error?.code;

    // Stale or invalid token on a protected endpoint — wipe session and send to login.
    // Exclude /auth/* paths so login failures show their error message normally.
    if (res.status === 401 && !path.startsWith('/auth/')) {
      clearToken();
      localStorage.removeItem('taskflow.user');
      window.location.href = '/login';
    }

    throw err;
  }
  return data as T;
}
