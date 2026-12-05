import { Menu, Search, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useFavorites } from '../hooks/useFavorites';
import { BrandLogo } from './BrandLogo';
import { MobileNavigation } from './MobileNavigation';
import { ThemeToggle } from './ThemeToggle';

const DESKTOP_NAV = [
  { to: '/', label: 'Discover', end: true },
  { to: '/favorites', label: 'Favorites', end: false },
  { to: '/about', label: 'About', end: false },
] as const;

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const searchJumpTimerRef = useRef<number | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { favoritesCount } = useFavorites();

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    return () => {
      if (searchJumpTimerRef.current !== null) {
        window.clearTimeout(searchJumpTimerRef.current);
      }
    };
  }, []);

  const handleCloseMenu = useCallback(() => {
    setMobileMenuOpen(false);
    menuButtonRef.current?.focus();
  }, []);

  const handleSearchJump = useCallback(() => {
    const focusSearch = () => {
      const searchInput = document.getElementById('discovery-search');
      const section = document.getElementById('discover-catalogue');
      const prefersReducedMotion =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (section && typeof section.scrollIntoView === 'function') {
        section.scrollIntoView({
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
          block: 'start',
        });
      }
      if (searchInput instanceof HTMLInputElement) {
        searchInput.focus({ preventScroll: true });
      }
    };

    if (searchJumpTimerRef.current !== null) {
      window.clearTimeout(searchJumpTimerRef.current);
      searchJumpTimerRef.current = null;
    }

    if (location.pathname !== '/') {
      navigate('/');
      searchJumpTimerRef.current = window.setTimeout(() => {
        searchJumpTimerRef.current = null;
        focusSearch();
      }, 60);
    } else {
      focusSearch();
    }
  }, [location.pathname, navigate]);

  return (
    <header className="sticky top-0 z-40">
      <div className="relative z-40 border-b border-line bg-surface">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
          <div className="flex shrink-0 items-center gap-4 lg:gap-6">
            <BrandLogo />

            <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
              {DESKTOP_NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold no-underline transition-colors lg:px-3.5 ${
                      isActive
                        ? 'bg-surface-subtle text-accent-hover'
                        : 'text-ink-muted hover:bg-surface-subtle hover:text-ink'
                    }`
                  }
                >
                  <span>{item.label}</span>
                  {item.to === '/favorites' && favoritesCount > 0 ? (
                    <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-coral px-1.5 py-0.5 text-[11px] font-bold leading-none tabular-nums text-on-coral">
                      {favoritesCount}
                      <span className="sr-only"> saved</span>
                    </span>
                  ) : null}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleSearchJump}
              aria-label="Search games"
              title="Search games"
              className="hidden items-center gap-2 rounded-full border border-line bg-surface-subtle px-2.5 py-1.5 text-xs font-semibold text-ink-muted transition-colors hover:border-line-strong hover:text-ink md:inline-flex lg:px-3.5"
            >
              <Search className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              <span className="hidden lg:inline">Search</span>
            </button>

            <ThemeToggle />

            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-panel"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface-subtle text-ink transition-colors hover:border-line-strong md:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      <MobileNavigation
        isOpen={mobileMenuOpen}
        onClose={handleCloseMenu}
        onSearchJump={handleSearchJump}
      />
    </header>
  );
}
