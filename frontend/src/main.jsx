import React, { useEffect, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Navigate, Route, Routes, matchPath, useLocation } from 'react-router';
import 'leaflet/dist/leaflet.css';
import './styles.css';
import './owner.css';
import './ops.css';
import './usability.css';
import './account.css';
import App from './App.jsx';
import LoginPage from './LoginPage';
import RegisterPage from './RegisterPage';
import { auth } from './api';
import { appRoutes, pageUrl } from './routes';

function Application() {
  const account = useSyncExternalStore(auth.subscribe, auth.getUser);
  const location = useLocation();

  useEffect(() => { auth.restore(); }, []);
  if (account === undefined) return <main className="empty-state" role="status">Oturum kontrol ediliyor…</main>;

  const loginRedirect = <Navigate to="/giris" state={{ from: location.pathname }} replace />;
  const home = account ? pageUrl(account.role) : '/giris';
  const previous = location.state?.from;
  const afterLogin = account && previous && appRoutes.some((route) =>
    route.role === account.role && matchPath(route.path, previous)
  ) ? previous : home;

  return <Routes>
    <Route path="/" element={<Navigate to={home} replace />} />
    <Route path="/giris" element={account ? <Navigate to={afterLogin} replace /> : <LoginPage />} />
    <Route path="/kayit" element={account ? <Navigate to={home} replace /> : <RegisterPage />} />
    {appRoutes.map((route) => (
      <Route key={route.path} path={route.path} element={
        !account ? loginRedirect
          : route.role === account.role ? <App key={account.actor_id} route={route} account={account} />
          : <Navigate to={home} replace />
      } />
    ))}
    <Route path="*" element={<main className="empty-state">
      <h1>Sayfa bulunamadı</h1>
      <Link to={home}>Başlangıca dön</Link>
    </main>} />
  </Routes>;
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode><BrowserRouter><Application /></BrowserRouter></React.StrictMode>,
);
