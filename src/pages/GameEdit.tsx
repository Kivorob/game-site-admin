import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getGame, getLocalizationJob, startGameLocalization, updateGame, type LocalizationJob } from '../api/games';
import { uploadImage } from '../api/images';
import { listCategories } from '../api/categories';
import { getAdminFilters } from '../api/filters';
import { getLocales } from '../api/locales';
import { getTranslations } from '../api/translations';
import { ImageUploadField } from '../components/ImageUploadField';
import { FieldHint } from '../components/FieldHint';
import { GamePageBlocksEditor, type GamePageBlockDefaults } from '../components/GamePageBlocksEditor';
import type { GameEntity } from '../api/games';
import type { GenreRecord } from '../api/categories';
import { clearPending, notify, upsertPending } from '../components/NotificationViewport';

const FALLBACK_BLOCK_DEFAULTS: GamePageBlockDefaults = {
  sectionHeadingTemplate: 'WHAT IS {game.name}?',
  faqTitleTemplate: '{game.name} FAQ',
  systemRequirementsLabel: 'System Requirements',
  minimumLabel: 'MINIMUM',
  recommendedLabel: 'RECOMMENDED',
  keyFeaturesLabel: 'Key Features',
  prosConsLabel: 'PROS & CONS',
  prosLabel: 'PROS',
  consLabel: 'CONS',
};

function readString(source: Record<string, unknown>, key: string): string | undefined {
  const v = source[key];
  return typeof v === 'string' && v.trim() ? v.trim() : undefined;
}

function getBlockDefaultsFromTranslations(payload: Record<string, unknown>): Partial<GamePageBlockDefaults> {
  const gameSection =
    payload.game && typeof payload.game === 'object' && !Array.isArray(payload.game)
      ? (payload.game as Record<string, unknown>)
      : {};
  const blocksSection =
    gameSection.game_page_blocks &&
    typeof gameSection.game_page_blocks === 'object' &&
    !Array.isArray(gameSection.game_page_blocks)
      ? (gameSection.game_page_blocks as Record<string, unknown>)
      : {};

  return {
    sectionHeadingTemplate: readString(blocksSection, 'section_heading_template'),
    faqTitleTemplate: readString(blocksSection, 'faq_section_title_template'),
    systemRequirementsLabel: readString(blocksSection, 'system_requirements_label'),
    minimumLabel: readString(blocksSection, 'system_requirements_minimum_label'),
    recommendedLabel: readString(blocksSection, 'system_requirements_recommended_label'),
    keyFeaturesLabel: readString(blocksSection, 'key_features_grid_label'),
    prosConsLabel: readString(blocksSection, 'pros_cons_label'),
    prosLabel: readString(blocksSection, 'pros_cons_pros_label'),
    consLabel: readString(blocksSection, 'pros_cons_cons_label'),
  };
}

