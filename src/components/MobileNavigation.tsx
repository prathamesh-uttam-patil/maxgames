import { AnimatePresence, motion } from 'framer-motion';
import { Search, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { useFavorites } from '../hooks/useFavorites';

export interface MobileNavigationProps {
  isOpen: boolean;
  onClose: () => void;
  onSearchJump: () => void;
}

const MOBILE_LINKS = [
  { to: '/', label: 'Discover', end: true },
  { to: '/favorites', label: 'Favorites', end: false },
  { to: '/about', label: 'About', end: false },
  { to: '/contact', label: 'Contact', end: false },
] as const;

export function MobileNavigation({
  isOpen,
  onClose,
  onSearchJump,
}: MobileNavigationProps) {
  const { favoritesCount } = useFavorites();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 0);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }

      if (event.key !== 'Tab' || !panelRef.current) {
        return;
      }

      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      if (focusable.length === 0) {
        return;
      }

      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !panelRef.current.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !panelRef.current.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen ? (
        <>
          <motion.div
            key="mobile-nav-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-30 bg-black/40 md:hidden"
            aria-hidden="true"
            onClick={onClose}
          />
          <motion.div
            ref={panelRef}
            key="mobile-nav-panel"
            id="mobile-nav-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="absolute inset-x-0 top-full z-50 max-h-[calc(100vh-4.5rem)] overflow-y-auto overscroll-contain border-b border-line bg-surface px-4 py-4 shadow-[var(--elevation-raised)] md:hidden"
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-bold tracking-wider text-ink-muted uppercase">
                Navigation
              </span>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface-subtle text-ink hover:border-line-strong"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <nav aria-label="Mobile links" className="flex flex-col gap-1">
              {MOBILE_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-semibold no-underline transition-colors ${
                      isActive
                        ? 'bg-accent text-on-accent'
                        : 'text-ink hover:bg-surface-subtle'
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

            <button
              type="button"
              onClick={() => {
                onClose();
                onSearchJump();
              }}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-line-strong bg-surface-subtle px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent-hover"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              Search games
            </button>
          </motion.div>
        </>
      ) : null}
    </AnimatePresence>
  );
}
