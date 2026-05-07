import { adminJson } from './client';

export type BlogArticleStatus = 'draft' | 'published' | 'archived';

export interface BlogChipRef {
  slug: string;
  label: string;
}

export interface BlogArticleEntity {
  id: string;
  slug: string;
  status: BlogArticleStatus;
  isPrimary?: boolean;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
  title: string;
  description: string;
  bannerImage: string;
  readMinutes?: number;
  rating?: number;
  reactionsCount?: number;
  chip?: BlogChipRef;
  articleHeader?: Record<string, unknown>;
  articleBody?: { blocks?: Array<Record<string, unknown>> };
  articleFooter?: Record<string, unknown>;
  seo?: { title?: string; description?: string; canonical?: string };
}

export function listBlogArticles(locale: string): Promise<BlogArticleEntity[]> {
  return adminJson<BlogArticleEntity[]>(`/admin/blog/articles/${locale}`);
}

export function getBlogArticle(locale: string, slug: string): Promise<BlogArticleEntity> {
  return adminJson<BlogArticleEntity>(`/admin/blog/articles/${locale}/${encodeURIComponent(slug)}`);
}

export function createBlogArticle(
  locale: string,
  body: Partial<BlogArticleEntity>,
): Promise<BlogArticleEntity> {
  return adminJson<BlogArticleEntity>(`/admin/blog/articles/${locale}`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function updateBlogArticle(
  locale: string,
  slug: string,
  body: Partial<BlogArticleEntity>,
): Promise<BlogArticleEntity> {
  return adminJson<BlogArticleEntity>(`/admin/blog/articles/${locale}/${encodeURIComponent(slug)}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export function deleteBlogArticle(locale: string, slug: string): Promise<void> {
  return adminJson<void>(`/admin/blog/articles/${locale}/${encodeURIComponent(slug)}`, {
    method: 'DELETE',
  });
}

export function setBlogArticleStatus(
  locale: string,
  slug: string,
  status: BlogArticleStatus,
): Promise<BlogArticleEntity> {
  return adminJson<BlogArticleEntity>(`/admin/blog/articles/${locale}/${encodeURIComponent(slug)}/status`, {
    method: 'POST',
    body: JSON.stringify({ status }),
  });
}
