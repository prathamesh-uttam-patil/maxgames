import { ArrowLeft, Gamepad2, Keyboard, Smartphone } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { ArcadeGameControlHint } from '../types';

export interface PlayStageLayoutProps {
  title: string;
  tagline: string;
  orientationHint: string;
  backTo: string;
  instructions: readonly string[];
  controls: ArcadeGameControlHint;
  reserveOverlayHeight: boolean;
  hudSlot: ReactNode;
  arenaSlot: ReactNode;
  overlaySlot?: ReactNode;
}

export function PlayStageLayout({
  title,
  tagline,
  orientationHint,
  backTo,
  instructions,
  controls,
  reserveOverlayHeight,
  hudSlot,
  arenaSlot,
  overlaySlot,
}: PlayStageLayoutProps) {
  return (
    <div className="space-y-6 short-landscape:space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-3 short-landscape:gap-2">
        <div className="flex flex-wrap items-center gap-3 short-landscape:gap-2">
          <Link
            to={backTo}
            className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-2 text-sm font-semibold text-ink no-underline transition-colors hover:border-accent hover:text-accent-hover short-landscape:px-2.5 short-landscape:py-1 short-landscape:text-xs"
          >
            <ArrowLeft className="h-4 w-4 short-landscape:h-3.5 short-landscape:w-3.5" aria-hidden="true" />
            Back to {title}
          </Link>
          <span className="inline-flex items-center rounded-full bg-lime px-3 py-1 text-xs font-extrabold text-on-lime short-landscape:px-2.5 short-landscape:py-0.5 short-landscape:text-[11px]">
            MaxGames Originals
          </span>
        </div>

        <Link
          to="/"
          className="text-sm font-semibold text-accent no-underline hover:underline short-landscape:text-xs"
        >
          All Games
        </Link>
      </div>

      <section
        aria-labelledby="arcade-stage-heading"
        className="overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--elevation-raised)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 sm:px-5 short-landscape:py-1.5">
          <div>
            <h1
              id="arcade-stage-heading"
              className="font-display text-xl font-extrabold text-ink sm:text-2xl short-landscape:text-base"
            >
              {title}
            </h1>
            <p className="text-xs text-ink-muted sm:text-sm short-landscape:hidden">{tagline}</p>
          </div>
          <span className="rounded-full border border-line bg-surface-subtle px-3 py-1 text-xs font-semibold text-ink-muted short-landscape:px-2.5 short-landscape:py-0.5 short-landscape:text-[11px]">
            {orientationHint}
          </span>
        </div>

        {hudSlot}

        <div
          className={`relative w-full bg-[#14141b] ${
            reserveOverlayHeight
              ? 'min-h-[380px] sm:min-h-[430px] short-landscape:min-h-[268px]'
              : ''
          }`}
        >
          {arenaSlot}
          {overlaySlot}
        </div>
      </section>

      <section
        aria-labelledby="arcade-guide-heading"
        className="grid gap-4 rounded-2xl border border-line bg-surface p-5 sm:grid-cols-2 sm:p-6"
      >
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Gamepad2 className="h-4 w-4 text-accent" aria-hidden="true" />
            <h2
              id="arcade-guide-heading"
              className="text-base font-extrabold text-ink"
            >
              How to Play
            </h2>
          </div>
          <ol className="space-y-2 text-sm text-ink-muted">
            {instructions.map((step, index) => (
              <li key={step} className="flex items-start gap-2.5">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-xs font-bold tabular-nums text-ink">
                  {index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="space-y-3">
          <h2 className="text-base font-extrabold text-ink">Controls</h2>
          <div className="space-y-2.5 text-sm">
            <div className="flex items-start gap-2.5 rounded-xl border border-line bg-surface-subtle p-3">
              <Keyboard
                className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                aria-hidden="true"
              />
              <div>
                <p className="font-bold text-ink">Keyboard</p>
                <p className="text-ink-muted">{controls.keys}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 rounded-xl border border-line bg-surface-subtle p-3">
              <Smartphone
                className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                aria-hidden="true"
              />
              <div>
                <p className="font-bold text-ink">Touch &amp; Mobile</p>
                <p className="text-ink-muted">{controls.touch}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
