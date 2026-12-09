export type EnemyArchetype =
  | 'scout'
  | 'interceptor'
  | 'armored'
  | 'splitter'
  | 'mini-spark';

export interface StarSpec {
  x: number;
  y: number;
  size: number;
  alpha: number;
  twinklePhase: number;
}

export interface DefenderCraftState {
  orbitAngle: number;
  angularVelocity: number;
  x: number;
  y: number;
  fireCooldown: number;
  invulnerableTimer: number;
}

export interface ProjectileEntity {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  radius: number;
  active: boolean;
}

export interface EnemyEntity {
  id: number;
  kind: EnemyArchetype;
  x: number;
  y: number;
  angle: number;
  radialDist: number;
  speed: number;
  radius: number;
  hp: number;
  maxHp: number;
  coreDamage: number;
  points: number;
  weavePhase: number;
  weaveAmplitude: number;
  weaveFreq: number;
  hitFlashTimer: number;
  active: boolean;
}

export interface ShockwaveEntity {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface OrbitParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface OrbitStepEvents {
  fired: boolean;
  spawnedEnemy: boolean;
  damagedArmor: boolean;
  destroyedEnemy: boolean;
  triggeredPulse: boolean;
  coreDamaged: boolean;
  coreCritical: boolean;
  waveCompleted: boolean;
  gameOver: boolean;
}

export interface OrbitDefenderState {
  craft: DefenderCraftState;
  projectiles: ProjectileEntity[];
  enemies: EnemyEntity[];
  shockwaves: ShockwaveEntity[];
  particles: OrbitParticle[];
  stars: StarSpec[];
  nextEntityId: number;
  score: number;
  intercepts: number;
  combo: number;
  comboTimer: number;
  wave: number;
  waveSpawnedCount: number;
  waveQuota: number;
  spawnTimer: number;
  waveBreatherTimer: number;
  coreHealth: number;
  coreFlashTimer: number;
  pulseCharge: number;
  pulseCooldown: number;
  prevPulsePressed: boolean;
  elapsedSeconds: number;
  shakeTimer: number;
  isGameOver: boolean;
}
