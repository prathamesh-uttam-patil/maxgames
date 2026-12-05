import {
  circleRectIntersect,
  clamp,
  lerp,
  rectsIntersect,
  type Rect,
} from '../../arcade/Collision';
import type { InputState } from '../../arcade/types';
import {
  ARENA_HEIGHT,
  BASE_SCROLL_SPEED,
  CELL_BASE_POINTS,
  COLLISION_INVULNERABLE_SECONDS,
  COMBO_DURATION_SECONDS,
  COMBO_MAX,
  ENERGY_DAMAGE_PER_HIT,
  ENERGY_MAX,
  ENERGY_RESTORE_PER_CELL,
  LANE_COUNT,
  LANE_WIDTH,
  MAX_PARTICLES,
  MAX_SCROLL_SPEED,
  PLAYER_ACCEL,
  PLAYER_DRAG,
  PLAYER_HEIGHT,
  PLAYER_MAX_SPEED_X,
  PLAYER_MAX_SPEED_Y,
  PLAYER_MAX_Y,
  PLAYER_MIN_Y,
  PLAYER_START_X,
  PLAYER_START_Y,
  PLAYER_WIDTH,
  SPEED_GROWTH_PER_SECOND,
  TRACK_LEFT,
  TRACK_RIGHT,
} from './constants';
import { SeededRng } from './seededRandom';
import type {
  EnergyCellEntity,
  NeonDriftState,
  ObstacleEntity,
  ObstacleKind,
  StepEvents,
} from './types';

function createEmptyEvents(): StepEvents {
  return {
    collectedEnergy: false,
    collided: false,
    leveledUp: false,
    gameOver: false,
  };
}

export function createInitialNeonDriftState(): NeonDriftState {
  return {
    player: {
      x: PLAYER_START_X,
      y: PLAYER_START_Y,
      vx: 0,
      vy: 0,
      width: PLAYER_WIDTH,
      height: PLAYER_HEIGHT,
      tilt: 0,
      invulnerableTimer: 0,
    },
    obstacles: [],
    collectibles: [],
    particles: [],
    nextEntityId: 1,
    safeLane: Math.floor(LANE_COUNT / 2),
    spawnCooldown: 0.45,
    waveCount: 0,
    scrollOffset: 0,
    scrollSpeed: BASE_SCROLL_SPEED,
    distance: 0,
    bonusScore: 0,
    score: 0,
    level: 1,
    energy: ENERGY_MAX,
    combo: 1,
    comboTimer: 0,
    elapsedSeconds: 0,
    shakeTimer: 0,
    isGameOver: false,
  };
}

export function getPlayerHitbox(state: Readonly<NeonDriftState>): Rect {
  const hitboxWidth = state.player.width * 0.68;
  const hitboxHeight = state.player.height * 0.66;
  return {
    x: state.player.x - hitboxWidth / 2,
    y: state.player.y - hitboxHeight / 2 + 2,
    width: hitboxWidth,
    height: hitboxHeight,
  };
}

function laneCenterX(lane: number): number {
  return TRACK_LEFT + lane * LANE_WIDTH + LANE_WIDTH / 2;
}

function emitSparks(
  state: NeonDriftState,
  originX: number,
  originY: number,
  color: string,
  count: number,
  rng: SeededRng
): void {
  for (let i = 0; i < count; i++) {
    if (state.particles.length >= MAX_PARTICLES) {
      state.particles.shift();
    }
    const angle = rng.nextRange(0, Math.PI * 2);
    const speed = rng.nextRange(55, 195);
    const life = rng.nextRange(0.22, 0.44);
    state.particles.push({
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed + 40,
      life,
      maxLife: life,
      color,
      size: rng.nextRange(2.5, 5),
    });
  }
}

