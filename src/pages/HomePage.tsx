import { RotateCcw } from 'lucide-react';
import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CategorySection } from '../components/CategorySection';
import { EmptyState } from '../components/EmptyState';
import { GameCard } from '../components/GameCard';
import { GameGrid } from '../components/GameGrid';
import { Hero } from '../components/Hero';
import { SectionHeader } from '../components/SectionHeader';
import { GAME_CATEGORIES, type CategoryFilterValue } from '../data/categories';
import { GAMES_CATALOGUE } from '../data/games';
import { useFavorites } from '../hooks/useFavorites';
import { usePageMeta } from '../hooks/usePageMeta';
import {
  filterGames,
  getFeaturedGames,
  getOriginalGames,
  getPopularGames,
  getRecentlyAddedGames,
  getSpotlightGame,
  getTrendingGames,
} from '../utils/catalogue';

function parseCategoryParam(raw: string | null): CategoryFilterValue {
  if (!raw) {
    return 'All';
  }
  return (GAME_CATEGORIES as readonly string[]).includes(raw)
    ? (raw as CategoryFilterValue)
    : 'All';
}

export function HomePage() {
  usePageMeta(
    'MaxGames — Less scrolling. More playing.',
    'Discover curated browser games across 8 genres with fast title search, local favorites, and honest Phase 1 catalogue previews.'
  );
  const [searchParams, setSearchParams] = useSearchParams();
  const { favoriteIds, toggleFavorite: handleToggleFavorite } = useFavorites();

  const searchQuery = searchParams.get('q') ?? '';
  const selectedCategory = parseCategoryParam(searchParams.get('category'));
  const isFiltering = searchQuery.trim().length > 0 || selectedCategory !== 'All';

  const handleSearchChange = useCallback(
    (nextQuery: string) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (nextQuery.length > 0) {
            next.set('q', nextQuery);
          } else {
            next.delete('q');
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const handleSearchClear = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('q');
        return next;
      },
      { replace: true }
    );
  }, [setSearchParams]);

  const handleSelectCategory = useCallback(
    (nextCategory: CategoryFilterValue) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (nextCategory === 'All') {
            next.delete('category');
          } else {
            next.set('category', nextCategory);
          }
          return next;
        },
        { replace: true }
      );
    },
    [setSearchParams]
  );

  const handleResetFilters = useCallback(() => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('q');
        next.delete('category');
        return next;
      },
      { replace: true }
    );
  }, [setSearchParams]);

  const spotlightGame = useMemo(() => getSpotlightGame(GAMES_CATALOGUE), []);
  const originalGames = useMemo(() => getOriginalGames(GAMES_CATALOGUE), []);
  const featuredGames = useMemo(() => getFeaturedGames(GAMES_CATALOGUE, 3), []);
  const trendingGames = useMemo(() => getTrendingGames(GAMES_CATALOGUE, 4), []);
  const popularGames = useMemo(() => getPopularGames(GAMES_CATALOGUE, 4), []);
  const recentGames = useMemo(() => getRecentlyAddedGames(GAMES_CATALOGUE, 4), []);
  const allGamesOrdered = useMemo(
    () => getPopularGames(GAMES_CATALOGUE, GAMES_CATALOGUE.length),
    []
  );

  const filteredGames = useMemo(
    () =>
      filterGames(GAMES_CATALOGUE, {
        query: searchQuery,
        category: selectedCategory,
      }),
    [searchQuery, selectedCategory]
  );

  const leadFeatured = featuredGames[0];
  const companionFeatured = featuredGames.slice(1, 3);

  const trimmedQuery = searchQuery.trim();
  const resultLabel = `${filteredGames.length} ${filteredGames.length === 1 ? 'game' : 'games'} found`;
  const filterDescription = [
    trimmedQuery ? `matching “${trimmedQuery}”` : null,
    selectedCategory !== 'All' ? `in ${selectedCategory}` : null,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="space-y-12 sm:space-y-14">
      <Hero spotlightGame={spotlightGame} />

      <CategorySection
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onSearchClear={handleSearchClear}
        selectedCategory={selectedCategory}
        onSelectCategory={handleSelectCategory}
      />

      {isFiltering ? (
        <section aria-labelledby="filtered-results-heading" className="space-y-5">
          <SectionHeader
            id="filtered-results-heading"
            title={resultLabel}
            subtitle={
              filterDescription
                ? `Showing catalogue previews ${filterDescription}.`
                : undefined
            }
            accent="violet"
            action={
              filteredGames.length > 0 ? (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3.5 py-2 text-xs font-bold text-ink transition-colors hover:bg-surface-subtle"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset filters
                </button>
              ) : undefined
            }
          />

          <p className="sr-only" aria-live="polite">
            {resultLabel} {filterDescription}
          </p>

          {filteredGames.length > 0 ? (
            <GameGrid
              games={filteredGames}
              favoriteIds={favoriteIds}
              onToggleFavorite={handleToggleFavorite}
              columns={4}
            />
          ) : (
            <EmptyState
              title="No matching games found"
              description={`No catalogue entries matched ${filterDescription || 'your current filters'}. Clear the search or switch back to All Categories.`}
              actionLabel="Reset filters"
              onAction={handleResetFilters}
              headingLevel="h3"
            />
          )}
        </section>
      ) : (
        <>
          {originalGames.length > 0 ? (
            <section aria-labelledby="originals-games-heading" className="space-y-5">
              <SectionHeader
                id="originals-games-heading"
                title="MaxGames Originals"
                subtitle="First-party HTML5 arcade games designed and maintained by MaxGames—playable right now."
                accent="violet"
              />
              <GameGrid
                games={originalGames}
                favoriteIds={favoriteIds}
                onToggleFavorite={handleToggleFavorite}
                columns={4}
              />
            </section>
          ) : null}

          {leadFeatured ? (
            <section aria-labelledby="featured-games-heading" className="space-y-5">
              <SectionHeader
                id="featured-games-heading"
                title="Featured Games"
                subtitle="Editorial picks showcasing standout visual worlds and tight browser-first design."
                accent="lime"
              />

              <div className="grid items-start gap-5 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <GameCard
                    game={leadFeatured}
                    isFavorite={favoriteIds.has(leadFeatured.id)}
                    onToggleFavorite={handleToggleFavorite}
                    variant="featured-lead"
                  />
                </div>

                <div className="grid gap-5 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
                  {companionFeatured.map((game) => (
                    <GameCard
                      key={game.id}
                      game={game}
                      isFavorite={favoriteIds.has(game.id)}
                      onToggleFavorite={handleToggleFavorite}
                      variant="featured-compact"
                    />
                  ))}
                </div>
              </div>
            </section>
          ) : null}

          <section aria-labelledby="trending-games-heading" className="space-y-5">
            <SectionHeader
              id="trending-games-heading"
              title="Trending Games"
              subtitle="High-energy arcade, racing, and strategy previews getting noticed right now."
              accent="coral"
            />
            <GameGrid
              games={trendingGames}
              favoriteIds={favoriteIds}
              onToggleFavorite={handleToggleFavorite}
              columns={4}
            />
          </section>

          <section aria-labelledby="popular-games-heading" className="space-y-5">
            <SectionHeader
              id="popular-games-heading"
              title="Popular Games"
              subtitle="Well-loved browser genres curated for quick sessions and clean replayability."
              accent="violet"
            />
            <GameGrid
              games={popularGames}
              favoriteIds={favoriteIds}
              onToggleFavorite={handleToggleFavorite}
              columns={4}
            />
          </section>

          <section aria-labelledby="recently-added-heading" className="space-y-5">
            <SectionHeader
              id="recently-added-heading"
              title="Recently Added"
              subtitle="Freshly catalogued titles added to the MaxGames discovery shelves."
              accent="lime"
            />
            <GameGrid
              games={recentGames}
              favoriteIds={favoriteIds}
              onToggleFavorite={handleToggleFavorite}
              columns={4}
              showAddedDate
            />
          </section>

          <section aria-labelledby="all-games-heading" className="space-y-5">
            <SectionHeader
              id="all-games-heading"
              title="All Games"
              subtitle="Complete discovery catalogue with 14 catalogue previews and playable MaxGames Originals."
              accent="violet"
              action={
                <span className="inline-flex items-center rounded-full border border-line bg-surface px-3 py-1 text-xs font-bold tabular-nums text-ink-muted">
                  {allGamesOrdered.length} titles
                </span>
              }
            />
            <GameGrid
              games={allGamesOrdered}
              favoriteIds={favoriteIds}
              onToggleFavorite={handleToggleFavorite}
              columns={4}
            />
          </section>
        </>
      )}
    </div>
  );
}
