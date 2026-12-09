import { AudioManager } from './AudioManager';
import { CanvasRenderer } from './CanvasRenderer';
import { GameLoop, type GameLoopScheduler } from './GameLoop';
import { InputManager, type VirtualDirection } from './InputManager';
import { ScoreManager } from './ScoreManager';
import type {
  ArcadeGameDefinition,
  ArcadeGameInstance,
  ArcadeGameLoader,
  ArcadeGameManifest,
  AudioSettings,
  GameLifecycleState,
  GameSnapshot,
  LevelCompleteRequest,
} from './types';

const ALLOWED_TRANSITIONS: Record<
  GameLifecycleState,
  readonly GameLifecycleState[]
> = {
  loading: ['ready', 'error'],
  ready: ['playing', 'error'],
  playing: ['paused', 'level-complete', 'game-over', 'ready', 'playing', 'error'],
  paused: ['playing', 'ready', 'game-over', 'error'],
  'level-complete': ['playing', 'ready', 'game-over', 'error'],
  'game-over': ['playing', 'ready', 'error'],
  error: ['ready', 'loading'],
};

export function canTransitionLifecycle(
  from: GameLifecycleState,
  to: GameLifecycleState
): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export interface GameEngineOptions {
  definition?: ArcadeGameDefinition;
  manifest?: ArcadeGameManifest;
  loadDefinition?: ArcadeGameLoader;
  scheduler?: GameLoopScheduler;
  audioManager?: AudioManager;
  onSnapshot?: (snapshot: GameSnapshot) => void;
  onAudioSettingsChange?: (settings: AudioSettings) => void;
}

const HUD_EMIT_INTERVAL_MS = 90;

export class GameEngine {
  private readonly manifest: ArcadeGameManifest;
  private readonly loadDefinition: ArcadeGameLoader;
  private readonly scoreManager: ScoreManager;
  private readonly audioManager: AudioManager;
  private readonly inputManager: InputManager;
  private readonly loop: GameLoop;
  private readonly onSnapshot?: (snapshot: GameSnapshot) => void;
  private readonly onAudioSettingsChange?: (settings: AudioSettings) => void;

  private gameInstance: ArcadeGameInstance | null = null;
  private renderer: CanvasRenderer | null = null;
  private lifecycle: GameLifecycleState = 'loading';
  private levelCompleteBonus: number | undefined;
  private errorMessage: string | undefined;
  private lastHudEmitMs = -Infinity;
  private lastEmittedScore = -1;
  private lastEmittedDistance = -1;
  private lastEmittedLevel = -1;
  private lastEmittedEnergy = -1;
  private lastEmittedCombo = -1;
  private initToken = 0;
  private destroyed = false;

  constructor(options: GameEngineOptions) {
    const manifest = options.definition ?? options.manifest;
    if (!manifest) {
      throw new Error('GameEngine requires either a definition or a manifest.');
    }
    this.manifest = manifest;
    this.loadDefinition =
      options.loadDefinition ??
      (options.definition
        ? async () => options.definition!
        : async () => {
            throw new Error(`No game loader provided for ${manifest.slug}.`);
          });
    this.onSnapshot = options.onSnapshot;
    this.onAudioSettingsChange = options.onAudioSettingsChange;
    this.scoreManager = new ScoreManager(manifest.id);
    this.audioManager = options.audioManager ?? new AudioManager();

    this.inputManager = new InputManager({
      isGameplayActive: () => this.lifecycle === 'playing',
      onPauseToggle: () => {
        if (this.lifecycle === 'playing') {
          this.pause();
        } else if (this.lifecycle === 'paused') {
          this.resume();
        }
      },
    });

    this.loop = new GameLoop(this.handleFrame, {
      scheduler: options.scheduler,
    });

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
  }

  getLifecycle(): GameLifecycleState {
    return this.lifecycle;
  }

  getAudioSettings(): Readonly<AudioSettings> {
    return this.audioManager.getSettings();
  }

  getSnapshot(): GameSnapshot {
    const metrics = this.gameInstance?.getSnapshot() ?? {
      score: this.scoreManager.getScore(),
      distance: 0,
      level: 1,
      energy: 100,
      combo: 1,
      elapsedSeconds: 0,
    };

    return {
      lifecycle: this.lifecycle,
      score: Math.max(metrics.score, this.scoreManager.getScore()),
      bestScore: this.scoreManager.getBestScore(),
      isNewBest: this.scoreManager.isNewBest(),
      distance: metrics.distance,
      level: metrics.level,
      energy: metrics.energy,
      combo: metrics.combo,
      elapsedSeconds: metrics.elapsedSeconds,
      levelCompleteBonus: this.levelCompleteBonus,
      errorMessage: this.errorMessage,
    };
  }

