import { circlesIntersect, clamp } from '../../arcade/Collision';
import type { InputState } from '../../arcade/types';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  CENTER_X,
  CENTER_Y,
  COMBO_DURATION_SECONDS,
  COMBO_MAX,
  CORE_CRITICAL_THRESHOLD,
  CORE_MAX_HEALTH,
  CORE_RADIUS,
  ENEMY_STATS,
  FIRE_COOLDOWN_SECONDS,
  INITIAL_SPAWN_INTERVAL_SECONDS,
  INTERCEPTION_MARGIN_SECONDS,
  MAX_ENEMIES,
  MAX_ENEMY_SPEED_MULTIPLIER,
  MAX_PARTICLES,
  MAX_PROJECTILES,
  MAX_SHOCKWAVES,
  MIN_SPAWN_INTERVAL_SECONDS,
  ORBIT_ANGULAR_SPEED,
  ORBIT_RADIUS,
  PLAYER_INVULNERABLE_SECONDS,
  PLAYER_RADIUS,
  POINTER_CENTER_DEADZONE,
  PROJECTILE_RADIUS,
  PROJECTILE_SPEED,
  PULSE_CHARGE_PER_KILL,
  PULSE_COOLDOWN_SECONDS,
  PULSE_COST,
  PULSE_DAMAGE,
  PULSE_MAX_CHARGE,
  PULSE_RADIUS,
  PULSE_START_CHARGE,
  REACTION_TIME_SECONDS,
  SPAWN_INTERVAL_STEP_SECONDS,
  SPAWN_RADIUS,
  SPEED_SCALING_PER_WAVE,
  SPLIT_MIN_RADIUS,
  WAVE_BASE_QUOTA,
  WAVE_BREATHER_SECONDS,
  WAVE_CLEAR_BONUS_BASE,
  WAVE_CORE_REPAIR,
  WAVE_MAX_QUOTA,
  WAVE_QUOTA_STEP,
} from './constants';
import { OrbitRng } from './seededRandom';
import type {
  EnemyArchetype,
  EnemyEntity,
  OrbitDefenderState,
  OrbitStepEvents,
  ProjectileEntity,
  StarSpec,
} from './types';

const TWO_PI = Math.PI * 2;

export function normalizeAngle(angle: number): number {
  const wrapped = angle % TWO_PI;
  return wrapped < 0 ? wrapped + TWO_PI : wrapped;
}

export function shortestAngleDiff(from: number, to: number): number {
  let diff = normalizeAngle(to) - normalizeAngle(from);
  if (diff > Math.PI) {
    diff -= TWO_PI;
  } else if (diff < -Math.PI) {
    diff += TWO_PI;
  }
  return diff;
}

export function segmentCircleIntersect(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  radiusSum: number
): boolean {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const lenSq = dx * dx + dy * dy;
  let t = 0;
  if (lenSq > 0) {
    t = clamp(((cx - x0) * dx + (cy - y0) * dy) / lenSq, 0, 1);
  }
  const closestX = x0 + t * dx;
  const closestY = y0 + t * dy;
  const distX = cx - closestX;
  const distY = cy - closestY;
  return distX * distX + distY * distY <= radiusSum * radiusSum;
}

export function getWaveQuota(wave: number): number {
  return Math.min(WAVE_MAX_QUOTA, WAVE_BASE_QUOTA + Math.max(0, wave - 1) * WAVE_QUOTA_STEP);
}

export function getWaveSpawnInterval(wave: number): number {
  return Math.max(
    MIN_SPAWN_INTERVAL_SECONDS,
    INITIAL_SPAWN_INTERVAL_SECONDS - Math.max(0, wave - 1) * SPAWN_INTERVAL_STEP_SECONDS
  );
}

export function getWaveSpeedMultiplier(wave: number): number {
  return Math.min(
    MAX_ENEMY_SPEED_MULTIPLIER,
    1 + Math.max(0, wave - 1) * SPEED_SCALING_PER_WAVE
  );
}

