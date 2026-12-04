import { NavLink } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';

const DISCOVERY_LINKS = [
  { to: '/', label: 'Discover', end: true },
  { to: '/favorites', label: 'Favorites', end: false },
] as const;

const INFO_LINKS = [
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
  { to: '/privacy', label: 'Privacy' },
  { to: '/terms', label: 'Terms' },
] as const;

export function Footer() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-12">
        <div className="space-y-3 md:col-span-6">
          <BrandLogo />
          <p className="max-w-sm text-sm leading-relaxed text-ink-muted">
            Discover great games. Play instantly. Have fun. Curated browser-game discovery with
            honest catalogue previews and clean navigation.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-6 sm:gap-8 md:col-span-6 md:justify-items-end">
          <nav aria-label="Explore links" className="space-y-2.5">
            <h2 className="text-xs font-bold tracking-wider text-ink uppercase">Explore</h2>
            <ul className="space-y-1 text-sm">
              {DISCOVERY_LINKS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `inline-flex py-1 font-medium no-underline transition-colors ${
                        isActive ? 'text-accent underline underline-offset-4' : 'text-ink-muted hover:text-ink'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Company and legal links" className="space-y-2.5">
            <h2 className="text-xs font-bold tracking-wider text-ink uppercase">MaxGames</h2>
            <ul className="space-y-1 text-sm">
              {INFO_LINKS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    className={({ isActive }) =>
                      `inline-flex py-1 font-medium no-underline transition-colors ${
                        isActive ? 'text-accent underline underline-offset-4' : 'text-ink-muted hover:text-ink'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-ink-muted sm:px-6">
          <p>MaxGames · Curated Browser Game Discovery</p>
          <p>Catalogue previews only in Phase 1</p>
        </div>
      </div>
    </footer>
  );
}
