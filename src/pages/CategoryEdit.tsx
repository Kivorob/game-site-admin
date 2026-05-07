import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getCategory, updateCategory } from '../api/categories';
import { ImageUploadField } from '../components/ImageUploadField';
import { FieldHint } from '../components/FieldHint';
import type { GenreRecord } from '../api/categories';
import { notify } from '../components/NotificationViewport';

export function CategoryEdit() {
  const { code, slug = '' } = useParams<{ code: string; slug: string }>();
  const locale = code ?? 'en';
  const navigate = useNavigate();
  const [cat, setCat] = useState<GenreRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    getCategory(locale, decodeURIComponent(slug))
      .then(setCat)
      .catch((e) => {
        setError(e.message);
        notify(e.message, 'error');
      })
      .finally(() => setLoading(false));
  }, [locale, slug]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cat) return;
    setSaving(true);
    setError(null);
    updateCategory(locale, cat.slug, {
      name: cat.name,
      description: cat.description,
      bannerImage: cat.bannerImage,
      seo: cat.seo,
    })
      .then(() => {
        notify('Категория сохранена', 'success');
        navigate(`/locale/${locale}/categories`);
      })
      .catch((e) => {
        setError(e.message);
        notify(e.message, 'error');
        setSaving(false);
      });
  };

  if (loading) return <p className="loading">Загрузка…</p>;
  if (error && !cat) return <div className="alert alert-error">{error}</div>;
  if (!cat) return null;

  const setT = (patch: Partial<Pick<GenreRecord, 'name' | 'description' | 'bannerImage' | 'seo'>>) =>
    setCat((prev) => (prev ? { ...prev, ...patch } : null));

  return (
    <>
      <div className="page-header">
        <Link to={`/locale/${locale}/filters?type=genres`} className="breadcrumb">← Фильтры</Link>
        <h1 className="page-title">{cat.slug} — {locale}</h1>
      </div>
      <div className="card">
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label label-with-hint">
              Slug
              <FieldHint text="Уникальный идентификатор категории в URL. Задаётся при создании, изменить нельзя." />
            </label>
            <input className="form-input" value={cat.slug} readOnly />
          </div>
          <div className="form-group">
            <span className="cell-muted">Игр в категории: {cat.gamesCount}</span>
          </div>
          <ImageUploadField
            label="Баннер"
            labelHint="Баннер на странице категории (жанра)."
            value={cat.bannerImage}
            onChange={(url) => setT({ bannerImage: url })}
            gallery="categories/banners"
            subpath={cat.slug}
          />
          <fieldset className="fieldset" style={{ marginTop: '1rem' }}>
            <legend className="fieldset-legend">Перевод для локали {locale}</legend>
            <div className="form-group">
              <label className="form-label label-with-hint">
                Название
                <FieldHint text="Название категории в этой локали (в меню, фильтрах, на карточках)." />
              </label>
              <input
                className="form-input"
                value={cat.name}
                onChange={(e) => setT({ name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label label-with-hint">
                Описание
                <FieldHint text="Описание категории на странице жанра." />
              </label>
              <textarea
                className="form-textarea"
                value={cat.description}
                onChange={(e) => setT({ description: e.target.value })}
                rows={3}
              />
            </div>
            <div className="form-group">
              <label className="form-label label-with-hint">
                SEO Title
                <FieldHint text="Заголовок страницы для поисковиков (тег title)." />
              </label>
              <input
                className="form-input"
                value={cat.seo?.title ?? ''}
                onChange={(e) => setT({ seo: { ...cat.seo, title: e.target.value } })}
              />
            </div>
            <div className="form-group">
              <label className="form-label label-with-hint">
                SEO Description
                <FieldHint text="Описание страницы для поисковиков (meta description)." />
              </label>
              <input
                className="form-input"
                value={cat.seo?.description ?? ''}
                onChange={(e) => setT({ seo: { ...cat.seo, description: e.target.value } })}
              />
            </div>
            <div className="form-group">
              <label className="form-label label-with-hint">
                SEO Text (блоки)
                <FieldHint text="Дополнительные текстовые блоки на странице категории (заголовок + текст)." />
              </label>
              {(cat.seo?.seoText?.length ?? 0) > 0 &&
                cat.seo!.seoText!.map((block, i) => (
                  <div key={i} style={{ marginBottom: '0.5rem' }}>
                    <input
                      className="form-input"
                      placeholder="Заголовок"
                      value={block.title}
                      onChange={(e) => {
                        const b = [...(cat.seo?.seoText || [])];
                        b[i] = { ...b[i], title: e.target.value };
                        setT({ seo: { ...cat.seo, seoText: b } });
                      }}
                    />
                    <textarea
                      className="form-textarea"
                      placeholder="Текст"
                      value={block.text}
                      onChange={(e) => {
                        const b = [...(cat.seo?.seoText || [])];
                        b[i] = { ...b[i], text: e.target.value };
                        setT({ seo: { ...cat.seo, seoText: b } });
                      }}
                      rows={2}
                    />
                  </div>
                ))}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() =>
                  setT({
                    seo: {
                      ...cat.seo,
                      seoText: [...(cat.seo?.seoText || []), { title: '', text: '' }],
                    },
                  })
                }
              >
                Добавить блок
              </button>
            </div>
          </fieldset>

          <div className="form-actions" style={{ marginTop: '1rem' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Сохранение…' : 'Сохранить'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate(`/locale/${locale}/filters?type=genres`)}
            >
              Отмена
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
