import { hasRegisteredGame, registerGame } from '../../arcade/GameRegistry';
import { NEON_DRIFT_DEFINITION } from './NeonDriftGame';

export function registerNeonDriftGame(): void {
  if (!hasRegisteredGame(NEON_DRIFT_DEFINITION.slug)) {
    registerGame(NEON_DRIFT_DEFINITION);
  }
}

registerNeonDriftGame();

export { NEON_DRIFT_DEFINITION, NeonDriftGame } from './NeonDriftGame';
