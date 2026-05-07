import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getTranslations, updateTranslations } from '../api/translations';
import { FieldHint } from '../components/FieldHint';
import { notify } from '../components/NotificationViewport';

const SECTIONS = [
  { id: 'common', label: 'Общие', description: 'Кнопки и подписи по всему сайту: поиск, «Игры», «Играть», «Скачать», «См. всё», «Ещё», «Назад», «Закрыть», «Меню». И ключ catalog_filter_all — подпись таба «Всё» в каталоге.' },
  { id: 'home', label: 'Главная', description: 'Тексты главной страницы: заголовок и подзаголовок героя, кнопка, блоки «Топ игр», «Категории», «Почему играть», FAQ.' },
  { id: 'blog', label: 'Блог', description: 'Тексты blog-раздела: hero title (blog.title), Find your game, Try this week, Reader’s Choice, sort modal и placeholder поиска.' },
  { id: 'game', label: 'Игра', description: 'Карточка игры: «Об игре», «Обзор», «Особенности», «Факты», «Похожие игры», «Поделиться» и т.п.' },
  { id: 'category', label: 'Категория', description: 'Страница категории: «Игр: N», фильтры, «Нет игр», «Показать результаты», «Сортировка».' },
  { id: 'seo_landing', label: 'SEO лендинг', description: 'Заголовки и описания для SEO-страниц: top_free_games_title/desc, best_mobile_title/desc, best_pc_title/desc.' },
  { id: 'errors', label: 'Ошибки', description: 'Сообщения об ошибках: «Страница не найдена», «Игра не найдена», «Категория не найдена», «Попробовать снова», «На главную».' },
  { id: 'footer', label: 'Подвал', description: 'Ссылки и текст в подвале: «Политика конфиденциальности», «Условия», «Контакты», «© …», «О нас», «Поддержка».' },
  { id: 'meta', label: 'Мета', description: 'Общие SEO: site_name, default_title, default_description — подставляются в title и description страниц.' },
  { id: 'country', label: 'Модалка страны', description: 'Тексты модального окна выбора страны/языка: are_you_from, yes_continue, no_choose_another_country, choose_a_country, enter_a_country, continue.' },
  { id: 'promo', label: 'Promo страница', description: 'Тексты promo-страницы, включая вложенный блок title.first/title.second и кнопки video/info/play.' },
] as const;

type SectionId = (typeof SECTIONS)[number]['id'];

function sectionToRecord(obj: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (value: unknown, prefix: string) => {
    if (typeof value === 'string') {
      out[prefix] = value;
      return;
    }
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return;
    }
    for (const [k, v] of Object.entries(value)) {
      const nextPrefix = prefix ? `${prefix}.${k}` : k;
      walk(v, nextPrefix);
    }
  };
  walk(obj, '');
  return out;
}

function buildPayload(sections: Record<SectionId, Record<string, string>>, locale: string): Record<string, unknown> {
  const out: Record<string, unknown> = { locale };
  for (const { id } of SECTIONS) {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(sections[id])) {
      const key = k.trim();
      if (!key || typeof v !== 'string') continue;
      const parts = key.split('.').map((x) => x.trim()).filter(Boolean);
      if (parts.length === 0) continue;
      let cursor: Record<string, unknown> = clean;
      for (let i = 0; i < parts.length - 1; i++) {
        const part = parts[i];
        const existing = cursor[part];
        if (!existing || typeof existing !== 'object' || Array.isArray(existing)) {
          cursor[part] = {};
        }
        cursor = cursor[part] as Record<string, unknown>;
      }
      cursor[parts[parts.length - 1]] = v;
    }
    out[id] = clean;
  }
  return out;
}

