import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { meta } from '../data/backtest';

/** The platform is two screens: Pools (deposit) and Admin (the book). Everything else supports them. */
const NAV = [
  { to: '/', label: 'Pools', primary: true },
  { to: '/admin', label: 'Admin', primary: true },
  { to: '/protect', label: 'Get covered' },
  { to: '/replay', label: 'Drought replay' },
  { to: '/about', label: 'About' },
];

export function Layout() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="shell">
      <header className="topbar">
        <div className="container topbar__inner">
          <NavLink to="/" className="brand" aria-label="Safra Garantida: pools">
            <img src="./favicon.svg" alt="" width={28} height={28} />
            <span>
              Safra <strong>Garantida</strong>
            </span>
          </NavLink>
          <nav className="nav" aria-label="Main">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  ['nav__link', item.primary ? 'nav__link--primary' : '', isActive ? 'is-active' : '']
                    .filter(Boolean)
                    .join(' ')
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="container main">
        <Outlet />
      </main>
      <footer className="footer">
        <div className="container footer__inner">
          <p>
            Safra Garantida is a prototype, not an offer of insurance or investment. Policies are issued by a licensed
            insurer; investor capital is held in a regulated Fiagro fund. Customers shown are a sample book.
          </p>
          <p>
            Rainfall: {meta.source}, through {meta.data_through}. Fees, loadings and reinsurance cost are assumptions.
          </p>
        </div>
      </footer>
    </div>
  );
}