function spawnWave(state: NeonDriftState, rng: SeededRng): void {
  state.waveCount += 1;

  // Keep consecutive safe lanes within 2 steps so the craft can always traverse cleanly.
  const minSafe = Math.max(0, state.safeLane - 2);
  const maxSafe = Math.min(LANE_COUNT - 1, state.safeLane + 2);
  const nextSafeLane = rng.nextInt(minSafe, maxSafe);
  state.safeLane = nextSafeLane;

  const maxHazards = Math.min(LANE_COUNT - 1, 1 + Math.floor((state.level + 1) / 2));
  const minHazards = state.level >= 2 ? 2 : 1;
  const hazardCount = rng.nextInt(minHazards, Math.max(minHazards, maxHazards));

  const candidateLanes: number[] = [];
  for (let lane = 0; lane < LANE_COUNT; lane++) {
    if (lane !== nextSafeLane) {
      candidateLanes.push(lane);
    }
  }

  // Deterministic Fisher-Yates shuffle over non-safe lanes.
  for (let i = candidateLanes.length - 1; i > 0; i--) {
    const j = rng.nextInt(0, i);
    const temp = candidateLanes[i]!;
    candidateLanes[i] = candidateLanes[j]!;
    candidateLanes[j] = temp;
  }

  for (let i = 0; i < hazardCount && i < candidateLanes.length; i++) {
    const lane = candidateLanes[i]!;
    const centerX = laneCenterX(lane);
    const kindRoll = rng.next();
    let kind: ObstacleKind = 'barrier';
    if (state.level >= 2 && kindRoll > 0.66) {
      kind = 'mine';
    } else if (kindRoll > 0.36) {
      kind = 'drone';
    }

    const width = kind === 'barrier' ? 84 : kind === 'drone' ? 42 : 34;
    const height = kind === 'barrier' ? 28 : kind === 'drone' ? 42 : 34;
    const vx = kind === 'drone' ? (lane < nextSafeLane ? 22 : -22) : 0;

    const entity: ObstacleEntity = {
      id: state.nextEntityId++,
      kind,
      x: centerX - width / 2,
      y: -height - i * 12,
      width,
      height,
      vx,
      swayPhase: rng.nextRange(0, Math.PI * 2),
      swayAmplitude: kind === 'mine' ? 24 : 0,
      baseX: centerX - width / 2,
      active: true,
    };

    state.obstacles.push(entity);
  }

  if (state.waveCount % 2 === 1 || rng.next() > 0.45) {
    const cell: EnergyCellEntity = {
      id: state.nextEntityId++,
      x: laneCenterX(nextSafeLane),
      y: -36,
      radius: 14,
      pulsePhase: rng.nextRange(0, Math.PI * 2),
      active: true,
    };
    state.collectibles.push(cell);
  }
}

