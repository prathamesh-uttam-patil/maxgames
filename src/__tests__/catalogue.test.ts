import { describe, expect, it } from 'vitest';
import { GAMES_CATALOGUE } from '../data/games';
import {
  filterGames,
  getFeaturedGames,
  getGameBySlug,
  getPopularGames,
  getRecentlyAddedGames,
  getRelatedGames,
  getSpotlightGame,
  getTrendingGames,
} from '../utils/catalogue';

describe('Milestone C game catalogue and deterministic selectors', () => {
  it('contains 12-14 unique entries and marks every Phase 1 game catalogue-only', () => {
    expect(GAMES_CATALOGUE.length).toBeGreaterThanOrEqual(12);
    expect(GAMES_CATALOGUE.length).toBeLessThanOrEqual(14);

    const ids = new Set(GAMES_CATALOGUE.map((game) => game.id));
    const slugs = new Set(GAMES_CATALOGUE.map((game) => game.slug));
    expect(ids.size).toBe(GAMES_CATALOGUE.length);
    expect(slugs.size).toBe(GAMES_CATALOGUE.length);

    for (const game of GAMES_CATALOGUE) {
      expect(game.sourceStatus).toBe('catalogue-only');
      expect(game.assetLicense.length).toBeGreaterThan(0);
    }
  });

  it('derives spotlight, featured, trending, popular, and recent shelves deterministically', () => {
    expect(getSpotlightGame(GAMES_CATALOGUE).slug).toBe('nebula-drift');
    expect(getFeaturedGames(GAMES_CATALOGUE, 3).map((g) => g.slug)).toEqual([
      'nebula-drift',
      'volt-breaker',
      'prism-cascade',
    ]);
    expect(getTrendingGames(GAMES_CATALOGUE, 4).map((g) => g.slug)).toEqual([
      'nebula-drift',
      'volt-breaker',
      'skyline-dash',
      'apex-rally-88',
    ]);
    expect(getPopularGames(GAMES_CATALOGUE, 4).map((g) => g.slug)).toEqual([
      'nebula-drift',
      'volt-breaker',
      'prism-cascade',
      'skyline-dash',
    ]);
    expect(getRecentlyAddedGames(GAMES_CATALOGUE, 4).map((g) => g.slug)).toEqual([
      'breezy-court',
      'moss-and-mortar',
      'starfall-bastion',
      'abyssal-echo',
    ]);
  });

  it('supports case-insensitive title search, category filter, and combined AND filtering', () => {
    expect(
      filterGames(GAMES_CATALOGUE, { query: '  nEbUlA ', category: 'All' }).map((g) => g.slug)
    ).toEqual(['nebula-drift']);

    expect(
      filterGames(GAMES_CATALOGUE, { query: '', category: 'Racing' }).map((g) => g.slug)
    ).toEqual(['nebula-drift', 'apex-rally-88']);

    expect(
      filterGames(GAMES_CATALOGUE, { query: 'rally', category: 'Racing' }).map((g) => g.slug)
    ).toEqual(['apex-rally-88']);

    expect(
      filterGames(GAMES_CATALOGUE, { query: 'rally', category: 'Sports' })
    ).toEqual([]);
  });

  it('resolves valid and invalid slugs and prioritizes same-category related games', () => {
    const nebula = getGameBySlug(GAMES_CATALOGUE, 'nebula-drift');
    expect(nebula?.title).toBe('Nebula Drift');
    expect(getGameBySlug(GAMES_CATALOGUE, 'NEBULA-DRIFT')?.id).toBe('mg-01');
    expect(getGameBySlug(GAMES_CATALOGUE, 'unknown-slug')).toBeUndefined();

    const related = getRelatedGames(GAMES_CATALOGUE, nebula!, 4);
    expect(related).toHaveLength(4);
    expect(related.some((g) => g.id === nebula!.id)).toBe(false);
    expect(related[0]?.slug).toBe('apex-rally-88');
  });
});
