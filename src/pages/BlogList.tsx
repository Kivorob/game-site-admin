import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  deleteBlogArticle,
  listBlogArticles,
  setBlogArticleStatus,
  type BlogArticleEntity,
  type BlogArticleStatus,
} from '../api/blog';
import { getTranslations } from '../api/translations';

export function BlogList() {
  const { code } = useParams<{ code?: string }>();
  const locale = code ?? 'en';
  const base = code ? `/locale/${code}` : '/locale/en';
  const [items, setItems] = useState<BlogArticleEntity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'all' | BlogArticleStatus>('all');
  const [searchPlaceholder, setSearchPlaceholder] = useState('Search articles');

  const load = () => {
    setLoading(true);
    setError(null);
    listBlogArticles(locale)
      .then(setItems)
      .catch((e) => setError(String(e.message ?? e)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, [locale]);

  useEffect(() => {
    getTranslations(locale)
      .then((payload) => {
        const blog =
          payload.blog && typeof payload.blog === 'object' && !Array.isArray(payload.blog)
            ? (payload.blog as Record<string, unknown>)
            : {};
        const searchSection =
          blog.searchString && typeof blog.searchString === 'object' && !Array.isArray(blog.searchString)
            ? (blog.searchString as Record<string, unknown>)
            : {};
        const raw = searchSection.placeholder;
        setSearchPlaceholder(typeof raw === 'string' && raw.trim() ? raw.trim() : 'Search articles');
      })
      .catch(() => setSearchPlaceholder('Search articles'));
  }, [locale]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (status !== 'all' && item.status !== status) return false;
      if (!q) return true;
      return item.slug.toLowerCase().includes(q) || item.title.toLowerCase().includes(q);
    });
  }, [items, search, status]);

  const updateStatus = async (slug: string, next: BlogArticleStatus) => {
    await setBlogArticleStatus(locale, slug, next);
    load();
  };

  const remove = async (slug: string) => {
    if (!window.confirm(`Удалить статью ${slug}?`)) return;
    await deleteBlogArticle(locale, slug);
    load();
  };

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Блог</h1>
        <Link to={`${base}/blog/new`} className="btn btn-primary">Новая статья</Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div className="form-grid form-grid-cols-3">
          <div className="form-group">
            <label className="form-label">Поиск</label>
            <input className="form-input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder={searchPlaceholder} />
          </div>
          <div className="form-group">
            <label className="form-label">Статус</label>
            <select className="form-select" value={status} onChange={(e) => setStatus(e.target.value as 'all' | BlogArticleStatus)}>
              <option value="all">Все</option>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </div>
      </div>
      {loading && <p className="loading">Загрузка…</p>}
      {!loading && !error && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Slug</th>
                <th>Title</th>
                <th>Chip</th>
                <th>Rating</th>
                <th>Published</th>
                <th>Статус</th>
                <th style={{ width: 280 }}></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.slug}>
                  <td><code>{item.slug}</code></td>
                  <td>{item.title}</td>
                  <td>{item.chip?.label ?? '-'}</td>
                  <td>{typeof item.rating === 'number' ? item.rating.toFixed(1) : '-'}</td>
                  <td className="cell-muted">{item.publishedAt ? new Date(item.publishedAt).toLocaleDateString() : '-'}</td>
                  <td>{item.status}</td>
                  <td className="cell-actions" style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    <Link to={`${base}/blog/${encodeURIComponent(item.slug)}`} className="btn btn-secondary btn-sm">Изменить</Link>
                    {item.status !== 'published' && (
                      <button className="btn btn-secondary btn-sm" type="button" onClick={() => updateStatus(item.slug, 'published')}>
                        Publish
                      </button>
                    )}
                    {item.status !== 'draft' && (
                      <button className="btn btn-secondary btn-sm" type="button" onClick={() => updateStatus(item.slug, 'draft')}>
                        Draft
                      </button>
                    )}
                    {item.status !== 'archived' && (
                      <button className="btn btn-secondary btn-sm" type="button" onClick={() => updateStatus(item.slug, 'archived')}>
                        Archive
                      </button>
                    )}
                    <button className="btn btn-danger btn-sm" type="button" onClick={() => remove(item.slug)}>Удалить</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
