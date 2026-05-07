import { adminJson } from './client';

export interface LocaleConfig {
  code: string;
  language: string;
  name: string;
  nativeName: string;
  status: string;
  isDefault?: boolean;
  fallback: string | null;
  flagIcon?: string | null;
  [key: string]: unknown;
}

export const TRANSLATION_SECTION_KEYS = [
  'common',
  'home',
  'game',
  'category',
  'seo_landing',
  'errors',
  'footer',
  'meta',
  'country',
  'promo',
] as const;

export type TranslationSectionKey = (typeof TRANSLATION_SECTION_KEYS)[number];

export function getLocales(): Promise<LocaleConfig[]> {
  return adminJson<LocaleConfig[]>('/admin/locales');
}

export function getLocalesSetup(): Promise<Record<string, boolean>> {
  return adminJson<Record<string, boolean>>('/admin/locales/setup');
}

export function updateLocales(body: LocaleConfig[]): Promise<LocaleConfig[]> {
  return adminJson<LocaleConfig[]>('/admin/locales', {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export function deleteLocale(code: string): Promise<void> {
  return adminJson<void>(`/admin/locales/${encodeURIComponent(code)}`, { method: 'DELETE' });
}

export function sanitizeLocaleGameRefs(locale: string): Promise<{ gamesUpdated: number }> {
  return adminJson<{ gamesUpdated: number }>(
    `/admin/locales/${encodeURIComponent(locale)}/sanitize-game-refs`,
    { method: 'POST' },
  );
}

export interface LocalizationJob {
  id: string;
  type: 'translations' | 'filters' | 'game' | 'home' | 'genres';
  status: 'queued' | 'running' | 'done' | 'failed';
  progress: number;
  sourceLocale: string;
  targetLocale: string;
  sourceSlug?: string | null;
  genreSlug?: string | null;
  filterImportSlug?: string | null;
  filterBlocks?: Array<'platforms' | 'features' | 'settings' | 'tags' | 'promo-icons' | 'key-feature-templates'> | null;
  result?: { path: string };
  error?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StartTranslationsLocalizationOptions {
  promptOverride?: string;
  customInstructions?: string;
  sections?: string[];
  keysBySection?: Record<string, string[]>;
}

export function startTranslationsLocalization(
  sourceLocale: string,
  targetLocale: string,
  options?: StartTranslationsLocalizationOptions,
): Promise<{ jobId: string; status: string; sourceLocale: string; targetLocale: string }> {
  return adminJson<{ jobId: string; status: string; sourceLocale: string; targetLocale: string }>(
    '/admin/localization/translations/start',
    {
      method: 'POST',
      body: JSON.stringify({
        sourceLocale,
        targetLocale,
        ...options,
      }),
    },
  );
}

export interface StartFiltersLocalizationOptions {
  promptOverride?: string;
  customInstructions?: string;
  blocks?: Array<'platforms' | 'features' | 'settings' | 'tags' | 'promo-icons' | 'key-feature-templates'>;
  customInstructionsByBlock?: Partial<Record<'platforms' | 'features' | 'settings' | 'tags' | 'promo-icons' | 'key-feature-templates', string>>;
  slug?: string;
}

export interface StartGenresLocalizationOptions {
  promptOverride?: string;
  customInstructions?: string;
  slug?: string;
}

export function startFiltersLocalization(
  sourceLocale: string,
  targetLocale: string,
  options?: StartFiltersLocalizationOptions,
): Promise<{ jobId: string; status: string; sourceLocale: string; targetLocale: string }> {
  return adminJson<{ jobId: string; status: string; sourceLocale: string; targetLocale: string }>(
    '/admin/localization/filters/start',
    {
      method: 'POST',
      body: JSON.stringify({
        sourceLocale,
        targetLocale,
        ...options,
      }),
    },
  );
}

export function startHomeLocalization(
  sourceLocale: string,
  targetLocale: string,
  options?: StartFiltersLocalizationOptions,
): Promise<{ jobId: string; status: string; sourceLocale: string; targetLocale: string }> {
  return adminJson<{ jobId: string; status: string; sourceLocale: string; targetLocale: string }>(
    '/admin/localization/home/start',
    {
      method: 'POST',
      body: JSON.stringify({
        sourceLocale,
        targetLocale,
        ...options,
      }),
    },
  );
}

export function startGenresLocalization(
  sourceLocale: string,
  targetLocale: string,
  options?: StartGenresLocalizationOptions,
): Promise<{ jobId: string; status: string; sourceLocale: string; targetLocale: string }> {
  return adminJson<{ jobId: string; status: string; sourceLocale: string; targetLocale: string }>(
    '/admin/localization/genres/start',
    {
      method: 'POST',
      body: JSON.stringify({
        sourceLocale,
        targetLocale,
        ...options,
      }),
    },
  );
}

export function getLocalizationJob(jobId: string): Promise<LocalizationJob> {
  return adminJson<LocalizationJob>(`/admin/localization/jobs/${encodeURIComponent(jobId)}`);
}

export function getLocalizationStatus(): Promise<{
  geminiConfigured: boolean;
  prompts?: {
    home?: string;
    translations?: string;
    genres?: string;
    platforms?: string;
    features?: string;
    settings?: string;
    tags?: string;
    promoIcons?: string;
    games?: string;
  };
}> {
  return adminJson<{
    geminiConfigured: boolean;
    prompts?: {
      home?: string;
      translations?: string;
      genres?: string;
      platforms?: string;
      features?: string;
      settings?: string;
      tags?: string;
      promoIcons?: string;
      games?: string;
    };
  }>('/admin/localization/status');
}

export function isValidLocaleCode(code: string): boolean {
  return /^[a-z][a-z0-9-]{1,9}$/.test(String(code).trim());
}
