import { adminJson } from './client';

export interface GenreRecord {
  id: string;
  slug: string;
  name: string;
  description: string;
  bannerImage: string;
  seo: {
    title: string;
    description: string;
    seoText: Array<{ title: string; text: string }>;
  };
  gamesCount: number;
}

export function listCategories(locale: string): Promise<GenreRecord[]> {
  return adminJson<GenreRecord[]>(`/admin/categories?locale=${encodeURIComponent(locale)}`);
}

export function getCategory(locale: string, slug: string): Promise<GenreRecord> {
  return adminJson<GenreRecord>(
    `/admin/categories/${encodeURIComponent(slug)}?locale=${encodeURIComponent(locale)}`,
  );
}

export function updateCategory(
  locale: string,
  slug: string,
  body: Partial<Omit<GenreRecord, 'slug'>>,
): Promise<GenreRecord> {
  return adminJson<GenreRecord>(
    `/admin/categories/${encodeURIComponent(slug)}?locale=${encodeURIComponent(locale)}`,
    {
      method: 'PUT',
      body: JSON.stringify(body),
    },
  );
}

export function createCategory(
  locale: string,
  body: Omit<GenreRecord, 'gamesCount'> & { gamesCount?: number },
): Promise<GenreRecord> {
  return adminJson<GenreRecord>(
    `/admin/categories?locale=${encodeURIComponent(locale)}`,
    {
      method: 'POST',
      body: JSON.stringify(body),
    },
  );
}

export function deleteCategory(locale: string, slug: string): Promise<void> {
  return adminJson<void>(
    `/admin/categories/${encodeURIComponent(slug)}?locale=${encodeURIComponent(locale)}`,
    { method: 'DELETE' },
  );
}
