import type {
  ArcadeGameContext,
  ArcadeGameDefinition,
  ArcadeGameInstance,
  ArcadeRenderer,
  GameMetricsSnapshot,
  InputState,
} from '../../arcade/types';
import { DEFAULT_RUN_SEED } from './constants';
import { NEON_DRIFT_MANIFEST } from './manifest';
import { NeonDriftAudio } from './NeonDriftAudio';
import { NeonDriftRenderer } from './NeonDriftRenderer';
import {
  createInitialNeonDriftState,
  stepNeonDriftState,
} from './NeonDriftSimulation';
import { SeededRng } from './seededRandom';
import type { NeonDriftState } from './types';

export class NeonDriftGame implements ArcadeGameInstance {
  private context: ArcadeGameContext | null = null;
  private audio: NeonDriftAudio | null = null;
  private readonly renderer = new NeonDriftRenderer();
  private state: NeonDriftState = createInitialNeonDriftState();
  private rng: SeededRng = new SeededRng(DEFAULT_RUN_SEED);
  private readonly seed: number;

  constructor(seed = DEFAULT_RUN_SEED) {
    this.seed = seed;
  }

  init(context: ArcadeGameContext): void {
    this.context = context;
    this.audio = new NeonDriftAudio(context.audio);
    this.resetSimulation();
  }

  start(): void {
    this.resetSimulation();
    this.audio?.playStart();
  }

  pause(): void {
    // Pause stops GameLoop cleanly; no extra timers owned here.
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

    const events = stepNeonDriftState(this.state, dtSeconds, input, this.rng);
    this.context?.score.setScore(this.state.score);

    this.audio?.tickMusic(dtSeconds, this.state.level);

    if (events.collectedEnergy) {
      this.audio?.playPickup(this.state.combo);
      this.context?.notifyHudChanged();
    }
    if (events.leveledUp) {
      this.audio?.playLevelUp();
      this.context?.notifyHudChanged();
    }
    if (events.collided && !events.gameOver) {
      this.audio?.playCollision();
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
      distance: this.state.distance,
      level: this.state.level,
      energy: this.state.energy,
      combo: this.state.combo,
      elapsedSeconds: this.state.elapsedSeconds,
    };
  }

  destroy(): void {
    this.context = null;
    this.audio = null;
  }

  private resetSimulation(): void {
    this.state = createInitialNeonDriftState();
    this.rng = new SeededRng(this.seed);
    this.audio?.resetMusicClock();
  }
}

export const NEON_DRIFT_DEFINITION: ArcadeGameDefinition = {
  ...NEON_DRIFT_MANIFEST,
  create: () => new NeonDriftGame(),
};
