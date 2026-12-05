export type ObstacleKind = 'barrier' | 'drone' | 'mine';

export interface PlayerCraft {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  tilt: number;
  invulnerableTimer: number;
}

export interface ObstacleEntity {
  id: number;
  kind: ObstacleKind;
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
  swayPhase: number;
  swayAmplitude: number;
  baseX: number;
  active: boolean;
}

export interface EnergyCellEntity {
  id: number;
  x: number;
  y: number;
  radius: number;
  pulsePhase: number;
  active: boolean;
}

export interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface StepEvents {
  collectedEnergy: boolean;
  collided: boolean;
  leveledUp: boolean;
  gameOver: boolean;
}

export interface NeonDriftState {
  player: PlayerCraft;
  obstacles: ObstacleEntity[];
  collectibles: EnergyCellEntity[];
  particles: SparkParticle[];
  nextEntityId: number;
  safeLane: number;
  spawnCooldown: number;
  waveCount: number;
  scrollOffset: number;
  scrollSpeed: number;
  distance: number;
  bonusScore: number;
  score: number;
  level: number;
  energy: number;
  combo: number;
  comboTimer: number;
  elapsedSeconds: number;
  shakeTimer: number;
  isGameOver: boolean;
}
