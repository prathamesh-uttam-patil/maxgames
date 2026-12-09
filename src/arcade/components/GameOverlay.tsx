import { AlertTriangle, ArrowRight, Play, RotateCcw, Sparkles } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import type { AudioSettings } from '../types';
import { SoundControls } from './SoundControls';

export interface GameOverlayProps {
  mode: 'paused' | 'level-complete' | 'error';
  title: string;
  errorMessage?: string;
  score: number;
  level?: number;
  bonusPoints?: number;
  audio: AudioSettings;
  backTo: string;
  onResume: () => void;
  onNextLevel?: () => void;
  onRestart: () => void;
  onMuteToggle: () => void;
  onVolumeChange: (volume: number) => void;
}

export function GameOverlay({
  mode,
  title,
  errorMessage,
  score,
  level = 1,
  bonusPoints = 0,
  audio,
  backTo,
  onResume,
  onNextLevel,
  onRestart,
  onMuteToggle,
  onVolumeChange,
}: GameOverlayProps) {
  const primaryRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    primaryRef.current?.focus();
  }, [mode]);

  const isError = mode === 'error';
  const isLevelComplete = mode === 'level-complete';

  const ariaLabel = isError
    ? `${title} runtime error`
    : isLevelComplete
      ? `${title} level ${level} complete`
      : `${title} paused`;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={ariaLabel}
      className="flex h-full w-full flex-col items-center overflow-y-auto bg-[#14141b]/88 p-3 text-[#f6f5fa] sm:p-8 short-landscape:justify-start short-landscape:p-2"
    >
      <div className="my-auto w-full max-w-md rounded-2xl border border-[#343440] bg-[#20202a] p-4 text-center shadow-[var(--elevation-raised)] sm:p-7 short-landscape:my-0 short-landscape:max-w-lg short-landscape:p-3">
        {isError ? (
          <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl bg-coral text-on-coral short-landscape:h-9 short-landscape:w-9">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
        ) : null}

        {isLevelComplete ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-3 py-1 text-xs font-extrabold text-on-lime short-landscape:px-2.5 short-landscape:py-0.5 short-landscape:text-[11px]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Stage Cleared
          </span>
        ) : null}

        <h2 className="mt-2 font-display text-2xl font-extrabold text-[#f6f5fa] short-landscape:mt-1 short-landscape:text-lg">
          {isError
            ? 'Runtime Paused Safely'
            : isLevelComplete
              ? `Level ${level} Complete`
              : 'Game Paused'}
        </h2>

        <p className="mt-1.5 text-sm text-[#a5a4b5] short-landscape:mt-0.5 short-landscape:text-xs">
          {isError
            ? errorMessage || 'The game canvas ran into an unexpected issue.'
            : isLevelComplete
              ? `Score: ${score.toLocaleString('en-US')}${
                  bonusPoints > 0
                    ? ` (+${bonusPoints.toLocaleString('en-US')} clear bonus)`
                    : ''
                }. Ready for the next formation?`
              : `Current run score: ${score.toLocaleString('en-US')}. Press Escape or Resume to continue.`}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 short-landscape:mt-2.5">
          {isLevelComplete && onNextLevel ? (
            <button
              ref={primaryRef}
              type="button"
              onClick={onNextLevel}
              className="inline-flex items-center gap-2 rounded-xl bg-[#b7ed50] px-4 py-2.5 text-sm font-extrabold text-[#14141b] transition-colors hover:bg-[#c8f36d]"
            >
              <span>Next Level</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : !isError ? (
            <button
              ref={primaryRef}
              type="button"
              onClick={onResume}
              className="inline-flex items-center gap-2 rounded-xl bg-[#a48aff] px-4 py-2.5 text-sm font-extrabold text-[#14141b] transition-colors hover:bg-[#b5a0ff]"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              Resume Game
            </button>
          ) : null}

          <button
            ref={isError ? primaryRef : undefined}
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-2 rounded-xl border border-[#76758a] bg-[#282834] px-4 py-2.5 text-sm font-bold text-[#f6f5fa] transition-colors hover:border-[#a48aff]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Restart
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#343440] pt-4 short-landscape:mt-2.5 short-landscape:pt-2">
          <SoundControls
            audio={audio}
            onMuteToggle={onMuteToggle}
            onVolumeChange={onVolumeChange}
          />
          <Link
            to={backTo}
            className="text-xs font-semibold text-[#a48aff] no-underline hover:underline"
          >
            Return to MaxGames
          </Link>
        </div>
      </div>
    </div>
  );
}
