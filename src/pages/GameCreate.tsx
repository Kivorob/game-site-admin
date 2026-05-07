import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { createGame } from '../api/games';
import { listCategories } from '../api/categories';
import { getAdminFilters } from '../api/filters';
import { FieldHint } from '../components/FieldHint';
import type { GameEntity } from '../api/games';
import type { GenreRecord } from '../api/categories';
import { notify } from '../components/NotificationViewport';

const defaultGame = (slug: string, name: string, shortDescription: string): GameEntity => ({
  id: `game-${Date.now()}`,
  slug: slug.trim().toLowerCase().replace(/\s+/g, '-'),
  name,
  shortDescription,
  cardImage: '',
  bannerImage: '',
  genres: [],
  settings: [],
  platforms: [],
  features: [],
  tags: [],
  categories: [],
  ctaType: 'play',
  ctaText: 'Play',
  priority: 50,
  isActive: true,
  screenshots: [],
  videoUrl: null,
  gameOverviewTitle: `Play ${name} on PC (2026)`,
  trackingLink: undefined,
  relatedGameSlugs: [],
  gameOverview: [],
  facts: [],
  specialFeatures: [],
  seo: { title: name, description: shortDescription, canonical: `/game/${slug}` },
  promo: { isPromo: false, iconSlugs: [], rating: 0, votesAmount: 0 },
});