  async init(canvas: HTMLCanvasElement): Promise<void> {
    if (this.destroyed) {
      return;
    }

    const token = ++this.initToken;
    this.transition('loading');

    try {
      const renderer = new CanvasRenderer(
        canvas,
        this.manifest.logicalWidth,
        this.manifest.logicalHeight
      );
      this.renderer = renderer;

      const definition = await this.loadDefinition();
      if (this.destroyed || this.initToken !== token) {
        return;
      }

      const instance = definition.create();
      if (this.destroyed || this.initToken !== token) {
        instance.destroy();
        return;
      }

      this.gameInstance = instance;

      await instance.init({
        audio: this.audioManager,
        score: this.scoreManager,
        logicalWidth: this.manifest.logicalWidth,
        logicalHeight: this.manifest.logicalHeight,
        requestLevelComplete: (summary?: LevelCompleteRequest) => {
          this.triggerLevelComplete(summary);
        },
        requestGameOver: (finalScore?: number) => {
          if (finalScore !== undefined) {
            this.scoreManager.setScore(finalScore);
          }
          this.triggerGameOver();
        },
        notifyHudChanged: () => this.emitSnapshot(true),
      });

      if (this.destroyed || this.initToken !== token) {
        instance.destroy();
        this.gameInstance = null;
        return;
      }

      this.transition('ready');
      this.renderCurrentFrame();
    } catch (err) {
      if (this.destroyed || this.initToken !== token) {
        return;
      }
      this.handleFatalError(err);
    }
  }

  start(): void {
    if (this.destroyed || this.lifecycle !== 'ready' || !this.gameInstance) {
      return;
    }

    try {
      this.audioManager.unlock();
      this.levelCompleteBonus = undefined;
      this.scoreManager.resetRun();
      this.inputManager.clearInputs();
      this.gameInstance.start();
      this.transition('playing');
      this.loop.start();
      this.renderCurrentFrame();
    } catch (err) {
      this.handleFatalError(err);
    }
  }

  pause(): void {
    if (this.destroyed || this.lifecycle !== 'playing' || !this.gameInstance) {
      return;
    }

    this.loop.stop();
    this.inputManager.clearInputs();
    this.audioManager.stopActiveSounds();
    this.gameInstance.pause();
    this.transition('paused');
    this.renderCurrentFrame();
  }

  resume(): void {
    if (this.destroyed || this.lifecycle !== 'paused' || !this.gameInstance) {
      return;
    }

    try {
      this.audioManager.unlock();
      this.inputManager.clearInputs();
      this.gameInstance.resume();
      this.transition('playing');
      this.loop.start();
    } catch (err) {
      this.handleFatalError(err);
    }
  }

  restart(): void {
    if (
      this.destroyed ||
      !this.gameInstance ||
      !canTransitionLifecycle(this.lifecycle, 'playing')
    ) {
      return;
    }

    try {
      this.loop.stop();
      this.audioManager.unlock();
      this.audioManager.stopActiveSounds();
      this.levelCompleteBonus = undefined;
      this.scoreManager.resetRun();
      this.inputManager.clearInputs();
      this.gameInstance.restart();
      this.transition('playing');
      this.loop.start();
      this.renderCurrentFrame();
    } catch (err) {
      this.handleFatalError(err);
    }
  }

  nextLevel(): void {
    if (
      this.destroyed ||
      this.lifecycle !== 'level-complete' ||
      !this.gameInstance
    ) {
      return;
    }

    try {
      this.audioManager.unlock();
      this.levelCompleteBonus = undefined;
      this.inputManager.clearInputs();
      this.gameInstance.advanceLevel?.();
      this.transition('playing');
      this.loop.start();
      this.renderCurrentFrame();
    } catch (err) {
      this.handleFatalError(err);
    }
  }

  triggerLevelComplete(summary?: LevelCompleteRequest): void {
    if (this.destroyed || this.lifecycle !== 'playing') {
      return;
    }

    const bonus =
      summary?.bonusPoints !== undefined &&
      Number.isFinite(summary.bonusPoints) &&
      summary.bonusPoints > 0
        ? Math.floor(summary.bonusPoints)
        : 0;

    this.loop.stop();
    this.inputManager.clearInputs();
    this.audioManager.stopActiveSounds();

    if (summary?.finalScore !== undefined) {
      this.scoreManager.setScore(summary.finalScore);
    } else if (bonus > 0) {
      this.scoreManager.addPoints(bonus);
    }

    this.scoreManager.commitRun();
    this.levelCompleteBonus = bonus;
    this.transition('level-complete');
    this.renderCurrentFrame();
  }

