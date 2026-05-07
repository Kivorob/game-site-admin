import { getToken, clearToken } from './auth';

const baseUrl = (import.meta.env.VITE_API_URL as string) || '/api';

function adminKey(): string {
  return (import.meta.env.VITE_ADMIN_KEY as string) || '';
}

export function getBaseUrl(): string {
  return baseUrl.replace(/\/$/, '');
}

export function getAdminHeaders(): Record<string, string> {
  const token = getToken();
  if (token) return { Authorization: `Bearer ${token}` };
  const key = adminKey();
  if (key) return { 'X-Admin-Key': key };
  return {};
}

export async function adminFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const url = path.startsWith('http') ? path : `${getBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`;
  const headers = new Headers(init.headers);
  const token = getToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  } else {
    const key = adminKey();
    if (key) headers.set('X-Admin-Key', key);
  }
  if (init.body && typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const res = await fetch(url, { ...init, headers });
  if (res.status === 401) {
    clearToken();
    window.location.replace('/login');
    throw new Error('Session expired');
  }
  return res;
}

export async function adminJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await adminFetch(path, init);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${res.status}: ${text || res.statusText}`);
  }
  if (res.status === 204 || res.headers.get('content-length') === '0') return undefined as T;
  return res.json() as Promise<T>;
}
