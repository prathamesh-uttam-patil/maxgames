import { describe, expect, it } from 'vitest';
import { GAMES_CATALOGUE } from '../data/games';
import type { Game } from '../types/game';
import {
  filterGames,
  getFeaturedGames,
  getGameBySlug,
  getOriginalGames,
  getPopularGames,
  getRecentlyAddedGames,
  getRelatedGames,
  getSpotlightGame,
  getTrendingGames,
  isGamePlayable,
} from '../utils/catalogue';

describe('MaxGames catalogue and deterministic selectors', () => {
  it('preserves all 14 catalogue-only Phase 1 games alongside verified playable MaxGames Originals (18 total)', () => {
    expect(GAMES_CATALOGUE).toHaveLength(18);

    const ids = new Set(GAMES_CATALOGUE.map((game) => game.id));
    const slugs = new Set(GAMES_CATALOGUE.map((game) => game.slug));
    expect(ids.size).toBe(18);
    expect(slugs.size).toBe(18);

    const catalogueOnly = GAMES_CATALOGUE.filter(
      (game) => game.sourceStatus === 'catalogue-only'
    );
    const playable = GAMES_CATALOGUE.filter(
      (game) => game.sourceStatus === 'playable'
    );

    expect(catalogueOnly).toHaveLength(14);
    expect(playable).toHaveLength(4);
    expect(playable.map((g) => g.slug)).toEqual([
      'neon-drift',
      'prism-breaker',
      'volt-runner',
      'orbit-defender',
    ]);
    for (const original of playable) {
      expect(original.isOriginal).toBe(true);
      expect(isGamePlayable(original)).toBe(true);
    }

    for (const game of catalogueOnly) {
      expect(isGamePlayable(game)).toBe(false);
    }

    for (const game of GAMES_CATALOGUE) {
      expect(game.assetLicense.length).toBeGreaterThan(0);
    }
  });

  it('rejects playable status when no matching local game module is registered', () => {
    const unverified: Game = {
      ...GAMES_CATALOGUE[1]!,
      id: 'mg-fake',
      slug: 'unregistered-game',
      sourceStatus: 'playable',
      playableIntegration: {
        kind: 'local-module',
        entryPath: 'unregistered-game',
      },
    };
    expect(isGamePlayable(unverified)).toBe(false);
  });

  it('derives spotlight, originals, featured, trending, popular, and recent shelves deterministically', () => {
    expect(getSpotlightGame(GAMES_CATALOGUE).slug).toBe('nebula-drift');
    expect(getOriginalGames(GAMES_CATALOGUE).map((g) => g.slug)).toEqual([
      'neon-drift',
      'prism-breaker',
      'volt-runner',
      'orbit-defender',
    ]);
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
      'volt-runner',
      'orbit-defender',
      'neon-drift',
      'prism-breaker',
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
