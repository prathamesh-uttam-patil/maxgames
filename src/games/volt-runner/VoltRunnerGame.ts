import type {
  ArcadeGameContext,
  ArcadeGameDefinition,
  ArcadeGameInstance,
  ArcadeRenderer,
  GameMetricsSnapshot,
  InputState,
} from '../../arcade/types';
import { DEFAULT_RUN_SEED } from './constants';
import { VOLT_RUNNER_MANIFEST } from './manifest';
import { VoltRng } from './seededRandom';
import { VoltRunnerAudio } from './VoltRunnerAudio';
import { VoltRunnerRenderer } from './VoltRunnerRenderer';
import {
  createInitialVoltRunnerState,
  stepVoltRunnerState,
} from './VoltRunnerSimulation';
import type { VoltRunnerState } from './types';

export class VoltRunnerGame implements ArcadeGameInstance {
  private context: ArcadeGameContext | null = null;
  private audio: VoltRunnerAudio | null = null;
  private readonly renderer = new VoltRunnerRenderer();
  private state: VoltRunnerState = createInitialVoltRunnerState();
  private rng: VoltRng = new VoltRng(DEFAULT_RUN_SEED);
  private readonly seed: number;

  constructor(seed = DEFAULT_RUN_SEED) {
    this.seed = seed;
  }

  init(context: ArcadeGameContext): void {
    this.context = context;
    this.audio = new VoltRunnerAudio(context.audio);
    this.resetSimulation();
  }

  start(): void {
    this.resetSimulation();
    this.audio?.playStart();
  }

  pause(): void {
    // Shared GameLoop pauses updates cleanly; no extra timers owned here.
  }

  resume(): void {
    // Resumes cleanly from preserved simulation state.
  }

  restart(): void {
    this.resetSimulation();
    this.audio?.playStart();
  }

  update(dtSeconds: number, input: Readonly<InputState>): void {
    if (this.state.isGameOver) {
      return;
    }

    const events = stepVoltRunnerState(this.state, dtSeconds, input, this.rng);
    this.context?.score.setScore(this.state.score);

    this.audio?.tickMusic(dtSeconds, this.state.level);

    if (events.switchedLane) {
      this.audio?.playLaneSwitch();
    }
    if (events.jumped) {
      this.audio?.playJump();
    }
    if (events.slid) {
      this.audio?.playSlide();
    }
    if (events.collectedEnergy) {
      this.audio?.playPickup(this.state.combo);
      this.context?.notifyHudChanged();
    }
    if (events.tierUp) {
      this.audio?.playTierUp();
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
    this.state = createInitialVoltRunnerState();
    this.rng = new VoltRng(this.seed);
    this.audio?.resetMusicClock();
  }
}

export const VOLT_RUNNER_DEFINITION: ArcadeGameDefinition = {
  ...VOLT_RUNNER_MANIFEST,
  create: () => new VoltRunnerGame(),
};
