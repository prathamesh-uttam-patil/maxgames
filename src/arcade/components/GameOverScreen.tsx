import { ArrowLeft, RotateCcw, Trophy } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import type { ArcadeHudConfig, GameSnapshot } from '../types';

export interface GameOverScreenProps {
  title: string;
  snapshot: GameSnapshot;
  hud?: ArcadeHudConfig;
  backTo: string;
  onRestart: () => void;
}

export function GameOverScreen({
  title,
  snapshot,
  hud,
  backTo,
  onRestart,
}: GameOverScreenProps) {
  const playAgainRef = useRef<HTMLButtonElement>(null);
  const secondaryLabel = hud?.secondaryLabel ?? 'Distance';
  const secondaryUnit = hud?.secondaryUnit ?? 'm';

  useEffect(() => {
    playAgainRef.current?.focus();
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={`${title} game over`}
      className="flex h-full w-full flex-col items-center overflow-y-auto bg-[#14141b]/90 p-3 text-[#f6f5fa] sm:p-8 short-landscape:justify-start short-landscape:p-2"
    >
      <div className="my-auto w-full max-w-md rounded-2xl border border-[#343440] bg-[#20202a] p-4 text-center shadow-[var(--elevation-raised)] sm:p-7 short-landscape:my-0 short-landscape:max-w-lg short-landscape:p-3">
        {snapshot.isNewBest ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-3 py-1 text-xs font-extrabold text-on-lime short-landscape:px-2.5 short-landscape:py-0.5 short-landscape:text-[11px]">
            <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
            New Personal Best
          </span>
        ) : (
          <span className="inline-flex rounded-full bg-coral px-3 py-1 text-xs font-extrabold text-on-coral short-landscape:px-2.5 short-landscape:py-0.5 short-landscape:text-[11px]">
            Run Complete
          </span>
        )}

        <h2 className="mt-3 font-display text-2xl font-extrabold text-[#f6f5fa] sm:text-3xl short-landscape:mt-1 short-landscape:text-lg">
          Game Over
        </h2>

        <dl className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-[#343440] bg-[#14141b]/80 p-3.5 short-landscape:mt-2 short-landscape:p-2">
          <div>
            <dt className="text-[11px] font-bold tracking-wider text-[#a5a4b5] uppercase">
              Score
            </dt>
            <dd className="mt-0.5 font-display text-lg font-extrabold tabular-nums text-[#f6f5fa]">
              {snapshot.score.toLocaleString('en-US')}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold tracking-wider text-[#a5a4b5] uppercase">
              {secondaryLabel}
            </dt>
            <dd className="mt-0.5 font-display text-lg font-extrabold tabular-nums text-[#f6f5fa]">
              {Math.floor(snapshot.distance).toLocaleString('en-US')}
              {secondaryUnit}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-bold tracking-wider text-[#a5a4b5] uppercase">
              Best
            </dt>
            <dd className="mt-0.5 font-display text-lg font-extrabold tabular-nums text-[#b7ed50]">
              {snapshot.bestScore.toLocaleString('en-US')}
            </dd>
          </div>
        </dl>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-3 short-landscape:mt-2.5">
          <button
            ref={playAgainRef}
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-2 rounded-xl bg-[#a48aff] px-5 py-2.5 text-sm font-extrabold text-[#14141b] transition-colors hover:bg-[#b5a0ff]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Play Again
          </button>

          <Link
            to={backTo}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#76758a] bg-[#282834] px-4 py-2.5 text-sm font-semibold text-[#f6f5fa] no-underline transition-colors hover:border-[#a48aff]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Details
          </Link>
        </div>
      </div>
    </div>
  );
}
