import type {
  ArcadeGameDefinition,
  ArcadeGameLoader,
  ArcadeGameManifest,
} from './types';

const REGISTERED_MANIFESTS = new Map<string, ArcadeGameManifest>();
const REGISTERED_LOADERS = new Map<string, ArcadeGameLoader>();
const REGISTERED_GAMES = new Map<string, ArcadeGameDefinition>();

export function registerGameManifest(
  manifest: ArcadeGameManifest,
  loader: ArcadeGameLoader
): void {
  const key = manifest.slug.toLowerCase();
  REGISTERED_MANIFESTS.set(key, manifest);
  REGISTERED_LOADERS.set(key, loader);
}

export function registerGame(definition: ArcadeGameDefinition): void {
  const key = definition.slug.toLowerCase();
  REGISTERED_MANIFESTS.set(key, definition);
  REGISTERED_GAMES.set(key, definition);
  REGISTERED_LOADERS.set(key, async () => definition);
}

export function getRegisteredManifest(
  slug: string | undefined
): ArcadeGameManifest | undefined {
  if (!slug) {
    return undefined;
  }
  return REGISTERED_MANIFESTS.get(slug.trim().toLowerCase());
}

export function getRegisteredGame(
  slug: string | undefined
): ArcadeGameDefinition | undefined {
  if (!slug) {
    return undefined;
  }
  return REGISTERED_GAMES.get(slug.trim().toLowerCase());
}

export async function loadRegisteredGame(
  slug: string | undefined
): Promise<ArcadeGameDefinition | undefined> {
  if (!slug) {
    return undefined;
  }
  const key = slug.trim().toLowerCase();
  const cached = REGISTERED_GAMES.get(key);
  if (cached) {
    return cached;
  }

  const loader = REGISTERED_LOADERS.get(key);
  if (!loader) {
    return undefined;
  }

  const definition = await loader();
  REGISTERED_GAMES.set(key, definition);
  REGISTERED_MANIFESTS.set(key, definition);
  return definition;
}

export function hasRegisteredGame(slug: string | undefined): boolean {
  if (!slug) {
    return false;
  }
  const key = slug.trim().toLowerCase();
  return REGISTERED_MANIFESTS.has(key) || REGISTERED_GAMES.has(key);
}

export function listRegisteredGames(): ArcadeGameDefinition[] {
  return Array.from(REGISTERED_GAMES.values());
}

export function listRegisteredManifests(): ArcadeGameManifest[] {
  return Array.from(REGISTERED_MANIFESTS.values());
}

export function clearRegisteredGamesForTest(): void {
  REGISTERED_MANIFESTS.clear();
  REGISTERED_LOADERS.clear();
  REGISTERED_GAMES.clear();
}