export function PageTranslationsEdit() {
  const { code } = useParams<{ code: string }>();
  const locale = code ?? 'en';
  const [sections, setSections] = useState<Record<SectionId, Record<string, string>>>(() => {
    const init: Record<string, Record<string, string>> = {};
    SECTIONS.forEach((s) => (init[s.id] = {}));
    return init as Record<SectionId, Record<string, string>>;
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<SectionId>('common');

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    getTranslations(locale)
      .then((payload) => {
        const next: Record<string, Record<string, string>> = {};
        SECTIONS.forEach(({ id }) => {
          next[id] = sectionToRecord((payload as Record<string, unknown>)[id]);
        });
        setSections(next as Record<SectionId, Record<string, string>>);
      })
      .catch((e) => {
        setError(e.message);
        notify(e.message, 'error');
      })
      .finally(() => setLoading(false));
  }, [locale]);

  useEffect(() => {
    load();
  }, [load]);

  const setSectionKeys = useCallback((sectionId: SectionId, entries: Record<string, string>) => {
    setSections((prev) => ({ ...prev, [sectionId]: entries }));
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const payload = buildPayload(sections, locale);
    updateTranslations(locale, payload)
      .then(() => {
        notify(`Переводы ${locale} сохранены`, 'success');
        setSaving(false);
      })
      .catch((e) => {
        setError(e.message);
        notify(e.message, 'error');
        setSaving(false);
      });
  };

  if (loading) return <p className="loading">Загрузка…</p>;
  if (error && Object.keys(sections.common).length === 0 && !loading) {
    return (
      <div className="card">
        <div className="alert alert-error">{error}</div>
      </div>
    );
  }

  const current = sections[activeSection];
  const entries = Object.entries(current);

  return (
    <>
      <div className="page-header">
        <Link to={`/locale/${locale}/home`} className="breadcrumb">← Главная</Link>
        <h1 className="page-title">Переводы UI — {locale}</h1>
      </div>

      <div className="card" style={{ marginBottom: '1rem', background: 'var(--bg-hint, #f0f4ff)', border: '1px solid var(--border, #cbd5e1)' }}>
        <h3 className="form-label" style={{ marginTop: 0 }}>Для новой локали</h3>
        <p className="form-hint" style={{ marginBottom: '0.5rem' }}>
          Здесь задаются <strong>тексты интерфейса сайта</strong> на выбранном языке: кнопки, подписи, сообщения об ошибках, SEO. Каждый раздел ниже — группа ключей для определённого экрана или блока.
        </p>
        <p className="form-hint" style={{ marginBottom: 0 }}>
          Чтобы не вводить ключи с нуля: откройте переводы другой локали (например en), посмотрите ключи в каждом разделе, затем переключитесь на новую локаль и добавьте те же ключи с переводами на нужный язык.
        </p>
      </div>

      <div className="card">
        <p className="form-hint">
          Редактирование по разделам. В каждом разделе — пары <strong>ключ → значение</strong> (только строки). Секция «locale» на бэкенде подставляется автоматически.
        </p>
        <p className="form-hint" style={{ marginTop: '0.25rem' }}>
          Для подписи таба «Всё» в каталоге игр добавьте в разделе <strong>Общие</strong> ключ <code>catalog_filter_all</code> (например «Game catalog» или «Кatalóg hier»).
        </p>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleSave}>
          <div className="form-group">
            <label className="form-label label-with-hint">
              Раздел
              <FieldHint text="Выберите раздел — ниже показывается подсказка, где эти ключи используются на сайте." />
            </label>
            <select
              className="form-select"
              value={activeSection}
              onChange={(e) => setActiveSection(e.target.value as SectionId)}
              style={{ maxWidth: '320px' }}
            >
              {SECTIONS.map((s) => (
                <option key={s.id} value={s.id}>{s.label} ({s.id})</option>
              ))}
            </select>
            <p className="form-hint" style={{ marginTop: '0.35rem', marginBottom: 0 }}>
              {SECTIONS.find((s) => s.id === activeSection)?.description}
            </p>
          </div>

          <div className="form-group">
            <label className="form-label">Ключи и значения — «{SECTIONS.find((s) => s.id === activeSection)?.label}»</label>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Ключ</th>
                    <th>Значение</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map(([key, value]) => (
                    <tr key={key}>
                      <td>
                        <input
                          type="text"
                          className="form-input"
                          value={key}
                          readOnly
                          placeholder="ключ"
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          className="form-input"
                          value={value}
                          onChange={(e) => {
                            const next = { ...current, [key]: e.target.value };
                            setSectionKeys(activeSection, next);
                          }}
                          placeholder="значение"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Сохранение…' : 'Сохранить'}
            </button>
            <button type="button" className="btn btn-secondary" onClick={load}>
              Перезагрузить с сервера
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
