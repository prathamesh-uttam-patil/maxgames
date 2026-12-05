import { Pause, Volume2, VolumeX, Zap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { AudioSettings, GameSnapshot } from '../types';

export interface GameHUDProps {
  snapshot: GameSnapshot;
  audio: AudioSettings;
  onPauseToggle: () => void;
  onMuteToggle: () => void;
}

export function GameHUD({
  snapshot,
  audio,
  onPauseToggle,
  onMuteToggle,
}: GameHUDProps) {
  const [announcement, setAnnouncement] = useState('');
  const lastMilestoneScoreRef = useRef(0);
  const lastLevelRef = useRef(1);
  const lastLifecycleRef = useRef(snapshot.lifecycle);

  useEffect(() => {
    const prevLifecycle = lastLifecycleRef.current;
    lastLifecycleRef.current = snapshot.lifecycle;

    if (snapshot.lifecycle !== prevLifecycle) {
      if (snapshot.lifecycle === 'playing') {
        lastMilestoneScoreRef.current = Math.floor(snapshot.score / 250) * 250;
        lastLevelRef.current = snapshot.level;
        setAnnouncement(
          prevLifecycle === 'paused' ? 'Game resumed.' : 'Game started.'
        );
      } else if (snapshot.lifecycle === 'paused') {
        setAnnouncement(`Game paused. Score ${snapshot.score}.`);
      } else if (snapshot.lifecycle === 'game-over') {
        setAnnouncement(
          `Game over. Final score ${snapshot.score}. Personal best ${snapshot.bestScore}.`
        );
      }
      return;
    }

    if (snapshot.lifecycle !== 'playing') {
      return;
    }

    if (snapshot.level > lastLevelRef.current) {
      lastLevelRef.current = snapshot.level;
      setAnnouncement(`Speed tier ${snapshot.level}.`);
      return;
    }

    const milestone = Math.floor(snapshot.score / 250) * 250;
    if (milestone > 0 && milestone > lastMilestoneScoreRef.current) {
      lastMilestoneScoreRef.current = milestone;
      setAnnouncement(`Score milestone ${milestone}.`);
    }
  }, [snapshot.bestScore, snapshot.level, snapshot.lifecycle, snapshot.score]);

  const isPlaying = snapshot.lifecycle === 'playing';

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-3 py-2.5 sm:px-5 sm:py-3">
      <div className="flex flex-wrap items-center gap-3 sm:gap-5">
        <div>
          <span className="block text-[11px] font-bold tracking-wider text-ink-muted uppercase">
            Score
          </span>
          <span
            data-testid="arcade-score"
            className="font-display text-lg font-extrabold tabular-nums text-ink sm:text-xl"
          >
            {snapshot.score.toLocaleString('en-US')}
          </span>
        </div>

        <div>
          <span className="block text-[11px] font-bold tracking-wider text-ink-muted uppercase">
            Distance
          </span>
          <span
            data-testid="arcade-distance"
            className="text-sm font-bold tabular-nums text-ink sm:text-base"
          >
            {Math.floor(snapshot.distance).toLocaleString('en-US')}m
          </span>
        </div>

        <div>
          <span className="block text-[11px] font-bold tracking-wider text-ink-muted uppercase">
            Best
          </span>
          <span
            data-testid="arcade-best"
            className="text-sm font-bold tabular-nums text-accent-hover sm:text-base"
          >
            {snapshot.bestScore.toLocaleString('en-US')}
          </span>
        </div>

        <div className="hidden items-center gap-2 sm:flex">
          <span className="inline-flex items-center gap-1 rounded-full bg-surface-subtle px-2.5 py-1 text-xs font-bold tabular-nums text-ink">
            <Zap className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            Tier {snapshot.level}
          </span>
          {snapshot.combo > 1 ? (
            <span className="inline-flex items-center rounded-full bg-lime px-2.5 py-1 text-xs font-bold tabular-nums text-on-lime">
              x{snapshot.combo}
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div
          className="hidden items-center gap-2 sm:flex"
          aria-label={`Energy ${snapshot.energy} percent`}
        >
          <span className="text-[11px] font-bold tracking-wider text-ink-muted uppercase">
            Shield
          </span>
          <div className="h-2 w-16 overflow-hidden rounded-full bg-surface-subtle">
            <div
              className="h-full rounded-full bg-lime transition-[width] duration-150"
              style={{ width: `${Math.max(0, Math.min(100, snapshot.energy))}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onMuteToggle}
          aria-pressed={audio.muted}
          aria-label={audio.muted ? 'Unmute game audio' : 'Mute game audio'}
          title={audio.muted ? 'Unmute audio' : 'Mute audio'}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface-subtle text-ink transition-colors hover:border-line-strong"
        >
          {audio.muted ? (
            <VolumeX className="h-4 w-4 text-coral-text" aria-hidden="true" />
          ) : (
            <Volume2 className="h-4 w-4 text-accent" aria-hidden="true" />
          )}
        </button>

        {isPlaying ? (
          <button
            type="button"
            onClick={onPauseToggle}
            aria-label="Pause game"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line-strong bg-surface-subtle px-3 text-xs font-bold text-ink transition-colors hover:border-accent"
          >
            <Pause className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            <span>Pause</span>
          </button>
        ) : null}
      </div>

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
