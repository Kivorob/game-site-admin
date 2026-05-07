import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { listCategories } from '../api/categories';
import type { GenreRecord } from '../api/categories';
import { notify } from '../components/NotificationViewport';

export function CategoriesList() {
  const { code } = useParams<{ code: string }>();
  const locale = code ?? 'en';
  const [categories, setCategories] = useState<GenreRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    listCategories(locale)
      .then(setCategories)
      .catch((e) => {
        setError(e.message);
        notify(e.message, 'error');
      })
      .finally(() => setLoading(false));
  }, [locale]);

  return (
    <>
      <div className="page-header">
        <Link to={`/locale/${locale}/home`} className="breadcrumb">← Главная</Link>
        <h1 className="page-title">Категории (жанры) — {locale}</h1>
        <Link to={`/locale/${locale}/categories/new`} className="btn btn-primary">
          Создать категорию
        </Link>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {loading && <p className="loading">Загрузка…</p>}
      {!loading && !error && (
        <div className="card">
          <p className="form-hint">Категории для этой локали. Редактирование только полей текущей локали.</p>
          {categories.length === 0 ? (
            <p className="cell-muted">Нет категорий для этой локали. Создайте первую.</p>
          ) : (
            <ul className="list-plain" style={{ listStyle: 'none', padding: 0 }}>
              {categories.map((c) => (
                <li
                  key={c.slug}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0.75rem',
                    borderBottom: '1px solid var(--border)',
                    gap: '1rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <span>
                    <code>{c.slug}</code> — {c.name || '—'} <span className="cell-muted">({c.gamesCount} игр)</span>
                  </span>
                  <Link
                    to={`/locale/${locale}/categories/${encodeURIComponent(c.slug)}`}
                    className="btn btn-secondary btn-sm"
                  >
                    Изменить
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </>
  );
}
