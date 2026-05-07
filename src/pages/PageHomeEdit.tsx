import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getPageHome, updatePageHome } from '../api/pages';
import { getAdminFilters } from '../api/filters';
import { ImageUploadField } from '../components/ImageUploadField';
import { FieldHint } from '../components/FieldHint';
import type { PageHome, NavLink } from '../api/pages';
import type { FilterOption } from '../api/filters';
import { notify } from '../components/NotificationViewport';

const defaultHero = () => ({ label: '', filter: 'best-pick' });
const defaultGenres = () => ({ title: '', subtitle: '', viewAllLink: '/catalog' });
const defaultGameSection = () => ({ title: '', subtitle: '', filter: '' });
const defaultNavLink = (): NavLink => ({ label: '', href: '' });
const defaultCta = () => ({ title: '', subtitle: '', buttonText: '', buttonLink: '', image: '' });
const defaultSeo = () => ({ title: '', description: '', canonical: '/' });

function ensureNav(arr: NavLink[] | undefined): NavLink[] {
  return Array.isArray(arr) && arr.length ? arr : [defaultNavLink()];
}

export function PageHomeEdit() {
  const { code } = useParams<{ code: string }>();
  const locale = code ?? 'en';
  const [page, setPage] = useState<PageHome | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [features, setFeatures] = useState<FilterOption[]>([]);

  useEffect(() => {
    setLoading(true);
    setError(null);
    getPageHome(locale)
      .then(setPage)
      .catch((e) => {
        setError(e.message);
        notify(e.message, 'error');
      })
      .finally(() => setLoading(false));
    getAdminFilters(locale)
      .then((r) => setFeatures(r.features ?? []))
      .catch(() => setFeatures([]));
  }, [locale]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!page) return;
    setSaving(true);
    setError(null);
    const toSave: PageHome = {
      ...page,
      hero: page.hero ? { label: page.hero.label, filter: page.hero.filter } : undefined,
      genres: page.genres ? { title: page.genres.title, subtitle: page.genres.subtitle, viewAllLink: page.genres.viewAllLink } : undefined,
      gameSections: (page.gameSections ?? []).map(({ title, subtitle, filter }) => ({ title, subtitle, filter })),
    };
    updatePageHome(locale, toSave)
      .then(() => {
        notify(`Главная ${locale} сохранена`, 'success');
        setSaving(false);
      })
      .catch((e) => {
        setError(e.message);
        notify(e.message, 'error');
        setSaving(false);
      });
  };

  if (loading) return <p className="loading">Загрузка…</p>;
  if (error && !page) return <div className="alert alert-error">{error}</div>;
  if (!page) return null;

  const hero = page.hero ?? defaultHero();
  const genres = page.genres ?? defaultGenres();
  const gameSections = Array.isArray(page.gameSections) && page.gameSections.length
    ? page.gameSections.map((s) => ({ title: s.title, subtitle: s.subtitle, filter: s.filter }))
    : [defaultGameSection()];
  const cta = page.catalogCta ?? defaultCta();
  const nav = page.navigation ?? {};
  const header = ensureNav(nav.header);
  const platformTabs = ensureNav(nav.platformTabs);
  const footer = ensureNav(nav.footer);
  const seo = page.seo ?? defaultSeo();

  const setHero = (h: typeof hero) => setPage({ ...page, hero: h });
  const setGenres = (g: typeof genres) => setPage({ ...page, genres: g });
  const setGameSections = (s: typeof gameSections) => setPage({ ...page, gameSections: s });
  const setCta = (c: typeof cta) => setPage({ ...page, catalogCta: c });
  const setNav = (key: 'header' | 'platformTabs' | 'footer', arr: NavLink[]) =>
    setPage({ ...page, navigation: { ...nav, [key]: arr } });
  const setSeo = (s: typeof seo) => setPage({ ...page, seo: s });

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Главная страница</h1>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card">
        <form onSubmit={handleSubmit}>
          <fieldset className="fieldset">
            <legend className="fieldset-legend">Hero</legend>
            <div className="form-grid form-grid-cols-2">
              <div className="form-group">
                <label className="form-label label-with-hint">
                  Подпись
                  <FieldHint text="Текст над блоком героя на главной (например, «Лучшая подборка дня»)." />
                </label>
                <input className="form-input" value={hero.label} onChange={(e) => setHero({ ...hero, label: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label label-with-hint">
                  Фильтр
                  <FieldHint text="Фича из списка: в эту секцию попадут игры с выбранным feature (синхронизировано с Фильтры → Фичи)." />
                </label>
                <select
                  className="form-input"
                  value={hero.filter}
                  onChange={(e) => setHero({ ...hero, filter: e.target.value })}
                >
                  <option value="">— Выберите фичу —</option>
                  {features.map((f) => (
                    <option key={f.slug} value={f.slug}>{f.name} ({f.slug})</option>
                  ))}
                  {hero.filter && !features.some((f) => f.slug === hero.filter) && (
                    <option value={hero.filter}>{hero.filter} (нет в списке)</option>
                  )}
                </select>
              </div>
            </div>
          </fieldset>

          <fieldset className="fieldset">
            <legend className="fieldset-legend">Блок жанров</legend>
            <div className="form-grid form-grid-cols-2">
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label label-with-hint">
                  Заголовок
                  <FieldHint text="Заголовок блока с категориями/жанрами на главной." />
                </label>
                <input className="form-input" value={genres.title} onChange={(e) => setGenres({ ...genres, title: e.target.value })} />
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label label-with-hint">
                  Подзаголовок
                  <FieldHint text="Краткое описание под заголовком блока жанров." />
                </label>
                <input className="form-input" value={genres.subtitle ?? ''} onChange={(e) => setGenres({ ...genres, subtitle: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label label-with-hint">
                  Ссылка «Смотреть все»
                  <FieldHint text="URL кнопки «Смотреть все» (обычно /catalog)." />
                </label>
                <input className="form-input" value={genres.viewAllLink} onChange={(e) => setGenres({ ...genres, viewAllLink: e.target.value })} />
              </div>
            </div>
          </fieldset>

          <fieldset className="fieldset">
            <legend className="fieldset-legend">Секции с играми</legend>
            {gameSections.map((sec, i) => (
              <div key={i} className="form-grid form-grid-cols-2" style={{ marginBottom: '1rem', padding: '0.75rem', background: 'var(--surface-hover)', borderRadius: 8 }}>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label label-with-hint">
                    Заголовок
                    <FieldHint text="Заголовок секции с играми (например «Топ игр 2025»)." />
                  </label>
                  <input className="form-input" value={sec.title} onChange={(e) => { const s = [...gameSections]; s[i] = { ...s[i], title: e.target.value }; setGameSections(s); }} />
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <label className="form-label label-with-hint">
                    Подзаголовок
                    <FieldHint text="Подзаголовок секции." />
                  </label>
                  <input className="form-input" value={sec.subtitle} onChange={(e) => { const s = [...gameSections]; s[i] = { ...s[i], subtitle: e.target.value }; setGameSections(s); }} />
                </div>
                <div className="form-group">
                  <label className="form-label label-with-hint">
                    Фильтр
                    <FieldHint text="Фича из списка: в секцию попадут игры с выбранным feature (синхронизировано с Фильтры → Фичи)." />
                  </label>
                  <select
                    className="form-input"
                    value={sec.filter}
                    onChange={(e) => { const s = [...gameSections]; s[i] = { ...s[i], filter: e.target.value }; setGameSections(s); }}
                  >
                    <option value="">— Выберите фичу —</option>
                    {features.map((f) => (
                      <option key={f.slug} value={f.slug}>{f.name} ({f.slug})</option>
                    ))}
                    {sec.filter && !features.some((f) => f.slug === sec.filter) && (
                      <option value={sec.filter}>{sec.filter} (нет в списке)</option>
                    )}
                  </select>
                </div>
                <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setGameSections(gameSections.filter((_, j) => j !== i))}>Удалить секцию</button>
                </div>
              </div>
            ))}
            <button type="button" className="btn btn-secondary" onClick={() => setGameSections([...gameSections, defaultGameSection()])}>Добавить секцию</button>
          </fieldset>

          <fieldset className="fieldset">
            <legend className="fieldset-legend">Блок CTA каталога</legend>
            <div className="form-grid form-grid-cols-2">
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label label-with-hint">
                  Заголовок
                  <FieldHint text="Заголовок блока призыва перейти в каталог." />
                </label>
                <input className="form-input" value={cta.title} onChange={(e) => setCta({ ...cta, title: e.target.value })} />
              </div>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label label-with-hint">
                  Подзаголовок
                  <FieldHint text="Подзаголовок блока CTA." />
                </label>
                <input className="form-input" value={cta.subtitle} onChange={(e) => setCta({ ...cta, subtitle: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label label-with-hint">
                  Текст кнопки
                  <FieldHint text="Текст на кнопке (например «В каталог»)." />
                </label>
                <input className="form-input" value={cta.buttonText} onChange={(e) => setCta({ ...cta, buttonText: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label label-with-hint">
                  Ссылка кнопки
                  <FieldHint text="URL перехода по кнопке (обычно /catalog)." />
                </label>
                <input className="form-input" value={cta.buttonLink} onChange={(e) => setCta({ ...cta, buttonLink: e.target.value })} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <ImageUploadField label="Изображение CTA" value={cta.image ?? ''} onChange={(url) => setCta({ ...cta, image: url })} gallery="pages/home" filenameHint="catalog-cta.jpg" labelHint="Картинка блока призыва в каталог. Загружается в галерею pages/home." />
              </div>
            </div>
          </fieldset>

          <fieldset className="fieldset">
            <legend className="fieldset-legend">Навигация — шапка</legend>
            <p className="form-hint" style={{ marginBottom: '0.75rem' }}>Ссылки в шапке сайта. Для каждой укажите текст, адрес и при необходимости иконку (catalog, browser, online, download).</p>
            {header.map((link, i) => (
              <div key={i} className="form-grid form-grid-cols-3" style={{ marginBottom: '1rem', padding: '0.75rem', background: 'var(--surface-hover)', borderRadius: 8 }}>
                <div className="form-group">
                  <label className="form-label">Подпись</label>
                  <input className="form-input" value={link.label} onChange={(e) => { const a = [...header]; a[i] = { ...a[i], label: e.target.value }; setNav('header', a); }} placeholder="Например: Кatalóg hier" />
                </div>
                <div className="form-group">
                  <label className="form-label">Ссылка (href)</label>
                  <input className="form-input" value={link.href} onChange={(e) => { const a = [...header]; a[i] = { ...a[i], href: e.target.value }; setNav('header', a); }} placeholder="/catalog или /catalog?platforms=browser" />
                </div>
                <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end', gap: '0.5rem' }}>
                  <div style={{ flex: 1 }}>
                    <label className="form-label">Иконка (необяз.)</label>
                    <input className="form-input" value={link.icon ?? ''} onChange={(e) => { const a = [...header]; a[i] = { ...a[i], icon: e.target.value || undefined }; setNav('header', a); }} placeholder="catalog, browser, online, download" />
                  </div>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setNav('header', header.filter((_, j) => j !== i))}>Удалить</button>
                </div>
              </div>
            ))}
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setNav('header', [...header, defaultNavLink()])}>Добавить ссылку</button>
          </fieldset>
          <fieldset className="fieldset">
            <legend className="fieldset-legend">Навигация — вкладки платформ</legend>
            <p className="form-hint" style={{ marginBottom: '0.75rem' }}>Вкладки платформ на главной. Подпись, ссылка и иконка для каждой.</p>
            {platformTabs.map((link, i) => (
              <div key={i} className="form-grid form-grid-cols-3" style={{ marginBottom: '1rem', padding: '0.75rem', background: 'var(--surface-hover)', borderRadius: 8 }}>
                <div className="form-group">
                  <label className="form-label">Подпись</label>
                  <input className="form-input" value={link.label} onChange={(e) => { const a = [...platformTabs]; a[i] = { ...a[i], label: e.target.value }; setNav('platformTabs', a); }} placeholder="Например: Prehliadačové hry" />
                </div>
                <div className="form-group">
                  <label className="form-label">Ссылка (href)</label>
                  <input className="form-input" value={link.href} onChange={(e) => { const a = [...platformTabs]; a[i] = { ...a[i], href: e.target.value }; setNav('platformTabs', a); }} placeholder="/catalog?platforms=browser" />
                </div>
                <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end', gap: '0.5rem' }}>
                  <div style={{ flex: 1 }}>
                    <label className="form-label">Иконка (необяз.)</label>
                    <input className="form-input" value={link.icon ?? ''} onChange={(e) => { const a = [...platformTabs]; a[i] = { ...a[i], icon: e.target.value || undefined }; setNav('platformTabs', a); }} placeholder="browser, online, download" />
                  </div>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setNav('platformTabs', platformTabs.filter((_, j) => j !== i))}>Удалить</button>
                </div>
              </div>
            ))}
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setNav('platformTabs', [...platformTabs, defaultNavLink()])}>Добавить вкладку</button>
          </fieldset>
          <fieldset className="fieldset">
            <legend className="fieldset-legend">Навигация — подвал</legend>
            <p className="form-hint" style={{ marginBottom: '0.75rem' }}>Ссылки в подвале сайта. Подпись и ссылка для каждого пункта.</p>
            {footer.map((link, i) => (
              <div key={i} className="form-grid form-grid-cols-2" style={{ marginBottom: '1rem', padding: '0.75rem', background: 'var(--surface-hover)', borderRadius: 8 }}>
                <div className="form-group">
                  <label className="form-label">Подпись</label>
                  <input className="form-input" value={link.label} onChange={(e) => { const a = [...footer]; a[i] = { ...a[i], label: e.target.value }; setNav('footer', a); }} placeholder="Текст ссылки" />
                </div>
                <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end', gap: '0.5rem' }}>
                  <div style={{ flex: 1 }}>
                    <label className="form-label">Ссылка (href)</label>
                    <input className="form-input" value={link.href} onChange={(e) => { const a = [...footer]; a[i] = { ...a[i], href: e.target.value }; setNav('footer', a); }} placeholder="/catalog или с параметрами" />
                  </div>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => setNav('footer', footer.filter((_, j) => j !== i))}>Удалить</button>
                </div>
              </div>
            ))}
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setNav('footer', [...footer, defaultNavLink()])}>Добавить ссылку</button>
          </fieldset>

          <fieldset className="fieldset">
            <legend className="fieldset-legend">SEO</legend>
            <div className="form-group">
              <label className="form-label label-with-hint">
                Title
                <FieldHint text="Заголовок страницы для поисковиков и вкладки браузера." />
              </label>
              <input className="form-input" value={seo.title} onChange={(e) => setSeo({ ...seo, title: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label label-with-hint">
                Description
                <FieldHint text="Мета-описание главной страницы для поисковой выдачи." />
              </label>
              <textarea className="form-textarea" rows={2} value={seo.description} onChange={(e) => setSeo({ ...seo, description: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label label-with-hint">
                Canonical
                <FieldHint text="Канонический URL главной (обычно /)." />
              </label>
              <input className="form-input" value={seo.canonical} onChange={(e) => setSeo({ ...seo, canonical: e.target.value })} />
            </div>
          </fieldset>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Сохранение…' : 'Сохранить'}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