export interface ThreatWindowDescriptor {
  angle: number;
  radialDist: number;
  speed: number;
  radius: number;
  hp: number;
}

export function computeThreatBreachTime(threat: Readonly<ThreatWindowDescriptor>): number {
  const distanceToCore = Math.max(0, threat.radialDist - (CORE_RADIUS + threat.radius));
  return distanceToCore / Math.max(1, threat.speed);
}

export function canInterceptThreatSet(
  shipAngle: number,
  threats: readonly ThreatWindowDescriptor[]
): boolean {
  if (threats.length === 0) {
    return true;
  }

  const ordered = [...threats].sort(
    (a, b) => computeThreatBreachTime(a) - computeThreatBreachTime(b)
  );

  let simAngle = shipAngle;
  let elapsed = REACTION_TIME_SECONDS;

  for (const threat of ordered) {
    const breachTime = computeThreatBreachTime(threat);
    const angleDelta = Math.abs(shortestAngleDiff(simAngle, threat.angle));
    const rotateTime = angleDelta / ORBIT_ANGULAR_SPEED;
    const burstTime = Math.max(0, threat.hp - 1) * FIRE_COOLDOWN_SECONDS;
    const lastShotTime = elapsed + rotateTime + burstTime;

    const radialAtShot = threat.radialDist - threat.speed * lastShotTime;
    if (radialAtShot <= CORE_RADIUS + threat.radius) {
      return false;
    }

    const projTravelDistance = Math.max(0, radialAtShot - (ORBIT_RADIUS + 12));
    const projTravelTime = projTravelDistance / (PROJECTILE_SPEED + threat.speed);
    const interceptTime = lastShotTime + projTravelTime;

    if (interceptTime > breachTime - INTERCEPTION_MARGIN_SECONDS) {
      return false;
    }

    simAngle = threat.angle;
    elapsed = lastShotTime + FIRE_COOLDOWN_SECONDS;
  }

  return true;
}

export function computeInterceptionWindowForEnemy(
  shipAngle: number,
  targetAngle: number,
  kind: EnemyArchetype,
  wave: number
): { breachTime: number; interceptTime: number; fair: boolean } {
  const stats = ENEMY_STATS[kind];
  const speed = stats.baseSpeed * getWaveSpeedMultiplier(wave);
  const descriptor: ThreatWindowDescriptor = {
    angle: targetAngle,
    radialDist: SPAWN_RADIUS,
    speed,
    radius: stats.radius,
    hp: stats.hp,
  };
  const breachTime = computeThreatBreachTime(descriptor);
  const rotateTime = Math.abs(shortestAngleDiff(shipAngle, targetAngle)) / ORBIT_ANGULAR_SPEED;
  const burstTime = (stats.hp - 1) * FIRE_COOLDOWN_SECONDS;
  const lastShotTime = REACTION_TIME_SECONDS + rotateTime + burstTime;
  const radialAtShot = Math.max(ORBIT_RADIUS + 12, SPAWN_RADIUS - speed * lastShotTime);
  const projTravel = (radialAtShot - (ORBIT_RADIUS + 12)) / (PROJECTILE_SPEED + speed);
  const interceptTime = lastShotTime + projTravel;
  return {
    breachTime,
    interceptTime,
    fair: canInterceptThreatSet(shipAngle, [descriptor]),
  };
}

function createStarfield(rng: OrbitRng): StarSpec[] {
  const stars: StarSpec[] = [];
  for (let i = 0; i < 42; i++) {
    stars.push({
      x: rng.nextRange(18, ARENA_WIDTH - 18),
      y: rng.nextRange(18, ARENA_HEIGHT - 18),
      size: rng.nextRange(1, 2.4),
      alpha: rng.nextRange(0.25, 0.72),
      twinklePhase: rng.nextRange(0, TWO_PI),
    });
  }
  return stars;
}

function createEmptyEvents(): OrbitStepEvents {
  return {
    fired: false,
    spawnedEnemy: false,
    damagedArmor: false,
    destroyedEnemy: false,
    triggeredPulse: false,
    coreDamaged: false,
    coreCritical: false,
    waveCompleted: false,
    gameOver: false,
  };
}

