import { adminJson } from './client';

export function getTranslations(locale: string): Promise<Record<string, unknown>> {
  return adminJson<Record<string, unknown>>(`/admin/translations/${encodeURIComponent(locale)}`);
}

export function updateTranslations(locale: string, body: Record<string, unknown>): Promise<Record<string, unknown>> {
  return adminJson<Record<string, unknown>>(`/admin/translations/${encodeURIComponent(locale)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}
