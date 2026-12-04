import { SearchX } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  actionTo?: string;
  icon?: ReactNode;
  headingLevel?: 'h1' | 'h2' | 'h3';
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  actionTo,
  icon,
  headingLevel = 'h2',
}: EmptyStateProps) {
  const HeadingTag = headingLevel;
  const headingClass =
    headingLevel === 'h1'
      ? 'mt-4 text-2xl font-extrabold text-ink sm:text-3xl'
      : 'mt-4 text-lg font-extrabold text-ink';

  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center rounded-2xl border border-line bg-surface px-6 py-12 text-center"
    >
      <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-subtle text-accent">
        {icon ?? <SearchX className="h-6 w-6" aria-hidden="true" />}
      </div>
      <HeadingTag className={headingClass}>{title}</HeadingTag>
      <p className="mt-1.5 max-w-md text-sm text-ink-muted">{description}</p>

      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover"
        >
          {actionLabel}
        </button>
      ) : null}

      {actionLabel && !onAction && actionTo ? (
        <Link
          to={actionTo}
          className="mt-5 inline-flex items-center rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent no-underline transition-colors hover:bg-accent-hover"
        >
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}
