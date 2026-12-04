import { createContext } from 'react';
import { GAMES_CATALOGUE } from '../data/games';
import type { Game } from '../types/game';
import { safeReadJson, safeWriteJson } from '../utils/storage';

export const FAVORITES_STORAGE_KEY = 'maxgames:favorites';

const GAME_BY_ID = new Map<string, Game>(
  GAMES_CATALOGUE.map((game) => [game.id, game])
);

export interface FavoritesContextValue {
  favoriteIds: ReadonlySet<string>;
  favoriteGames: readonly Game[];
  favoritesCount: number;
  isFavorite: (id: string) => boolean;
  toggleFavorite: (id: string) => void;
  removeFavorite: (id: string) => void;
  clearFavorites: () => void;
}

export const FavoritesContext = createContext<FavoritesContextValue | null>(null);

export function sanitizeFavoriteIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const seen = new Set<string>();
  const valid: string[] = [];

  for (const item of raw) {
    if (typeof item !== 'string') {
      continue;
    }
    if (!GAME_BY_ID.has(item) || seen.has(item)) {
      continue;
    }
    seen.add(item);
    valid.push(item);
  }

  return valid;
}

function isArray(value: unknown): value is unknown[] {
  return Array.isArray(value);
}

export function loadStoredFavoriteIds(): string[] {
  const raw = safeReadJson<unknown[]>(FAVORITES_STORAGE_KEY, [], isArray);
  return sanitizeFavoriteIds(raw);
}

export function persistFavoriteIds(ids: readonly string[]): boolean {
  return safeWriteJson(FAVORITES_STORAGE_KEY, ids);
}

export function resolveFavoriteGames(ids: readonly string[]): Game[] {
  const games: Game[] = [];
  for (const id of ids) {
    const match = GAME_BY_ID.get(id);
    if (match) {
      games.push(match);
    }
  }
  return games;
}

export function isValidCatalogueGameId(id: string): boolean {
  return GAME_BY_ID.has(id);
}
