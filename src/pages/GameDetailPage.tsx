import {
  ArrowLeft,
  Calendar,
  Gamepad2,
  Heart,
  Info,
  Play,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getStoredHighScore } from '../arcade/ScoreManager';
import { EmptyState } from '../components/EmptyState';
import { GameGrid } from '../components/GameGrid';
import { SectionHeader } from '../components/SectionHeader';
import { GAMES_CATALOGUE } from '../data/games';
import { useFavorites } from '../hooks/useFavorites';
import { usePageMeta } from '../hooks/usePageMeta';
import {
  formatGameDate,
  getGameBySlug,
  getRelatedGames,
  isGamePlayable,
} from '../utils/catalogue';

export function GameDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [failedSlug, setFailedSlug] = useState<string | null>(null);
  const {
    favoriteIds,
    isFavorite: checkFavorite,
    toggleFavorite: handleToggleFavorite,
  } = useFavorites();

  const game = useMemo(() => getGameBySlug(GAMES_CATALOGUE, slug), [slug]);
  const relatedGames = useMemo(
    () => (game ? getRelatedGames(GAMES_CATALOGUE, game, 4) : []),
    [game]
  );

  const playable = game ? isGamePlayable(game) : false;
  const personalBest = playable && game ? getStoredHighScore(game.id) : 0;

  usePageMeta(
    game
      ? playable
        ? `${game.title} — Play Now | MaxGames`
        : `${game.title} — Catalogue Preview | MaxGames`
      : 'Game Not Found | MaxGames',
    game
      ? `${game.title} (${game.category}): ${game.description}`
      : 'No matching game was found in the MaxGames catalogue.'
  );

  if (!game) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-accent no-underline hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Discover
        </Link>

        <EmptyState
          title="Game not found"
          description={
            slug
              ? `No game with slug “${slug}” exists in the MaxGames catalogue.`
              : 'No game identifier was provided in the URL.'
          }
          actionLabel="Browse all games"
          actionTo="/"
          icon={<Gamepad2 className="h-6 w-6" aria-hidden="true" />}
          headingLevel="h1"
        />
      </div>
    );
  }

  const isFavorite = checkFavorite(game.id);
  const imgFailed = failedSlug === game.slug;
  const aspectClass =
    game.aspectRatio === '16/9' ? 'aspect-[16/9]' : 'aspect-[4/3]';
  const imgDimensions =
    game.aspectRatio === '16/9'
      ? { width: 800, height: 450 }
      : { width: 800, height: 600 };

  return (
    <div className="space-y-12">
      <div className="space-y-6">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-accent no-underline hover:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Discover
        </Link>

        <article className="grid items-start gap-8 rounded-2xl border border-line bg-surface p-5 sm:p-8 lg:grid-cols-12">
          <div
            className={`relative w-full overflow-hidden rounded-xl border border-line bg-surface-subtle lg:col-span-7 ${aspectClass}`}
          >
            {imgFailed ? (
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-6 text-center text-ink-muted">
                <Gamepad2 className="h-10 w-10 text-accent" aria-hidden="true" />
                <span className="text-sm font-semibold text-ink">{game.title}</span>
              </div>
            ) : (
              <img
                src={game.thumbnail}
                alt={`${game.title} cover artwork`}
                width={imgDimensions.width}
                height={imgDimensions.height}
                fetchPriority="high"
                onError={() => setFailedSlug(game.slug)}
                className="h-full w-full object-cover"
              />
            )}
          </div>

          <div className="space-y-6 lg:col-span-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {game.isOriginal ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs font-extrabold text-on-accent">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    MaxGames Originals
                  </span>
                ) : null}
                <Link
                  to={`/?category=${encodeURIComponent(game.category)}`}
                  className="rounded-full bg-surface-subtle px-3 py-1 text-xs font-bold text-ink no-underline transition-colors hover:bg-accent hover:text-on-accent"
                >
                  {game.category}
                </Link>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    playable
                      ? 'bg-lime text-on-lime'
                      : 'border border-line text-ink-muted'
                  }`}
                >
                  {playable ? 'Verified Playable' : 'Catalogue Preview Only'}
                </span>
              </div>

              <h1 className="text-3xl font-extrabold text-ink sm:text-4xl">
                {game.title}
              </h1>

              <p className="text-base leading-relaxed text-ink-muted">
                {game.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {playable ? (
                <Link
                  to={`/play/${game.slug}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-extrabold text-on-accent no-underline transition-colors hover:bg-accent-hover"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  Play Now
                </Link>
              ) : null}

              <button
                type="button"
                onClick={() => handleToggleFavorite(game.id)}
                aria-pressed={isFavorite}
                aria-label={
                  isFavorite
                    ? `Remove ${game.title} from favorites`
                    : `Save ${game.title} to favorites`
                }
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition-colors ${
                  isFavorite
                    ? 'border-coral bg-coral text-on-coral'
                    : 'border-line-strong bg-surface-subtle text-ink hover:border-accent'
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`}
                  aria-hidden="true"
                />
                {isFavorite ? 'Saved to Favorites' : 'Save to Favorites'}
              </button>
            </div>

            {playable ? (
              <div className="rounded-xl border border-line bg-surface-subtle p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div className="flex items-start gap-2.5">
                    <Gamepad2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    <div className="space-y-1">
                      <p className="font-bold text-ink">First-Party Arcade Runtime</p>
                      <p className="text-ink-muted">
                        Playable directly in your browser with keyboard or touch controls and
                        synthesized Web Audio.
                      </p>
                    </div>
                  </div>
                  {personalBest > 0 ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-lime px-3 py-1 text-xs font-extrabold tabular-nums text-on-lime">
                      <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                      Best: {personalBest.toLocaleString('en-US')}
                    </span>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-line bg-surface-subtle p-4">
                <div className="flex items-start gap-2.5">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  <div className="space-y-1 text-sm">
                    <p className="font-bold text-ink">Honest Catalogue Preview</p>
                    <p className="text-ink-muted">
                      This title is listed as a Phase 1 catalogue preview. Interactive gameplay is
                      not hosted on MaxGames in this phase.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <dl className="grid grid-cols-1 gap-3 border-t border-line pt-4 text-xs sm:grid-cols-2">
              <div className="flex items-center gap-2 text-ink-muted">
                <Calendar className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <div>
                  <dt className="font-semibold text-ink">Added</dt>
                  <dd className="tabular-nums">{formatGameDate(game.addedAt, 'long')}</dd>
                </div>
              </div>
              <div className="flex items-center gap-2 text-ink-muted">
                <ShieldCheck className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <div>
                  <dt className="font-semibold text-ink">Artwork Provenance</dt>
                  <dd>{game.assetLicense}</dd>
                </div>
              </div>
            </dl>
          </div>
        </article>

        {game.instructions && game.instructions.length > 0 ? (
          <section
            aria-labelledby="game-instructions-heading"
            className="rounded-2xl border border-line bg-surface p-6 sm:p-8"
          >
            <SectionHeader
              id="game-instructions-heading"
              title="Game Overview & Controls"
              subtitle="Concept overview and intended control loop for this catalogue entry."
              accent="lime"
            />

            <ol className="mt-5 grid gap-3 sm:grid-cols-3">
              {game.instructions.map((step, index) => (
                <li
                  key={step}
                  className="rounded-xl border border-line bg-surface-subtle p-4 text-sm"
                >
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-accent text-xs font-bold tabular-nums text-on-accent">
                    {index + 1}
                  </span>
                  <p className="mt-2.5 leading-relaxed text-ink">{step}</p>
                </li>
              ))}
            </ol>
          </section>
        ) : null}
      </div>

      {relatedGames.length > 0 ? (
        <section aria-labelledby="related-games-heading" className="space-y-5">
          <SectionHeader
            id="related-games-heading"
            title="Related Games"
            subtitle={`More ${game.category} and curated picks across the MaxGames catalogue.`}
            accent="coral"
          />
          <GameGrid
            games={relatedGames}
            favoriteIds={favoriteIds}
            onToggleFavorite={handleToggleFavorite}
            columns={4}
          />
        </section>
      ) : null}
    </div>
  );
}
