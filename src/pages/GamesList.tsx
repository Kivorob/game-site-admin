import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getGame, getLocalizationJob, listGames, startGameLocalization, type LocalizationJob } from '../api/games';
import { getLocales } from '../api/locales';
import type { GameEntity } from '../api/games';
import { clearPending, notify, upsertPending } from '../components/NotificationViewport';

export function GamesList() {
  const { code } = useParams<{ code?: string }>();
  const locale = code ?? 'en';
  const [games, setGames] = useState<GameEntity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [locales, setLocales] = useState<{ code: string }[]>([]);
  const [importSourceLocale, setImportSourceLocale] = useState('en');
  const [importSourceSlug, setImportSourceSlug] = useState('');
  const [importing, setImporting] = useState(false);
  const [job, setJob] = useState<LocalizationJob | null>(null);
  const jobEntityLabelRef = useRef<string>('');
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sortBy, setSortBy] = useState<'priority-desc' | 'priority-asc' | 'name-asc' | 'name-desc'>('priority-desc');
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [genreFilter, setGenreFilter] = useState<string>('');
  const [platformFilter, setPlatformFilter] = useState<string>('');
  const [featureFilter, setFeatureFilter] = useState<string>('');
  const [settingFilter, setSettingFilter] = useState<string>('');
  const [tagFilter, setTagFilter] = useState<string>('');

  useEffect(() => {
    setLoading(true);
    setError(null);
    listGames(locale)
      .then(setGames)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [locale]);

  useEffect(() => {
    getLocales()
      .then((list) => setLocales(Array.isArray(list) ? list.map((x) => ({ code: x.code })) : []))
      .catch(() => setLocales([]));
  }, []);

  const pushJobEvent = (text: string) => {
    notify(text, text.toLowerCase().includes('ошибка') ? 'error' : 'success');
  };

  useEffect(() => {
    if (!job || (job.status !== 'queued' && job.status !== 'running')) return;
    const timer = window.setInterval(() => {
      getLocalizationJob(job.id)
        .then((next) => {
          setJob(next);
          if (next.status === 'done') {
            clearPending(next.id);
            const label = jobEntityLabelRef.current || `Игра (${next.sourceSlug ?? '?'})`;
            pushJobEvent(`${label} · ${next.targetLocale} — готово.`);
            setImporting(false);
            setJob(null);
            listGames(locale).then(setGames).catch(() => {});
          } else if (next.status === 'failed') {
            clearPending(next.id);
            const label = jobEntityLabelRef.current || `Игра (${next.sourceSlug ?? '?'})`;
            pushJobEvent(`Ошибка: ${label} · ${next.targetLocale}: ${next.error ?? 'unknown error'}`);
            setImporting(false);
            setJob(null);
          } else {
            const label = jobEntityLabelRef.current || `Игра (${next.sourceSlug ?? ''})`;
            upsertPending(next.id, `${label} · ${next.targetLocale}`, next.progress);
          }
        })
        .catch(() => {});
    }, 2500);
    return () => window.clearInterval(timer);
  }, [job, locale]);

  const handleImport = () => {
    const sourceSlug = importSourceSlug.trim();
    if (!sourceSlug) {
      pushJobEvent('Укажите slug игры источника');
      return;
    }
    if (!/^[a-z0-9-]+$/.test(sourceSlug)) {
      pushJobEvent('Slug должен содержать только строчные буквы, цифры и дефисы');
      return;
    }
    if (importSourceLocale === locale) {
      pushJobEvent('Локаль-источник должна отличаться от текущей локали');
      return;
    }
    setImporting(true);
    startGameLocalization(importSourceLocale, locale, sourceSlug)
      .then(({ jobId }) =>
        Promise.all([
          getLocalizationJob(jobId),
          getGame(importSourceLocale, sourceSlug)
            .then((g) => `Игра «${g.name}»`)
            .catch(() => `Игра (${sourceSlug})`),
        ]),
      )
      .then(([startedJob, entityLabel]) => {
        jobEntityLabelRef.current = entityLabel;
        setJob(startedJob);
        upsertPending(startedJob.id, `${entityLabel} · ${locale}`, startedJob.progress);
        pushJobEvent(`Запущен перенос ${entityLabel} · ${locale} (${importSourceLocale} → ${locale}).`);
      })
      .catch((e) => {
        setImporting(false);
        const msg = String(e.message ?? '');
        if (msg.includes('already exists')) {
          pushJobEvent(`В локали ${locale} уже есть игра с этим slug`);
        } else {
          pushJobEvent(msg);
        }
      });
  };

  const base = code ? `/locale/${code}` : '/locale/en';
  const newLink = `${base}/games/new`;
  const editLink = (slug: string) => `${base}/games/${encodeURIComponent(slug)}`;
  const allGenres = Array.from(new Set(games.flatMap((g) => g.genres ?? []))).sort((a, b) => a.localeCompare(b));
  const allPlatforms = Array.from(new Set(games.flatMap((g) => g.platforms ?? []))).sort((a, b) => a.localeCompare(b));
  const allFeatures = Array.from(new Set(games.flatMap((g) => g.features ?? []))).sort((a, b) => a.localeCompare(b));
  const allSettings = Array.from(new Set(games.flatMap((g) => g.settings ?? []))).sort((a, b) => a.localeCompare(b));
  const allTags = Array.from(new Set(games.flatMap((g) => g.tags ?? []))).sort((a, b) => a.localeCompare(b));
  const filteredGames = games
    .filter((g) => {
      if (activeFilter === 'active' && g.isActive === false) return false;
      if (activeFilter === 'inactive' && g.isActive !== false) return false;
      if (genreFilter && !(g.genres ?? []).includes(genreFilter)) return false;
      if (platformFilter && !(g.platforms ?? []).includes(platformFilter)) return false;
      if (featureFilter && !(g.features ?? []).includes(featureFilter)) return false;
      if (settingFilter && !(g.settings ?? []).includes(settingFilter)) return false;
      if (tagFilter && !(g.tags ?? []).includes(tagFilter)) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'name-asc') return a.name.localeCompare(b.name);
      if (sortBy === 'name-desc') return b.name.localeCompare(a.name);
      if (sortBy === 'priority-asc') return (a.priority ?? 0) - (b.priority ?? 0) || a.name.localeCompare(b.name);
      return (b.priority ?? 0) - (a.priority ?? 0) || a.name.localeCompare(b.name);
    });

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Игры</h1>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="button" className="btn btn-secondary" onClick={() => setImportModalOpen(true)}>
            Импорт игры
          </button>
          <Link to={newLink} className="btn btn-primary">Новая игра</Link>
        </div>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="card" style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
          <h2 className="card-title" style={{ marginBottom: 0 }}>Сортировка и фильтры</h2>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setFiltersOpen((v) => !v)}>
            {filtersOpen ? 'Свернуть' : 'Развернуть'}
          </button>
        </div>
        {filtersOpen && (
        <div
          className="form-grid form-grid-cols-3"
          style={{ marginTop: '0.75rem', rowGap: '1.25rem', columnGap: '1rem' }}
        >
          <div className="form-group">
            <label className="form-label">Сортировка</label>
            <select className="form-select" value={sortBy} onChange={(e) => setSortBy(e.target.value as 'priority-desc' | 'priority-asc' | 'name-asc' | 'name-desc')}>
              <option value="priority-desc">Priority ↓</option>
              <option value="priority-asc">Priority ↑</option>
              <option value="name-asc">Название A-Z</option>
              <option value="name-desc">Название Z-A</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Активность</label>
            <select className="form-select" value={activeFilter} onChange={(e) => setActiveFilter(e.target.value as 'all' | 'active' | 'inactive')}>
              <option value="all">Все</option>
              <option value="active">Только активные</option>
              <option value="inactive">Только неактивные</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Жанр</label>
            <select className="form-select" value={genreFilter} onChange={(e) => setGenreFilter(e.target.value)}>
              <option value="">Все</option>
              {allGenres.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Платформа</label>
            <select className="form-select" value={platformFilter} onChange={(e) => setPlatformFilter(e.target.value)}>
              <option value="">Все</option>
              {allPlatforms.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Фича</label>
            <select className="form-select" value={featureFilter} onChange={(e) => setFeatureFilter(e.target.value)}>
              <option value="">Все</option>
              {allFeatures.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Сеттинг</label>
            <select className="form-select" value={settingFilter} onChange={(e) => setSettingFilter(e.target.value)}>
              <option value="">Все</option>
              {allSettings.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Тег</label>
            <select className="form-select" value={tagFilter} onChange={(e) => setTagFilter(e.target.value)}>
              <option value="">Все</option>
              {allTags.map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
        </div>
        )}
      </div>
      {loading && <p className="loading">Загрузка…</p>}
      {!loading && !error && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Slug</th>
                <th>Название</th>
                <th>Priority</th>
                <th>Активна</th>
                <th style={{ width: '100px' }}></th>
              </tr>
            </thead>
            <tbody>
              {filteredGames.map((g) => (
                <tr key={g.slug}>
                  <td><code>{g.slug}</code></td>
                  <td>{g.name}</td>
                  <td>{g.priority ?? 0}</td>
                  <td className="cell-muted">{g.isActive !== false ? 'Да' : 'Нет'}</td>
                  <td className="cell-actions">
                    <Link to={editLink(g.slug)} className="btn btn-secondary btn-sm">Изменить</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!loading && !error && filteredGames.length === 0 && (
        <div className="card">
          <p className="cell-muted">Нет игр по выбранным фильтрам.</p>
        </div>
      )}
      {importModalOpen && (
        <>
          <div className="card" style={{ position: 'fixed', inset: 0, zIndex: 110, margin: '1rem', maxHeight: 'calc(100vh - 2rem)', overflow: 'auto' }}>
            <h2 className="page-title" style={{ marginTop: 0 }}>Импорт игры из другой локали</h2>
            <div className="form-grid form-grid-cols-2">
              <div className="form-group">
                <label className="form-label">Локаль-источник</label>
                <select className="form-select" value={importSourceLocale} onChange={(e) => setImportSourceLocale(e.target.value)}>
                  {locales.map((l) => (
                    <option key={l.code} value={l.code}>{l.code}</option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Slug игры</label>
                <input className="form-input" value={importSourceSlug} onChange={(e) => setImportSourceSlug(e.target.value)} placeholder="war-thunder" />
              </div>
            </div>
            <div className="form-actions">
              <button type="button" className="btn btn-primary" onClick={handleImport} disabled={importing}>
                {importing ? 'Запуск…' : `Импорт в ${locale}`}
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => setImportModalOpen(false)}>
                Закрыть
              </button>
            </div>
          </div>
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 109, background: 'rgba(0,0,0,0.5)' }}
            onClick={() => setImportModalOpen(false)}
            aria-hidden
          />
        </>
      )}
      
    </>
  );
}
