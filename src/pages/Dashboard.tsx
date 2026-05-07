import { Link } from 'react-router-dom';

export function Dashboard() {
  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Обзор</h1>
      </div>
      <p className="card" style={{ marginBottom: '1rem' }}>
        Управление контентом и изображениями через API бэкенда. Начните с раздела <Link to="/locales" className="link">Локали</Link>: выберите существующую или добавьте новую, затем работайте с играми и главной страницей для нужной локали.
      </p>
      <div className="card">
        <h2 className="card-title">Разделы</h2>
        <ul className="list-plain" style={{ border: 'none' }}>
          <li style={{ border: 'none', padding: '0.75rem 0' }}>
            <Link to="/locales" className="link">Локали</Link>
            <span className="cell-muted">— выбор или добавление локали</span>
          </li>
          <li style={{ border: 'none', padding: '0.75rem 0' }}>
            <Link to="/games" className="link">Игры</Link>
            <span className="cell-muted">— список и редактирование по локали</span>
          </li>
          <li style={{ border: 'none', padding: '0.75rem 0' }}>
            <Link to="/categories" className="link">Категории</Link>
            <span className="cell-muted">— категории каталога, переводы по локалям</span>
          </li>
          <li style={{ border: 'none', padding: '0.75rem 0' }}>
            <Link to="/pages/home/en" className="link">Главная</Link>
            <span className="cell-muted">— контент главной страницы</span>
          </li>
          <li style={{ border: 'none', padding: '0.75rem 0' }}>
            <Link to="/images" className="link">Изображения</Link>
            <span className="cell-muted">— загрузка по галереям</span>
          </li>
          <li style={{ border: 'none', padding: '0.75rem 0' }}>
            <Link to="/backups" className="link">Бэкапы</Link>
            <span className="cell-muted">— восстановление по сущностям (перед каждым сохранением создаётся бэкап)</span>
          </li>
        </ul>
        <p className="cell-muted" style={{ marginTop: '1rem', fontSize: '0.875rem' }}>
          API: <code>{import.meta.env.VITE_API_URL || '/api'}</code>
        </p>
      </div>
    </>
  );
}
