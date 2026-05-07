import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { BlogArticleForm } from '../components/BlogArticleForm';
import { getBlogArticle, updateBlogArticle, type BlogArticleEntity } from '../api/blog';

export function BlogEdit() {
  const { code, slug } = useParams<{ code?: string; slug?: string }>();
  const locale = code ?? 'en';
  const base = code ? `/locale/${code}` : '/locale/en';
  const navigate = useNavigate();
  const [item, setItem] = useState<BlogArticleEntity | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    getBlogArticle(locale, slug)
      .then(setItem)
      .catch((e) => setError(String(e.message ?? e)))
      .finally(() => setLoading(false));
  }, [locale, slug]);

  if (!slug) return null;

  return (
    <>
      <div className="page-header">
        <div>
          <Link to={`${base}/blog`} className="breadcrumb">← Блог</Link>
          <h1 className="page-title">Редактирование статьи</h1>
        </div>
      </div>
      {loading && <p className="loading">Загрузка…</p>}
      {error && <div className="alert alert-error">{error}</div>}
      {!loading && item && (
        <BlogArticleForm
          initial={item}
          submitLabel="Сохранить"
          onSubmit={async (payload) => {
            const updated = await updateBlogArticle(locale, slug, payload);
            if (updated.slug !== slug) {
              navigate(`${base}/blog/${encodeURIComponent(updated.slug)}`, { replace: true });
            } else {
              setItem(updated);
            }
          }}
        />
      )}
    </>
  );
}
