import type {
  ArcadeGameContext,
  ArcadeGameDefinition,
  ArcadeGameInstance,
  ArcadeRenderer,
  GameMetricsSnapshot,
  InputState,
} from '../../arcade/types';
import { DEFAULT_RUN_SEED } from './constants';
import { PrismRng } from './levels';
import { PRISM_BREAKER_MANIFEST } from './manifest';
import { PrismBreakerAudio } from './PrismBreakerAudio';
import { PrismBreakerRenderer } from './PrismBreakerRenderer';
import {
  advancePrismBreakerLevel,
  createInitialPrismBreakerState,
  stepPrismBreakerState,
} from './PrismBreakerSimulation';
import type { PrismBreakerState } from './types';

export class PrismBreakerGame implements ArcadeGameInstance {
  private context: ArcadeGameContext | null = null;
  private audio: PrismBreakerAudio | null = null;
  private readonly renderer = new PrismBreakerRenderer();
  private state: PrismBreakerState = createInitialPrismBreakerState();
  private rng: PrismRng = new PrismRng(DEFAULT_RUN_SEED);
  private readonly seed: number;

  constructor(seed = DEFAULT_RUN_SEED) {
    this.seed = seed;
  }

  init(context: ArcadeGameContext): void {
    this.context = context;
    this.audio = new PrismBreakerAudio(context.audio);
    this.resetRun();
  }

  start(): void {
    this.resetRun();
    this.audio?.playStart();
  }

  pause(): void {
    // Shared GameLoop suspends frame loop cleanly on pause.
  }

  resume(): void {
    // Simulation continues cleanly from preserved state.
  }

  advanceLevel(): void {
    this.state = advancePrismBreakerLevel(this.state, this.seed);
    this.audio?.playStart();
    this.context?.notifyHudChanged();
  }

  restart(): void {
    this.resetRun();
    this.audio?.playStart();
  }

  update(dtSeconds: number, input: Readonly<InputState>): void {
    if (this.state.isGameOver || this.state.levelCompleted) {
      return;
    }

    const events = stepPrismBreakerState(this.state, dtSeconds, input, this.rng);
    this.context?.score.setScore(this.state.score);

    if (events.launchedBall) {
      this.audio?.playLaunch();
    }
    if (events.hitPaddle) {
      this.audio?.playPaddleHit();
      this.context?.notifyHudChanged();
    } else if (events.hitWall) {
      this.audio?.playWallHit();
    }
    if (events.hitBrick) {
      this.audio?.playBrickHit(events.hitBrickHpRemaining, this.state.combo);
      this.context?.notifyHudChanged();
    }
    if (events.collectedPowerUp) {
      this.audio?.playPowerUp(events.collectedPowerUp);
      this.context?.notifyHudChanged();
    }
    if (events.prismBurstTriggered) {
      this.audio?.playPrismBurst();
    }
    if (events.levelCompleted) {
      this.audio?.playLevelComplete();
      this.context?.requestLevelComplete({
        finalScore: this.state.score,
        bonusPoints: events.levelBonus,
      });
      return;
    }
    if (events.lostLife && !events.gameOver) {
      this.audio?.playLifeLost();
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
    const remainingBricks = this.state.bricks.reduce(
      (count, brick) => count + (brick.active ? 1 : 0),
      0
    );
    return {
      score: this.state.score,
      distance: remainingBricks,
      level: this.state.level,
      energy: this.state.lives,
      combo: this.state.combo,
      elapsedSeconds: this.state.elapsedSeconds,
    };
  }

  destroy(): void {
    this.context = null;
    this.audio = null;
  }

  private resetRun(): void {
    this.rng = new PrismRng(this.seed);
    this.state = createInitialPrismBreakerState(this.seed);
  }
}

export const PRISM_BREAKER_DEFINITION: ArcadeGameDefinition = {
  ...PRISM_BREAKER_MANIFEST,
  create: () => new PrismBreakerGame(),
};
