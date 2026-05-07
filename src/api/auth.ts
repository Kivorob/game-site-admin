import { getBaseUrl } from './client';

const STORAGE_KEY = 'admin_session_token';

export function getToken(): string | null {
  return localStorage.getItem(STORAGE_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(STORAGE_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export interface LoginResponse {
  token: string;
  expiresIn: number;
}

export async function login(login: string, password: string): Promise<LoginResponse> {
  const base = getBaseUrl();
  const res = await fetch(`${base}/admin/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ login, password }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(res.status === 401 ? 'Неверный логин или пароль' : text || res.statusText);
  }
  return res.json() as Promise<LoginResponse>;
}
