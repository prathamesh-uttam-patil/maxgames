import type { ReactNode } from 'react';

export interface SectionHeaderProps {
  id?: string;
  title: string;
  subtitle?: string;
  accent?: 'violet' | 'lime' | 'coral';
  action?: ReactNode;
}

const ACCENT_DOT: Record<NonNullable<SectionHeaderProps['accent']>, string> = {
  violet: 'bg-accent',
  lime: 'bg-lime',
  coral: 'bg-coral',
};

export function SectionHeader({
  id,
  title,
  subtitle,
  accent = 'violet',
  action,
}: SectionHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <span
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${ACCENT_DOT[accent]}`}
            aria-hidden="true"
          />
          <h2 id={id} className="text-xl font-extrabold text-ink sm:text-2xl">
            {title}
          </h2>
        </div>
        {subtitle ? <p className="text-sm text-ink-muted">{subtitle}</p> : null}
      </div>

      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
