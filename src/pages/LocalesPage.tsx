import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getLocales,
  getLocalesSetup,
  updateLocales,
  deleteLocale,
  sanitizeLocaleGameRefs,
  startTranslationsLocalization,
  startFiltersLocalization,
  startHomeLocalization,
  startGenresLocalization,
  getLocalizationJob,
  getLocalizationStatus,
  TRANSLATION_SECTION_KEYS,
  type LocalizationJob,
} from '../api/locales';
import { listGames, startGameLocalization, type GameEntity } from '../api/games';
import { listCategories, type GenreRecord } from '../api/categories';
import { getAdminFilters, type AdminFiltersResponse, type FilterOptionType } from '../api/filters';
import { FieldHint } from '../components/FieldHint';
import { ImageUploadField } from '../components/ImageUploadField';
import type { LocaleConfig } from '../api/locales';
import { clearPending, notify, upsertPending } from '../components/NotificationViewport';
import localizationPromptDefaults from '../config/admin-localization-prompts.json';

const defaultLocale = (): LocaleConfig => ({
  code: '',
  language: '',
  name: '',
  nativeName: '',
  status: 'inactive',
  isDefault: false,
  fallback: null,
  flagIcon: null,
});

export function LocalesPage() {
  const navigate = useNavigate();
  const [list, setList] = useState<LocaleConfig[]>([]);
  const [setup, setSetup] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<LocaleConfig | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [createStep, setCreateStep] = useState<1 | 2 | 3>(1);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);
  const [basePrompts] = useState(localizationPromptDefaults);

  const [neuroSourceLocale, setNeuroSourceLocale] = useState('en');
  const [neuroCustomInstructions, setNeuroCustomInstructions] = useState('');
  const [neuroHomeCustomInstructions, setNeuroHomeCustomInstructions] = useState('');
  const [neuroFiltersCustomInstructions, setNeuroFiltersCustomInstructions] = useState('');
  const [platformsPrompt, setPlatformsPrompt] = useState('');
  const [featuresPrompt, setFeaturesPrompt] = useState('');
  const [settingsPrompt, setSettingsPrompt] = useState('');
  const [tagsPrompt, setTagsPrompt] = useState('');
  const [promoIconsPrompt, setPromoIconsPrompt] = useState('');
  const [neuroGenresCustomInstructions, setNeuroGenresCustomInstructions] = useState('');
  const [gamesCustomInstructions, setGamesCustomInstructions] = useState('');
  const [neuroAdvancedSections, setNeuroAdvancedSections] = useState(false);
  const [sectionToggles, setSectionToggles] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(TRANSLATION_SECTION_KEYS.map((k) => [k, true])),
  );
  const [neuroStarting, setNeuroStarting] = useState(false);
  const [sourceGames, setSourceGames] = useState<GameEntity[]>([]);
  const [selectedGameSlugs, setSelectedGameSlugs] = useState<Record<string, boolean>>({});

  const [spotGenres, setSpotGenres] = useState<GenreRecord[]>([]);
  const [spotFilters, setSpotFilters] = useState<AdminFiltersResponse | null>(null);
  const [spotGenreSlug, setSpotGenreSlug] = useState('');
  const [spotFilterBlock, setSpotFilterBlock] = useState<FilterOptionType>('platforms');
  const [spotFilterSlug, setSpotFilterSlug] = useState('');
  const [spotSanitizeLoading, setSpotSanitizeLoading] = useState(false);

  const [localizationJobs, setLocalizationJobs] = useState<LocalizationJob[]>([]);
  const [initJobIds, setInitJobIds] = useState<string[]>([]);
  const [initInProgress, setInitInProgress] = useState(false);
  const [initReadyForGames, setInitReadyForGames] = useState(false);
  const prevJobStatusRef = useRef<Map<string, LocalizationJob['status']>>(new Map());
  const expectCompletionJobIdsRef = useRef<Set<string>>(new Set());

  const registerExpectCompletion = (ids: string[]) => {
    for (const id of ids) expectCompletionJobIdsRef.current.add(id);
  };

  const pushLocalizationEvent = (text: string) => {
    notify(text, text.toLowerCase().includes('ошибка') ? 'error' : 'success');
  };

  const jobTitle = (type: LocalizationJob['type']): string => {
    if (type === 'home') return 'Главная страница';
    if (type === 'genres') return 'Жанры/категории';
    if (type === 'filters') return 'Фильтры';
    if (type === 'translations') return 'Переводы';
    return 'Игра';
  };

  const entityLabel = (j: LocalizationJob, games: GameEntity[]): string => {
    if (j.type === 'game') {
      const slug = j.sourceSlug ?? '';
      const name = games.find((g) => g.slug === slug)?.name;
      return name ? `Игра «${name}»` : `Игра (${slug || '?'})`;
    }
    if (j.type === 'genres' && j.genreSlug) {
      return `Жанр «${j.genreSlug}»`;
    }
    if (j.type === 'filters' && j.filterImportSlug && j.filterBlocks?.[0]) {
      return `Фильтр ${j.filterBlocks[0]} «${j.filterImportSlug}»`;
    }
    return jobTitle(j.type);
  };

  const spotFilterPrompt = (t: FilterOptionType): string | undefined => {
    switch (t) {
      case 'platforms':
        return platformsPrompt.trim() || undefined;
      case 'features':
        return featuresPrompt.trim() || undefined;
      case 'settings':
        return settingsPrompt.trim() || undefined;
      case 'tags':
        return tagsPrompt.trim() || undefined;
      case 'promo-icons':
        return promoIconsPrompt.trim() || undefined;
      default:
        return undefined;
    }
  };

  const spotFilterOptions = useMemo(() => {
    if (!spotFilters) return [];
    switch (spotFilterBlock) {
      case 'platforms':
        return spotFilters.platforms;
      case 'features':
        return spotFilters.features;
      case 'settings':
        return spotFilters.settings;
      case 'tags':
        return spotFilters.tags;
      case 'promo-icons':
        return spotFilters.promoIcons;
      default:
        return [];
    }
  }, [spotFilters, spotFilterBlock]);

  const formatJobDoneMessage = (j: LocalizationJob, games: GameEntity[]) =>
    `${entityLabel(j, games)} · ${j.targetLocale} — готово.`;

  const formatJobFailedMessage = (j: LocalizationJob, games: GameEntity[]) =>
    `Ошибка: ${entityLabel(j, games)} · ${j.targetLocale}: ${j.error ?? 'unknown error'}`;

  useEffect(() => {
    setLoading(true);
    setError(null);
    Promise.all([
      getLocales(),
      getLocalesSetup(),
      getLocalizationStatus().catch(() => ({ geminiConfigured: false })),
    ])
      .then(([locales, setupMap, status]) => {
        setList(Array.isArray(locales) ? locales : []);
        setSetup(typeof setupMap === 'object' && setupMap !== null ? setupMap : {});
        setGeminiConfigured(status.geminiConfigured);
        setNeuroHomeCustomInstructions(localizationPromptDefaults.home);
        setNeuroCustomInstructions(localizationPromptDefaults.translations);
        setNeuroGenresCustomInstructions(localizationPromptDefaults.genres);
        setPlatformsPrompt(localizationPromptDefaults.platforms);
        setFeaturesPrompt(localizationPromptDefaults.features);
        setSettingsPrompt(localizationPromptDefaults.settings);
        setTagsPrompt(localizationPromptDefaults.tags);
        setPromoIconsPrompt(localizationPromptDefaults.promoIcons);
        setGamesCustomInstructions(localizationPromptDefaults.games);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const persisted = window.localStorage.getItem('adminLocalizationJobs');
    if (!persisted) return;
    try {
      const parsed = JSON.parse(persisted) as { ids: string[] };
      if (Array.isArray(parsed?.ids) && parsed.ids.length > 0) {
        Promise.all(parsed.ids.map((id) => getLocalizationJob(id).catch(() => null)))
          .then((jobs) => {
            const valid = jobs.filter((j): j is LocalizationJob => !!j);
            setLocalizationJobs(valid);
            const activeIds = valid.filter((j) => j.status === 'queued' || j.status === 'running').map((j) => j.id);
            if (activeIds.length > 0) {
              window.localStorage.setItem('adminLocalizationJobs', JSON.stringify({ ids: activeIds }));
            } else {
              window.localStorage.removeItem('adminLocalizationJobs');
            }
          })
          .catch(() => window.localStorage.removeItem('adminLocalizationJobs'));
      }
    } catch {
      window.localStorage.removeItem('adminLocalizationJobs');
    }
  }, []);

  useEffect(() => {
    if (!localizationJobs.some((j) => j.status === 'queued' || j.status === 'running')) return;
    const timer = window.setInterval(() => {
      const active = localizationJobs.filter((j) => j.status === 'queued' || j.status === 'running').map((j) => j.id);
      Promise.all(active.map((id) => getLocalizationJob(id).catch(() => null)))
        .then((fresh) => {
          const byId = new Map(localizationJobs.map((j) => [j.id, j] as const));
          for (const j of fresh) {
            if (j) byId.set(j.id, j);
          }
          const merged = Array.from(byId.values());
          setLocalizationJobs(merged);
          const activeIds = merged.filter((j) => j.status === 'queued' || j.status === 'running').map((j) => j.id);
          if (activeIds.length > 0) {
            window.localStorage.setItem('adminLocalizationJobs', JSON.stringify({ ids: activeIds }));
          } else {
            window.localStorage.removeItem('adminLocalizationJobs');
          }
          merged.forEach((j) => {
            if (j.status === 'queued' || j.status === 'running') {
              upsertPending(j.id, `${entityLabel(j, sourceGames)} · ${j.targetLocale}`, j.progress);
            } else {
              clearPending(j.id);
            }
          });
          const skipIndividual = (id: string) => initJobIds.length > 0 && initJobIds.includes(id);
          const expectSet = expectCompletionJobIdsRef.current;
          for (const j of merged) {
            const prev = prevJobStatusRef.current.get(j.id);
            const wasActive = prev === 'queued' || prev === 'running';
            const instantTerminal =
              prev === undefined &&
              (j.status === 'done' || j.status === 'failed') &&
              expectSet.has(j.id);
            const shouldReport = wasActive || instantTerminal;
            if (shouldReport && j.status === 'failed' && !skipIndividual(j.id)) {
              pushLocalizationEvent(formatJobFailedMessage(j, sourceGames));
            } else if (shouldReport && j.status === 'done' && !skipIndividual(j.id)) {
              pushLocalizationEvent(formatJobDoneMessage(j, sourceGames));
            }
            if (j.status === 'done' || j.status === 'failed') {
              expectSet.delete(j.id);
            }
            prevJobStatusRef.current.set(j.id, j.status);
          }
          if (initJobIds.length > 0) {
            const tracked = merged.filter((j) => initJobIds.includes(j.id));
            const allDone = tracked.length === initJobIds.length && tracked.every((j) => j.status === 'done');
            const anyFailed = tracked.some((j) => j.status === 'failed');
            if (allDone) {
              setInitInProgress(false);
              setInitReadyForGames(true);
              setInitJobIds([]);
              pushLocalizationEvent('Инициализация локали завершена. Можно переходить к импорту игр.');
            } else if (anyFailed) {
              setInitInProgress(false);
              setInitReadyForGames(false);
              setInitJobIds([]);
              pushLocalizationEvent('Инициализация завершилась с ошибкой. Исправьте и перезапустите шаг 2.');
            }
          }
        })
        .catch(() => {});
    }, 2500);
    return () => window.clearInterval(timer);
  }, [localizationJobs, initJobIds, sourceGames]);

  useEffect(() => {
    if (!editing || isNew) return;
    const source = neuroSourceLocale.trim().toLowerCase();
    const target = editing.code.trim().toLowerCase();
    if (!source || source === target) {
      setSourceGames([]);
      setSelectedGameSlugs({});
      return;
    }
    listGames(source)
      .then((games) => {
        setSourceGames(games);
        setSelectedGameSlugs((prev) => {
          const next: Record<string, boolean> = {};
          for (const g of games) {
            if (prev[g.slug]) next[g.slug] = true;
          }
          return next;
        });
      })
      .catch(() => {
        setSourceGames([]);
        setSelectedGameSlugs({});
      });
  }, [editing, isNew, neuroSourceLocale]);

  useEffect(() => {
    if (!editing || isNew) {
      setSpotGenres([]);
      setSpotFilters(null);
      return;
    }
    const src = neuroSourceLocale.trim().toLowerCase();
    if (!src) {
      setSpotGenres([]);
      setSpotFilters(null);
      return;
    }
    listCategories(src)
      .then(setSpotGenres)
      .catch(() => setSpotGenres([]));
    getAdminFilters(src)
      .then(setSpotFilters)
      .catch(() => setSpotFilters(null));
  }, [editing, isNew, neuroSourceLocale]);

  useEffect(() => {
    setSpotFilterSlug('');
  }, [spotFilterBlock]);

  const handleSave = () => {
    if (!editing) return;
    const code = editing.code.trim().toLowerCase();
    if (!code) {
      setError('Укажите код локали');
      return;
    }
    if (code.length < 2 || code.length > 10 || !/^[a-z][a-z0-9-]*$/.test(code)) {
      setError('Код: 2–10 символов, строчные буквы, цифры, дефис');
      return;
    }
    setError(null);
    setSaving(true);
    let nextList: LocaleConfig[];
    if (isNew) {
      if (list.some((l) => l.code.toLowerCase() === code)) {
        setError('Локаль с таким кодом уже есть');
        setSaving(false);
        return;
      }
      nextList = [...list, { ...editing, code }];
    } else {
      const orig = (editing as LocaleConfig & { _originalCode?: string })._originalCode;
      const { _originalCode: _, ...rest } = editing as LocaleConfig & { _originalCode?: string };
      nextList = list.map((l) => (l.code === orig ? { ...rest, code: orig } : l));
    }
    updateLocales(nextList)
      .then((saved) => {
        setList(saved);
        setEditing(null);
        setIsNew(false);
        if (isNew) navigate(`/locale/${code}/home`);
      })
      .catch((e) => setError(e.message))
      .finally(() => setSaving(false));
  };

  const handleCreateAndContinue = () => {
    if (!editing || !isNew) return;
    const code = editing.code.trim().toLowerCase();
    if (!code) {
      setError('Укажите код локали');
      return;
    }
    if (code.length < 2 || code.length > 10 || !/^[a-z][a-z0-9-]*$/.test(code)) {
      setError('Код: 2–10 символов, строчные буквы, цифры, дефис');
      return;
    }
    if (list.some((l) => l.code.toLowerCase() === code)) {
      setError('Локаль с таким кодом уже есть');
      return;
    }
    setError(null);
    setSaving(true);
    updateLocales([...list, { ...editing, code }])
      .then((saved) => {
        setList(saved);
        const created = saved.find((l) => l.code === code) ?? { ...editing, code };
        setEditing({ ...created, _originalCode: code } as LocaleConfig & { _originalCode?: string });
        setIsNew(false);
        setCreateStep(2);
      })
      .catch((e) => setError(e.message))
      .finally(() => setSaving(false));
  };

  const startNeuroTranslations = async () => {
    if (!editing) return;
    const target = editing.code.trim().toLowerCase();
    const source = neuroSourceLocale.trim().toLowerCase();
    if (!source || !target) {
      setError('Укажите локаль-источник и цель');
      return;
    }
    if (source === target) {
      setError('Источник и цель должны различаться');
      return;
    }
    if (!geminiConfigured) {
      setError('На сервере не задан OPENAI_API_KEY — нейроперевод недоступен');
      return;
    }
    if (neuroAdvancedSections && !TRANSLATION_SECTION_KEYS.some((k) => sectionToggles[k])) {
      setError('Выберите хотя бы одну секцию или отключите расширенный выбор');
      return;
    }
    setNeuroStarting(true);
    setError(null);
    try {
      const selectedSections = TRANSLATION_SECTION_KEYS.filter((k) => sectionToggles[k]);
      const started = await startTranslationsLocalization(source, target, {
        customInstructions: neuroCustomInstructions.trim() || undefined,
        sections:
          neuroAdvancedSections && selectedSections.length < TRANSLATION_SECTION_KEYS.length
            ? selectedSections
            : undefined,
      });
      const jobRow = await getLocalizationJob(started.jobId);
      setLocalizationJobs((prev) => {
        const byId = new Map(prev.map((j) => [j.id, j] as const));
        byId.set(jobRow.id, jobRow);
        return Array.from(byId.values());
      });
      const existing = window.localStorage.getItem('adminLocalizationJobs');
      let ids: string[] = [];
      try {
        ids = existing ? (JSON.parse(existing) as { ids: string[] }).ids ?? [] : [];
      } catch {
        ids = [];
      }
      if (!ids.includes(started.jobId)) ids.push(started.jobId);
      window.localStorage.setItem('adminLocalizationJobs', JSON.stringify({ ids }));
      registerExpectCompletion([started.jobId]);
      pushLocalizationEvent(`Нейроперевод UI ${source} → ${target} запущен.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось запустить перевод');
    } finally {
      setNeuroStarting(false);
    }
  };

  const startNeuroFilters = async () => {
    if (!editing) return;
    const target = editing.code.trim().toLowerCase();
    const source = neuroSourceLocale.trim().toLowerCase();
    if (!source || !target || source === target) {
      setError('Укажите разные локали источника и цели');
      return;
    }
    if (!geminiConfigured) {
      setError('На сервере не задан OPENAI_API_KEY');
      return;
    }
    setNeuroStarting(true);
    setError(null);
    try {
      const started = await startFiltersLocalization(source, target, {
        customInstructions: neuroFiltersCustomInstructions.trim() || undefined,
      });
      const jobRow = await getLocalizationJob(started.jobId);
      setLocalizationJobs((prev) => {
        const byId = new Map(prev.map((j) => [j.id, j] as const));
        byId.set(jobRow.id, jobRow);
        return Array.from(byId.values());
      });
      const existing = window.localStorage.getItem('adminLocalizationJobs');
      let ids: string[] = [];
      try {
        ids = existing ? (JSON.parse(existing) as { ids: string[] }).ids ?? [] : [];
      } catch {
        ids = [];
      }
      if (!ids.includes(started.jobId)) ids.push(started.jobId);
      window.localStorage.setItem('adminLocalizationJobs', JSON.stringify({ ids }));
      registerExpectCompletion([started.jobId]);
      pushLocalizationEvent(`Локализация фильтров ${source} → ${target} запущена.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось запустить');
    } finally {
      setNeuroStarting(false);
    }
  };

  const startNeuroHome = async () => {
    if (!editing) return;
    const target = editing.code.trim().toLowerCase();
    const source = neuroSourceLocale.trim().toLowerCase();
    if (!source || !target || source === target) {
      setError('Укажите разные локали источника и цели');
      return;
    }
    if (!geminiConfigured) {
      setError('На сервере не задан OPENAI_API_KEY');
      return;
    }
    setNeuroStarting(true);
    setError(null);
    try {
      const started = await startHomeLocalization(source, target, {
        customInstructions: neuroHomeCustomInstructions.trim() || undefined,
      });
      const jobRow = await getLocalizationJob(started.jobId);
      setLocalizationJobs((prev) => {
        const byId = new Map(prev.map((j) => [j.id, j] as const));
        byId.set(jobRow.id, jobRow);
        return Array.from(byId.values());
      });
      const existing = window.localStorage.getItem('adminLocalizationJobs');
      let ids: string[] = [];
      try {
        ids = existing ? (JSON.parse(existing) as { ids: string[] }).ids ?? [] : [];
      } catch {
        ids = [];
      }
      if (!ids.includes(started.jobId)) ids.push(started.jobId);
      window.localStorage.setItem('adminLocalizationJobs', JSON.stringify({ ids }));
      registerExpectCompletion([started.jobId]);
      pushLocalizationEvent(`Локализация главной ${source} → ${target} запущена.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось запустить');
    } finally {
      setNeuroStarting(false);
    }
  };

  const startNeuroGenres = async () => {
    if (!editing) return;
    const target = editing.code.trim().toLowerCase();
    const source = neuroSourceLocale.trim().toLowerCase();
    if (!source || !target || source === target) {
      setError('Укажите разные локали источника и цели');
      return;
    }
    if (!geminiConfigured) {
      setError('На сервере не задан OPENAI_API_KEY');
      return;
    }
    setNeuroStarting(true);
    setError(null);
    try {
      const started = await startGenresLocalization(source, target, {
        customInstructions: neuroGenresCustomInstructions.trim() || undefined,
      });
      const jobRow = await getLocalizationJob(started.jobId);
      setLocalizationJobs((prev) => {
        const byId = new Map(prev.map((j) => [j.id, j] as const));
        byId.set(jobRow.id, jobRow);
        return Array.from(byId.values());
      });
      const existing = window.localStorage.getItem('adminLocalizationJobs');
      let ids: string[] = [];
      try {
        ids = existing ? (JSON.parse(existing) as { ids: string[] }).ids ?? [] : [];
      } catch {
        ids = [];
      }
      if (!ids.includes(started.jobId)) ids.push(started.jobId);
      window.localStorage.setItem('adminLocalizationJobs', JSON.stringify({ ids }));
      registerExpectCompletion([started.jobId]);
      pushLocalizationEvent(`Локализация жанров/категорий ${source} → ${target} запущена.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось запустить');
    } finally {
      setNeuroStarting(false);
    }
  };

  const importSpotGenre = async () => {
    if (!editing) return;
    const target = editing.code.trim().toLowerCase();
    const source = neuroSourceLocale.trim().toLowerCase();
    if (!source || !target || source === target) {
      setError('Укажите разные локали источника и цели');
      return;
    }
    if (!spotGenreSlug.trim()) {
      setError('Выберите жанр для импорта');
      return;
    }
    if (!geminiConfigured) {
      setError('На сервере не задан OPENAI_API_KEY');
      return;
    }
    setNeuroStarting(true);
    setError(null);
    try {
      const started = await startGenresLocalization(source, target, {
        slug: spotGenreSlug.trim(),
        customInstructions: neuroGenresCustomInstructions.trim() || undefined,
      });
      const jobRow = await getLocalizationJob(started.jobId);
      setLocalizationJobs((prev) => {
        const byId = new Map(prev.map((j) => [j.id, j] as const));
        byId.set(jobRow.id, jobRow);
        return Array.from(byId.values());
      });
      const existing = window.localStorage.getItem('adminLocalizationJobs');
      let ids: string[] = [];
      try {
        ids = existing ? (JSON.parse(existing) as { ids: string[] }).ids ?? [] : [];
      } catch {
        ids = [];
      }
      if (!ids.includes(started.jobId)) ids.push(started.jobId);
      window.localStorage.setItem('adminLocalizationJobs', JSON.stringify({ ids }));
      registerExpectCompletion([started.jobId]);
      pushLocalizationEvent(`Импорт жанра ${spotGenreSlug} ${source} → ${target} запущен.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось запустить');
    } finally {
      setNeuroStarting(false);
    }
  };

  const importSpotFilter = async () => {
    if (!editing) return;
    const target = editing.code.trim().toLowerCase();
    const source = neuroSourceLocale.trim().toLowerCase();
    if (!source || !target || source === target) {
      setError('Укажите разные локали источника и цели');
      return;
    }
    if (!spotFilterSlug.trim()) {
      setError('Выберите элемент справочника');
      return;
    }
    if (!geminiConfigured) {
      setError('На сервере не задан OPENAI_API_KEY');
      return;
    }
    setNeuroStarting(true);
    setError(null);
    try {
      const blockP = spotFilterPrompt(spotFilterBlock);
      const started = await startFiltersLocalization(source, target, {
        blocks: [spotFilterBlock],
        slug: spotFilterSlug.trim(),
        customInstructions: neuroFiltersCustomInstructions.trim() || undefined,
        ...(blockP ? { customInstructionsByBlock: { [spotFilterBlock]: blockP } } : {}),
      });
      const jobRow = await getLocalizationJob(started.jobId);
      setLocalizationJobs((prev) => {
        const byId = new Map(prev.map((j) => [j.id, j] as const));
        byId.set(jobRow.id, jobRow);
        return Array.from(byId.values());
      });
      const existing = window.localStorage.getItem('adminLocalizationJobs');
      let ids: string[] = [];
      try {
        ids = existing ? (JSON.parse(existing) as { ids: string[] }).ids ?? [] : [];
      } catch {
        ids = [];
      }
      if (!ids.includes(started.jobId)) ids.push(started.jobId);
      window.localStorage.setItem('adminLocalizationJobs', JSON.stringify({ ids }));
      registerExpectCompletion([started.jobId]);
      pushLocalizationEvent(`Импорт фильтра (${spotFilterBlock}: ${spotFilterSlug}) ${source} → ${target} запущен.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось запустить');
    } finally {
      setNeuroStarting(false);
    }
  };

  const runSanitizeLocaleRefs = async () => {
    if (!editing) return;
    const code = editing.code.trim().toLowerCase();
    setSpotSanitizeLoading(true);
    setError(null);
    try {
      const r = await sanitizeLocaleGameRefs(code);
      notify(
        r.gamesUpdated > 0
          ? `Ссылки в играх согласованы: обновлено записей игр: ${r.gamesUpdated}.`
          : 'Несоответствий не найдено — игры уже согласованы со справочниками.',
        'success',
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Не удалось выполнить';
      setError(msg);
      notify(msg, 'error');
    } finally {
      setSpotSanitizeLoading(false);
    }
  };

  const importSelectedGames = async () => {
    if (!editing) return;
    const target = editing.code.trim().toLowerCase();
    const source = neuroSourceLocale.trim().toLowerCase();
    if (!source || !target || source === target) {
      setError('Укажите разные локали источника и цели');
      return;
    }
    const slugs = Object.entries(selectedGameSlugs)
      .filter(([, checked]) => checked)
      .map(([slug]) => slug);
    if (slugs.length === 0) {
      setError('Выберите хотя бы одну игру для импорта');
      return;
    }
    if (!geminiConfigured) {
      setError('На сервере не задан OPENAI_API_KEY');
      return;
    }
    setNeuroStarting(true);
    setError(null);
    try {
      const startedRows = await Promise.all(
        slugs.map((slug) =>
          startGameLocalization(source, target, slug, {
            customInstructions: gamesCustomInstructions.trim() || undefined,
          }),
        ),
      );
      const jobRows = await Promise.all(startedRows.map((r) => getLocalizationJob(r.jobId)));
      setLocalizationJobs((prev) => {
        const byId = new Map(prev.map((j) => [j.id, j] as const));
        for (const row of jobRows) byId.set(row.id, row);
        return Array.from(byId.values());
      });
      const existing = window.localStorage.getItem('adminLocalizationJobs');
      let ids: string[] = [];
      try {
        ids = existing ? (JSON.parse(existing) as { ids: string[] }).ids ?? [] : [];
      } catch {
        ids = [];
      }
      for (const row of startedRows) {
        if (!ids.includes(row.jobId)) ids.push(row.jobId);
      }
      window.localStorage.setItem('adminLocalizationJobs', JSON.stringify({ ids }));
      registerExpectCompletion(startedRows.map((r) => r.jobId));
      pushLocalizationEvent(`Импорт игр ${source} → ${target} запущен (${slugs.length}).`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось запустить импорт игр');
    } finally {
      setNeuroStarting(false);
    }
  };

  const startEdit = (loc: LocaleConfig) => {
    setEditing({ ...loc, _originalCode: loc.code } as LocaleConfig & { _originalCode?: string });
    setIsNew(false);
    setCreateStep(1);
    setNeuroSourceLocale('en');
    setNeuroCustomInstructions(basePrompts.translations);
    setNeuroHomeCustomInstructions(basePrompts.home);
    setNeuroFiltersCustomInstructions('');
    setPlatformsPrompt(basePrompts.platforms);
    setFeaturesPrompt(basePrompts.features);
    setSettingsPrompt(basePrompts.settings);
    setTagsPrompt(basePrompts.tags);
    setPromoIconsPrompt(basePrompts.promoIcons);
    setNeuroGenresCustomInstructions(basePrompts.genres);
    setGamesCustomInstructions(basePrompts.games);
    setNeuroAdvancedSections(false);
    setSectionToggles(Object.fromEntries(TRANSLATION_SECTION_KEYS.map((k) => [k, true])));
    setSourceGames([]);
    setSelectedGameSlugs({});
  };

  const startNew = () => {
    setEditing(defaultLocale() as LocaleConfig & { _originalCode?: string });
    setIsNew(true);
    setCreateStep(1);
    setSourceGames([]);
    setSelectedGameSlugs({});
    setNeuroCustomInstructions(basePrompts.translations);
    setNeuroHomeCustomInstructions(basePrompts.home);
    setNeuroGenresCustomInstructions(basePrompts.genres);
    setGamesCustomInstructions(basePrompts.games);
    setPlatformsPrompt(basePrompts.platforms);
    setFeaturesPrompt(basePrompts.features);
    setSettingsPrompt(basePrompts.settings);
    setTagsPrompt(basePrompts.tags);
    setPromoIconsPrompt(basePrompts.promoIcons);
  };

  const startFullInitialization = async () => {
    if (!editing) return;
    const target = editing.code.trim().toLowerCase();
    const source = neuroSourceLocale.trim().toLowerCase();
    if (!source || !target || source === target) {
      setError('Укажите разные локали источника и цели');
      return;
    }
    if (!geminiConfigured) {
      setError('На сервере не задан OPENAI_API_KEY');
      return;
    }
    setNeuroStarting(true);
    setInitInProgress(true);
    setInitReadyForGames(false);
    setError(null);
    try {
      const [homeStarted, translationsStarted, genresStarted, filtersStarted] = await Promise.all([
        startHomeLocalization(source, target, { customInstructions: neuroHomeCustomInstructions.trim() || undefined }),
        startTranslationsLocalization(source, target, { customInstructions: neuroCustomInstructions.trim() || undefined }),
        startGenresLocalization(source, target, { customInstructions: neuroGenresCustomInstructions.trim() || undefined }),
        startFiltersLocalization(source, target, {
          blocks: ['platforms', 'features', 'settings', 'tags', 'promo-icons'],
          customInstructionsByBlock: {
            platforms: platformsPrompt.trim() || undefined,
            features: featuresPrompt.trim() || undefined,
            settings: settingsPrompt.trim() || undefined,
            tags: tagsPrompt.trim() || undefined,
            'promo-icons': promoIconsPrompt.trim() || undefined,
          },
        }),
      ]);
      const started = [homeStarted, translationsStarted, genresStarted, filtersStarted];
      setInitJobIds(started.map((x) => x.jobId));
      const jobRows = await Promise.all(started.map((r) => getLocalizationJob(r.jobId)));
      setLocalizationJobs((prev) => {
        const byId = new Map(prev.map((j) => [j.id, j] as const));
        for (const row of jobRows) byId.set(row.id, row);
        return Array.from(byId.values());
      });
      const existing = window.localStorage.getItem('adminLocalizationJobs');
      let ids: string[] = [];
      try {
        ids = existing ? (JSON.parse(existing) as { ids: string[] }).ids ?? [] : [];
      } catch {
        ids = [];
      }
      for (const row of started) {
        if (!ids.includes(row.jobId)) ids.push(row.jobId);
      }
      window.localStorage.setItem('adminLocalizationJobs', JSON.stringify({ ids }));
      registerExpectCompletion(started.map((x) => x.jobId));
      pushLocalizationEvent(`Полная инициализация ${source} → ${target} запущена.`);
    } catch (e) {
      setInitInProgress(false);
      setError(e instanceof Error ? e.message : 'Не удалось запустить полную инициализацию');
    } finally {
      setNeuroStarting(false);
    }
  };

  const removeLocale = (code: string) => {
    if (!window.confirm(`Удалить локаль "${code}"? Будет удалена запись в конфиге и файлы данных (игры, главная, переводы) для этой локали.`)) return;
    setSaving(true);
    setError(null);
    deleteLocale(code)
      .then(() => setList((prev) => prev.filter((l) => l.code !== code)))
      .catch((e) => setError(e.message))
      .finally(() => setSaving(false));
  };

  const localized = list.filter((l) => setup[l.code]);
  const notLocalized = list.filter((l) => !setup[l.code]);

  if (loading) return <p className="loading">Загрузка…</p>;

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Локали</h1>
        <button type="button" className="btn btn-primary" onClick={startNew}>
          Создать новую локаль
        </button>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {geminiConfigured === false && (
        <div className="alert alert-error">
          Переменная OPENAI_API_KEY не задана на backend — нейроперевод недоступен.
        </div>
      )}
      

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 className="card-title">Настроенные локали</h2>
        <p className="form-hint">Есть данные игр и главной страницы. Выберите локаль для редактирования.</p>
        {localized.length === 0 ? (
          <p className="cell-muted">Пока нет настроенных локалей.</p>
        ) : (
          <ul className="list-plain" style={{ listStyle: 'none', padding: 0 }}>
            {localized.map((loc) => (
              <li key={loc.code} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', borderBottom: '1px solid var(--border)', gap: '1rem', flexWrap: 'wrap' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {loc.flagIcon && <img src={loc.flagIcon} alt="" style={{ width: '20px', height: '14px', objectFit: 'cover', borderRadius: '2px', border: '1px solid var(--border)' }} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />}
                  <code>{loc.code}</code> — {loc.name || loc.nativeName || loc.code}
                </span>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => startEdit(loc)}>Изменить</button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate(`/locale/${loc.code}/games`)}>Настройка локали</button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => removeLocale(loc.code)} disabled={saving}>Удалить</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 className="card-title" style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Доступные, но не настроенные</h2>
        <p className="form-hint">Локаль есть в конфиге, но для неё ещё нет данных. Нажмите «Настроить», чтобы перейти к заполнению.</p>
        {notLocalized.length === 0 ? (
          <p className="cell-muted">Нет таких локалей.</p>
        ) : (
          <ul className="list-plain" style={{ listStyle: 'none', padding: 0 }}>
            {notLocalized.map((loc) => (
              <li key={loc.code} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', borderBottom: '1px solid var(--border)', gap: '1rem', flexWrap: 'wrap', opacity: 0.9 }}>
                <span className="cell-muted" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {loc.flagIcon && <img src={loc.flagIcon} alt="" style={{ width: '20px', height: '14px', objectFit: 'cover', borderRadius: '2px', border: '1px solid var(--border)' }} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />}
                  <code>{loc.code}</code> — {loc.name || loc.nativeName || loc.code}
                </span>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={() => startEdit(loc)}>Изменить</button>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => navigate(`/locale/${loc.code}/home`)}>Настройка локали</button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => removeLocale(loc.code)} disabled={saving}>Удалить</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {editing && !isNew && createStep === 1 && (
        <div className="card">
          <h2 className="card-title">{isNew ? 'Новая локаль' : 'Редактирование локали'}</h2>
          {isNew && (
            <p className="form-hint" style={{ marginBottom: '1rem' }}>
              После сохранения из дефолтной локали копируются <code>translations</code> и главная страница <code>pages/home</code> (если исходные файлы есть). Игры и фильтры не копируются.
              Нейроперевод UI и справочников — в режиме «Изменить» для уже созданной локали.
            </p>
          )}
          <div className="form-grid form-grid-cols-2">
            <div className="form-group">
              <label className="form-label label-with-hint">
                Код (например en, pt)
                <FieldHint text="Уникальный код локали для URL и данных. 2–10 символов, только строчные буквы, цифры, дефис. Нельзя изменить после создания." />
              </label>
              <input
                className="form-input"
                value={editing.code}
                onChange={(e) => setEditing({ ...editing, code: e.target.value })}
                placeholder="en"
                readOnly={!isNew}
              />
            </div>
            <div className="form-group">
              <label className="form-label label-with-hint">
                Язык
                <FieldHint text="Код языка (часто совпадает с кодом локали). Используется для метаданных и форматирования." />
              </label>
              <input className="form-input" value={editing.language} onChange={(e) => setEditing({ ...editing, language: e.target.value })} placeholder="en" />
            </div>
            <div className="form-group">
              <label className="form-label label-with-hint">
                Название
                <FieldHint text="Название языка по-английски для селектора (например English, German)." />
              </label>
              <input className="form-input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="English" />
            </div>
            <div className="form-group">
              <label className="form-label label-with-hint">
                Название (родное)
                <FieldHint text="Название языка на самом языке (например Deutsch, Español)." />
              </label>
              <input className="form-input" value={editing.nativeName} onChange={(e) => setEditing({ ...editing, nativeName: e.target.value })} placeholder="English" />
            </div>
            <div className="form-group">
              <label className="form-label label-with-hint">
                Статус
                <FieldHint text="active — локаль доступна в селекторе; inactive — скрыта с фронта." />
              </label>
              <select className="form-select" value={editing.status} onChange={(e) => setEditing({ ...editing, status: e.target.value })}>
                <option value="active">active</option>
                <option value="inactive">inactive</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label label-with-hint">
                Локаль fallback
                <FieldHint text="При отсутствии перевода или контента подставляется эта локаль." />
              </label>
              <select className="form-select" value={editing.fallback ?? ''} onChange={(e) => setEditing({ ...editing, fallback: e.target.value || null })}>
                <option value="">—</option>
                {list.filter((l) => l.code !== editing.code).map((l) => (
                  <option key={l.code} value={l.code}>{l.code}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-check label-with-hint">
                <input type="checkbox" checked={!!editing.isDefault} onChange={(e) => setEditing({ ...editing, isDefault: e.target.checked })} />
                Локаль по умолчанию
                <FieldHint text="Если включено, эта локаль подставляется при первом заходе пользователя." />
              </label>
            </div>
            <div style={{ gridColumn: '1 / -1' }}>
              <ImageUploadField
                label="Иконка флага"
                value={editing.flagIcon ?? ''}
                onChange={(url) => setEditing({ ...editing, flagIcon: url || null })}
                gallery="locales"
                subpath={editing.code || undefined}
                filenameHint={editing.code ? `flag-${editing.code}` : 'flag'}
                labelHint="URL или загрузить изображение флага страны. Отображается в селекторе языка."
              />
            </div>
          </div>

          {!isNew && (
            <div style={{ marginTop: '1.5rem', padding: '1rem', border: '1px solid var(--border)', borderRadius: '8px' }}>
              <h3 className="card-title" style={{ fontSize: '1.1rem', marginBottom: '0.75rem' }}>Нейроперевод (OpenAI)</h3>
              <p className="form-hint">
                Целевая локаль: <code>{editing.code}</code>. Базовые правила на сервере; ниже — дополнительные инструкции. Полная замена system — только через API (<code>promptOverride</code>).
              </p>
              <div className="form-grid form-grid-cols-2" style={{ marginTop: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Локаль-источник (тексты)</label>
                  <select
                    className="form-select"
                    value={neuroSourceLocale}
                    onChange={(e) => setNeuroSourceLocale(e.target.value)}
                  >
                    {[...new Set([...list.map((l) => l.code), 'en'])].sort().map((code) => (
                      <option key={code} value={code}>{code}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Цель</label>
                  <input className="form-input" value={editing.code} readOnly />
                </div>
              </div>
              <label className="form-label">Дополнительные инструкции для перевода UI</label>
              <textarea
                className="form-input"
                rows={3}
                value={neuroCustomInstructions}
                onChange={(e) => setNeuroCustomInstructions(e.target.value)}
                placeholder="Необязательно; дополняют базовый промпт"
                style={{ width: '100%', fontFamily: 'inherit' }}
              />
              <label className="form-check label-with-hint" style={{ marginTop: '0.5rem' }}>
                <input type="checkbox" checked={neuroAdvancedSections} onChange={(e) => setNeuroAdvancedSections(e.target.checked)} />
                Выбрать секции вручную
                <FieldHint text="По умолчанию переводятся все секции translations." />
              </label>
              {neuroAdvancedSections && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.5rem' }}>
                  {TRANSLATION_SECTION_KEYS.map((key) => (
                    <label key={key} className="form-check" style={{ margin: 0 }}>
                      <input
                        type="checkbox"
                        checked={!!sectionToggles[key]}
                        onChange={(e) =>
                          setSectionToggles((prev) => ({ ...prev, [key]: e.target.checked }))
                        }
                      />
                      <code>{key}</code>
                    </label>
                  ))}
                </div>
              )}
              <div className="form-actions" style={{ marginTop: '1rem' }}>
                <button type="button" className="btn btn-primary" onClick={() => void startNeuroTranslations()} disabled={neuroStarting || !geminiConfigured}>
                  {neuroStarting ? 'Запуск…' : 'Запустить нейроперевод UI'}
                </button>
              </div>
              <hr style={{ margin: '1.25rem 0', borderColor: 'var(--border)' }} />
              <p className="form-hint">Шаг инициализации: перевод главной страницы pages/home.</p>
              <label className="form-label">Доп. инструкции для главной</label>
              <textarea
                className="form-input"
                rows={2}
                value={neuroHomeCustomInstructions}
                onChange={(e) => setNeuroHomeCustomInstructions(e.target.value)}
                style={{ width: '100%', fontFamily: 'inherit' }}
              />
              <button type="button" className="btn btn-secondary" style={{ marginTop: '0.5rem' }} onClick={() => void startNeuroHome()} disabled={neuroStarting || !geminiConfigured}>
                Локализовать главную
              </button>
              <hr style={{ margin: '1.25rem 0', borderColor: 'var(--border)' }} />
              <p className="form-hint">Справочники фильтров (только поля name): отдельный фоновый job.</p>
              <label className="form-label">Доп. инструкции для фильтров</label>
              <textarea
                className="form-input"
                rows={2}
                value={neuroFiltersCustomInstructions}
                onChange={(e) => setNeuroFiltersCustomInstructions(e.target.value)}
                style={{ width: '100%', fontFamily: 'inherit' }}
              />
              <button type="button" className="btn btn-secondary" style={{ marginTop: '0.5rem' }} onClick={() => void startNeuroFilters()} disabled={neuroStarting || !geminiConfigured}>
                Локализовать фильтры
              </button>
              <hr style={{ margin: '1.25rem 0', borderColor: 'var(--border)' }} />
              <p className="form-hint">Жанры и категории (genres): миграция и локализация текстовых полей.</p>
              <label className="form-label">Доп. инструкции для жанров/категорий</label>
              <textarea
                className="form-input"
                rows={2}
                value={neuroGenresCustomInstructions}
                onChange={(e) => setNeuroGenresCustomInstructions(e.target.value)}
                style={{ width: '100%', fontFamily: 'inherit' }}
              />
              <button type="button" className="btn btn-secondary" style={{ marginTop: '0.5rem' }} onClick={() => void startNeuroGenres()} disabled={neuroStarting || !geminiConfigured}>
                Локализовать жанры/категории
              </button>
              <hr style={{ margin: '1.25rem 0', borderColor: 'var(--border)' }} />
              <h3 className="card-title" style={{ fontSize: '1.05rem', marginBottom: '0.5rem' }}>Точечный импорт справочников</h3>
              <p className="form-hint">
                Перенос одного жанра или одной опции фильтра из локали-источника (<code>{neuroSourceLocale}</code>) в{' '}
                <code>{editing.code}</code> с нейропереводом. Slug совпадает с источником — связи в играх остаются валидными.
              </p>
              <div className="form-grid form-grid-cols-2" style={{ marginTop: '0.75rem', alignItems: 'end' }}>
                <div className="form-group">
                  <label className="form-label">Импортировать жанр</label>
                  <select
                    className="form-select"
                    value={spotGenreSlug}
                    onChange={(e) => setSpotGenreSlug(e.target.value)}
                  >
                    <option value="">— выберите —</option>
                    {spotGenres.map((g) => (
                      <option key={g.slug} value={g.slug}>
                        {g.name} ({g.slug})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-actions">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => void importSpotGenre()}
                    disabled={neuroStarting || !geminiConfigured || !spotGenreSlug}
                  >
                    Импортировать жанр
                  </button>
                </div>
              </div>
              <div className="form-grid form-grid-cols-3" style={{ marginTop: '0.75rem', alignItems: 'end' }}>
                <div className="form-group">
                  <label className="form-label">Раздел фильтра</label>
                  <select
                    className="form-select"
                    value={spotFilterBlock}
                    onChange={(e) => setSpotFilterBlock(e.target.value as FilterOptionType)}
                  >
                    <option value="platforms">Платформы</option>
                    <option value="features">Фичи</option>
                    <option value="settings">Сеттинги</option>
                    <option value="tags">Теги</option>
                    <option value="promo-icons">Промо-иконки</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Элемент</label>
                  <select
                    className="form-select"
                    value={spotFilterSlug}
                    onChange={(e) => setSpotFilterSlug(e.target.value)}
                  >
                    <option value="">— выберите —</option>
                    {spotFilterOptions.map((o) => (
                      <option key={o.slug} value={o.slug}>
                        {o.name} ({o.slug})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-actions">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => void importSpotFilter()}
                    disabled={neuroStarting || !geminiConfigured || !spotFilterSlug}
                  >
                    Импортировать
                  </button>
                </div>
              </div>
              <hr style={{ margin: '1.25rem 0', borderColor: 'var(--border)' }} />
              <h3 className="card-title" style={{ fontSize: '1.05rem', marginBottom: '0.5rem' }}>Согласование игр со справочниками</h3>
              <p className="form-hint">
                Удаляет из игр ссылки на жанры/фильтры, которых нет в файлах этой локали (например после ручного редактирования), и пересчитывает счётчики.
              </p>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ marginTop: '0.35rem' }}
                onClick={() => void runSanitizeLocaleRefs()}
                disabled={spotSanitizeLoading}
              >
                {spotSanitizeLoading ? 'Проверка…' : `Согласовать ссылки в играх (${editing.code})`}
              </button>
              <hr style={{ margin: '1.25rem 0', borderColor: 'var(--border)' }} />
              <p className="form-hint">Шаг 2: импорт игр из одной локали-источника (выберите чекбоксами нужные игры).</p>
              <label className="form-label">Доп. инструкции для импорта игр</label>
              <textarea
                className="form-input"
                rows={2}
                value={gamesCustomInstructions}
                onChange={(e) => setGamesCustomInstructions(e.target.value)}
                style={{ width: '100%', fontFamily: 'inherit' }}
              />
              <div style={{ marginTop: '0.5rem', maxHeight: '220px', overflow: 'auto', border: '1px solid var(--border)', borderRadius: '8px', padding: '0.75rem' }}>
                {sourceGames.length === 0 ? (
                  <p className="form-hint" style={{ margin: 0 }}>Нет игр в выбранной source locale или источник совпадает с целью.</p>
                ) : (
                  sourceGames.map((g) => (
                    <label key={g.slug} className="form-check" style={{ display: 'block', marginBottom: '0.4rem' }}>
                      <input
                        type="checkbox"
                        checked={!!selectedGameSlugs[g.slug]}
                        onChange={(e) => setSelectedGameSlugs((prev) => ({ ...prev, [g.slug]: e.target.checked }))}
                      />
                      <code>{g.slug}</code> — {g.name}
                    </label>
                  ))
                )}
              </div>
              <button type="button" className="btn btn-primary" style={{ marginTop: '0.75rem' }} onClick={() => void importSelectedGames()} disabled={neuroStarting || !geminiConfigured}>
                Импортировать выбранные игры
              </button>
            </div>
          )}

          <div className="form-actions" style={{ marginTop: '1rem' }}>
            <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Сохранение…' : 'Сохранить'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => { setEditing(null); setIsNew(false); setCreateStep(1); }}>
              Отмена
            </button>
          </div>
        </div>
      )}
      {editing && (isNew || createStep > 1) && (
        <>
          <div className="card" style={{ position: 'fixed', inset: 0, zIndex: 100, margin: '1rem', maxHeight: 'calc(100vh - 2rem)', overflow: 'auto' }}>
            <h2 className="page-title" style={{ marginTop: 0 }}>
              {createStep === 1 ? 'Новая локаль: шаг 1/3' : createStep === 2 ? 'Инициализация локали: шаг 2/3' : 'Импорт игр: шаг 3/3'}
            </h2>
            {createStep === 1 && (
              <>
                <p className="form-hint" style={{ marginBottom: '1rem' }}>
                  Создание локали и базовой оболочки. После сохранения доступны шаги нейроинициализации.
                </p>
                <div className="form-grid form-grid-cols-2">
                  <div className="form-group">
                    <label className="form-label">Код</label>
                    <input className="form-input" value={editing.code} onChange={(e) => setEditing({ ...editing, code: e.target.value })} placeholder="de" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Язык</label>
                    <input className="form-input" value={editing.language} onChange={(e) => setEditing({ ...editing, language: e.target.value })} placeholder="de" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Название</label>
                    <input className="form-input" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="German" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Название (родное)</label>
                    <input className="form-input" value={editing.nativeName} onChange={(e) => setEditing({ ...editing, nativeName: e.target.value })} placeholder="Deutsch" />
                  </div>
                </div>
                <div className="form-actions">
                  <button type="button" className="btn btn-primary" onClick={handleCreateAndContinue} disabled={saving}>
                    {saving ? 'Сохранение…' : 'Создать и продолжить'}
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => { setEditing(null); setIsNew(false); setCreateStep(1); }}>
                    Отмена
                  </button>
                </div>
              </>
            )}
            {createStep === 2 && (
              <>
                <p className="form-hint">Цель: <code>{editing.code}</code>. Источник: выберите локаль. На этом шаге запускается полный набор инициализации.</p>
                <div className="form-group">
                  <label className="form-label">Локаль-источник</label>
                  <select className="form-select" value={neuroSourceLocale} onChange={(e) => setNeuroSourceLocale(e.target.value)}>
                    {[...new Set([...list.map((l) => l.code), 'en'])].sort().map((code) => (
                      <option key={code} value={code}>{code}</option>
                    ))}
                  </select>
                </div>
                <label className="form-label">Prompt для главной</label>
                <textarea
                  className="form-input"
                  rows={2}
                  value={neuroHomeCustomInstructions}
                  onChange={(e) => setNeuroHomeCustomInstructions(e.target.value)}
                  onBlur={() => {
                    if (!neuroHomeCustomInstructions.trim()) setNeuroHomeCustomInstructions(basePrompts.home);
                  }}
                />
                <hr style={{ margin: '1rem 0', borderColor: 'var(--border)' }} />
                <label className="form-label">Prompt для translations</label>
                <textarea
                  className="form-input"
                  rows={2}
                  value={neuroCustomInstructions}
                  onChange={(e) => setNeuroCustomInstructions(e.target.value)}
                  onBlur={() => {
                    if (!neuroCustomInstructions.trim()) setNeuroCustomInstructions(basePrompts.translations);
                  }}
                />
                <hr style={{ margin: '1rem 0', borderColor: 'var(--border)' }} />
                <label className="form-label">Prompt для жанров/категорий</label>
                <textarea
                  className="form-input"
                  rows={2}
                  value={neuroGenresCustomInstructions}
                  onChange={(e) => setNeuroGenresCustomInstructions(e.target.value)}
                  onBlur={() => {
                    if (!neuroGenresCustomInstructions.trim()) setNeuroGenresCustomInstructions(basePrompts.genres);
                  }}
                />
                <hr style={{ margin: '1rem 0', borderColor: 'var(--border)' }} />
                <label className="form-label">Prompt для платформ</label>
                <textarea
                  className="form-input"
                  rows={2}
                  value={platformsPrompt}
                  onChange={(e) => setPlatformsPrompt(e.target.value)}
                  onBlur={() => {
                    if (!platformsPrompt.trim()) setPlatformsPrompt(basePrompts.platforms);
                  }}
                />
                <label className="form-label">Prompt для фич</label>
                <textarea
                  className="form-input"
                  rows={2}
                  value={featuresPrompt}
                  onChange={(e) => setFeaturesPrompt(e.target.value)}
                  onBlur={() => {
                    if (!featuresPrompt.trim()) setFeaturesPrompt(basePrompts.features);
                  }}
                />
                <label className="form-label">Prompt для сеттингов</label>
                <textarea
                  className="form-input"
                  rows={2}
                  value={settingsPrompt}
                  onChange={(e) => setSettingsPrompt(e.target.value)}
                  onBlur={() => {
                    if (!settingsPrompt.trim()) setSettingsPrompt(basePrompts.settings);
                  }}
                />
                <label className="form-label">Prompt для тегов</label>
                <textarea
                  className="form-input"
                  rows={2}
                  value={tagsPrompt}
                  onChange={(e) => setTagsPrompt(e.target.value)}
                  onBlur={() => {
                    if (!tagsPrompt.trim()) setTagsPrompt(basePrompts.tags);
                  }}
                />
                <label className="form-label">Prompt для промо-иконок</label>
                <textarea
                  className="form-input"
                  rows={2}
                  value={promoIconsPrompt}
                  onChange={(e) => setPromoIconsPrompt(e.target.value)}
                  onBlur={() => {
                    if (!promoIconsPrompt.trim()) setPromoIconsPrompt(basePrompts.promoIcons);
                  }}
                />
                <div className="form-actions" style={{ marginTop: '1rem' }}>
                  <button type="button" className="btn btn-primary" onClick={() => void startFullInitialization()} disabled={neuroStarting || !geminiConfigured}>
                    {neuroStarting ? 'Запуск…' : 'Запустить полную инициализацию'}
                  </button>
                  <button type="button" className="btn btn-primary" onClick={() => setCreateStep(3)} disabled={!initReadyForGames || initInProgress}>
                    {initInProgress ? 'Инициализация…' : 'Далее: импорт игр'}
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => { setEditing(null); setIsNew(false); setCreateStep(1); }}>Закрыть</button>
                </div>
              </>
            )}
            {createStep === 3 && (
              <>
                <p className="form-hint">Импорт игр после инициализации оболочки локали.</p>
                <div className="form-group">
                  <label className="form-label">Локаль-источник</label>
                  <select className="form-select" value={neuroSourceLocale} onChange={(e) => setNeuroSourceLocale(e.target.value)}>
                    {[...new Set([...list.map((l) => l.code), 'en'])].sort().map((code) => (
                      <option key={code} value={code}>{code}</option>
                    ))}
                  </select>
                </div>
                <label className="form-label">Prompt для импорта игр</label>
                <textarea
                  className="form-input"
                  rows={2}
                  value={gamesCustomInstructions}
                  onChange={(e) => setGamesCustomInstructions(e.target.value)}
                  onBlur={() => {
                    if (!gamesCustomInstructions.trim()) setGamesCustomInstructions(basePrompts.games);
                  }}
                />
                <div style={{ marginTop: '0.5rem', maxHeight: '220px', overflow: 'auto', border: '1px solid var(--border)', borderRadius: '8px', padding: '0.75rem' }}>
                  {sourceGames.map((g) => (
                    <label key={g.slug} className="form-check" style={{ display: 'block', marginBottom: '0.4rem' }}>
                      <input type="checkbox" checked={!!selectedGameSlugs[g.slug]} onChange={(e) => setSelectedGameSlugs((prev) => ({ ...prev, [g.slug]: e.target.checked }))} />
                      <code>{g.slug}</code> — {g.name}
                    </label>
                  ))}
                </div>
                <div className="form-actions" style={{ marginTop: '1rem' }}>
                  <button type="button" className="btn btn-primary" onClick={() => void importSelectedGames()} disabled={neuroStarting || !geminiConfigured}>
                    Импортировать выбранные игры
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => setCreateStep(2)}>Назад</button>
                  <button type="button" className="btn btn-secondary" onClick={() => { setEditing(null); setIsNew(false); setCreateStep(1); }}>Завершить</button>
                </div>
              </>
            )}
          </div>
          <div
            style={{ position: 'fixed', inset: 0, zIndex: 99, background: 'rgba(0,0,0,0.5)' }}
            onClick={() => { setEditing(null); setIsNew(false); setCreateStep(1); }}
            aria-hidden
          />
        </>
      )}
    </>
  );
}
