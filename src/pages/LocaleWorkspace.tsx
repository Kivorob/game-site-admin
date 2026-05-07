import { Outlet, useParams, Link, NavLink } from 'react-router-dom';

export function LocaleWorkspace() {
  const { code } = useParams<{ code: string }>();

  if (!code) return null;

  return (
    <>
      <div className="page-header page-header-with-nav">
        <div className="page-header-left">
          <Link to="/" className="breadcrumb">← Локали</Link>
          <span className="page-title page-title-inline">Локаль: {code}</span>
        </div>
        <nav className="locale-nav">
          <NavLink to={`/locale/${code}/games`} className={({ isActive }) => `locale-nav-link ${isActive ? 'active' : ''}`}>Игры</NavLink>
          <NavLink to={`/locale/${code}/blog`} className={({ isActive }) => `locale-nav-link ${isActive ? 'active' : ''}`}>Блог</NavLink>
          <NavLink to={`/locale/${code}/home`} className={({ isActive }) => `locale-nav-link ${isActive ? 'active' : ''}`}>Главная</NavLink>
          <NavLink to={`/locale/${code}/translations`} className={({ isActive }) => `locale-nav-link ${isActive ? 'active' : ''}`}>Переводы</NavLink>
          <NavLink to={`/locale/${code}/filters`} className={({ isActive }) => `locale-nav-link ${isActive ? 'active' : ''}`}>Фильтры</NavLink>
        </nav>
      </div>
      <Outlet />
    </>
  );
}
