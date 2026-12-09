import { NavLink, Outlet } from 'react-router';

const NAVIGATION = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/organizations', label: 'Organizations', end: false },
  { to: '/contacts', label: 'Contacts', end: false },
  { to: '/deals', label: 'Deals', end: false },
  { to: '/pipeline', label: 'Pipeline', end: false },
];

export function Layout() {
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
          <span className="saved">
            <i aria-hidden="true" />
            Saved on this computer
          </span>
        </div>
      </header>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