export function stepNeonDriftState(
  state: NeonDriftState,
  dtSeconds: number,
  input: Readonly<InputState>,
  rng: SeededRng
): StepEvents {
  const events = createEmptyEvents();
  if (state.isGameOver || dtSeconds <= 0) {
    return events;
  }

  const dt = Math.min(dtSeconds, 0.05);
  state.elapsedSeconds += dt;

  // Player velocity + steering smoothing
  if (input.moveX !== 0) {
    state.player.vx += input.moveX * PLAYER_ACCEL * dt;
  } else {
    state.player.vx -= state.player.vx * Math.min(1, PLAYER_DRAG * dt);
  }

  if (input.moveY !== 0) {
    state.player.vy += input.moveY * PLAYER_ACCEL * dt;
  } else {
    state.player.vy -= state.player.vy * Math.min(1, PLAYER_DRAG * dt);
  }

  state.player.vx = clamp(state.player.vx, -PLAYER_MAX_SPEED_X, PLAYER_MAX_SPEED_X);
  state.player.vy = clamp(state.player.vy, -PLAYER_MAX_SPEED_Y, PLAYER_MAX_SPEED_Y);

  const halfW = state.player.width / 2;
  const minX = TRACK_LEFT + halfW + 8;
  const maxX = TRACK_RIGHT - halfW - 8;

  state.player.x = clamp(state.player.x + state.player.vx * dt, minX, maxX);
  state.player.y = clamp(
    state.player.y + state.player.vy * dt,
    PLAYER_MIN_Y,
    PLAYER_MAX_Y
  );

  if (state.player.x <= minX || state.player.x >= maxX) {
    state.player.vx = 0;
  }
  if (state.player.y <= PLAYER_MIN_Y || state.player.y >= PLAYER_MAX_Y) {
    state.player.vy = 0;
  }

  const targetTilt = (state.player.vx / PLAYER_MAX_SPEED_X) * 0.28;
  state.player.tilt = lerp(state.player.tilt, targetTilt, Math.min(1, dt * 14));

  if (state.player.invulnerableTimer > 0) {
    state.player.invulnerableTimer = Math.max(0, state.player.invulnerableTimer - dt);
  }
  if (state.shakeTimer > 0) {
    state.shakeTimer = Math.max(0, state.shakeTimer - dt);
  }

  // Combo decay timer
  if (state.combo > 1) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) {
      state.combo = 1;
      state.comboTimer = 0;
    }
  }

  // Difficulty + forward speed progression
  state.scrollSpeed = Math.min(
    MAX_SCROLL_SPEED,
    BASE_SCROLL_SPEED + state.elapsedSeconds * SPEED_GROWTH_PER_SECOND
  );
  state.scrollOffset = (state.scrollOffset + state.scrollSpeed * dt) % 120;
  state.distance += state.scrollSpeed * dt * 0.12;

  const nextLevel = 1 + Math.floor(state.distance / 220);
  if (nextLevel > state.level) {
    state.level = nextLevel;
    events.leveledUp = true;
  }

  // Wave spawning calibrated cleanly to current scroll speed (guaranteed vertical gap)
  state.spawnCooldown -= dt;
  if (state.spawnCooldown <= 0) {
    spawnWave(state, rng);
    const waveGapPx = Math.max(185, 290 - state.level * 12);
    state.spawnCooldown = waveGapPx / state.scrollSpeed;
  }

  const playerBox = getPlayerHitbox(state);

  // Move collectibles & resolve pickups
  for (const cell of state.collectibles) {
    if (!cell.active) {
      continue;
    }
    cell.y += state.scrollSpeed * 0.92 * dt;
    cell.pulsePhase += dt * 6;

    const pickupCircle = {
      x: cell.x,
      y: cell.y,
      radius: cell.radius + 6,
    };

    if (circleRectIntersect(pickupCircle, playerBox)) {
      cell.active = false;
      state.combo = Math.min(COMBO_MAX, state.combo + 1);
      state.comboTimer = COMBO_DURATION_SECONDS;
      state.bonusScore += CELL_BASE_POINTS * state.combo;
      state.energy = Math.min(ENERGY_MAX, state.energy + ENERGY_RESTORE_PER_CELL);
      events.collectedEnergy = true;
      emitSparks(state, cell.x, cell.y, '#b7ed50', 8, rng);
      continue;
    }

    if (cell.y - cell.radius > ARENA_HEIGHT + 40) {
      cell.active = false;
    }
  }

  // Move obstacles & resolve fair collisions
  for (const obstacle of state.obstacles) {
    if (!obstacle.active) {
      continue;
    }

    obstacle.y += state.scrollSpeed * dt;
    if (obstacle.kind === 'mine') {
      obstacle.swayPhase += dt * 3.4;
      obstacle.x = clamp(
        obstacle.baseX + Math.sin(obstacle.swayPhase) * obstacle.swayAmplitude,
        TRACK_LEFT + 6,
        TRACK_RIGHT - obstacle.width - 6
      );
    } else if (obstacle.vx !== 0) {
      obstacle.x = clamp(
        obstacle.x + obstacle.vx * dt,
        TRACK_LEFT + 8,
        TRACK_RIGHT - obstacle.width - 8
      );
    }

    if (
      state.player.invulnerableTimer <= 0 &&
      rectsIntersect(playerBox, obstacle)
    ) {
      obstacle.active = false;
      state.energy = Math.max(0, state.energy - ENERGY_DAMAGE_PER_HIT);
      state.combo = 1;
      state.comboTimer = 0;
      state.player.invulnerableTimer = COLLISION_INVULNERABLE_SECONDS;
      state.shakeTimer = 0.24;
      events.collided = true;
      emitSparks(state, state.player.x, state.player.y, '#ff806f', 12, rng);

      if (state.energy <= 0) {
        state.isGameOver = true;
        events.gameOver = true;
      }
      continue;
    }

    if (obstacle.y > ARENA_HEIGHT + 50) {
      obstacle.active = false;
    }
  }

  // Update spark particles cleanly in place
  let writeIdx = 0;
  for (let i = 0; i < state.particles.length; i++) {
    const p = state.particles[i]!;
    p.life -= dt;
    if (p.life > 0) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      state.particles[writeIdx++] = p;
    }
  }
  state.particles.length = writeIdx;

  // Compact expired obstacles and collectibles cleanly
  state.obstacles = state.obstacles.filter((item) => item.active);
  state.collectibles = state.collectibles.filter((item) => item.active);

  state.score = Math.floor(state.distance * 2) + state.bonusScore;
  return events;
}
