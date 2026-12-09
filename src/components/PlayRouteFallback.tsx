import { Heart, Zap } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { PlayStageLayout } from '../arcade/components/PlayStageLayout';
import { getRegisteredManifest } from '../arcade/GameRegistry';
import { GAMES_CATALOGUE } from '../data/games';
import { getGameBySlug, isGamePlayable } from '../utils/catalogue';

export function PlayRouteFallback() {
  const { slug } = useParams<{ slug: string }>();
  const game = getGameBySlug(GAMES_CATALOGUE, slug);
  const playable = Boolean(game && isGamePlayable(game));
  const manifest =
    playable && game?.playableIntegration?.entryPath
      ? getRegisteredManifest(game.playableIntegration.entryPath)
      : undefined;

  if (!game || !playable || !manifest) {
    return (
      <div
        role="status"
        aria-label="Loading game stage"
        className="mx-auto flex min-h-[360px] max-w-2xl items-center justify-center rounded-2xl border border-line bg-surface p-8 text-sm font-semibold text-ink-muted"
      >
        Loading game page…
      </div>
    );
  }

  const secondaryLabel = manifest.hud?.secondaryLabel ?? 'Distance';
  const secondaryUnit = manifest.hud?.secondaryUnit ?? 'm';
  const levelPrefix = manifest.hud?.levelPrefix ?? 'Tier';
  const energyLabel = manifest.hud?.energyLabel ?? 'Shield';
  const energyDisplay = manifest.hud?.energyDisplay ?? 'bar';

  return (
    <PlayStageLayout
      title={manifest.title}
      tagline={manifest.tagline}
      orientationHint={manifest.orientationHint}
      backTo={`/games/${game.slug}`}
      instructions={manifest.instructions}
      controls={manifest.controls}
      reserveOverlayHeight
      hudSlot={
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-3 py-2.5 sm:px-5 sm:py-3 short-landscape:py-1.5">
          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            <div>
              <span className="block text-[11px] font-bold tracking-wider text-ink-muted uppercase">
                Score
              </span>
              <span className="font-display text-lg font-extrabold tabular-nums text-ink sm:text-xl">
                0
              </span>
            </div>

            <div>
              <span className="block text-[11px] font-bold tracking-wider text-ink-muted uppercase">
                {secondaryLabel}
              </span>
              <span className="text-sm font-bold tabular-nums text-ink sm:text-base">
                0{secondaryUnit}
              </span>
            </div>

            <div>
              <span className="block text-[11px] font-bold tracking-wider text-ink-muted uppercase">
                Best
              </span>
              <span className="text-sm font-bold tabular-nums text-accent-hover sm:text-base">
                0
              </span>
            </div>

            <div className="hidden items-center gap-2 sm:flex">
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-subtle px-2.5 py-1 text-xs font-bold tabular-nums text-ink">
                <Zap className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                {levelPrefix} 1
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {energyDisplay === 'lives' ? (
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="hidden text-[11px] font-bold tracking-wider text-ink-muted uppercase sm:inline">
                  {energyLabel}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-subtle px-2 py-1 text-xs font-bold tabular-nums text-ink">
                  <Heart className="h-3.5 w-3.5 fill-current text-coral-text" aria-hidden="true" />
                  3
                </span>
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex" aria-hidden="true">
                <span className="text-[11px] font-bold tracking-wider text-ink-muted uppercase">
                  {energyLabel}
                </span>
                <div className="h-2 w-16 overflow-hidden rounded-full bg-surface-subtle">
                  <div className="h-full w-full rounded-full bg-lime" />
                </div>
              </div>
            )}
            <span
              aria-hidden="true"
              className="inline-flex h-9 w-9 rounded-lg border border-line bg-surface-subtle"
            />
          </div>
        </div>
      }
      arenaSlot={
        <div
          style={{
            aspectRatio: `${manifest.logicalWidth} / ${manifest.logicalHeight}`,
            maxWidth: `min(100%, calc(68vh * ${manifest.logicalWidth} / ${manifest.logicalHeight}))`,
          }}
          className="relative mx-auto w-full overflow-hidden rounded-xl bg-[#14141b]"
        />
      }
      overlaySlot={
        <div className="absolute inset-0 z-10">
          <div
            role="status"
            aria-label={`Loading ${manifest.title} arcade stage`}
            className="flex h-full w-full flex-col items-center overflow-y-auto bg-[#14141b]/92 p-3 text-[#f6f5fa] sm:p-8 short-landscape:justify-start short-landscape:p-2.5"
          >
            <div className="my-auto w-full max-w-lg rounded-2xl border border-[#343440] bg-[#20202a] p-4 text-center shadow-[var(--elevation-raised)] sm:p-7 short-landscape:my-0 short-landscape:p-4">
              <span className="inline-flex rounded-full bg-lime px-3 py-1 text-xs font-bold text-on-lime">
                MaxGames Originals
              </span>
              <h2 className="mt-4 font-display text-2xl font-extrabold text-[#f6f5fa] sm:text-3xl">
                {manifest.title}
              </h2>
              <p className="mt-2 text-sm text-[#a5a4b5]">
                Loading arcade runtime…
              </p>
            </div>
          </div>
        </div>
      }
    />
  );
}
