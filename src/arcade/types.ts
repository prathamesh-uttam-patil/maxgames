export type GameLifecycleState =
  | 'loading'
  | 'ready'
  | 'playing'
  | 'paused'
  | 'level-complete'
  | 'game-over'
  | 'error';

export type TouchControlMode =
  | 'dpad'
  | 'horizontal'
  | 'action-horizontal'
  | 'dual-action-horizontal';

export interface ArcadeHudConfig {
  secondaryLabel?: string;
  secondaryUnit?: string;
  levelPrefix?: string;
  energyLabel?: string;
  energyDisplay?: 'bar' | 'lives';
  maxLives?: number;
  leftLabel?: string;
  rightLabel?: string;
  actionLabel?: string;
  upLabel?: string;
  downLabel?: string;
}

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
  levelCompleteBonus?: number;
  errorMessage?: string;
}

export type GameMetricsSnapshot = Omit<
  GameSnapshot,
  'lifecycle' | 'bestScore' | 'isNewBest' | 'levelCompleteBonus' | 'errorMessage'
>;

export interface InputState {
  moveX: number;
  moveY: number;
  actionPressed: boolean;
  actionJustPressed?: boolean;
  pointerActive: boolean;
  pointerX: number | null;
  pointerY: number | null;
  pointerPressed?: boolean;
  pointerJustPressed?: boolean;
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

export interface LevelCompleteRequest {
  finalScore?: number;
  bonusPoints?: number;
}

export interface ArcadeGameContext {
  audio: AudioController;
  score: ScoreTracker;
  logicalWidth: number;
  logicalHeight: number;
  requestLevelComplete: (summary?: LevelCompleteRequest) => void;
  requestGameOver: (finalScore?: number) => void;
  notifyHudChanged: () => void;
}

export interface ArcadeGameInstance {
  init(context: ArcadeGameContext): void | Promise<void>;
  start(): void;
  pause(): void;
  resume(): void;
  advanceLevel?(): void;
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
  hud?: ArcadeHudConfig;
  controls: ArcadeGameControlHint;
  instructions: readonly string[];
}

export interface ArcadeGameDefinition extends ArcadeGameManifest {
  create(): ArcadeGameInstance;
}

export type ArcadeGameLoader = () => Promise<ArcadeGameDefinition>;
