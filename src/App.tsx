import { Routes, Route, Link, NavLink, Navigate, useLocation } from 'react-router-dom';
import { getToken, clearToken } from './api/auth';
import { GamesList } from './pages/GamesList';
import { GameEdit } from './pages/GameEdit';
import { GameCreate } from './pages/GameCreate';
import { CategoryCreate } from './pages/CategoryCreate';
import { CategoryEdit } from './pages/CategoryEdit';
import { FiltersPage } from './pages/FiltersPage';
import { PageHomeEdit } from './pages/PageHomeEdit';
import { PageTranslationsEdit } from './pages/PageTranslationsEdit';
import { ImagesUpload } from './pages/ImagesUpload';
import { BackupsPage } from './pages/BackupsPage';
import { LocalesPage } from './pages/LocalesPage';
import { LocaleWorkspace } from './pages/LocaleWorkspace';
import { LoginPage } from './pages/LoginPage';
import { NotificationViewport } from './components/NotificationViewport';
import { BlogList } from './pages/BlogList';
import { BlogCreate } from './pages/BlogCreate';
import { BlogEdit } from './pages/BlogEdit';

function ProtectedApp() {
  const token = getToken();
  const location = useLocation();
  if (!token && location.pathname !== '/login') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return (
    <div className="app">
      <header className="header">
        <nav>
          <Link to="/" className="brand">Админка</Link>
          <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} end>Локали</NavLink>
          <NavLink to="/images" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>Изображения</NavLink>
          <NavLink to="/backups" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>Бэкапы</NavLink>
          <button type="button" className="btn btn-secondary" style={{ marginLeft: 'auto' }} onClick={() => { clearToken(); window.location.href = '/login'; }}>Выйти</button>
        </nav>
      </header>
      <main className="main">
        <Routes>
          <Route path="/" element={<LocalesPage />} />
          <Route path="/locale/:code" element={<LocaleWorkspace />}>
            <Route index element={<Navigate to="games" replace />} />
            <Route path="games" element={<GamesList />} />
            <Route path="games/new" element={<GameCreate />} />
            <Route path="games/:slug" element={<GameEdit />} />
            <Route path="home" element={<PageHomeEdit />} />
            <Route path="translations" element={<PageTranslationsEdit />} />
            <Route path="filters" element={<FiltersPage />} />
            <Route path="blog" element={<BlogList />} />
            <Route path="blog/new" element={<BlogCreate />} />
            <Route path="blog/:slug" element={<BlogEdit />} />
            <Route path="categories" element={<Navigate to="../filters?type=genres" replace />} />
            <Route path="categories/new" element={<CategoryCreate />} />
            <Route path="categories/:slug" element={<CategoryEdit />} />
          </Route>
          <Route path="/images" element={<ImagesUpload />} />
          <Route path="/backups" element={<BackupsPage />} />
        </Routes>
      </main>
      <NotificationViewport />
    </div>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/*" element={<ProtectedApp />} />
    </Routes>
  );
}

export default App;
