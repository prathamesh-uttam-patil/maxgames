import { Heart, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState';
import { GameGrid } from '../components/GameGrid';
import { useFavorites } from '../hooks/useFavorites';
import { usePageMeta } from '../hooks/usePageMeta';

export function FavoritesPage() {
  usePageMeta(
    'Your Favorites | MaxGames',
    'Saved browser-game previews stored locally in your browser on MaxGames.'
  );
  const {
    favoriteIds,
    favoriteGames,
    favoritesCount,
    toggleFavorite,
    clearFavorites,
  } = useFavorites();

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-extrabold text-ink sm:text-4xl">
            Your Favorites
          </h1>
          <p className="max-w-2xl text-sm text-ink-muted sm:text-base">
            Saved browser-game previews stored locally in your browser—synced across
            Discover, detail pages, and this collection.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-bold tabular-nums text-ink-muted">
            {favoritesCount} saved {favoritesCount === 1 ? 'game' : 'games'}
          </span>

          {favoritesCount > 0 ? (
            <button
              type="button"
              onClick={clearFavorites}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3.5 py-2 text-xs font-bold text-ink transition-colors hover:border-coral hover:text-coral-text"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear all
            </button>
          ) : null}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {favoritesCount} saved {favoritesCount === 1 ? 'game' : 'games'} in your
        favorites.
      </p>

      {favoritesCount > 0 ? (
        <div className="space-y-6">
          <GameGrid
            games={favoriteGames}
            favoriteIds={favoriteIds}
            onToggleFavorite={toggleFavorite}
            columns={4}
          />
          <div className="pt-2">
            <Link
              to="/"
              className="inline-flex items-center rounded-xl border border-line-strong bg-surface px-4 py-2.5 text-sm font-semibold text-ink no-underline transition-colors hover:bg-surface-subtle"
            >
              Browse more games
            </Link>
          </div>
        </div>
      ) : (
        <EmptyState
          title="No favorite games yet"
          description="Save games from Discover or any game preview page to build your personal shortlist."
          actionLabel="Browse Games"
          actionTo="/"
          icon={<Heart className="h-6 w-6" aria-hidden="true" />}
          headingLevel="h2"
        />
      )}
    </div>
  );
}
