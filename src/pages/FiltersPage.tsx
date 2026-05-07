import { useEffect, useState } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { listCategories } from '../api/categories';
import {
  listFilterOptions,
  createFilterOption,
  updateFilterOption,
  deleteFilterOption,
  listCtaIcons,
  createCtaIcon,
  updateCtaIcon,
  deleteCtaIcon,
  listKeyFeatureTemplates,
  createKeyFeatureTemplate,
  updateKeyFeatureTemplate,
  deleteKeyFeatureTemplate,
  type FilterOption,
  type TagOption,
  type PromoIconOption,
  type FilterOptionType,
  type CtaIconOption,
  type KeyFeatureTemplate,
} from '../api/filters';
import type { GenreRecord } from '../api/categories';
import { ImageUploadField } from '../components/ImageUploadField';
import { notify } from '../components/NotificationViewport';

type ExtendedType = 'genres' | FilterOptionType | 'cta-icons' | 'key-feature-templates';

const FILTER_TYPES: { id: ExtendedType; label: string }[] = [
  { id: 'genres', label: 'Жанры (категории)' },
  { id: 'platforms', label: 'Платформы' },
  { id: 'features', label: 'Фичи' },
  { id: 'settings', label: 'Сеттинги' },
  { id: 'tags', label: 'Теги' },
  { id: 'promo-icons', label: 'Промо-иконки' },
  { id: 'cta-icons', label: 'CTA-иконки' },
  { id: 'key-feature-templates', label: 'Шаблоны key features' },
];

