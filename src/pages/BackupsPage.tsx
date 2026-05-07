import { useEffect, useState } from 'react';
import {
  listLocaleBackups,
  backupLocale,
  backupAllLocales,
  restoreLocaleBackup,
  getBackupPreview,
  getBackupSchedule,
  type LocaleBackupItem,
} from '../api/backups';
import { getLocales } from '../api/locales';
import { notify } from '../components/NotificationViewport';

const PREVIEW_KEYS = [
  'games',
  'genres',
  'platforms',
  'features',
  'settings',
  'promo-icons',
  'cta-icons',
  'key-feature-templates',
  'home',
  'translations',
] as const;

export function BackupsPage() {
  const [locale, setLocale] = useState('en');
  const [locales, setLocales] = useState<{ code: string }[]>([]);
  const [backups, setBackups] = useState<LocaleBackupItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [restoring, setRestoring] = useState<string | null>(null);
  const [creating, setCreating] = useState<'locale' | 'all' | null>(null);
  const [backupName, setBackupName] = useState('');
  const [preview, setPreview] = useState<{ locale: string; timestamp: string; data: Record<string, unknown> } | null>(null);
  const [previewKey, setPreviewKey] = useState<string>(PREVIEW_KEYS[0]);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [schedule, setSchedule] = useState<{ enabled: boolean; cron: string } | null>(null);

  useEffect(() => {
    getLocales()
      .then((list) => setLocales(list.map((l) => ({ code: l.code }))))
      .catch(() => setLocales([{ code: 'en' }, { code: 'pt' }, { code: 'sk' }]));
    getBackupSchedule().then(setSchedule).catch(() => setSchedule(null));
  }, []);

  const loadBackups = () => {
    setLoading(true);
    setError(null);
    listLocaleBackups(locale)
      .then(setBackups)
      .catch((e) => {
        setError(e.message);
        notify(e.message, 'error');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (locale) loadBackups();
  }, [locale]);

  const handleBackupLocale = () => {
    setCreating('locale');
    setError(null);
    backupLocale(locale, backupName.trim() || undefined)
      .then(() => {
        notify(`Бэкап локали ${locale} создан`, 'success');
        loadBackups();
      })
      .catch((e) => {
        setError(e.message);
        notify(e.message, 'error');
      })
      .finally(() => setCreating(null));
  };

  const handleBackupAll = () => {
    setCreating('all');
    setError(null);
    backupAllLocales(backupName.trim() || undefined)
      .then(() => {
        notify('Глобальный бэкап создан', 'success');
        loadBackups();
      })
      .catch((e) => {
        setError(e.message);
        notify(e.message, 'error');
      })
      .finally(() => setCreating(null));
  };

  const handleRestore = (timestamp: string) => {
    if (!confirm(`Восстановить локаль "${locale}" из бэкапа ${timestamp}? Текущие данные локали будут перезаписаны.`)) return;
    setRestoring(timestamp);
    setError(null);
    restoreLocaleBackup(locale, timestamp)
      .then(() => {
        notify(`Локаль ${locale} восстановлена`, 'success');
        setRestoring(null);
      })
      .catch((e) => {
        setError(e.message);
        notify(e.message, 'error');
        setRestoring(null);
      });
  };

  const handlePreview = (b: LocaleBackupItem) => {
    setPreviewLoading(true);
    setError(null);
    getBackupPreview(b.locale, b.timestamp)
      .then((data) => {
        setPreview({ locale: b.locale, timestamp: b.timestamp, data });
        setPreviewKey(PREVIEW_KEYS[0]);
      })
      .catch((e) => {
        setError(e.message);
        notify(e.message, 'error');
      })
      .finally(() => setPreviewLoading(false));
  };

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Бэкапы по локалям</h1>
      </div>
      <div className="card">
        <p className="cell-muted" style={{ marginBottom: '0.5rem' }}>
          Бэкап сохраняет все данные локали: игры, категории (жанры), платформы, фичи, сеттинги, промо-иконки, главная, переводы. Выберите локаль и создайте бэкап или восстановитесь из списка.
        </p>
        {schedule && (
          <p className="cell-muted" style={{ marginBottom: '1rem', fontSize: '0.9rem' }}>
            {schedule.enabled
              ? `Автобэкап раз в сутки включён (cron: ${schedule.cron}). Бэкапы с именем auto-YYYY-MM-DD появляются в списке ниже — их можно просматривать и восстанавливать как и ручные.`
              : 'Автобэкап выключен. Чтобы включить ежедневный бэкап всех локалей, задайте на сервере BACKUP_AUTO_DAILY=true и при необходимости BACKUP_CRON (по умолчанию 3:00).'}
          </p>
        )}
        <div className="form-grid form-grid-cols-2" style={{ marginBottom: '1rem' }}>
          <div className="form-group">
            <label className="form-label">Локаль</label>
            <select
              className="form-select"
              value={locale}
              onChange={(e) => setLocale(e.target.value)}
            >
              {locales.map((l) => (
                <option key={l.code} value={l.code}>{l.code}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Имя бэкапа (необязательно)</label>
            <input
              type="text"
              className="form-input"
              value={backupName}
              onChange={(e) => setBackupName(e.target.value)}
              placeholder="например: before-migration или оставить пустым для даты"
              maxLength={64}
            />
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleBackupLocale}
            disabled={!!creating}
          >
            {creating === 'locale' ? 'Создание…' : 'Создать бэкап этой локали'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleBackupAll}
            disabled={!!creating}
          >
            {creating === 'all' ? 'Создание…' : 'Глобальный бэкап (все локали)'}
          </button>
          <button type="button" className="btn btn-outline" onClick={loadBackups} disabled={loading}>
            {loading ? 'Загрузка…' : 'Обновить список'}
          </button>
        </div>
        {error && <div className="alert alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}
        {!loading && backups.length > 0 && (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Локаль</th>
                  <th>Дата/время</th>
                  <th>Имя (timestamp)</th>
                  <th style={{ width: '200px' }}></th>
                </tr>
              </thead>
              <tbody>
                {backups.map((b) => (
                  <tr key={`${b.locale}-${b.timestamp}`}>
                    <td><strong>{b.locale}</strong></td>
                    <td className="cell-muted">{b.createdAt}</td>
                    <td><code>{b.timestamp}</code></td>
                    <td className="cell-actions">
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        disabled={previewLoading}
                        onClick={() => handlePreview(b)}
                      >
                        Просмотр
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={restoring === b.timestamp}
                        onClick={() => handleRestore(b.timestamp)}
                      >
                        {restoring === b.timestamp ? '…' : 'Восстановить'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && backups.length === 0 && (
          <p className="cell-muted" style={{ marginTop: '0.5rem' }}>Бэкапов для выбранной локали пока нет.</p>
        )}
      </div>

      {preview && (
        <div
          className="card"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            margin: '1rem',
            maxHeight: 'calc(100vh - 2rem)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem', flexShrink: 0 }}>
            <h2 className="page-title" style={{ margin: 0 }}>
              Бэкап: {preview.locale} / {preview.timestamp}
            </h2>
            <button type="button" className="btn btn-secondary" onClick={() => setPreview(null)}>
              Закрыть
            </button>
          </div>
          <div style={{ flexShrink: 0, marginBottom: '0.5rem' }}>
            <label className="form-label">Файл: </label>
            <select
              className="form-select"
              value={previewKey}
              onChange={(e) => setPreviewKey(e.target.value)}
              style={{ width: 'auto', display: 'inline-block', marginLeft: '0.5rem' }}
            >
              {PREVIEW_KEYS.map((k) => (
                <option key={k} value={k}>{k}.json</option>
              ))}
            </select>
          </div>
          <pre
            style={{
              flex: 1,
              overflow: 'auto',
              margin: 0,
              padding: '1rem',
              background: '#1e1e1e',
              color: '#d4d4d4',
              fontSize: '0.85rem',
              borderRadius: 4,
            }}
          >
            {JSON.stringify(preview.data[previewKey] ?? null, null, 2)}
          </pre>
        </div>
      )}
      {preview && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99,
            background: 'rgba(0,0,0,0.5)',
          }}
          onClick={() => setPreview(null)}
          aria-hidden
        />
      )}
    </>
  );
}
