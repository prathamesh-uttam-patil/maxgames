import { Gamepad2, Play, Sparkles } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { ArcadeGameManifest, AudioSettings } from '../types';
import { SoundControls } from './SoundControls';

export interface GameMenuProps {
  definition: ArcadeGameManifest;
  bestScore: number;
  audio: AudioSettings;
  onStart: () => void;
  onMuteToggle: () => void;
  onVolumeChange: (volume: number) => void;
}

export function GameMenu({
  definition,
  bestScore,
  audio,
  onStart,
  onMuteToggle,
  onVolumeChange,
}: GameMenuProps) {
  const startButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    startButtonRef.current?.focus();
  }, []);

  return (
    <div className="flex h-full w-full flex-col items-center overflow-y-auto bg-[#14141b]/92 p-3 text-[#f6f5fa] sm:p-8 short-landscape:justify-start short-landscape:p-2">
      <div className="my-auto w-full max-w-lg rounded-2xl border border-[#343440] bg-[#20202a] p-4 shadow-[var(--elevation-raised)] sm:p-7 short-landscape:my-0 short-landscape:max-w-2xl short-landscape:p-3">
        <div className="short-landscape:grid short-landscape:grid-cols-[1.35fr_0.85fr] short-landscape:items-center short-landscape:gap-3.5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-2.5 py-0.5 text-[11px] font-bold text-on-lime sm:px-3 sm:py-1 sm:text-xs">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                MaxGames Originals
              </span>
              {bestScore > 0 ? (
                <span className="rounded-full border border-[#343440] bg-[#282834] px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-[#f6f5fa] sm:px-3 sm:py-1 sm:text-xs">
                  Best: {bestScore.toLocaleString('en-US')}
                </span>
              ) : null}
            </div>

            <h2 className="mt-2.5 font-display text-xl font-extrabold text-[#f6f5fa] sm:mt-4 sm:text-3xl short-landscape:mt-1.5 short-landscape:text-lg">
              {definition.title}
            </h2>
            <p className="mt-1 text-xs leading-snug text-[#a5a4b5] sm:mt-1.5 sm:text-sm sm:leading-relaxed short-landscape:hidden">
              {definition.description}
            </p>

            <div className="mt-2.5 grid gap-2 rounded-xl border border-[#343440] bg-[#14141b]/70 p-2.5 text-[11px] leading-snug sm:mt-4 sm:gap-2.5 sm:p-3.5 sm:text-xs short-landscape:mt-2 short-landscape:p-2">
              <div className="flex items-start gap-2 text-[#f6f5fa]">
                <Gamepad2 className="mt-0.5 h-4 w-4 shrink-0 text-[#a48aff]" aria-hidden="true" />
                <div className="space-y-1 short-landscape:space-y-0.5">
                  <p className="font-semibold">
                    Keyboard: <span className="font-normal text-[#a5a4b5]">{definition.controls.keys}</span>
                  </p>
                  <p className="font-semibold">
                    Touch: <span className="font-normal text-[#a5a4b5]">{definition.controls.touch}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 sm:mt-5 sm:gap-3 short-landscape:mt-0 short-landscape:flex-col short-landscape:items-center short-landscape:justify-center short-landscape:gap-2.5 short-landscape:border-l short-landscape:border-[#343440] short-landscape:pl-3.5">
            <button
              ref={startButtonRef}
              type="button"
              onClick={onStart}
              className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#a48aff] px-4 py-2.5 text-sm font-extrabold text-[#14141b] transition-colors hover:bg-[#b5a0ff] sm:flex-none sm:px-5 sm:py-3 short-landscape:w-full short-landscape:flex-none short-landscape:px-4 short-landscape:py-2.5"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              Start Game
            </button>

            <SoundControls
              audio={audio}
              onMuteToggle={onMuteToggle}
              onVolumeChange={onVolumeChange}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