export function FiltersPage() {
  const { code } = useParams<{ code: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const locale = code ?? 'en';
  const typeParam = searchParams.get('type') || 'genres';
  const type = FILTER_TYPES.some((t) => t.id === typeParam) ? typeParam : 'genres';

  const [genres, setGenres] = useState<GenreRecord[]>([]);
  const [filterOptions, setFilterOptions] = useState<FilterOption[] | TagOption[] | PromoIconOption[] | CtaIconOption[] | KeyFeatureTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<'add' | { edit: FilterOption | TagOption | PromoIconOption | CtaIconOption | KeyFeatureTemplate } | null>(null);
  const [formSlug, setFormSlug] = useState('');
  const [formName, setFormName] = useState('');
  const [formDefaultName, setFormDefaultName] = useState('');
  const [formColor, setFormColor] = useState('#000000');
  const [formUrl, setFormUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const isGenres = type === 'genres';
  const isTags = type === 'tags';
  const isPromoIcons = type === 'promo-icons';
  const isCtaIcons = type === 'cta-icons';
  const isKeyFeatureTemplates = type === 'key-feature-templates';
  const filterType = type as FilterOptionType;

  const loadGenres = () => {
    listCategories(locale).then(setGenres).catch(() => setGenres([]));
  };
  const loadFilterOptions = () => {
    if (type === 'platforms' || type === 'features' || type === 'settings' || type === 'tags' || type === 'promo-icons') {
      listFilterOptions(type, locale).then(setFilterOptions).catch(() => setFilterOptions([]));
    } else if (type === 'cta-icons') {
      listCtaIcons(locale).then(setFilterOptions).catch(() => setFilterOptions([]));
    } else if (type === 'key-feature-templates') {
      listKeyFeatureTemplates(locale).then(setFilterOptions).catch(() => setFilterOptions([]));
    }
  };

  useEffect(() => {
    setLoading(true);
    setError(null);
    if (isGenres) {
      loadGenres();
      setLoading(false);
    } else if (type === 'platforms' || type === 'features' || type === 'settings' || type === 'tags' || type === 'promo-icons') {
      listFilterOptions(type as FilterOptionType, locale)
        .then(setFilterOptions)
        .catch(() => setFilterOptions([]))
        .finally(() => setLoading(false));
    } else if (type === 'cta-icons') {
      listCtaIcons(locale).then(setFilterOptions).catch(() => setFilterOptions([])).finally(() => setLoading(false));
    } else {
      listKeyFeatureTemplates(locale).then(setFilterOptions).catch(() => setFilterOptions([])).finally(() => setLoading(false));
    }
  }, [locale, type]);

  const setType = (t: string) => {
    setSearchParams({ type: t });
    setModal(null);
  };

  const handleAdd = () => {
    setFormSlug('');
    setFormName('');
    setFormDefaultName('');
    setFormColor('#000000');
    setFormUrl('');
    setModal('add');
  };
  const handleEdit = (opt: FilterOption | TagOption | PromoIconOption | CtaIconOption | KeyFeatureTemplate) => {
    setFormSlug(opt.slug);
    setFormName('name' in opt ? opt.name : '');
    setFormDefaultName('defaultName' in opt ? opt.defaultName : '');
    setFormColor('color' in opt ? opt.color : '#000000');
    setFormUrl('url' in opt ? opt.url : '');
    setModal({ edit: opt });
  };
  const handleSaveAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const slug = formSlug.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    if (!slug) {
      setError('Укажите slug');
      notify('Укажите slug', 'error');
      return;
    }
    setSaving(true);
    setError(null);
    if (isCtaIcons) {
      createCtaIcon(locale, { slug, url: formUrl.trim() })
        .then(() => {
          setModal(null);
          loadFilterOptions();
          setSaving(false);
          notify('Запись создана', 'success');
        })
        .catch((e) => {
          setError(e.message);
          notify(e.message, 'error');
          setSaving(false);
        });
      return;
    }
    if (isKeyFeatureTemplates) {
      createKeyFeatureTemplate(locale, { slug, defaultName: formDefaultName.trim() || slug, url: formUrl.trim() })
        .then(() => {
          setModal(null);
          loadFilterOptions();
          setSaving(false);
          notify('Запись создана', 'success');
        })
        .catch((e) => {
          setError(e.message);
          notify(e.message, 'error');
          setSaving(false);
        });
      return;
    }
    const body: { slug: string; name: string; color?: string; url?: string } = { slug, name: formName.trim() || slug };
    if (isTags) body.color = formColor.trim() || '#000000';
    if (isPromoIcons) body.url = formUrl.trim();
    createFilterOption(filterType, locale, body)
      .then(() => {
        setModal(null);
        loadFilterOptions();
        setSaving(false);
        notify('Запись создана', 'success');
      })
      .catch((e) => {
        setError(e.message);
        notify(e.message, 'error');
        setSaving(false);
      });
  };
  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modal || modal === 'add' || !('edit' in modal)) return;
    setSaving(true);
    setError(null);
    if (isCtaIcons) {
      updateCtaIcon(locale, modal.edit.slug, { url: formUrl.trim() })
        .then(() => {
          setModal(null);
          loadFilterOptions();
          setSaving(false);
          notify('Запись обновлена', 'success');
        })
        .catch((e) => {
          setError(e.message);
          notify(e.message, 'error');
          setSaving(false);
        });
      return;
    }
    if (isKeyFeatureTemplates) {
      updateKeyFeatureTemplate(locale, modal.edit.slug, { defaultName: formDefaultName.trim(), url: formUrl.trim() })
        .then(() => {
          setModal(null);
          loadFilterOptions();
          setSaving(false);
          notify('Запись обновлена', 'success');
        })
        .catch((e) => {
          setError(e.message);
          notify(e.message, 'error');
          setSaving(false);
        });
      return;
    }
    const body: { name?: string; color?: string; url?: string } = { name: formName.trim() };
    if (isTags) body.color = formColor.trim() || '#000000';
    if (isPromoIcons) body.url = formUrl.trim();
    updateFilterOption(filterType, locale, modal.edit.slug, body)
      .then(() => {
        setModal(null);
        loadFilterOptions();
        setSaving(false);
        notify('Запись обновлена', 'success');
      })
      .catch((e) => {
        setError(e.message);
        notify(e.message, 'error');
        setSaving(false);
      });
  };
  const handleDelete = (opt: FilterOption | TagOption | PromoIconOption | CtaIconOption | KeyFeatureTemplate) => {
    const displayName = 'defaultName' in opt ? opt.defaultName : 'name' in opt ? opt.name : opt.slug;
    if (!confirm(`Удалить «${displayName}» (${opt.slug})?`)) return;
    setError(null);
    const request = isCtaIcons
      ? deleteCtaIcon(locale, opt.slug)
      : isKeyFeatureTemplates
        ? deleteKeyFeatureTemplate(locale, opt.slug)
        : deleteFilterOption(filterType, locale, opt.slug);
    request
      .then(() => {
        notify('Запись удалена', 'success');
        loadFilterOptions();
      })
      .catch((e) => {
        setError(e.message);
        notify(e.message, 'error');
      });
  };

  const typeLabel = FILTER_TYPES.find((t) => t.id === type)?.label ?? type;

  return (
    <>
      <div className="page-header">
        <Link to={`/locale/${locale}/home`} className="breadcrumb">← Главная</Link>
        <h1 className="page-title">Фильтры — {locale}</h1>
      </div>
      <div className="card">
        <p className="form-hint" style={{ marginBottom: '1rem' }}>
          Выберите тип атрибута и редактируйте список. Жанры (категории) — полноценные записи с SEO; платформы, фичи и сеттинги — slug и название для фильтрации в карточке игры.
        </p>
        <p className="form-hint" style={{ marginBottom: '1rem', marginTop: '-0.5rem' }}>
          Данные привязаны к локали <strong>{locale}</strong>: название платформы/фичи/сеттинга — это подпись в каталоге для этой гео. Чтобы локализовать фильтры, откройте каждую локаль в меню и задайте названия (например: en — «Browser Games», sk — «Prehliadačové hry»).
        </p>
        <div className="form-group">
          <label className="form-label">Редактировать</label>
          <select
            className="form-select"
            value={type}
            onChange={(e) => setType(e.target.value)}
            style={{ maxWidth: '280px' }}
          >
            {FILTER_TYPES.map((t) => (
              <option key={t.id} value={t.id}>{t.label}</option>
            ))}
          </select>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {loading && <p className="loading">Загрузка…</p>}

        {!loading && isGenres && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span className="cell-muted">Категории (жанры) для этой локали.</span>
              <Link to={`/locale/${locale}/categories/new`} className="btn btn-primary">
                Создать категорию
              </Link>
            </div>
            {genres.length === 0 ? (
              <p className="cell-muted" style={{ marginTop: '1rem' }}>Нет категорий. Создайте первую.</p>
            ) : (
              <ul className="list-plain" style={{ listStyle: 'none', padding: 0, marginTop: '1rem' }}>
                {genres.map((c) => (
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
          </>
        )}

        {!loading && !isGenres && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span className="cell-muted">{typeLabel}: slug{isKeyFeatureTemplates ? ', defaultName' : !isCtaIcons ? ', название' : ''}{isTags ? ', цвет' : ''}{isPromoIcons || isCtaIcons || isKeyFeatureTemplates ? ', url' : ''}, количество игр.</span>
              <button type="button" className="btn btn-primary" onClick={handleAdd}>
                {type === 'platforms' ? 'Добавить платформу' : type === 'features' ? 'Добавить фичу' : type === 'settings' ? 'Добавить сеттинг' : type === 'tags' ? 'Добавить тег' : type === 'promo-icons' ? 'Добавить промо-иконку' : type === 'cta-icons' ? 'Добавить CTA-иконку' : 'Добавить шаблон key feature'}
              </button>
            </div>
            {filterOptions.length === 0 ? (
              <p className="cell-muted" style={{ marginTop: '1rem' }}>Нет записей. Добавьте первую.</p>
            ) : (
              <ul className="list-plain" style={{ listStyle: 'none', padding: 0, marginTop: '1rem' }}>
                {filterOptions.map((opt) => (
                  <li
                    key={opt.slug}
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
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      {isTags && 'color' in opt && (() => {
                        const color = String(opt.color ?? '#000000');
                        return (
                          <span
                            style={{
                              width: 20,
                              height: 20,
                              borderRadius: 4,
                              backgroundColor: color,
                              border: '1px solid var(--border)',
                            }}
                            title={color}
                          />
                        );
                      })()}
                      {(isPromoIcons || isCtaIcons || isKeyFeatureTemplates) && 'url' in opt && opt.url && (
                        <a href={opt.url} target="_blank" rel="noopener noreferrer" className="cell-muted" style={{ fontSize: '0.85rem' }}>url</a>
                      )}
                      <span>
                        <code>{opt.slug}</code> — {'defaultName' in opt ? opt.defaultName : 'name' in opt ? opt.name : '—'} <span className="cell-muted">({'count' in opt ? (opt.count ?? 0) : 0} игр)</span>
                      </span>
                    </span>
                    <span style={{ display: 'flex', gap: '0.5rem' }}>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleEdit(opt)}>
                        Изменить
                      </button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(opt)}>
                        Удалить
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      {modal && !isGenres && (
        <div className="card" style={{ position: 'fixed', inset: 0, zIndex: 100, margin: '1rem', maxHeight: 'calc(100vh - 2rem)', overflow: 'auto' }}>
          <h2 className="page-title" style={{ marginTop: 0 }}>
            {modal === 'add'
              ? `Новый ${type === 'platforms' ? 'платформа' : type === 'features' ? 'фича' : type === 'settings' ? 'сеттинг' : type === 'tags' ? 'тег' : type === 'promo-icons' ? 'промо-иконка' : type === 'cta-icons' ? 'CTA-иконка' : 'шаблон key feature'}`
              : 'Изменить'}
          </h2>
          <form onSubmit={modal === 'add' ? handleSaveAdd : handleSaveEdit}>
            <div className="form-group">
              <label className="form-label">Slug</label>
              <input
                className="form-input"
                value={formSlug}
                onChange={(e) => setFormSlug(e.target.value)}
                readOnly={modal !== 'add'}
                placeholder="desktop"
              />
            </div>
            {!isCtaIcons && !isKeyFeatureTemplates && (
            <div className="form-group">
              <label className="form-label">Название</label>
              <input
                className="form-input"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="Desktop"
              />
              <span className="form-hint" style={{ display: 'block', marginTop: '0.25rem' }}>
                Отображается в каталоге и в форме игры для локали <strong>{locale}</strong>.
              </span>
            </div>
            )}
            {isKeyFeatureTemplates && (
              <div className="form-group">
                <label className="form-label">Default name</label>
                <input
                  className="form-input"
                  value={formDefaultName}
                  onChange={(e) => setFormDefaultName(e.target.value)}
                  placeholder="Fast PvP"
                />
              </div>
            )}
            {isTags && (
              <div className="form-group">
                <label className="form-label">Цвет (hex)</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <input
                    type="color"
                    value={formColor}
                    onChange={(e) => setFormColor(e.target.value)}
                    style={{ width: 40, height: 32, padding: 0, border: '1px solid var(--border)', borderRadius: 4 }}
                  />
                  <input
                    className="form-input"
                    value={formColor}
                    onChange={(e) => setFormColor(e.target.value)}
                    placeholder="#000000"
                    style={{ width: 100 }}
                  />
                </div>
                <span className="form-hint" style={{ display: 'block', marginTop: '0.25rem' }}>
                  Цвет подписи на карточке игры (не участвует в фильтрации).
                </span>
              </div>
            )}
            {(isPromoIcons || isCtaIcons || isKeyFeatureTemplates) && (
              <ImageUploadField
                label="Иконка (URL или загрузка)"
                value={formUrl}
                onChange={setFormUrl}
                gallery="icons"
                subpath={formSlug ? `${type}-${formSlug}` : `${type}-icon`}
                labelHint="Загрузите картинку или вставьте ссылку. При загрузке файл сохраняется в /images/icons с тем же расширением, что у загруженного файла."
              />
            )}
            <div className="form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Сохранение…' : 'Сохранить'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>
                Отмена
              </button>
            </div>
          </form>
        </div>
      )}
      {modal && !isGenres && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 99, background: 'rgba(0,0,0,0.5)' }}
          onClick={() => setModal(null)}
          aria-hidden
        />
      )}
    </>
  );
}
