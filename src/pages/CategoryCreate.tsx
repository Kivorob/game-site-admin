import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { listCategories, createCategory } from '../api/categories';
import { ImageUploadField } from '../components/ImageUploadField';
import { FieldHint } from '../components/FieldHint';
import type { GenreRecord } from '../api/categories';
import { notify } from '../components/NotificationViewport';

export function CategoryCreate() {
  const { code } = useParams<{ code: string }>();
  const locale = code ?? 'en';
  const navigate = useNavigate();
  const [categories, setCategories] = useState<GenreRecord[]>([]);
  const [slug, setSlug] = useState('');
  const [bannerImage, setBannerImage] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [seoText, setSeoText] = useState<Array<{ title: string; text: string }>>([{ title: '', text: '' }]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listCategories(locale).then(setCategories).catch(() => []);
  }, [locale]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const s = slug.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    if (!s || !name.trim()) {
      setError('Укажите slug и название');
      notify('Укажите slug и название', 'error');
      return;
    }
    if (categories.some((c) => c.slug === s)) {
      setError('Категория с таким slug уже есть в этой локали');
      notify('Категория с таким slug уже есть в этой локали', 'error');
      return;
    }
    setSaving(true);
    setError(null);
    const body: Omit<GenreRecord, 'gamesCount'> = {
      id: `cat-${Date.now()}`,
      slug: s,
      name: name.trim(),
      description: description.trim(),
      bannerImage: bannerImage.trim() || '',
      seo: {
        title: seoTitle.trim() || name.trim(),
        description: seoDescription.trim() || description.trim(),
        seoText: seoText.filter((b) => b.title || b.text),
      },
    };
    createCategory(locale, body)
      .then(() => {
        notify('Категория создана', 'success');
        navigate(`/locale/${locale}/filters?type=genres`);
      })
      .catch((e) => {
        setError(e.message);
        notify(e.message, 'error');
        setSaving(false);
      });
  };

  return (
    <>
      <div className="page-header">
        <Link to={`/locale/${locale}/filters?type=genres`} className="breadcrumb">← Фильтры</Link>
        <h1 className="page-title">Новая категория — {locale}</h1>
      </div>
      <div className="card">
        <p className="form-hint">Создаётся категория (жанр) только для текущей локали. Для других локалей создайте отдельно или добавьте запись вручную в данные.</p>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label label-with-hint">
              Slug (URL)
              <FieldHint text="Уникальный идентификатор категории (латиница, дефисы). После создания изменить нельзя." />
            </label>
            <input
              className="form-input"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="action"
            />
          </div>
          <ImageUploadField
            label="Баннер"
            labelHint="Баннер на странице категории (жанра)."
            value={bannerImage}
            onChange={setBannerImage}
            gallery="categories/banners"
            subpath={slug.trim() || 'new'}
          />
          <fieldset className="fieldset" style={{ marginTop: '1rem' }}>
            <legend className="fieldset-legend">Перевод для локали {locale}</legend>
            <div className="form-group">
              <label className="form-label label-with-hint">
                Название
                <FieldHint text="Название категории в этой локали (в меню, фильтрах, на карточках)." />
              </label>
              <input className="form-input" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label label-with-hint">
                Описание
                <FieldHint text="Описание категории на странице жанра." />
              </label>
              <textarea
                className="form-textarea"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
              />
            </div>
            <div className="form-group">
              <label className="form-label label-with-hint">
                SEO Title
                <FieldHint text="Заголовок страницы для поисковиков (тег title)." />
              </label>
              <input className="form-input" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label label-with-hint">
                SEO Description
                <FieldHint text="Описание страницы для поисковиков (meta description)." />
              </label>
              <input className="form-input" value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label label-with-hint">
                SEO Text (блоки)
                <FieldHint text="Дополнительные текстовые блоки на странице категории (заголовок + текст)." />
              </label>
              {seoText.map((block, i) => (
                <div key={i} style={{ marginBottom: '0.5rem' }}>
                  <input
                    className="form-input"
                    placeholder="Заголовок"
                    value={block.title}
                    onChange={(e) => {
                      const b = [...seoText];
                      b[i] = { ...b[i], title: e.target.value };
                      setSeoText(b);
                    }}
                  />
                  <textarea
                    className="form-textarea"
                    placeholder="Текст"
                    value={block.text}
                    onChange={(e) => {
                      const b = [...seoText];
                      b[i] = { ...b[i], text: e.target.value };
                      setSeoText(b);
                    }}
                    rows={2}
                  />
                </div>
              ))}
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSeoText([...seoText, { title: '', text: '' }])}
              >
                Добавить блок
              </button>
            </div>
          </fieldset>
          <div className="form-actions" style={{ marginTop: '1rem' }}>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Создание…' : 'Создать категорию'}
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
