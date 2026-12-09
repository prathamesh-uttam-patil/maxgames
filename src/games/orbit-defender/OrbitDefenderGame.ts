import type {
  ArcadeGameContext,
  ArcadeGameDefinition,
  ArcadeGameInstance,
  ArcadeRenderer,
  GameMetricsSnapshot,
  InputState,
} from '../../arcade/types';
import { DEFAULT_RUN_SEED } from './constants';
import { ORBIT_DEFENDER_MANIFEST } from './manifest';
import { OrbitDefenderAudio } from './OrbitDefenderAudio';
import { OrbitDefenderRenderer } from './OrbitDefenderRenderer';
import {
  createInitialOrbitDefenderState,
  stepOrbitDefenderState,
} from './OrbitDefenderSimulation';
import { OrbitRng } from './seededRandom';
import type { OrbitDefenderState } from './types';

export class OrbitDefenderGame implements ArcadeGameInstance {
  private context: ArcadeGameContext | null = null;
  private audio: OrbitDefenderAudio | null = null;
  private readonly renderer = new OrbitDefenderRenderer();
  private readonly seed: number;
  private rng: OrbitRng;
  private state: OrbitDefenderState;

  constructor(seed = DEFAULT_RUN_SEED) {
    this.seed = seed;
    this.rng = new OrbitRng(seed);
    this.state = createInitialOrbitDefenderState(seed);
  }

  init(context: ArcadeGameContext): void {
    this.context = context;
    this.audio = new OrbitDefenderAudio(context.audio);
    this.resetSimulation();
  }

  start(): void {
    this.resetSimulation();
    this.audio?.playStart();
  }

  pause(): void {
    // Shared GameLoop halts frame ticks cleanly.
  }

  resume(): void {
    // Resumes smoothly from preserved state.
  }

  restart(): void {
    this.resetSimulation();
    this.audio?.playStart();
  }

  update(dtSeconds: number, input: Readonly<InputState>): void {
    if (this.state.isGameOver) {
      return;
    }

    const events = stepOrbitDefenderState(this.state, dtSeconds, input, this.rng);
    this.context?.score.setScore(this.state.score);

    if (events.fired) {
      this.audio?.playFire();
    }
    if (events.spawnedEnemy) {
      this.audio?.playEnemySpawn();
    }
    if (events.triggeredPulse) {
      this.audio?.playPulse();
      this.context?.notifyHudChanged();
    }
    if (events.destroyedEnemy) {
      this.audio?.playEnemyDestroy('combo', this.state.combo);
      this.context?.notifyHudChanged();
    } else if (events.damagedArmor) {
      this.audio?.playArmorDamage();
    }
    if (events.waveCompleted) {
      this.audio?.playWaveComplete();
      this.context?.notifyHudChanged();
    }
    if (events.coreCritical && !events.gameOver) {
      this.audio?.playCoreCritical();
      this.context?.notifyHudChanged();
    } else if (events.coreDamaged && !events.gameOver) {
      this.audio?.playCoreDamage();
      this.context?.notifyHudChanged();
    }
    if (events.gameOver) {
      this.audio?.playGameOver();
      this.context?.requestGameOver(this.state.score);
    }
  }

  render(renderer: ArcadeRenderer): void {
    this.renderer.render(renderer, this.state);
  }

  getSnapshot(): GameMetricsSnapshot {
    return {
      score: this.state.score,
      distance: this.state.intercepts,
      level: this.state.wave,
      energy: this.state.coreHealth,
      combo: this.state.combo,
      elapsedSeconds: this.state.elapsedSeconds,
    };
  }

  destroy(): void {
    this.context = null;
    this.audio = null;
  }

  private resetSimulation(): void {
    this.rng = new OrbitRng(this.seed);
    this.state = createInitialOrbitDefenderState(this.seed);
  }
}

export const ORBIT_DEFENDER_DEFINITION: ArcadeGameDefinition = {
  ...ORBIT_DEFENDER_MANIFEST,
  create: () => new OrbitDefenderGame(),
};
