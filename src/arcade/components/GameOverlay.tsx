import { AlertTriangle, Play, RotateCcw } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import type { AudioSettings } from '../types';
import { SoundControls } from './SoundControls';

export interface GameOverlayProps {
  mode: 'paused' | 'error';
  title: string;
  errorMessage?: string;
  score: number;
  audio: AudioSettings;
  backTo: string;
  onResume: () => void;
  onRestart: () => void;
  onMuteToggle: () => void;
  onVolumeChange: (volume: number) => void;
}

export function GameOverlay({
  mode,
  title,
  errorMessage,
  score,
  audio,
  backTo,
  onResume,
  onRestart,
  onMuteToggle,
  onVolumeChange,
}: GameOverlayProps) {
  const primaryRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    primaryRef.current?.focus();
  }, [mode]);

  const isError = mode === 'error';

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={isError ? `${title} runtime error` : `${title} paused`}
      className="flex h-full w-full flex-col items-center overflow-y-auto bg-[#14141b]/88 p-3 text-[#f6f5fa] sm:p-8"
    >
      <div className="my-auto w-full max-w-md rounded-2xl border border-[#343440] bg-[#20202a] p-4 text-center shadow-[var(--elevation-raised)] sm:p-7">
        {isError ? (
          <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl bg-coral text-on-coral">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
        ) : null}

        <h2 className="mt-2 font-display text-2xl font-extrabold text-[#f6f5fa]">
          {isError ? 'Runtime Paused Safely' : 'Game Paused'}
        </h2>

        <p className="mt-1.5 text-sm text-[#a5a4b5]">
          {isError
            ? errorMessage || 'The game canvas ran into an unexpected issue.'
            : `Current run score: ${score.toLocaleString('en-US')}. Press Escape or Resume to continue.`}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {!isError ? (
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

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#343440] pt-4">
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
