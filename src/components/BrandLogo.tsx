import { Link } from 'react-router-dom';

export function BrandLogo() {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-2.5 rounded-lg py-1 pr-2 no-underline transition-opacity hover:opacity-90"
      aria-label="MaxGames home"
    >
      <svg
        width="32"
        height="32"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="64" height="64" rx="16" fill="var(--accent-primary)" />
        <path
          d="M17 44V20L27.5 31.5L38 20V44"
          stroke="var(--accent-on-primary)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M46 21L53 28L46 35"
          stroke="var(--accent-lime)"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="48.5" cy="43.5" r="4" fill="var(--accent-coral)" />
      </svg>
      <span className="font-display text-lg font-extrabold tracking-tight text-ink">
        MAX<span className="text-accent">GAMES</span>
      </span>
    </Link>
  );
}
