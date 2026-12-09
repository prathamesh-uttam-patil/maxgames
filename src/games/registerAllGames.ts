import {
  hasRegisteredGame,
  registerGameManifest,
} from '../arcade/GameRegistry';
import { NEON_DRIFT_MANIFEST } from './neon-drift/manifest';
import { ORBIT_DEFENDER_MANIFEST } from './orbit-defender/manifest';
import { PRISM_BREAKER_MANIFEST } from './prism-breaker/manifest';
import { VOLT_RUNNER_MANIFEST } from './volt-runner/manifest';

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

  if (!hasRegisteredGame(PRISM_BREAKER_MANIFEST.slug)) {
    registerGameManifest(PRISM_BREAKER_MANIFEST, () =>
      import('./prism-breaker/PrismBreakerGame').then(
        (mod) => mod.PRISM_BREAKER_DEFINITION
      )
    );
  }

  if (!hasRegisteredGame(VOLT_RUNNER_MANIFEST.slug)) {
    registerGameManifest(VOLT_RUNNER_MANIFEST, () =>
      import('./volt-runner/VoltRunnerGame').then((mod) => mod.VOLT_RUNNER_DEFINITION)
    );
  }

  if (!hasRegisteredGame(ORBIT_DEFENDER_MANIFEST.slug)) {
    registerGameManifest(ORBIT_DEFENDER_MANIFEST, () =>
      import('./orbit-defender/OrbitDefenderGame').then(
        (mod) => mod.ORBIT_DEFENDER_DEFINITION
      )
    );
  }
}

ensureArcadeGamesRegistered();
