import { adminJson } from './client';

export type BackupEntity = 'games' | 'categories' | 'pages/home';

export interface BackupItem {
  filename: string;
  path: string;
  createdAt: string;
}

export interface LocaleBackupItem {
  timestamp: string;
  createdAt: string;
  locale: string;
}

export function listBackups(entity: BackupEntity, locale?: string): Promise<BackupItem[]> {
  const params = new URLSearchParams({ entity });
  if (locale) params.set('locale', locale);
  return adminJson<BackupItem[]>(`/admin/backups?${params}`);
}

export function listLocaleBackups(locale: string): Promise<LocaleBackupItem[]> {
  return adminJson<LocaleBackupItem[]>(`/admin/backups/locale?locale=${encodeURIComponent(locale)}`);
}

export function getBackupSchedule(): Promise<{ enabled: boolean; cron: string }> {
  return adminJson<{ enabled: boolean; cron: string }>('/admin/backups/schedule');
}

export function getBackupPreview(locale: string, timestamp: string): Promise<Record<string, unknown>> {
  const params = new URLSearchParams({ locale, timestamp });
  return adminJson<Record<string, unknown>>(`/admin/backups/preview?${params}`);
}

export function backupLocale(locale: string, name?: string): Promise<{ timestamp: string }> {
  return adminJson<{ timestamp: string }>('/admin/backups/locale', {
    method: 'POST',
    body: JSON.stringify({ locale, ...(name?.trim() && { name: name.trim() }) }),
  });
}

export function backupAllLocales(name?: string): Promise<{ timestamp: string }> {
  return adminJson<{ timestamp: string }>('/admin/backups/all', {
    method: 'POST',
    body: JSON.stringify(name?.trim() ? { name: name.trim() } : {}),
  });
}

export function restoreBackup(entity: BackupEntity, filename: string, locale?: string): Promise<{ ok: boolean }> {
  return adminJson<{ ok: boolean }>('/admin/backups/restore', {
    method: 'POST',
    body: JSON.stringify({ entity, filename, locale }),
  });
}

export function restoreLocaleBackup(locale: string, timestamp: string): Promise<{ ok: boolean }> {
  return adminJson<{ ok: boolean }>('/admin/backups/restore', {
    method: 'POST',
    body: JSON.stringify({ locale, timestamp }),
  });
}
