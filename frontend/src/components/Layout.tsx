import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router';

const THEME_STORAGE_KEY = 'accountable-theme';

const NAVIGATION = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/organizations', label: 'Organizations', end: false },
  { to: '/contacts', label: 'Contacts', end: false },
  { to: '/deals', label: 'Deals', end: false },
  { to: '/pipeline', label: 'Pipeline', end: false },
];

export function Layout() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark'
      ? 'dark'
      : 'light',
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function toggleTheme() {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    setTheme(nextTheme);
  }

  return (
    <div className="app">
      <header className="masthead">
        <NavLink to="/" className="brand" aria-label="Accountable home">
          <span className="brand-mark" aria-hidden="true">
            a
          </span>
          Accountable
        </NavLink>
        <nav className="nav" aria-label="Main">
          {NAVIGATION.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="mast-right">
          <button
            type="button"
            className="theme-toggle"
            aria-pressed={theme === 'dark'}
            onClick={toggleTheme}
          >
            Dark mode
          </button>
          <span className="saved">
            <i aria-hidden="true" />
            Saved locally
          </span>
        </div>
      </header>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