export function createInitialOrbitDefenderState(seed = 1): OrbitDefenderState {
  const rng = new OrbitRng(seed);
  const startAngle = -Math.PI / 2;
  return {
    craft: {
      orbitAngle: normalizeAngle(startAngle),
      angularVelocity: 0,
      x: CENTER_X + Math.cos(startAngle) * ORBIT_RADIUS,
      y: CENTER_Y + Math.sin(startAngle) * ORBIT_RADIUS,
      fireCooldown: 0,
      invulnerableTimer: 0,
    },
    projectiles: [],
    enemies: [],
    shockwaves: [],
    particles: [],
    stars: createStarfield(rng),
    nextEntityId: 1,
    score: 0,
    intercepts: 0,
    combo: 1,
    comboTimer: 0,
    wave: 1,
    waveSpawnedCount: 0,
    waveQuota: getWaveQuota(1),
    spawnTimer: 0.45,
    waveBreatherTimer: 0,
    coreHealth: CORE_MAX_HEALTH,
    coreFlashTimer: 0,
    pulseCharge: PULSE_START_CHARGE,
    pulseCooldown: 0,
    prevPulsePressed: false,
    elapsedSeconds: 0,
    shakeTimer: 0,
    isGameOver: false,
  };
}

function emitParticles(
  state: OrbitDefenderState,
  originX: number,
  originY: number,
  color: string,
  count: number,
  rng: OrbitRng
): void {
  for (let i = 0; i < count; i++) {
    if (state.particles.length >= MAX_PARTICLES) {
      state.particles.shift();
    }
    const angle = rng.nextRange(0, TWO_PI);
    const speed = rng.nextRange(45, 190);
    const life = rng.nextRange(0.2, 0.46);
    state.particles.push({
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life,
      maxLife: life,
      color,
      size: rng.nextRange(2, 4.4),
    });
  }
}

function pushShockwave(
  state: OrbitDefenderState,
  x: number,
  y: number,
  radius: number,
  maxRadius: number,
  life: number,
  color: string
): void {
  if (state.shockwaves.length >= MAX_SHOCKWAVES) {
    state.shockwaves.shift();
  }
  state.shockwaves.push({
    x,
    y,
    radius,
    maxRadius,
    life,
    maxLife: life,
    color,
  });
}

function pickEnemyArchetype(wave: number, waveIndex: number, rng: OrbitRng): EnemyArchetype {
  // Deterministic progressive introduction across waves 1..4+
  if (wave === 1) {
    return 'scout';
  }
  if (wave === 2) {
    return waveIndex % 3 === 2 || rng.next() < 0.34 ? 'interceptor' : 'scout';
  }
  if (wave === 3) {
    if (waveIndex % 4 === 3) {
      return 'armored';
    }
    const r = rng.next();
    return r < 0.45 ? 'scout' : r < 0.8 ? 'interceptor' : 'armored';
  }
  if (waveIndex % 5 === 4) {
    return 'splitter';
  }
  const r = rng.next();
  if (r < 0.36) {
    return 'scout';
  }
  if (r < 0.64) {
    return 'interceptor';
  }
  if (r < 0.84) {
    return 'armored';
  }
  return 'splitter';
}