  triggerGameOver(): void {
    if (this.destroyed || this.lifecycle !== 'playing') {
      return;
    }

    this.loop.stop();
    this.inputManager.clearInputs();
    this.scoreManager.commitRun();
    this.transition('game-over');
    this.renderCurrentFrame();
  }

  resize(width: number, height: number): void {
    if (this.destroyed || !this.renderer) {
      return;
    }
    this.renderer.resize(width, height);
    this.gameInstance?.resize?.(width, height);
    this.renderCurrentFrame();
  }

  setVirtualDirection(direction: VirtualDirection, active: boolean): void {
    this.inputManager.setVirtualDirection(direction, active);
  }

  setPointerState(
    active: boolean,
    normalizedX: number | null = null,
    normalizedY: number | null = null,
    pressed = false
  ): void {
    this.inputManager.setPointerState(active, normalizedX, normalizedY, pressed);
  }

  setMuted(muted: boolean): void {
    this.audioManager.unlock();
    const next = this.audioManager.setMuted(muted);
    this.onAudioSettingsChange?.(next);
  }

  setVolume(volume: number): void {
    this.audioManager.unlock();
    const next = this.audioManager.setVolume(volume);
    this.onAudioSettingsChange?.(next);
  }

  destroy(): void {
    if (this.destroyed) {
      return;
    }
    this.destroyed = true;
    this.initToken += 1;
    this.loop.stop();
    this.inputManager.destroy();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    }
    try {
      this.gameInstance?.destroy();
    } finally {
      this.gameInstance = null;
      this.renderer = null;
      this.audioManager.destroy();
    }
  }

  private readonly handleFrame = (dtSeconds: number): void => {
    if (this.destroyed || this.lifecycle !== 'playing' || !this.gameInstance) {
      return;
    }

    try {
      const input = this.inputManager.getState();
      this.gameInstance.update(dtSeconds, input);
      this.inputManager.clearFrameTriggers();

      if (this.lifecycle !== 'playing') {
        return;
      }

      this.renderCurrentFrame();
      this.emitSnapshot(false);
    } catch (err) {
      this.handleFatalError(err);
    }
  };

  private readonly handleVisibilityChange = (): void => {
    if (typeof document !== 'undefined' && document.hidden && this.lifecycle === 'playing') {
      this.pause();
    }
  };

  private renderCurrentFrame(): void {
    if (this.renderer && this.gameInstance) {
      this.gameInstance.render(this.renderer);
    }
  }

  private transition(next: GameLifecycleState): void {
    if (this.lifecycle === next || canTransitionLifecycle(this.lifecycle, next)) {
      this.lifecycle = next;
      if (next !== 'error') {
        this.errorMessage = undefined;
      }
      this.emitSnapshot(true);
    }
  }

  private handleFatalError(err: unknown): void {
    this.loop.stop();
    this.inputManager.clearInputs();
    this.audioManager.stopActiveSounds();
    this.errorMessage =
      err instanceof Error
        ? err.message
        : 'An unexpected error occurred in the arcade runtime.';
    this.lifecycle = 'error';
    this.emitSnapshot(true);
  }

  private emitSnapshot(force: boolean): void {
    if (!this.onSnapshot) {
      return;
    }

    const nowMs =
      typeof performance !== 'undefined' ? performance.now() : Date.now();
    const snapshot = this.getSnapshot();

    if (!force) {
      const metricsChanged =
        snapshot.score !== this.lastEmittedScore ||
        snapshot.distance !== this.lastEmittedDistance ||
        snapshot.level !== this.lastEmittedLevel ||
        snapshot.energy !== this.lastEmittedEnergy ||
        snapshot.combo !== this.lastEmittedCombo;

      if (!metricsChanged || nowMs - this.lastHudEmitMs < HUD_EMIT_INTERVAL_MS) {
        return;
      }
    }

    this.lastHudEmitMs = nowMs;
    this.lastEmittedScore = snapshot.score;
    this.lastEmittedDistance = snapshot.distance;
    this.lastEmittedLevel = snapshot.level;
    this.lastEmittedEnergy = snapshot.energy;
    this.lastEmittedCombo = snapshot.combo;
    this.onSnapshot(snapshot);
  }
}
