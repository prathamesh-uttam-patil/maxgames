export type BrickKind = 'standard' | 'reinforced' | 'armored' | 'prism-core';

export type PowerUpKind =
  | 'wide-paddle'
  | 'multi-ball'
  | 'slow-motion'
  | 'prism-burst';

export type PaddleControlSource = 'keyboard' | 'pointer';

export interface PaddleState {
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
}

export interface BallTrailPoint {
  x: number;
  y: number;
}

export interface BallEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  stuckToPaddle: boolean;
  stuckOffsetX: number;
  trail: BallTrailPoint[];
}

export interface BrickEntity {
  id: number;
  row: number;
  col: number;
  x: number;
  y: number;
  width: number;
  height: number;
  kind: BrickKind;
  hp: number;
  maxHp: number;
  active: boolean;
}

export interface PowerUpCapsule {
  id: number;
  kind: PowerUpKind;
  x: number;
  y: number;
  width: number;
  height: number;
  vy: number;
  pulsePhase: number;
  active: boolean;
}

export interface PrismParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface PrismShockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface ActivePowerUps {
  widePaddleTimer: number;
  slowMotionTimer: number;
  prismBurstTimer: number;
}

export interface PrismStepEvents {
  launchedBall: boolean;
  hitPaddle: boolean;
  hitWall: boolean;
  hitBrick: boolean;
  hitBrickHpRemaining: number;
  destroyedBrick: boolean;
  collectedPowerUp: PowerUpKind | null;
  prismBurstTriggered: boolean;
  lostLife: boolean;
  levelCompleted: boolean;
  levelBonus: number;
  gameOver: boolean;
}

export interface PrismBreakerState {
  paddle: PaddleState;
  balls: BallEntity[];
  bricks: BrickEntity[];
  capsules: PowerUpCapsule[];
  particles: PrismParticle[];
  shockwaves: PrismShockwave[];
  powerUps: ActivePowerUps;
  level: number;
  levelName: string;
  lives: number;
  totalLevelBricks: number;
  bricksDestroyedInLevel: number;
  score: number;
  combo: number;
  ballSpeedBase: number;
  rallySpeedBonus: number;
  elapsedSeconds: number;
  shakeTimer: number;
  nextEntityId: number;
  prevActionPressed: boolean;
  prevPointerPressed: boolean;
  paddleControl: PaddleControlSource;
  lastPointerX: number | null;
  levelCompleted: boolean;
  isGameOver: boolean;
}