function selectFairSpawnAngle(
  state: Readonly<OrbitDefenderState>,
  kind: EnemyArchetype,
  rng: OrbitRng
): number | null {
  const stats = ENEMY_STATS[kind];
  const speed = stats.baseSpeed * getWaveSpeedMultiplier(state.wave);
  const activeDescriptors: ThreatWindowDescriptor[] = [];

  for (const e of state.enemies) {
    if (!e.active) {
      continue;
    }
    activeDescriptors.push({
      angle: e.angle,
      radialDist: e.radialDist,
      speed: e.speed,
      radius: e.radius,
      hp: e.hp,
    });
  }

  const baseAngle = rng.nextRange(0, TWO_PI);
  for (let attempt = 0; attempt < 12; attempt++) {
    // Rotate candidate across full circle, testing nearer-to-ship repair angles later
    const offset =
      attempt < 6
        ? attempt * ((Math.PI * 2) / 6)
        : ((attempt - 6) * Math.PI) / 4;
    const candidateAngle =
      attempt < 6
        ? normalizeAngle(baseAngle + offset)
        : normalizeAngle(state.craft.orbitAngle + (attempt % 2 === 0 ? offset : -offset));

    const tooCloseToExistingSpawn = state.enemies.some(
      (e) =>
        e.active &&
        e.radialDist > SPAWN_RADIUS - 42 &&
        Math.abs(shortestAngleDiff(e.angle, candidateAngle)) < 0.35
    );
    if (tooCloseToExistingSpawn && attempt < 10) {
      continue;
    }

    const candidate: ThreatWindowDescriptor = {
      angle: candidateAngle,
      radialDist: SPAWN_RADIUS,
      speed,
      radius: stats.radius,
      hp: stats.hp,
    };

    if (canInterceptThreatSet(state.craft.orbitAngle, [...activeDescriptors, candidate])) {
      return candidateAngle;
    }
  }

  return null;
}

function spawnEnemyAtAngle(
  state: OrbitDefenderState,
  kind: EnemyArchetype,
  angle: number,
  radialDist = SPAWN_RADIUS
): EnemyEntity | null {
  if (state.enemies.filter((e) => e.active).length >= MAX_ENEMIES) {
    return null;
  }

  const stats = ENEMY_STATS[kind];
  const speed = stats.baseSpeed * getWaveSpeedMultiplier(state.wave);
  const x = CENTER_X + Math.cos(angle) * radialDist;
  const y = CENTER_Y + Math.sin(angle) * radialDist;

  const entity: EnemyEntity = {
    id: state.nextEntityId++,
    kind,
    x,
    y,
    angle: normalizeAngle(angle),
    radialDist,
    speed,
    radius: stats.radius,
    hp: stats.hp,
    maxHp: stats.hp,
    coreDamage: stats.coreDamage,
    points: stats.points,
    weavePhase: angle,
    weaveAmplitude: stats.weaveAmplitude,
    weaveFreq: stats.weaveFreq,
    hitFlashTimer: 0,
    active: true,
  };
  state.enemies.push(entity);
  return entity;
}

function destroyEnemy(
  state: OrbitDefenderState,
  enemy: EnemyEntity,
  cause: 'projectile' | 'pulse' | 'contact',
  events: OrbitStepEvents,
  rng: OrbitRng
): void {
  enemy.active = false;
  events.destroyedEnemy = true;
  state.intercepts += 1;
  state.combo = Math.min(COMBO_MAX, state.combo + 1);
  state.comboTimer = COMBO_DURATION_SECONDS;
  state.score += enemy.points * state.combo;
  state.pulseCharge = Math.min(PULSE_MAX_CHARGE, state.pulseCharge + PULSE_CHARGE_PER_KILL);

  const burstColor =
    enemy.kind === 'armored'
      ? '#a48aff'
      : enemy.kind === 'splitter' || enemy.kind === 'mini-spark'
        ? '#b7ed50'
        : '#ff806f';
  emitParticles(state, enemy.x, enemy.y, burstColor, 10, rng);

  // Splitter Core spawns 2 Mini-Sparks when destroyed by normal fire outside SPLIT_MIN_RADIUS
  if (
    enemy.kind === 'splitter' &&
    cause === 'projectile' &&
    enemy.radialDist > SPLIT_MIN_RADIUS
  ) {
    spawnEnemyAtAngle(state, 'mini-spark', enemy.angle - 0.28, enemy.radialDist);
    spawnEnemyAtAngle(state, 'mini-spark', enemy.angle + 0.28, enemy.radialDist);
  }
}

