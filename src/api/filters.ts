import { adminJson } from './client';

export interface FilterOption {
  slug: string;
  name: string;
  count: number;
}

export interface TagOption extends FilterOption {
  color: string;
}

export interface PromoIconOption extends FilterOption {
  url: string;
}

export interface CtaIconOption {
  slug: string;
  url: string;
  count?: number;
}

export interface KeyFeatureTemplate {
  slug: string;
  defaultName: string;
  url: string;
  count?: number;
}

export type FilterOptionType = 'platforms' | 'features' | 'settings' | 'tags' | 'promo-icons';

export interface AdminFiltersResponse {
  platforms: FilterOption[];
  features: FilterOption[];
  settings: FilterOption[];
  tags: TagOption[];
  promoIcons: PromoIconOption[];
  ctaIcons: CtaIconOption[];
  keyFeatureTemplates: KeyFeatureTemplate[];
}

export function getAdminFilters(locale: string): Promise<AdminFiltersResponse> {
  return adminJson<AdminFiltersResponse>(`/admin/filters?locale=${encodeURIComponent(locale)}`);
}

export function listFilterOptions(type: FilterOptionType, locale: string): Promise<FilterOption[] | TagOption[]> {
  return adminJson<FilterOption[] | TagOption[] | PromoIconOption[]>(`/admin/filters/${type}?locale=${encodeURIComponent(locale)}`);
}

export function createFilterOption(
  type: FilterOptionType,
  locale: string,
  body: { slug: string; name: string; color?: string; url?: string },
): Promise<FilterOption | TagOption | PromoIconOption> {
  return adminJson<FilterOption | TagOption | PromoIconOption>(`/admin/filters/${type}?locale=${encodeURIComponent(locale)}`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function updateFilterOption(
  type: FilterOptionType,
  locale: string,
  slug: string,
  body: { name?: string; color?: string; url?: string },
): Promise<FilterOption | TagOption | PromoIconOption> {
  return adminJson<FilterOption | TagOption | PromoIconOption>(
    `/admin/filters/${type}/${encodeURIComponent(slug)}?locale=${encodeURIComponent(locale)}`,
    { method: 'PUT', body: JSON.stringify(body) },
  );
}

export function deleteFilterOption(
  type: FilterOptionType,
  locale: string,
  slug: string,
): Promise<void> {
  return adminJson<void>(
    `/admin/filters/${type}/${encodeURIComponent(slug)}?locale=${encodeURIComponent(locale)}`,
    { method: 'DELETE' },
  );
}

export function listCtaIcons(locale: string): Promise<CtaIconOption[]> {
  return adminJson<CtaIconOption[]>(`/admin/cta-icons?locale=${encodeURIComponent(locale)}`);
}

export function createCtaIcon(
  locale: string,
  body: { slug: string; url: string },
): Promise<CtaIconOption> {
  return adminJson<CtaIconOption>(`/admin/cta-icons?locale=${encodeURIComponent(locale)}`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function updateCtaIcon(
  locale: string,
  slug: string,
  body: { url?: string },
): Promise<CtaIconOption> {
  return adminJson<CtaIconOption>(
    `/admin/cta-icons/${encodeURIComponent(slug)}?locale=${encodeURIComponent(locale)}`,
    { method: 'PUT', body: JSON.stringify(body) },
  );
}

export function deleteCtaIcon(locale: string, slug: string): Promise<void> {
  return adminJson<void>(
    `/admin/cta-icons/${encodeURIComponent(slug)}?locale=${encodeURIComponent(locale)}`,
    { method: 'DELETE' },
  );
}

export function listKeyFeatureTemplates(locale: string): Promise<KeyFeatureTemplate[]> {
  return adminJson<KeyFeatureTemplate[]>(
    `/admin/key-feature-templates?locale=${encodeURIComponent(locale)}`,
  );
}

export function createKeyFeatureTemplate(
  locale: string,
  body: { slug: string; defaultName: string; url: string },
): Promise<KeyFeatureTemplate> {
  return adminJson<KeyFeatureTemplate>(
    `/admin/key-feature-templates?locale=${encodeURIComponent(locale)}`,
    {
      method: 'POST',
      body: JSON.stringify(body),
    },
  );
}

export function updateKeyFeatureTemplate(
  locale: string,
  slug: string,
  body: { defaultName?: string; url?: string },
): Promise<KeyFeatureTemplate> {
  return adminJson<KeyFeatureTemplate>(
    `/admin/key-feature-templates/${encodeURIComponent(slug)}?locale=${encodeURIComponent(locale)}`,
    {
      method: 'PUT',
      body: JSON.stringify(body),
    },
  );
}

export function deleteKeyFeatureTemplate(locale: string, slug: string): Promise<void> {
  return adminJson<void>(
    `/admin/key-feature-templates/${encodeURIComponent(slug)}?locale=${encodeURIComponent(locale)}`,
    { method: 'DELETE' },
  );
}