export function GameCreate() {
  const { code } = useParams<{ code: string }>();
  const locale = code ?? 'en';
  const navigate = useNavigate();
  const [slug, setSlug] = useState('');
  const [name, setName] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [platforms, setPlatforms] = useState<string[]>([]);
  const [features, setFeatures] = useState<string[]>([]);
  const [settings, setSettings] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [promoIsPromo, setPromoIsPromo] = useState(false);
  const [promoRating, setPromoRating] = useState(0);
  const [promoVotesAmount, setPromoVotesAmount] = useState(0);
  const [promoIconSlugs, setPromoIconSlugs] = useState<string[]>([]);
  const [categoriesList, setCategoriesList] = useState<GenreRecord[]>([]);
  const [filterOptions, setFilterOptions] = useState<{ platforms: { slug: string; name: string }[]; features: { slug: string; name: string }[]; settings: { slug: string; name: string }[]; tags: { slug: string; name: string; color?: string }[]; promoIcons: { slug: string; name: string; url?: string }[] }>({ platforms: [], features: [], settings: [], tags: [], promoIcons: [] });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listCategories(locale).then(setCategoriesList).catch(() => {});
    getAdminFilters(locale).then((r) => setFilterOptions({ platforms: r.platforms, features: r.features, settings: r.settings, tags: r.tags, promoIcons: r.promoIcons ?? [] })).catch(() => {});
  }, [locale]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const s = slug.trim().toLowerCase().replace(/\s+/g, '-');
    if (!s || !name.trim()) {
      setError('Укажите slug и название');
      notify('Укажите slug и название', 'error');
      return;
    }
    setSaving(true);
    setError(null);
    const body = defaultGame(s, name.trim(), shortDescription.trim());
    body.categories = categories;
    body.genres = categories;
    body.platforms = platforms;
    body.features = features;
    body.settings = settings;
    body.tags = tags;
    body.promo = { isPromo: promoIsPromo, iconSlugs: promoIconSlugs, rating: promoRating, votesAmount: promoVotesAmount };
    createGame(locale, body)
      .then(() => {
        notify('Игра создана', 'success');
        navigate(`/locale/${locale}/games/${encodeURIComponent(s)}`);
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
        <Link to={`/locale/${locale}/games`} className="breadcrumb">← Игры</Link>
      </div>
      <div className="card">
        <h1 className="page-title" style={{ marginBottom: '1rem' }}>New game</h1>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label label-with-hint">
                Slug (URL)
                <FieldHint text="Уникальный идентификатор в URL (латиница, дефисы). После создания изменить нельзя." />
              </label>
              <input
                className="form-input"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="my-game"
              />
            </div>
            <div className="form-group">
              <label className="form-label label-with-hint">
                Name
                <FieldHint text="Название игры, отображается на карточках и на странице игры." />
              </label>
              <input
                className="form-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label label-with-hint">
                Short description
                <FieldHint text="Краткое описание на карточке и в превью." />
              </label>
              <textarea
                className="form-textarea"
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                rows={3}
              />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label label-with-hint">
                Категории (жанры)
                <FieldHint text="Раздел каталога и опция фильтра «жанр» — одна сущность. Бэкенд при сохранении синхронизирует genres = categories и пересчитывает фильтры." />
              </label>
              <div style={{ marginBottom: '0.5rem' }}>
                <Link to={`/locale/${locale}/filters?type=genres`} className="btn btn-primary btn-sm">Новая категория</Link>
              </div>
              {categoriesList.length === 0 ? (
                <p className="cell-muted">Нет категорий для этой локали. Добавьте в разделе Фильтры или кнопкой выше.</p>
              ) : (
                <ul className="list-plain" style={{ listStyle: 'none', padding: 0, display: 'flex', flexWrap: 'wrap', gap: '0.5rem 1rem' }}>
                  {categoriesList.map((c) => {
                    const selected = new Set(categories);
                    const toggle = () => setCategories(selected.has(c.slug) ? categories.filter((s) => s !== c.slug) : [...categories, c.slug]);
                    return (
                      <li key={c.slug}>
                        <label className="form-check" style={{ marginBottom: 0 }}><input type="checkbox" checked={selected.has(c.slug)} onChange={toggle} />{c.name || c.slug}</label>
                        <Link to={`/locale/${locale}/categories/${encodeURIComponent(c.slug)}`} className="btn btn-secondary btn-sm" style={{ marginLeft: '0.5rem' }}>Настроить</Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label label-with-hint">Platforms <FieldHint text="Только из справочника локали." /></label>
              <div style={{ marginBottom: '0.5rem' }}>
                <Link to={`/locale/${locale}/filters?type=platforms`} className="btn btn-primary btn-sm">Новая платформа</Link>
              </div>
              {filterOptions.platforms.length === 0 ? <p className="cell-muted">Нет опций платформ для этой локали.</p> : (
                <ul className="list-plain" style={{ listStyle: 'none', padding: 0, display: 'flex', flexWrap: 'wrap', gap: '0.5rem 1rem' }}>
                  {filterOptions.platforms.map((o) => {
                    const sel = new Set(platforms);
                    return (
                      <li key={o.slug}>
                        <label className="form-check" style={{ marginBottom: 0 }}>
                          <input type="checkbox" checked={sel.has(o.slug)} onChange={() => setPlatforms(sel.has(o.slug) ? platforms.filter((s) => s !== o.slug) : [...platforms, o.slug])} />
                          {o.name || o.slug}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label label-with-hint">Features <FieldHint text="Метки для подборок. Только из справочника." /></label>
              <div style={{ marginBottom: '0.5rem' }}>
                <Link to={`/locale/${locale}/filters?type=features`} className="btn btn-primary btn-sm">Новая фича</Link>
              </div>
              {filterOptions.features.length === 0 ? <p className="cell-muted">Нет опций features для этой локали.</p> : (
                <ul className="list-plain" style={{ listStyle: 'none', padding: 0, display: 'flex', flexWrap: 'wrap', gap: '0.5rem 1rem' }}>
                  {filterOptions.features.map((o) => {
                    const sel = new Set(features);
                    return (
                      <li key={o.slug}>
                        <label className="form-check" style={{ marginBottom: 0 }}>
                          <input type="checkbox" checked={sel.has(o.slug)} onChange={() => setFeatures(sel.has(o.slug) ? features.filter((s) => s !== o.slug) : [...features, o.slug])} />
                          {o.name || o.slug}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label label-with-hint">Settings <FieldHint text="Сеттинги. Только из справочника." /></label>
              <div style={{ marginBottom: '0.5rem' }}>
                <Link to={`/locale/${locale}/filters?type=settings`} className="btn btn-primary btn-sm">Новый сеттинг</Link>
              </div>
              {filterOptions.settings.length === 0 ? <p className="cell-muted">Нет сеттингов для этой локали.</p> : (
                <ul className="list-plain" style={{ listStyle: 'none', padding: 0, display: 'flex', flexWrap: 'wrap', gap: '0.5rem 1rem' }}>
                  {filterOptions.settings.map((o) => {
                    const sel = new Set(settings);
                    return (
                      <li key={o.slug}>
                        <label className="form-check" style={{ marginBottom: 0 }}>
                          <input type="checkbox" checked={sel.has(o.slug)} onChange={() => setSettings(sel.has(o.slug) ? settings.filter((s) => s !== o.slug) : [...settings, o.slug])} />
                          {o.name || o.slug}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label label-with-hint">Теги <FieldHint text="Подписи на карточке (с цветом). Не участвуют в фильтрации. Только из справочника." /></label>
              <div style={{ marginBottom: '0.5rem' }}>
                <Link to={`/locale/${locale}/filters?type=tags`} className="btn btn-primary btn-sm">Новый тег</Link>
              </div>
              {filterOptions.tags.length === 0 ? <p className="cell-muted">Нет тегов для этой локали.</p> : (
                <ul className="list-plain" style={{ listStyle: 'none', padding: 0, display: 'flex', flexWrap: 'wrap', gap: '0.5rem 1rem' }}>
                  {filterOptions.tags.map((o) => {
                    const sel = new Set(tags);
                    return (
                      <li key={o.slug} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        {o.color && (
                          <span
                            style={{
                              width: 14,
                              height: 14,
                              borderRadius: 3,
                              backgroundColor: o.color,
                              border: '1px solid var(--border)',
                              flexShrink: 0,
                            }}
                            title={o.color}
                          />
                        )}
                        <label className="form-check" style={{ marginBottom: 0 }}>
                          <input type="checkbox" checked={sel.has(o.slug)} onChange={() => setTags(sel.has(o.slug) ? tags.filter((s) => s !== o.slug) : [...tags, o.slug])} />
                          {o.name || o.slug}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label label-with-hint">
                Промо
                <FieldHint text="Показывать игру в промо-каталоге; рейтинг 0–100, голоса, иконки из справочника промо-иконок." />
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <label className="form-check" style={{ marginBottom: 0 }}>
                  <input type="checkbox" checked={promoIsPromo} onChange={(e) => setPromoIsPromo(e.target.checked)} />
                  Показывать в промо-каталоге (isPromo)
                </label>
                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Рейтинг (0–100)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      className="form-input"
                      value={promoRating === 0 ? '' : promoRating}
                      onChange={(e) => {
                        const v = e.target.value;
                        setPromoRating(v === '' ? 0 : Math.max(0, Math.min(100, Number(v))));
                      }}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Голосов (votesAmount)</label>
                    <input
                      type="number"
                      min={0}
                      className="form-input"
                      value={promoVotesAmount === 0 ? '' : promoVotesAmount}
                      onChange={(e) => {
                        const v = e.target.value;
                        setPromoVotesAmount(v === '' ? 0 : Math.max(0, Number(v) || 0));
                      }}
                    />
                  </div>
                </div>
                <div>
                  <div style={{ marginBottom: '0.5rem' }}>
                    <Link to={`/locale/${locale}/filters?type=promo-icons`} className="btn btn-primary btn-sm">Новая промо-иконка</Link>
                  </div>
                  {filterOptions.promoIcons.length === 0 ? (
                    <p className="cell-muted">Нет промо-иконок для этой локали. Добавьте в разделе Фильтры → Промо-иконки.</p>
                  ) : (
                    <ul className="list-plain" style={{ listStyle: 'none', padding: 0, display: 'flex', flexWrap: 'wrap', gap: '0.5rem 1rem' }}>
                      {filterOptions.promoIcons.map((o) => {
                        const sel = new Set(promoIconSlugs);
                        return (
                          <li key={o.slug}>
                            <label className="form-check" style={{ marginBottom: 0 }}>
                              <input
                                type="checkbox"
                                checked={sel.has(o.slug)}
                                onChange={() => setPromoIconSlugs(sel.has(o.slug) ? promoIconSlugs.filter((s) => s !== o.slug) : [...promoIconSlugs, o.slug])}
                              />
                              {o.name || o.slug}
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Создание…' : 'Создать и редактировать'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => navigate(`/locale/${locale}/games`)}>
              Отмена
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
