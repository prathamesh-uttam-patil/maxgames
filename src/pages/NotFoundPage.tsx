import { Link } from 'react-router-dom';
import { usePageMeta } from '../hooks/usePageMeta';

export function NotFoundPage() {
  usePageMeta(
    'Page Not Found | MaxGames',
    'The requested MaxGames URL does not exist. Return to the discovery homepage.'
  );

  return (
    <section className="mx-auto max-w-lg rounded-2xl border border-line bg-surface p-8 text-center">
      <span className="inline-flex rounded-full bg-coral px-3 py-1 text-xs font-bold text-on-coral">
        404 · Not Found
      </span>
      <h1 className="mt-4 text-2xl font-extrabold text-ink sm:text-3xl">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-ink-muted">
        That MaxGames URL does not exist or may have moved. Jump back to the discovery homepage to
        keep browsing.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex items-center rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent no-underline transition-colors hover:bg-accent-hover"
      >
        Back to MaxGames Home
      </Link>
    </section>
  );
}
