import { useState } from 'react';
import { getBaseUrl } from '../api/client';
import { uploadImage, listImages, deleteImage, type GalleryId, type ImageFile } from '../api/images';
import { notify } from '../components/NotificationViewport';

const GALLERIES: { id: GalleryId; label: string; needsSubpath: boolean }[] = [
  { id: 'games', label: 'Игры (основное фото)', needsSubpath: true },
  { id: 'games/screenshots', label: 'Скриншоты игр', needsSubpath: true },
  { id: 'categories', label: 'Иконки категорий', needsSubpath: true },
  { id: 'categories/banners', label: 'Баннеры категорий', needsSubpath: true },
  { id: 'pages/home', label: 'Главная', needsSubpath: false },
];

function imageHref(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const base = getBaseUrl().replace(/\/api\/?$/, '');
  return path.startsWith('/') ? base + path : base + '/' + path;
}

export function ImagesUpload() {
  const [gallery, setGallery] = useState<GalleryId>('pages/home');
  const [subpath, setSubpath] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<{ path: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [list, setList] = useState<ImageFile[]>([]);
  const [listLoading, setListLoading] = useState(false);

  const currentGallery = GALLERIES.find((g) => g.id === gallery);

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    if (currentGallery?.needsSubpath && !subpath.trim()) {
      setError('Для этой галереи нужен subpath (slug)');
      notify('Для этой галереи нужен subpath (slug)', 'error');
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    uploadImage(gallery, file, subpath.trim() || undefined)
      .then((r) => {
        setResult(r);
        notify(`Загружено: ${r.path}`, 'success');
      })
      .catch((e) => {
        setError(e.message);
        notify(e.message, 'error');
      })
      .finally(() => setLoading(false));
  };

  const loadList = () => {
    setListLoading(true);
    setError(null);
    listImages(gallery, subpath.trim() || undefined)
      .then(setList)
      .catch((e) => {
        setError(e.message);
        notify(e.message, 'error');
      })
      .finally(() => setListLoading(false));
  };

  const handleDelete = (path: string) => {
    if (!confirm('Удалить этот файл?')) return;
    deleteImage(path)
      .then(() => {
        notify('Файл удален', 'success');
        loadList();
      })
      .catch((e) => {
        setError(e.message);
        notify(e.message, 'error');
      });
  };

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Изображения</h1>
      </div>
      <div className="card">
        <h2 className="card-title">Загрузка</h2>
        <form onSubmit={handleUpload}>
          <div className="form-grid form-grid-cols-2">
            <div className="form-group">
              <label className="form-label">Галерея</label>
              <select
                className="form-select"
                value={gallery}
                onChange={(e) => { setGallery(e.target.value as GalleryId); setList([]); }}
              >
                {GALLERIES.map((g) => (
                  <option key={g.id} value={g.id}>{g.label}</option>
                ))}
              </select>
            </div>
            {currentGallery?.needsSubpath && (
              <div className="form-group">
                <label className="form-label">Subpath (slug)</label>
                <input
                  className="form-input"
                  value={subpath}
                  onChange={(e) => setSubpath(e.target.value)}
                  placeholder="напр. my-game"
                />
              </div>
            )}
            <div className="form-group" style={{ gridColumn: '1 / -1' }}>
              <label className="form-label">Файл</label>
              <input
                type="file"
                className="form-input"
                accept="image/*,.svg"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </div>
          </div>
          {error && <div className="alert alert-error">{error}</div>}
          {result && <div className="alert alert-success">Загружено: {result.path}</div>}
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={loading || !file}>
              {loading ? 'Загрузка…' : 'Загрузить'}
            </button>
          </div>
        </form>
      </div>
      <div className="card">
        <h2 className="card-title">Файлы в галерее</h2>
        <div className="toolbar">
          <button type="button" className="btn btn-secondary" onClick={loadList} disabled={listLoading}>
            {listLoading ? 'Загрузка…' : 'Показать список'}
          </button>
        </div>
        {list.length > 0 && (
          <ul className="list-plain" style={{ marginTop: '0.75rem' }}>
            {list.map((f) => (
              <li key={f.path}>
                <a href={imageHref(f.path)} target="_blank" rel="noreferrer" className="link">{f.name}</a>
                <button type="button" className="btn btn-danger" onClick={() => handleDelete(f.path)}>Удалить</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