export function stepOrbitDefenderState(
  state: OrbitDefenderState,
  dtSeconds: number,
  input: Readonly<InputState>,
  rng: OrbitRng = new OrbitRng(1)
): OrbitStepEvents {
  const events = createEmptyEvents();
  if (state.isGameOver) {
    return events;
  }

  const dt = clamp(dtSeconds, 0, 0.05);
  state.elapsedSeconds += dt;

  // Timers
  if (state.craft.fireCooldown > 0) {
    state.craft.fireCooldown = Math.max(0, state.craft.fireCooldown - dt);
  }
  if (state.craft.invulnerableTimer > 0) {
    state.craft.invulnerableTimer = Math.max(0, state.craft.invulnerableTimer - dt);
  }
  if (state.pulseCooldown > 0) {
    state.pulseCooldown = Math.max(0, state.pulseCooldown - dt);
  }
  if (state.coreFlashTimer > 0) {
    state.coreFlashTimer = Math.max(0, state.coreFlashTimer - dt);
  }
  if (state.shakeTimer > 0) {
    state.shakeTimer = Math.max(0, state.shakeTimer - dt);
  }
  if (state.combo > 1) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) {
      state.combo = 1;
      state.comboTimer = 0;
    }
  }

  // 1. Orbital Movement (Keyboard always overrides explicit pointer press/drag)
  let angularStep = 0;
  if (Math.abs(input.moveX) >= 0.5) {
    angularStep = Math.sign(input.moveX) * ORBIT_ANGULAR_SPEED * dt;
  } else if (
    input.pointerActive &&
    input.pointerPressed &&
    input.pointerX !== null &&
    input.pointerY !== null
  ) {
    const px = input.pointerX * (ARENA_WIDTH / 2);
    const py = input.pointerY * (ARENA_HEIGHT / 2);
    if (Math.hypot(px, py) >= POINTER_CENTER_DEADZONE) {
      const targetAngle = Math.atan2(py, px);
      const diff = shortestAngleDiff(state.craft.orbitAngle, targetAngle);
      const maxStep = ORBIT_ANGULAR_SPEED * dt;
      angularStep = clamp(diff, -maxStep, maxStep);
    }
  }

  state.craft.angularVelocity = dt > 0 ? angularStep / dt : 0;
  state.craft.orbitAngle = normalizeAngle(state.craft.orbitAngle + angularStep);
  state.craft.x = CENTER_X + Math.cos(state.craft.orbitAngle) * ORBIT_RADIUS;
  state.craft.y = CENTER_Y + Math.sin(state.craft.orbitAngle) * ORBIT_RADIUS;

  // 2. Firing Outward Radial Projectiles
  const wantsFire =
    input.actionPressed ||
    Boolean(input.actionJustPressed) ||
    input.moveY <= -0.5 ||
    Boolean(input.pointerPressed);

  if (
    wantsFire &&
    state.craft.fireCooldown <= 0 &&
    state.projectiles.length < MAX_PROJECTILES
  ) {
    const cos = Math.cos(state.craft.orbitAngle);
    const sin = Math.sin(state.craft.orbitAngle);
    const muzzleX = CENTER_X + cos * (ORBIT_RADIUS + 14);
    const muzzleY = CENTER_Y + sin * (ORBIT_RADIUS + 14);

    const bolt: ProjectileEntity = {
      id: state.nextEntityId++,
      x: muzzleX,
      y: muzzleY,
      prevX: state.craft.x,
      prevY: state.craft.y,
      vx: cos * PROJECTILE_SPEED,
      vy: sin * PROJECTILE_SPEED,
      radius: PROJECTILE_RADIUS,
      active: true,
    };
    state.projectiles.push(bolt);
    state.craft.fireCooldown = FIRE_COOLDOWN_SECONDS;
    events.fired = true;
  }

  // 3. Energy Pulse Ability (Rising-edge gated; suppresses Splitter spawns)
  const pulsePressedNow = input.moveY >= 0.5;
  const pulseEdge = pulsePressedNow && !state.prevPulsePressed;
  state.prevPulsePressed = pulsePressedNow;

  if (pulseEdge && state.pulseCharge >= PULSE_COST && state.pulseCooldown <= 0) {
    state.pulseCharge = 0;
    state.pulseCooldown = PULSE_COOLDOWN_SECONDS;
    events.triggeredPulse = true;
    state.shakeTimer = Math.max(state.shakeTimer, 0.22);
    pushShockwave(state, CENTER_X, CENTER_Y, CORE_RADIUS, PULSE_RADIUS, 0.42, '#b7ed50');

    for (const enemy of state.enemies) {
      if (!enemy.active) {
        continue;
      }
      if (enemy.radialDist <= PULSE_RADIUS + enemy.radius) {
        enemy.hp -= PULSE_DAMAGE;
        enemy.hitFlashTimer = 0.16;
        if (enemy.hp <= 0) {
          destroyEnemy(state, enemy, 'pulse', events, rng);
        } else {
          events.damagedArmor = true;
        }
      }
    }
  }

  // 4. Advance Projectiles & Swept-Segment Collision
  for (const bolt of state.projectiles) {
    if (!bolt.active) {
      continue;
    }
    bolt.prevX = bolt.x;
    bolt.prevY = bolt.y;
    bolt.x += bolt.vx * dt;
    bolt.y += bolt.vy * dt;

    if (
      bolt.x < -24 ||
      bolt.x > ARENA_WIDTH + 24 ||
      bolt.y < -24 ||
      bolt.y > ARENA_HEIGHT + 24
    ) {
      bolt.active = false;
      continue;
    }

    for (const enemy of state.enemies) {
      if (!enemy.active) {
        continue;
      }
      if (
        segmentCircleIntersect(
          bolt.prevX,
          bolt.prevY,
          bolt.x,
          bolt.y,
          enemy.x,
          enemy.y,
          bolt.radius + enemy.radius
        )
      ) {
        bolt.active = false;
        enemy.hp -= 1;
        enemy.hitFlashTimer = 0.14;
        if (enemy.hp <= 0) {
          destroyEnemy(state, enemy, 'projectile', events, rng);
        } else {
          events.damagedArmor = true;
          emitParticles(state, bolt.x, bolt.y, '#a48aff', 5, rng);
        }
        break;
      }
    }
  }

  // 5. Advance Enemies + Craft Contact + Core Contact
  const prevCritical = state.coreHealth <= CORE_CRITICAL_THRESHOLD;
  for (const enemy of state.enemies) {
    if (!enemy.active) {
      continue;
    }
    if (enemy.hitFlashTimer > 0) {
      enemy.hitFlashTimer = Math.max(0, enemy.hitFlashTimer - dt);
    }

    enemy.radialDist -= enemy.speed * dt;
    if (enemy.weaveAmplitude > 0) {
      enemy.weavePhase += enemy.weaveFreq * dt;
      enemy.angle = normalizeAngle(
        enemy.angle + Math.sin(enemy.weavePhase) * enemy.weaveAmplitude * dt
      );
    }
    enemy.x = CENTER_X + Math.cos(enemy.angle) * enemy.radialDist;
    enemy.y = CENTER_Y + Math.sin(enemy.angle) * enemy.radialDist;

    // Player craft vs enemy contact interception
    if (
      state.craft.invulnerableTimer <= 0 &&
      circlesIntersect(
        { x: state.craft.x, y: state.craft.y, radius: PLAYER_RADIUS },
        { x: enemy.x, y: enemy.y, radius: enemy.radius }
      )
    ) {
      state.craft.invulnerableTimer = PLAYER_INVULNERABLE_SECONDS;
      if (enemy.kind === 'armored' || enemy.hp > 1) {
        enemy.hp -= 1;
        enemy.hitFlashTimer = 0.18;
        enemy.radialDist = Math.min(SPAWN_RADIUS, enemy.radialDist + 24);
        enemy.x = CENTER_X + Math.cos(enemy.angle) * enemy.radialDist;
        enemy.y = CENTER_Y + Math.sin(enemy.angle) * enemy.radialDist;
        if (enemy.hp <= 0) {
          destroyEnemy(state, enemy, 'contact', events, rng);
        } else {
          events.damagedArmor = true;
          emitParticles(state, state.craft.x, state.craft.y, '#a48aff', 6, rng);
        }
      } else {
        destroyEnemy(state, enemy, 'contact', events, rng);
      }
      if (!enemy.active) {
        continue;
      }
    }

    // Core breach collision
    if (enemy.radialDist <= CORE_RADIUS + enemy.radius) {
      enemy.active = false;
      events.coreDamaged = true;
      state.combo = 1;
      state.comboTimer = 0;
      state.coreHealth = Math.max(0, state.coreHealth - enemy.coreDamage);
      state.coreFlashTimer = 0.34;
      state.shakeTimer = 0.3;
      emitParticles(state, enemy.x, enemy.y, '#ff806f', 14, rng);
      pushShockwave(state, CENTER_X, CENTER_Y, CORE_RADIUS, CORE_RADIUS + 46, 0.28, '#ff806f');

      if (state.coreHealth <= 0) {
        state.isGameOver = true;
        events.gameOver = true;
        break;
      }
    }
  }

  if (!prevCritical && state.coreHealth > 0 && state.coreHealth <= CORE_CRITICAL_THRESHOLD) {
    events.coreCritical = true;
  }

  // 6. Wave Spawning & Breather Progression
  if (!state.isGameOver) {
    if (state.waveBreatherTimer > 0) {
      state.waveBreatherTimer = Math.max(0, state.waveBreatherTimer - dt);
    } else if (state.waveSpawnedCount < state.waveQuota) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        const nextKind = pickEnemyArchetype(state.wave, state.waveSpawnedCount, rng);
        const angle = selectFairSpawnAngle(state, nextKind, rng);
        if (angle !== null && spawnEnemyAtAngle(state, nextKind, angle) !== null) {
          state.waveSpawnedCount += 1;
          events.spawnedEnemy = true;
          state.spawnTimer = getWaveSpawnInterval(state.wave);
        } else {
          // Delay spawn slightly to preserve combat-window fairness
          state.spawnTimer = 0.34;
        }
      }
    } else {
      const remainingActive = state.enemies.some((e) => e.active);
      if (!remainingActive) {
        events.waveCompleted = true;
        state.score += state.wave * WAVE_CLEAR_BONUS_BASE;
        state.coreHealth = Math.min(CORE_MAX_HEALTH, state.coreHealth + WAVE_CORE_REPAIR);
        state.wave += 1;
        state.waveSpawnedCount = 0;
        state.waveQuota = getWaveQuota(state.wave);
        state.waveBreatherTimer = WAVE_BREATHER_SECONDS;
        state.spawnTimer = 0.45;
      }
    }
  }

  // 7. Visual VFX updates & array compaction
  for (let i = state.shockwaves.length - 1; i >= 0; i--) {
    const sw = state.shockwaves[i]!;
    sw.life -= dt;
    const progress = 1 - clamp(sw.life / sw.maxLife, 0, 1);
    sw.radius = CORE_RADIUS + (sw.maxRadius - CORE_RADIUS) * progress;
    if (sw.life <= 0) {
      state.shockwaves.splice(i, 1);
    }
  }

  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i]!;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) {
      state.particles.splice(i, 1);
    }
  }

  for (const star of state.stars) {
    star.twinklePhase += dt * 1.6;
  }

  if (state.projectiles.length > MAX_PROJECTILES) {
    state.projectiles = state.projectiles.filter((p) => p.active);
  } else {
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      if (!state.projectiles[i]!.active) {
        state.projectiles.splice(i, 1);
      }
    }
  }

  if (state.enemies.length > MAX_ENEMIES) {
    state.enemies = state.enemies.filter((e) => e.active);
  } else {
    for (let i = state.enemies.length - 1; i >= 0; i--) {
      if (!state.enemies[i]!.active) {
        state.enemies.splice(i, 1);
      }
    }
  }

  return events;
}
