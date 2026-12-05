import {
  hasRegisteredGame,
  registerGameManifest,
} from '../arcade/GameRegistry';
import { NEON_DRIFT_MANIFEST } from './neon-drift/manifest';

/**
 * Registers lightweight metadata + lazy module loaders for first-party MaxGames Originals
 * so catalogue checks never eagerly pull game simulation/renderer code into the entry bundle.
 */
export function ensureArcadeGamesRegistered(): void {
  if (!hasRegisteredGame(NEON_DRIFT_MANIFEST.slug)) {
    registerGameManifest(NEON_DRIFT_MANIFEST, () =>
      import('./neon-drift/NeonDriftGame').then((mod) => mod.NEON_DRIFT_DEFINITION)
    );
  }
}

ensureArcadeGamesRegistered();
