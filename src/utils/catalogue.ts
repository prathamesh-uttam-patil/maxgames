import { hasRegisteredGame } from '../arcade/GameRegistry';
import type { CategoryFilterValue } from '../data/categories';
import { ensureArcadeGamesRegistered } from '../games/registerAllGames';
import type { Game } from '../types/game';

ensureArcadeGamesRegistered();

const RANK_FALLBACK = 9999;

export function isGamePlayable(game: Game): boolean {
  return (
    game.sourceStatus === 'playable' &&
    game.playableIntegration?.kind === 'local-module' &&
    typeof game.playableIntegration.entryPath === 'string' &&
    hasRegisteredGame(game.playableIntegration.entryPath)
  );
}

export function getOriginalGames(games: readonly Game[]): Game[] {
  return games.filter((game) => game.isOriginal && isGamePlayable(game));
}

function compareByPopularity(a: Game, b: Game): number {
  const rankA = a.popularityRank ?? RANK_FALLBACK;
  const rankB = b.popularityRank ?? RANK_FALLBACK;
  if (rankA !== rankB) {
    return rankA - rankB;
  }
  const dateDiff = b.addedAt.localeCompare(a.addedAt);
  if (dateDiff !== 0) {
    return dateDiff;
  }
  return a.id.localeCompare(b.id);
}

function compareByRecency(a: Game, b: Game): number {
  const dateDiff = b.addedAt.localeCompare(a.addedAt);
  if (dateDiff !== 0) {
    return dateDiff;
  }
  return compareByPopularity(a, b);
}

export function getSpotlightGame(games: readonly Game[]): Game {
  const featured = getFeaturedGames(games, 1);
  if (featured[0]) {
    return featured[0];
  }
  const popular = getPopularGames(games, 1);
  if (!popular[0]) {
    throw new Error('Catalogue must contain at least one game entry');
  }
  return popular[0];
}

export function getFeaturedGames(games: readonly Game[], limit = 3): Game[] {
  return games
    .filter((game) => game.featured)
    .sort(compareByPopularity)
    .slice(0, limit);
}

export function getTrendingGames(games: readonly Game[], limit = 4): Game[] {
  return games
    .filter((game) => game.trending)
    .sort(compareByPopularity)
    .slice(0, limit);
}

export function getPopularGames(games: readonly Game[], limit = 4): Game[] {
  return [...games].sort(compareByPopularity).slice(0, limit);
}

export function getRecentlyAddedGames(games: readonly Game[], limit = 4): Game[] {
  return [...games].sort(compareByRecency).slice(0, limit);
}

export interface CatalogueFilterOptions {
  query: string;
  category: CategoryFilterValue;
}

export function filterGames(
  games: readonly Game[],
  { query, category }: CatalogueFilterOptions
): Game[] {
  const normalizedQuery = query.trim().toLowerCase();

  return games
    .filter((game) => {
      const matchesTitle =
        normalizedQuery.length === 0 ||
        game.title.toLowerCase().includes(normalizedQuery);
      const matchesCategory = category === 'All' || game.category === category;
      return matchesTitle && matchesCategory;
    })
    .sort(compareByPopularity);
}

export function getGameBySlug(
  games: readonly Game[],
  slug: string | undefined
): Game | undefined {
  if (!slug) {
    return undefined;
  }
  const normalized = slug.trim().toLowerCase();
  if (normalized.length === 0) {
    return undefined;
  }
  return games.find((game) => game.slug.toLowerCase() === normalized);
}

export function getRelatedGames(
  games: readonly Game[],
  targetGame: Game,
  limit = 4
): Game[] {
  return games
    .filter((candidate) => candidate.id !== targetGame.id)
    .sort((a, b) => {
      const aSameCategory = a.category === targetGame.category ? 0 : 1;
      const bSameCategory = b.category === targetGame.category ? 0 : 1;
      if (aSameCategory !== bSameCategory) {
        return aSameCategory - bSameCategory;
      }
      const aFeatured = a.featured ? 0 : 1;
      const bFeatured = b.featured ? 0 : 1;
      if (aFeatured !== bFeatured) {
        return aFeatured - bFeatured;
      }
      return compareByPopularity(a, b);
    })
    .slice(0, limit);
}

const SHORT_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

const LONG_DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatGameDate(
  isoDate: string,
  style: 'short' | 'long' = 'short'
): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  return style === 'long'
    ? LONG_DATE_FORMATTER.format(parsed)
    : SHORT_DATE_FORMATTER.format(parsed);
}