export function GameEdit() {
  const { code, slug = '' } = useParams<{ code: string; slug: string }>();
  const locale = code ?? 'en';
  const navigate = useNavigate();
  const [game, setGame] = useState<GameEntity | null>(null);
  const [categoriesList, setCategoriesList] = useState<GenreRecord[]>([]);
  const [filterOptions, setFilterOptions] = useState<{
    platforms: { slug: string; name: string }[];
    features: { slug: string; name: string }[];
    settings: { slug: string; name: string }[];
    tags: { slug: string; name: string; color?: string }[];
    promoIcons: { slug: string; name: string; url?: string }[];
    ctaIcons: { slug: string; url: string }[];
    keyFeatureTemplates: { slug: string; defaultName: string; url: string }[];
  }>({ platforms: [], features: [], settings: [], tags: [], promoIcons: [], ctaIcons: [], keyFeatureTemplates: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const screenshotInputRef = useRef<HTMLInputElement>(null);
  const [screenshotUploading, setScreenshotUploading] = useState(false);
  const [locales, setLocales] = useState<{ code: string }[]>([]);
  const [blockDefaults, setBlockDefaults] = useState<Partial<GamePageBlockDefaults>>({});
  const [targetLocale, setTargetLocale] = useState('en');
  const [localizeJob, setLocalizeJob] = useState<LocalizationJob | null>(null);
  const [localizing, setLocalizing] = useState(false);

  const pushLocalizeEvent = (text: string) => {
    notify(text, text.toLowerCase().includes('ошибка') ? 'error' : 'success');
  };

  useEffect(() => {
    listCategories(locale).then(setCategoriesList).catch(() => {});
    getAdminFilters(locale).then((r) => setFilterOptions({
      platforms: r.platforms,
      features: r.features,
      settings: r.settings,
      tags: r.tags,
      promoIcons: r.promoIcons ?? [],
      ctaIcons: r.ctaIcons ?? [],
      keyFeatureTemplates: r.keyFeatureTemplates ?? [],
    })).catch(() => {});
    getTranslations(locale)
      .then((payload) => setBlockDefaults(getBlockDefaultsFromTranslations(payload)))
      .catch(() => setBlockDefaults({}));
    getLocales().then((list) => setLocales(Array.isArray(list) ? list.map((x) => ({ code: x.code })) : [])).catch(() => setLocales([]));
  }, [locale]);

  useEffect(() => {
    const best = locales.find((l) => l.code !== locale)?.code;
    if (best) setTargetLocale(best);
  }, [locales, locale]);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    getGame(locale, decodeURIComponent(slug))
      .then(setGame)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [locale, slug]);

  useEffect(() => {
    if (!localizeJob || (localizeJob.status !== 'queued' && localizeJob.status !== 'running')) return;
    const timer = window.setInterval(() => {
      getLocalizationJob(localizeJob.id)
        .then((next) => {
          setLocalizeJob(next);
          if (next.status === 'done') {
            clearPending(next.id);
            const label = game ? `Игра «${game.name}»` : `Игра (${next.sourceSlug ?? '?'})`;
            pushLocalizeEvent(`${label} · ${next.targetLocale} — готово.`);
            setLocalizing(false);
            setLocalizeJob(null);
          } else if (next.status === 'failed') {
            clearPending(next.id);
            const label = game ? `Игра «${game.name}»` : `Игра (${next.sourceSlug ?? '?'})`;
            pushLocalizeEvent(`Ошибка: ${label} · ${next.targetLocale}: ${next.error ?? 'unknown error'}`);
            setLocalizing(false);
            setLocalizeJob(null);
          } else {
            const label = game ? `Игра «${game.name}»` : `Игра (${next.sourceSlug ?? ''})`;
            upsertPending(next.id, `${label} · ${next.targetLocale}`, next.progress);
          }
        })
        .catch(() => {});
    }, 2500);
    return () => window.clearInterval(timer);
  }, [localizeJob, game]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!game) return;
    setSaving(true);
    setError(null);
    updateGame(locale, game.slug, game)
      .then(() => {
        notify('Игра сохранена', 'success');
        navigate(`/locale/${locale}/games`);
      })
      .catch((e) => {
        setError(e.message);
        notify(e.message, 'error');
        setSaving(false);
      });
  };

  const addScreenshot = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !game) return;
    const ext = file.name.includes('.') ? file.name.slice(file.name.lastIndexOf('.')).toLowerCase() : '.png';
    const nextNum = (game.screenshots?.length ?? 0) + 1;
    const suggestedName = `screen-${nextNum}${ext}`;
    setScreenshotUploading(true);
    setError(null);
    try {
      const result = await uploadImage('games/screenshots', file, game.slug, suggestedName);
      setGame({ ...game, screenshots: [...(game.screenshots ?? []), result.path] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки скриншота');
      notify(err instanceof Error ? err.message : 'Ошибка загрузки скриншота', 'error');
    } finally {
      setScreenshotUploading(false);
      e.target.value = '';
    }
  };

  const moveScreenshot = (index: number, dir: 'up' | 'down') => {
    if (!game?.screenshots) return;
    const arr = [...game.screenshots];
    const j = dir === 'up' ? index - 1 : index + 1;
    if (j < 0 || j >= arr.length) return;
    [arr[index], arr[j]] = [arr[j], arr[index]];
    setGame({ ...game, screenshots: arr });
  };

  const updateContentBlocks = (
    key: 'facts',
    index: number,
    field: 'title' | 'text',
    value: string,
  ) => {
    setGame((prev) => {
      if (!prev) return prev;
      const arr = [...(prev[key] ?? [])];
      if (!arr[index]) arr[index] = { title: '', text: '' };
      arr[index] = { ...arr[index], [field]: value };
      return { ...prev, [key]: arr };
    });
  };
  const addContentBlock = (key: 'facts') => {
    setGame((prev) => {
      if (!prev) return prev;
      const arr = [...(prev[key] ?? []), { title: '', text: '' }];
      return { ...prev, [key]: arr };
    });
  };
  const removeContentBlock = (key: 'facts', index: number) => {
    setGame((prev) => {
      if (!prev) return prev;
      const arr = (prev[key] ?? []).filter((_, i) => i !== index);
      return { ...prev, [key]: arr };
    });
  };

  const handleExportToLocale = () => {
    if (!game) return;
    if (!targetLocale || targetLocale === locale) {
      pushLocalizeEvent('Выберите целевую локаль, отличную от текущей');
      return;
    }
    setLocalizing(true);
    startGameLocalization(locale, targetLocale, game.slug)
      .then(({ jobId }) => getLocalizationJob(jobId))
      .then((job) => {
        setLocalizeJob(job);
        const label = `Игра «${game.name}»`;
        upsertPending(job.id, `${label} · ${targetLocale}`, job.progress);
        pushLocalizeEvent(`Запущен перенос ${label} · ${targetLocale} (${locale} → ${targetLocale}).`);
      })
      .catch((e) => {
        setLocalizing(false);
        const msg = String(e.message ?? '');
        if (msg.includes('already exists')) {
          pushLocalizeEvent(`В локали ${targetLocale} уже есть игра с slug "${game.slug}"`);
        } else {
          pushLocalizeEvent(msg);
        }
      });
  };

  if (loading) return <p className="loading">Загрузка…</p>;
  if (error && !game) return <div className="alert alert-error">{error}</div>;
  if (!game) return null;

  return (
    <>
      <div className="page-header">
        <Link to={`/locale/${locale}/games`} className="breadcrumb">← Игры</Link>
      </div>
      <div className="card">
        <h1 className="page-title" style={{ marginBottom: '1rem' }}>{game.name}</h1>
        {error && <div className="alert alert-error">{error}</div>}
        
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label label-with-hint">
                Slug
                <FieldHint text="Уникальный идентификатор игры в URL. Задаётся при создании, изменить нельзя." />
              </label>
              <input className="form-input" value={game.slug} readOnly />
            </div>
            <div className="form-group">
              <label className="form-label label-with-hint">
                Name
                <FieldHint text="Название игры, отображается на карточках и на странице игры." />
              </label>
              <input
                className="form-input"
                value={game.name}
                onChange={(e) => setGame({ ...game, name: e.target.value })}
              />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label label-with-hint">
                Short description
                <FieldHint text="Краткое описание на карточке и в превью." />
              </label>
              <textarea
                className="form-textarea"
                value={game.shortDescription}
                onChange={(e) => setGame({ ...game, shortDescription: e.target.value })}
                rows={3}
              />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label label-with-hint">
                Обзор игры (Game Overview)
                <FieldHint text="Полиморфные блоки вкладки GAME OVERVIEW. Можно добавлять legacy и typed-блоки с kind." />
              </label>
              <input
                className="form-input"
                placeholder="Global title (e.g. Play Game on PC (2026))"
                value={game.gameOverviewTitle ?? ''}
                onChange={(e) => setGame({ ...game, gameOverviewTitle: e.target.value || undefined })}
                style={{ marginBottom: '0.5rem' }}
              />
              <GamePageBlocksEditor
                section="gameOverview"
                blocks={game.gameOverview ?? []}
                onChange={(next) => setGame({ ...game, gameOverview: next })}
                ctaIcons={filterOptions.ctaIcons}
                keyFeatureTemplates={filterOptions.keyFeatureTemplates}
                gameName={game.name}
                defaults={{ ...FALLBACK_BLOCK_DEFAULTS, ...blockDefaults }}
              />
              <div style={{ marginTop: '0.5rem' }}>
                <Link to={`/locale/${locale}/filters?type=cta-icons`} className="btn btn-primary btn-sm" style={{ marginRight: '0.5rem' }}>CTA иконки</Link>
              </div>
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label label-with-hint">
                Факты (Facts)
                <FieldHint text="Блок «Facts» на странице игры: например Genre, Technical requirements (платформа, ОС, RAM, место, интернет)." />
              </label>
              {(game.facts ?? []).map((block, i) => (
                <div key={i} className="card" style={{ marginBottom: '0.75rem', padding: '0.75rem' }}>
                  <input
                    className="form-input"
                    placeholder="Заголовок (напр. Genre, Technical requirements)"
                    value={block.title}
                    onChange={(e) => updateContentBlocks('facts', i, 'title', e.target.value)}
                    style={{ marginBottom: '0.5rem' }}
                  />
                  <textarea
                    className="form-textarea"
                    placeholder="Текст"
                    value={block.text}
                    onChange={(e) => updateContentBlocks('facts', i, 'text', e.target.value)}
                    rows={3}
                    style={{ marginBottom: '0.5rem' }}
                  />
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => removeContentBlock('facts', i)}>Удалить блок</button>
                </div>
              ))}
              <button type="button" className="btn btn-secondary" onClick={() => addContentBlock('facts')}>+ Добавить блок</button>
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label label-with-hint">
                Особенности (Special Features)
                <FieldHint text="Полиморфные блоки вкладки SPECIAL FEATURES: system requirements, key features grid, pros/cons, cta footer." />
              </label>
              <GamePageBlocksEditor
                section="specialFeatures"
                blocks={game.specialFeatures ?? []}
                onChange={(next) => setGame({ ...game, specialFeatures: next })}
                ctaIcons={filterOptions.ctaIcons}
                keyFeatureTemplates={filterOptions.keyFeatureTemplates}
                gameName={game.name}
                defaults={{ ...FALLBACK_BLOCK_DEFAULTS, ...blockDefaults }}
              />
              <div style={{ marginTop: '0.5rem' }}>
                <Link to={`/locale/${locale}/filters?type=key-feature-templates`} className="btn btn-primary btn-sm" style={{ marginRight: '0.5rem' }}>Key feature templates</Link>
                <Link to={`/locale/${locale}/filters?type=cta-icons`} className="btn btn-primary btn-sm">CTA иконки</Link>
              </div>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <ImageUploadField
                label="Card image"
                labelHint="Изображение на карточке игры в каталоге и в подборках."
                value={game.cardImage ?? ''}
                onChange={(url) => setGame({ ...game, cardImage: url })}
                gallery="games"
                subpath={game.slug}
              />
              <ImageUploadField
                label="Banner image"
                labelHint="Баннер под каруселью на странице игры."
                value={game.bannerImage ?? ''}
                onChange={(url) => setGame({ ...game, bannerImage: url })}
                gallery="games"
                subpath={game.slug}
                filenameHint={`${game.slug}-banner`}
              />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label label-with-hint">
                Screenshots
                <FieldHint text="Скриншоты по порядку (Screen 1, 2, …). Порядок можно менять кнопками ↑ ↓." />
              </label>
              <input
                type="file"
                accept="image/*"
                ref={screenshotInputRef}
                style={{ display: 'none' }}
                onChange={addScreenshot}
              />
              <button
                type="button"
                className="btn btn-secondary"
                disabled={screenshotUploading}
                onClick={() => screenshotInputRef.current?.click()}
              >
                {screenshotUploading ? 'Загрузка…' : 'Добавить скриншот'}
              </button>
              <ul className="list-plain" style={{ marginTop: '0.5rem', listStyle: 'none', padding: 0 }}>
                {(game.screenshots ?? []).map((url, i) => (
                  <li key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <span className="cell-muted" style={{ minWidth: '4rem' }}>Screen {i + 1}</span>
                    <a href={url.startsWith('http') ? url : `${window.location.origin}${url}`} target="_blank" rel="noreferrer" className="link" style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>{url}</a>
                    <button type="button" className="btn btn-secondary btn-sm" disabled={i === 0} onClick={() => moveScreenshot(i, 'up')} title="Выше">↑</button>
                    <button type="button" className="btn btn-secondary btn-sm" disabled={i === (game.screenshots?.length ?? 0) - 1} onClick={() => moveScreenshot(i, 'down')} title="Ниже">↓</button>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => setGame({ ...game, screenshots: game.screenshots?.filter((_, j) => j !== i) ?? [] })}>Удалить</button>
                  </li>
                ))}
              </ul>
            </div>
            <div className="form-group">
              <label className="form-label label-with-hint">
                Priority
                <FieldHint text="Число для сортировки игр: чем выше — тем выше в списках и подборках." />
              </label>
              <input
                type="number"
                className="form-input"
                value={game.priority ?? 0}
                onChange={(e) => setGame({ ...game, priority: Number(e.target.value) })}
              />
            </div>
            <div className="form-group" style={{ display: 'flex', alignItems: 'flex-end' }}>
              <label className="form-check label-with-hint" style={{ alignItems: 'center', gap: '0.25rem' }}>
                <input
                  type="checkbox"
                  checked={game.isActive !== false}
                  onChange={(e) => setGame({ ...game, isActive: e.target.checked })}
                />
                Active
                <FieldHint text="Неактивные игры не показываются на сайте в этой локали." />
              </label>
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label label-with-hint">
                Platforms
                <FieldHint text="Только из справочника локали." />
              </label>
              <div style={{ marginBottom: '0.5rem' }}>
                <Link to={`/locale/${locale}/filters?type=platforms`} className="btn btn-primary btn-sm">Новая платформа</Link>
              </div>
              {filterOptions.platforms.length === 0 ? (
                <p className="cell-muted">Нет опций платформ для этой локали.</p>
              ) : (
                <ul className="list-plain" style={{ listStyle: 'none', padding: 0, display: 'flex', flexWrap: 'wrap', gap: '0.5rem 1rem' }}>
                  {filterOptions.platforms.map((o) => {
                    const sel = new Set(game.platforms ?? []);
                    return (
                      <li key={o.slug}>
                        <label className="form-check" style={{ marginBottom: 0 }}>
                          <input type="checkbox" checked={sel.has(o.slug)} onChange={() => setGame({ ...game, platforms: sel.has(o.slug) ? (game.platforms ?? []).filter((s) => s !== o.slug) : [...(game.platforms ?? []), o.slug] })} />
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
                Features
                <FieldHint text="Метки для подборок. Только из справочника." />
              </label>
              <div style={{ marginBottom: '0.5rem' }}>
                <Link to={`/locale/${locale}/filters?type=features`} className="btn btn-primary btn-sm">Новая фича</Link>
              </div>
              {filterOptions.features.length === 0 ? (
                <p className="cell-muted">Нет опций features для этой локали.</p>
              ) : (
                <ul className="list-plain" style={{ listStyle: 'none', padding: 0, display: 'flex', flexWrap: 'wrap', gap: '0.5rem 1rem' }}>
                  {filterOptions.features.map((o) => {
                    const sel = new Set(game.features ?? []);
                    return (
                      <li key={o.slug}>
                        <label className="form-check" style={{ marginBottom: 0 }}>
                          <input type="checkbox" checked={sel.has(o.slug)} onChange={() => setGame({ ...game, features: sel.has(o.slug) ? (game.features ?? []).filter((s) => s !== o.slug) : [...(game.features ?? []), o.slug] })} />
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
                Settings
                <FieldHint text="Сеттинги. Только из справочника." />
              </label>
              <div style={{ marginBottom: '0.5rem' }}>
                <Link to={`/locale/${locale}/filters?type=settings`} className="btn btn-primary btn-sm">Новый сеттинг</Link>
              </div>
              {filterOptions.settings.length === 0 ? (
                <p className="cell-muted">Нет сеттингов для этой локали.</p>
              ) : (
                <ul className="list-plain" style={{ listStyle: 'none', padding: 0, display: 'flex', flexWrap: 'wrap', gap: '0.5rem 1rem' }}>
                  {filterOptions.settings.map((o) => {
                    const sel = new Set(game.settings ?? []);
                    return (
                      <li key={o.slug}>
                        <label className="form-check" style={{ marginBottom: 0 }}>
                          <input type="checkbox" checked={sel.has(o.slug)} onChange={() => setGame({ ...game, settings: sel.has(o.slug) ? (game.settings ?? []).filter((s) => s !== o.slug) : [...(game.settings ?? []), o.slug] })} />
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
                Теги
                <FieldHint text="Подписи на карточке игры (с цветом). Не участвуют в фильтрации каталога. Только из справочника." />
              </label>
              <div style={{ marginBottom: '0.5rem' }}>
                <Link to={`/locale/${locale}/filters?type=tags`} className="btn btn-primary btn-sm">Новый тег</Link>
              </div>
              {filterOptions.tags.length === 0 ? (
                <p className="cell-muted">Нет тегов для этой локали.</p>
              ) : (
                <ul className="list-plain" style={{ listStyle: 'none', padding: 0, display: 'flex', flexWrap: 'wrap', gap: '0.5rem 1rem' }}>
                  {filterOptions.tags.map((o) => {
                    const sel = new Set(game.tags ?? []);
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
                          <input type="checkbox" checked={sel.has(o.slug)} onChange={() => setGame({ ...game, tags: sel.has(o.slug) ? (game.tags ?? []).filter((s) => s !== o.slug) : [...(game.tags ?? []), o.slug] })} />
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
                  <input
                    type="checkbox"
                    checked={game.promo?.isPromo ?? false}
                    onChange={(e) => setGame({
                      ...game,
                      promo: {
                        isPromo: e.target.checked,
                        iconSlugs: game.promo?.iconSlugs ?? [],
                        rating: game.promo?.rating ?? 0,
                        votesAmount: game.promo?.votesAmount ?? 0,
                      },
                    })}
                  />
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
                      value={(game.promo?.rating ?? 0) === 0 ? '' : (game.promo?.rating ?? 0)}
                      onChange={(e) => {
                        const v = e.target.value;
                        setGame({
                          ...game,
                          promo: {
                            isPromo: game.promo?.isPromo ?? false,
                            iconSlugs: game.promo?.iconSlugs ?? [],
                            rating: v === '' ? 0 : Math.max(0, Math.min(100, Number(v))),
                            votesAmount: game.promo?.votesAmount ?? 0,
                          },
                        });
                      }}
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Голосов (votesAmount)</label>
                    <input
                      type="number"
                      min={0}
                      className="form-input"
                      value={(game.promo?.votesAmount ?? 0) === 0 ? '' : (game.promo?.votesAmount ?? 0)}
                      onChange={(e) => {
                        const v = e.target.value;
                        setGame({
                          ...game,
                          promo: {
                            isPromo: game.promo?.isPromo ?? false,
                            iconSlugs: game.promo?.iconSlugs ?? [],
                            rating: game.promo?.rating ?? 0,
                            votesAmount: v === '' ? 0 : Math.max(0, Number(v) || 0),
                          },
                        });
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
                        const sel = new Set(game.promo?.iconSlugs ?? []);
                        return (
                          <li key={o.slug}>
                            <label className="form-check" style={{ marginBottom: 0 }}>
                              <input
                                type="checkbox"
                                checked={sel.has(o.slug)}
                                onChange={() => setGame({
                                  ...game,
                                  promo: {
                                    isPromo: game.promo?.isPromo ?? false,
                                    iconSlugs: sel.has(o.slug)
                                      ? (game.promo?.iconSlugs ?? []).filter((s) => s !== o.slug)
                                      : [...(game.promo?.iconSlugs ?? []), o.slug],
                                    rating: game.promo?.rating ?? 0,
                                    votesAmount: game.promo?.votesAmount ?? 0,
                                  },
                                })}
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
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label label-with-hint">
                Категории (жанры)
                <FieldHint text="Раздел каталога и опция фильтра «жанр» — одна сущность. Пересчёт после сохранения автоматический." />
              </label>
              <div style={{ marginBottom: '0.5rem' }}>
                <Link to={`/locale/${locale}/filters?type=genres`} className="btn btn-primary btn-sm">Новая категория</Link>
              </div>
              {categoriesList.length === 0 ? (
                <p className="cell-muted">Нет категорий для этой локали. Добавьте в разделе Фильтры.</p>
              ) : (
                <ul className="list-plain" style={{ listStyle: 'none', padding: 0, display: 'flex', flexWrap: 'wrap', gap: '0.5rem 1rem' }}>
                  {categoriesList.map((c) => {
                    const selected = new Set(game.categories ?? []);
                    const toggle = () => {
                      const next = selected.has(c.slug)
                        ? (game.categories ?? []).filter((s) => s !== c.slug)
                        : [...(game.categories ?? []), c.slug];
                      setGame({ ...game, categories: next });
                    };
                    return (
                      <li key={c.slug}>
                        <label className="form-check" style={{ marginBottom: 0 }}>
                          <input
                            type="checkbox"
                            checked={selected.has(c.slug)}
                            onChange={toggle}
                          />
                          {c.name || c.slug}
                        </label>
                        <Link to={`/locale/${locale}/categories/${encodeURIComponent(c.slug)}`} className="btn btn-secondary btn-sm" style={{ marginLeft: '0.5rem' }}>
                          Настроить
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label label-with-hint">
                CTA type / CTA text
                <FieldHint text="Тип кнопки (button/link) и текст призыва к действию на странице игры." />
              </label>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <input
                  className="form-input"
                  placeholder="play | download"
                  value={game.ctaType ?? ''}
                  onChange={(e) => setGame({ ...game, ctaType: e.target.value })}
                  style={{ flex: 1, minWidth: '120px' }}
                />
                <input
                  className="form-input"
                  placeholder="Button text"
                  value={game.ctaText ?? ''}
                  onChange={(e) => setGame({ ...game, ctaText: e.target.value })}
                  style={{ flex: 1, minWidth: '120px' }}
                />
              </div>
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label label-with-hint">
                Tracking link
                <FieldHint text="Ссылка для перехода по CTA (партнёрская или внутренняя)." />
              </label>
              <input
                className="form-input"
                value={typeof game.trackingLink === 'string' ? game.trackingLink : ''}
                onChange={(e) => setGame({ ...game, trackingLink: e.target.value || undefined })}
              />
            </div>
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label label-with-hint">
                Video URL
                <FieldHint text="Ссылка на видео (YouTube и т.д.) для отображения на странице игры." />
              </label>
              <input
                className="form-input"
                value={game.videoUrl ?? ''}
                onChange={(e) => setGame({ ...game, videoUrl: e.target.value || null })}
              />
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Сохранение…' : 'Сохранить'}
            </button>
            <select className="form-select" value={targetLocale} onChange={(e) => setTargetLocale(e.target.value)} style={{ width: 120 }}>
              {locales.filter((l) => l.code !== locale).map((l) => (
                <option key={l.code} value={l.code}>{l.code}</option>
              ))}
            </select>
            <button type="button" className="btn btn-secondary" onClick={handleExportToLocale} disabled={localizing}>
              {localizing ? 'Экспорт…' : 'Экспорт в локаль'}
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
