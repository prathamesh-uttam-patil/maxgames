export type GameLifecycleState =
  | 'loading'
  | 'ready'
  | 'playing'
  | 'paused'
  | 'game-over'
  | 'error';

export type TouchControlMode = 'dpad' | 'horizontal' | 'action-horizontal';

export interface GameSnapshot {
  lifecycle: GameLifecycleState;
  score: number;
  bestScore: number;
  isNewBest: boolean;
  distance: number;
  level: number;
  energy: number;
  combo: number;
  elapsedSeconds: number;
  errorMessage?: string;
}

export type GameMetricsSnapshot = Omit<
  GameSnapshot,
  'lifecycle' | 'bestScore' | 'isNewBest' | 'errorMessage'
>;

export interface InputState {
  moveX: number;
  moveY: number;
  actionPressed: boolean;
  pointerActive: boolean;
  pointerX: number | null;
  pointerY: number | null;
}

export interface AudioSettings {
  muted: boolean;
  volume: number;
}

export interface SynthToneOptions {
  frequency: number;
  endFrequency?: number;
  durationSeconds: number;
  type?: OscillatorType;
  gain?: number;
  delaySeconds?: number;
}

export interface AudioController {
  unlock(): void;
  isMuted(): boolean;
  getVolume(): number;
  isSupported(): boolean;
  playTone(options: SynthToneOptions): void;
  playSequence(notes: readonly SynthToneOptions[]): void;
  playNoiseBurst(durationSeconds: number, gain?: number): void;
}

export interface ArcadeGameControlHint {
  keys: string;
  touch: string;
  summary: string;
}

export interface ScoreTracker {
  getScore(): number;
  getBestScore(): number;
  isNewBest(): boolean;
  setScore(value: number): void;
  addPoints(delta: number): void;
  commitRun(): boolean;
  resetRun(): void;
}

export interface ArcadeRenderer {
  getWidth(): number;
  getHeight(): number;
  getLogicalWidth(): number;
  getLogicalHeight(): number;
  clear(fillColor?: string): void;
  getContext(): CanvasRenderingContext2D;
}

export interface ArcadeGameContext {
  audio: AudioController;
  score: ScoreTracker;
  logicalWidth: number;
  logicalHeight: number;
  requestGameOver: (finalScore?: number) => void;
  notifyHudChanged: () => void;
}

export interface ArcadeGameInstance {
  init(context: ArcadeGameContext): void | Promise<void>;
  start(): void;
  pause(): void;
  resume(): void;
  restart(): void;
  update(dtSeconds: number, input: Readonly<InputState>): void;
  render(renderer: ArcadeRenderer): void;
  getSnapshot(): GameMetricsSnapshot;
  resize?(width: number, height: number): void;
  destroy(): void;
}

export interface ArcadeGameManifest {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  logicalWidth: number;
  logicalHeight: number;
  orientationHint: string;
  touchMode: TouchControlMode;
  controls: ArcadeGameControlHint;
  instructions: readonly string[];
}

export interface ArcadeGameDefinition extends ArcadeGameManifest {
  create(): ArcadeGameInstance;
}

export type ArcadeGameLoader = () => Promise<ArcadeGameDefinition>;
