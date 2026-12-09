export type LaneIndex = 0 | 1 | 2;

export type ObstacleKind = 'ground-barrier' | 'overhead-beam' | 'full-pylon';

export type LaneHazard = ObstacleKind | 'open';

export type RunnerPosture = 'stand' | 'jump' | 'slide';

export interface ReachableState {
  lane: LaneIndex;
  posture: RunnerPosture;
}

export interface RunnerState {
  targetLane: LaneIndex;
  lanePos: number;
  yHeight: number;
  vy: number;
  isGrounded: boolean;
  jumpBufferTimer: number;
  slideTimer: number;
  invulnerableTimer: number;
  stridePhase: number;
}

export interface VoltObstacle {
  id: number;
  waveId: number;
  lane: LaneIndex;
  kind: ObstacleKind;
  z: number;
  prevZ: number;
  bottomY: number;
  topY: number;
  active: boolean;
}

export interface EnergyNode {
  id: number;
  lane: LaneIndex;
  z: number;
  prevZ: number;
  yHeight: number;
  pulsePhase: number;
  active: boolean;
}

export interface VoltParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface VoltStepEvents {
  switchedLane: boolean;
  jumped: boolean;
  slid: boolean;
  collectedEnergy: boolean;
  collided: boolean;
  tierUp: boolean;
  gameOver: boolean;
}

export interface VoltRunnerState {
  runner: RunnerState;
  obstacles: VoltObstacle[];
  collectibles: EnergyNode[];
  particles: VoltParticle[];
  nextEntityId: number;
  nextWaveId: number;
  lastWavePattern: [LaneHazard, LaneHazard, LaneHazard];
  lastWaveZ: number;
  lastReachableStates: ReachableState[];
  spawnCooldownSeconds: number;
  worldSpeed: number;
  scrollOffset: number;
  distance: number;
  bonusScore: number;
  score: number;
  level: number;
  energy: number;
  combo: number;
  comboTimer: number;
  elapsedSeconds: number;
  shakeTimer: number;
  prevMoveX: number;
  laneHoldTimer: number;
  prevJumpPressed: boolean;
  prevSlidePressed: boolean;
  swipeActive: boolean;
  swipeStartX: number;
  swipeStartY: number;
  swipeConsumed: boolean;
  isGameOver: boolean;
}
