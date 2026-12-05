import { ArrowUpRight, Gamepad2, Heart, Play } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Game } from '../types/game';
import { formatGameDate, isGamePlayable } from '../utils/catalogue';

export interface GameCardProps {
  game: Game;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  variant?: 'standard' | 'featured-lead' | 'featured-compact';
  showAddedDate?: boolean;
}

export function GameCard({
  game,
  isFavorite,
  onToggleFavorite,
  variant = 'standard',
  showAddedDate = false,
}: GameCardProps) {
  const [failedThumbnail, setFailedThumbnail] = useState<string | null>(null);
  const imgFailed = failedThumbnail === game.thumbnail;

  const isFeaturedLead = variant === 'featured-lead';
  const isFeaturedCompact = variant === 'featured-compact';
  const playable = isGamePlayable(game);
  const statusLabel = playable ? 'Playable' : 'Catalogue Preview';

  const favoriteButton = (
    <button
      type="button"
      onClick={() => onToggleFavorite(game.id)}
      aria-pressed={isFavorite}
      aria-label={
        isFavorite
          ? `Remove ${game.title} from favorites`
          : `Save ${game.title} to favorites`
      }
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
        isFavorite
          ? 'border-coral bg-coral text-on-coral'
          : 'border-line bg-surface-subtle text-ink-muted hover:border-line-strong hover:text-ink'
      }`}
    >
      <Heart
        className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`}
        aria-hidden="true"
      />
    </button>
  );

  const artworkFallback = (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-surface-subtle p-4 text-center text-ink-muted">
      <Gamepad2 className="h-8 w-8 text-accent" aria-hidden="true" />
      <span className="text-xs font-semibold text-ink">{game.title}</span>
    </div>
  );

  if (isFeaturedLead) {
    return (
      <article className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-accent md:grid md:grid-cols-12 lg:flex lg:flex-col">
        <Link
          to={`/games/${game.slug}`}
          className="relative block aspect-[16/9] w-full overflow-hidden bg-surface-subtle md:col-span-7 lg:aspect-[16/9]"
        >
          {imgFailed ? (
            artworkFallback
          ) : (
            <img
              src={game.thumbnail}
              alt={`${game.title} cover artwork`}
              width={800}
              height={450}
              loading="lazy"
              decoding="async"
              onError={() => setFailedThumbnail(game.thumbnail)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          )}
          <span className="absolute top-3 left-3 rounded-full bg-lime px-3 py-1 text-xs font-bold text-on-lime">
            Editor&apos;s Pick
          </span>
        </Link>

        <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:p-6 md:col-span-5">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-ink">
                  {game.category}
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                    playable
                      ? 'bg-lime text-on-lime'
                      : 'border border-line text-ink-muted'
                  }`}
                >
                  {statusLabel}
                </span>
              </div>
              {favoriteButton}
            </div>

            <Link to={`/games/${game.slug}`} className="block no-underline">
              <h3 className="text-xl font-extrabold text-ink transition-colors group-hover:text-accent sm:text-2xl">
                {game.title}
              </h3>
              <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-muted">
                {game.description}
              </p>
            </Link>
          </div>

          <Link
            to={`/games/${game.slug}`}
            className="inline-flex w-fit items-center gap-1.5 text-sm font-bold text-accent no-underline hover:underline"
          >
            Inspect game details
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </article>
    );
  }

  return (
    <article
      className={`group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-accent ${
        isFeaturedCompact ? 'lg:flex-row' : ''
      }`}
    >
      <Link
        to={`/games/${game.slug}`}
        className={`relative block aspect-[4/3] w-full shrink-0 overflow-hidden bg-surface-subtle ${
          isFeaturedCompact ? 'lg:w-44 lg:aspect-auto' : ''
        }`}
      >
        {imgFailed ? (
          artworkFallback
        ) : (
          <img
            src={game.thumbnail}
            alt={`${game.title} cover artwork`}
            width={800}
            height={600}
            loading="lazy"
            decoding="async"
            onError={() => setFailedThumbnail(game.thumbnail)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        )}
        {game.isOriginal ? (
          <span className="absolute top-3 left-3 rounded-full bg-accent px-2.5 py-1 text-[11px] font-extrabold text-on-accent">
            MaxGames Originals
          </span>
        ) : null}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <Link to={`/games/${game.slug}`} className="block p-4 pb-2 no-underline">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 text-base font-extrabold text-ink transition-colors group-hover:text-accent">
              {game.title}
            </h3>
            {showAddedDate ? (
              <time
                dateTime={game.addedAt}
                className="shrink-0 text-xs font-semibold tabular-nums text-ink-muted"
              >
                {formatGameDate(game.addedAt, 'short')}
              </time>
            ) : null}
          </div>
          <p className="mt-1.5 line-clamp-2 text-sm text-ink-muted">
            {game.description}
          </p>
        </Link>

        <div>
          <div className="flex items-center justify-between gap-2 px-4 pt-2 pb-4">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-ink">
                {game.category}
              </span>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                  playable
                    ? 'bg-lime text-on-lime'
                    : 'border border-line text-ink-muted'
                }`}
              >
                {statusLabel}
              </span>
            </div>

            {favoriteButton}
          </div>

          {playable ? (
            <div className="px-4 pb-4">
              <Link
                to={`/play/${game.slug}`}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-3.5 py-2 text-xs font-bold text-on-accent no-underline transition-colors hover:bg-accent-hover"
              >
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>
                  Play Now<span className="sr-only"> {game.title}</span>
                </span>
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}
