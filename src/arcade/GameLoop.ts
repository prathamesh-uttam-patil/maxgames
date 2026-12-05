export interface GameLoopScheduler {
  requestFrame: (callback: FrameRequestCallback) => number;
  cancelFrame: (handle: number) => void;
  now: () => number;
}

const DEFAULT_MAX_DELTA_SECONDS = 0.05;

function getDefaultScheduler(): GameLoopScheduler {
  return {
    requestFrame: (cb) => window.requestAnimationFrame(cb),
    cancelFrame: (id) => window.cancelAnimationFrame(id),
    now: () => performance.now(),
  };
}

export class GameLoop {
  private readonly onFrame: (dtSeconds: number) => void;
  private readonly scheduler: GameLoopScheduler;
  private readonly maxDeltaSeconds: number;
  private running = false;
  private rafId: number | null = null;
  private lastTimestampMs: number | null = null;

  constructor(
    onFrame: (dtSeconds: number) => void,
    options?: {
      scheduler?: GameLoopScheduler;
      maxDeltaSeconds?: number;
    }
  ) {
    this.onFrame = onFrame;
    this.scheduler = options?.scheduler ?? getDefaultScheduler();
    this.maxDeltaSeconds = options?.maxDeltaSeconds ?? DEFAULT_MAX_DELTA_SECONDS;
  }

  isRunning(): boolean {
    return this.running;
  }

  start(): void {
    if (this.running) {
      return;
    }
    this.running = true;
    this.lastTimestampMs = null;
    this.rafId = this.scheduler.requestFrame(this.tick);
  }

  stop(): void {
    this.running = false;
    this.lastTimestampMs = null;
    if (this.rafId !== null) {
      this.scheduler.cancelFrame(this.rafId);
      this.rafId = null;
    }
  }

  private readonly tick = (timestampMs: number): void => {
    if (!this.running) {
      return;
    }

    const previous = this.lastTimestampMs;
    this.lastTimestampMs = timestampMs;

    let dtSeconds = previous === null ? 1 / 60 : (timestampMs - previous) / 1000;
    if (!Number.isFinite(dtSeconds) || dtSeconds < 0) {
      dtSeconds = 0;
    } else if (dtSeconds > this.maxDeltaSeconds) {
      dtSeconds = this.maxDeltaSeconds;
    }

    this.onFrame(dtSeconds);

    if (this.running) {
      this.rafId = this.scheduler.requestFrame(this.tick);
    }
  };
}
