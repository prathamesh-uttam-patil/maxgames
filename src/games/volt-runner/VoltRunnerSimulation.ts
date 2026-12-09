import { clamp } from '../../arcade/Collision';
import type { InputState } from '../../arcade/types';
import {
  ARENA_WIDTH,
  BASE_WAVE_HEADWAY_SECONDS,
  BASE_WORLD_SPEED,
  CELL_BASE_POINTS,
  COLLISION_DAMAGE,
  COMBO_DURATION_SECONDS,
  COMBO_MAX,
  DESPAWN_Z,
  DISTANCE_SCORE_MULTIPLIER,
  ENERGY_MAX,
  ENERGY_RESTORE_PER_CELL,
  FAST_FALL_GRAVITY_MULTIPLIER,
  FULL_PYLON_BOTTOM,
  FULL_PYLON_TOP,
  GRAVITY,
  GROUND_BARRIER_BOTTOM,
  GROUND_BARRIER_TOP,
  GROUND_Y,
  HORIZON_Y,
  INITIAL_SPAWN_DELAY,
  INVULNERABLE_SECONDS,
  JUMP_BUFFER_SECONDS,
  JUMP_VELOCITY,
  LANE_COLLISION_HALF_WIDTH,
  LANE_COUNT,
  LANE_HOLD_REPEAT_SECONDS,
  LANE_SPREAD_GROUND,
  LANE_SPREAD_HORIZON,
  LANE_SWITCH_COST_SECONDS,
  LANE_SWITCH_LERP_RATE,
  MAX_PARTICLES,
  MAX_WORLD_SPEED,
  METERS_PER_DEPTH_UNIT,
  MIN_REACTION_MARGIN_SECONDS,
  MIN_WAVE_HEADWAY_SECONDS,
  OBSTACLE_HALF_DEPTH,
  OVERHEAD_BEAM_BOTTOM,
  OVERHEAD_BEAM_TOP,
  PLAYER_Z,
  PLAYER_Z_HALF_DEPTH,
  RUNNER_SLIDE_HEIGHT,
  RUNNER_STAND_HEIGHT,
  SLIDE_DURATION_SECONDS,
  SLIDE_TO_SLIDE_COST_SECONDS,
  SPAWN_Z,
  SPEED_GROWTH_PER_SECOND,
  STAND_TO_JUMP_COST_SECONDS,
  STAND_TO_SLIDE_COST_SECONDS,
  STARTING_LANE,
  SWIPE_THRESHOLD_NORM,
  TIER_DISTANCE_STEP,
} from './constants';
import { VoltRng } from './seededRandom';
import type {
  LaneHazard,
  LaneIndex,
  ObstacleKind,
  ReachableState,
  RunnerPosture,
  VoltObstacle,
  VoltRunnerState,
  VoltStepEvents,
} from './types';

export interface InternalReachableState extends ReachableState {
  airRemaining: number;
}

export interface TrackProjection {
  x: number;
  y: number;
  groundY: number;
  scale: number;
}

export function projectTrackPoint(
  lanePos: number,
  yHeight: number,
  z: number
): TrackProjection {
  const nearFactor = clamp(1 - z, 0, 1.25);
  const curve = Math.pow(nearFactor, 1.35);
  const groundY = HORIZON_Y + (GROUND_Y - HORIZON_Y) * curve;
  const laneSpread =
    LANE_SPREAD_HORIZON + (LANE_SPREAD_GROUND - LANE_SPREAD_HORIZON) * curve;
  const centerX = ARENA_WIDTH / 2 + (lanePos - 1) * laneSpread;
  const scale = 0.24 + 0.91 * curve;
  return {
    x: centerX,
    y: groundY - yHeight * scale,
    groundY,
    scale,
  };
}

function createEmptyEvents(): VoltStepEvents {
  return {
    switchedLane: false,
    jumped: false,
    slid: false,
    collectedEnergy: false,
    collided: false,
    tierUp: false,
    gameOver: false,
  };
}

export function createInitialVoltRunnerState(): VoltRunnerState {
  return {
    runner: {
      targetLane: STARTING_LANE,
      lanePos: STARTING_LANE,
      yHeight: 0,
      vy: 0,
      isGrounded: true,
      jumpBufferTimer: 0,
      slideTimer: 0,
      invulnerableTimer: 0,
      stridePhase: 0,
    },
    obstacles: [],
    collectibles: [],
    particles: [],
    nextEntityId: 1,
    nextWaveId: 1,
    lastWavePattern: ['open', 'open', 'open'],
    lastWaveZ: PLAYER_Z,
    lastReachableStates: [{ lane: STARTING_LANE, posture: 'stand' }],
    spawnCooldownSeconds: INITIAL_SPAWN_DELAY,
    worldSpeed: BASE_WORLD_SPEED,
    scrollOffset: 0,
    distance: 0,
    bonusScore: 0,
    score: 0,
    level: 1,
    energy: ENERGY_MAX,
    combo: 1,
    comboTimer: 0,
    elapsedSeconds: 0,
    shakeTimer: 0,
    prevMoveX: 0,
    laneHoldTimer: 0,
    prevJumpPressed: false,
    prevSlidePressed: false,
    swipeActive: false,
    swipeStartX: 0,
    swipeStartY: 0,
    swipeConsumed: false,
    isGameOver: false,
  };
}

export function getRunnerHitboxVertical(state: Readonly<VoltRunnerState>): {
  bottom: number;
  top: number;
  posture: RunnerPosture;
} {
  const isSliding = state.runner.slideTimer > 0 && state.runner.isGrounded;
  const height = isSliding ? RUNNER_SLIDE_HEIGHT : RUNNER_STAND_HEIGHT;
  const posture: RunnerPosture = !state.runner.isGrounded
    ? 'jump'
    : isSliding
      ? 'slide'
      : 'stand';
  return {
    bottom: state.runner.yHeight,
    top: state.runner.yHeight + height,
    posture,
  };
}

export function getObstacleVerticalBounds(kind: ObstacleKind): {
  bottom: number;
  top: number;
} {
  switch (kind) {
    case 'ground-barrier':
      return { bottom: GROUND_BARRIER_BOTTOM, top: GROUND_BARRIER_TOP };
    case 'overhead-beam':
      return { bottom: OVERHEAD_BEAM_BOTTOM, top: OVERHEAD_BEAM_TOP };
    case 'full-pylon':
      return { bottom: FULL_PYLON_BOTTOM, top: FULL_PYLON_TOP };
  }
}

export function evaluateWaveReachability(
  prevStates: readonly ReachableState[],
  deltaTimeSeconds: number,
  pattern: readonly [LaneHazard, LaneHazard, LaneHazard]
): ReachableState[] {
  const nextMap = new Map<string, ReachableState>();

  for (const prev of prevStates) {
    const airLeft = prev.posture === 'jump' ? 0.56 : 0;

    for (let laneNum = 0; laneNum < LANE_COUNT; laneNum++) {
      const toLane = laneNum as LaneIndex;
      const hazard = pattern[toLane]!;
      if (hazard === 'full-pylon') {
        continue;
      }

      const laneTime = Math.abs(toLane - prev.lane) * LANE_SWITCH_COST_SECONDS;

      if (hazard === 'open') {
        const required = laneTime + MIN_REACTION_MARGIN_SECONDS;
        if (required <= deltaTimeSeconds) {
          const leftoverAir = Math.max(0, airLeft - deltaTimeSeconds);
          const nextPosture: RunnerPosture = leftoverAir > 0.08 ? 'jump' : 'stand';
          nextMap.set(`${toLane}:${nextPosture}`, {
            lane: toLane,
            posture: nextPosture,
          });
        }
        continue;
      }

      if (hazard === 'ground-barrier') {
        const startJumpDelay = Math.max(laneTime, airLeft);
        const required =
          startJumpDelay + STAND_TO_JUMP_COST_SECONDS + MIN_REACTION_MARGIN_SECONDS;
        if (required <= deltaTimeSeconds) {
          nextMap.set(`${toLane}:jump`, { lane: toLane, posture: 'jump' });
        }
        continue;
      }

      if (hazard === 'overhead-beam') {
        const slidePrep =
          prev.posture === 'jump'
            ? airLeft + STAND_TO_SLIDE_COST_SECONDS
            : prev.posture === 'slide'
              ? SLIDE_TO_SLIDE_COST_SECONDS
              : STAND_TO_SLIDE_COST_SECONDS;
        const required = Math.max(laneTime, slidePrep) + MIN_REACTION_MARGIN_SECONDS;
        if (required <= deltaTimeSeconds) {
          nextMap.set(`${toLane}:slide`, { lane: toLane, posture: 'slide' });
        }
      }
    }
  }

  return Array.from(nextMap.values());
}

function getWaveHeadwaySeconds(level: number, rng: VoltRng): number {
  const tierCompression = Math.min(0.32, (level - 1) * 0.045);
  const baseHeadway = Math.max(
    MIN_WAVE_HEADWAY_SECONDS,
    BASE_WAVE_HEADWAY_SECONDS - tierCompression
  );
  const maxJitter = Math.max(0, 0.14 - Math.min(0.1, (level - 1) * 0.015));
  return Math.max(MIN_WAVE_HEADWAY_SECONDS, baseHeadway + rng.nextRange(0, maxJitter));
}

function pickHazardForTier(level: number, rng: VoltRng): ObstacleKind {
  const roll = rng.next();
  if (level <= 1) {
    return roll < 0.44
      ? 'ground-barrier'
      : roll < 0.8
        ? 'overhead-beam'
        : 'full-pylon';
  }
  return roll < 0.36
    ? 'ground-barrier'
    : roll < 0.7
      ? 'overhead-beam'
      : 'full-pylon';
}

export function buildFairWavePattern(
  prevStates: readonly ReachableState[],
  deltaTimeSeconds: number,
  level: number,
  rng: VoltRng
): {
  pattern: [LaneHazard, LaneHazard, LaneHazard];
  nextReachable: ReachableState[];
} {
  const activeCountRoll = rng.next();
  const maxBlocked =
    level >= 3 && activeCountRoll > 0.62 ? 3 : activeCountRoll > 0.28 || level >= 2 ? 2 : 1;

  for (let attempt = 0; attempt < 8; attempt++) {
    const candidate: [LaneHazard, LaneHazard, LaneHazard] = ['open', 'open', 'open'];
    const laneOrder: LaneIndex[] = [0, 1, 2];
    for (let i = laneOrder.length - 1; i > 0; i--) {
      const j = rng.nextInt(i + 1);
      const temp = laneOrder[i]!;
      laneOrder[i] = laneOrder[j]!;
      laneOrder[j] = temp;
    }

    const count = Math.min(
      LANE_COUNT,
      attempt < 4 ? maxBlocked : Math.min(2, maxBlocked)
    );
    for (let i = 0; i < count; i++) {
      candidate[laneOrder[i]!] = pickHazardForTier(level, rng);
    }

    // Ensure never 3 full pylons simultaneously
    if (
      candidate[0] === 'full-pylon' &&
      candidate[1] === 'full-pylon' &&
      candidate[2] === 'full-pylon'
    ) {
      candidate[laneOrder[0]!] = rng.next() < 0.5 ? 'ground-barrier' : 'overhead-beam';
    }

    const reachable = evaluateWaveReachability(prevStates, deltaTimeSeconds, candidate);
    if (reachable.length > 0) {
      return { pattern: candidate, nextReachable: reachable };
    }
  }

  // Deterministic repair: keep an open escape lane from the first reachable prior lane
  // or closest adjacent lane within deltaTimeSeconds
  const anchor = prevStates[0] ?? { lane: STARTING_LANE, posture: 'stand' };
  const repaired: [LaneHazard, LaneHazard, LaneHazard] = [
    'full-pylon',
    'full-pylon',
    'full-pylon',
  ];
  repaired[anchor.lane] = 'open';
  const altLane = ((anchor.lane + 1) % LANE_COUNT) as LaneIndex;
  repaired[altLane] = rng.next() < 0.5 ? 'ground-barrier' : 'open';

  const reachable = evaluateWaveReachability(prevStates, deltaTimeSeconds, repaired);
  if (reachable.length > 0) {
    return { pattern: repaired, nextReachable: reachable };
  }

  const safePattern: [LaneHazard, LaneHazard, LaneHazard] = ['open', 'open', 'open'];
  return {
    pattern: safePattern,
    nextReachable: evaluateWaveReachability(prevStates, deltaTimeSeconds, safePattern),
  };
}

function emitParticles(
  state: VoltRunnerState,
  originX: number,
  originY: number,
  color: string,
  count: number,
  rng: VoltRng
): void {
  for (let i = 0; i < count; i++) {
    if (state.particles.length >= MAX_PARTICLES) {
      state.particles.shift();
    }
    const angle = rng.nextRange(0, Math.PI * 2);
    const speed = rng.nextRange(55, 195);
    const life = rng.nextRange(0.22, 0.42);
    state.particles.push({
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life,
      maxLife: life,
      color,
      size: rng.nextRange(2.4, 4.6),
    });
  }
}

function spawnWaveAndCollectibles(state: VoltRunnerState, rng: VoltRng): void {
  const mostRecentObstacleZ = state.obstacles.reduce(
    (maxZ, obs) => (obs.active && obs.z > maxZ ? obs.z : maxZ),
    PLAYER_Z
  );
  const effectiveSpeedUpper = Math.min(MAX_WORLD_SPEED, state.worldSpeed + 0.02);
  const headwaySeconds = clamp(
    (SPAWN_Z - mostRecentObstacleZ) / Math.max(0.25, effectiveSpeedUpper),
    MIN_WAVE_HEADWAY_SECONDS,
    1.8
  );

  const { pattern, nextReachable } = buildFairWavePattern(
    state.lastReachableStates,
    headwaySeconds,
    state.level,
    rng
  );

  const waveId = state.nextWaveId++;
  for (let laneNum = 0; laneNum < LANE_COUNT; laneNum++) {
    const hazard = pattern[laneNum]!;
    if (hazard === 'open') {
      continue;
    }
    const bounds = getObstacleVerticalBounds(hazard);
    const obs: VoltObstacle = {
      id: state.nextEntityId++,
      waveId,
      lane: laneNum as LaneIndex,
      kind: hazard,
      z: SPAWN_Z,
      prevZ: SPAWN_Z,
      bottomY: bounds.bottom,
      topY: bounds.top,
      active: true,
    };
    state.obstacles.push(obs);
  }

  state.lastWavePattern = pattern;
  state.lastWaveZ = SPAWN_Z;
  state.lastReachableStates = nextReachable;

  // Spawn predictable energy pickup trail along a reachable safe/reward lane
  const chosenReachable =
    nextReachable[rng.nextInt(nextReachable.length)] ?? nextReachable[0]!;
  const hazardAtCollect = pattern[chosenReachable.lane]!;
  if (rng.next() < 0.78 && hazardAtCollect !== 'full-pylon') {
    const cellCount = 3;
    const zSpacing = 0.065;
    for (let i = 0; i < cellCount; i++) {
      const offsetZ = (i - 1) * zSpacing;
      let cellHeight = 20;
      if (hazardAtCollect === 'ground-barrier') {
        cellHeight = i === 1 ? 92 : 52;
      } else if (hazardAtCollect === 'overhead-beam') {
        cellHeight = 16;
      }
      state.collectibles.push({
        id: state.nextEntityId++,
        lane: chosenReachable.lane,
        z: SPAWN_Z + offsetZ,
        prevZ: SPAWN_Z + offsetZ,
        yHeight: cellHeight,
        pulsePhase: i * 0.7,
        active: true,
      });
    }
  }
}

export function stepVoltRunnerState(
  state: VoltRunnerState,
  dtSeconds: number,
  input: Readonly<InputState>,
  rng: VoltRng = new VoltRng(1)
): VoltStepEvents {
  const events = createEmptyEvents();
  if (state.isGameOver) {
    return events;
  }

  const dt = clamp(dtSeconds, 0, 0.05);
  state.elapsedSeconds += dt;

  // 1. Progress difficulty and forward speed (strictly capped)
  state.worldSpeed = Math.min(
    MAX_WORLD_SPEED,
    BASE_WORLD_SPEED + state.elapsedSeconds * SPEED_GROWTH_PER_SECOND
  );
  const deltaDistance = state.worldSpeed * METERS_PER_DEPTH_UNIT * dt;
  state.distance += deltaDistance;
  state.scrollOffset = (state.scrollOffset + state.worldSpeed * dt * 8) % 1;

  const nextLevel = 1 + Math.floor(state.distance / TIER_DISTANCE_STEP);
  if (nextLevel > state.level) {
    state.level = nextLevel;
    events.tierUp = true;
  }

  // 2. Process keyboard, D-pad, and canvas swipe inputs
  let swipeLeft = false;
  let swipeRight = false;
  let swipeJump = false;
  let swipeSlide = false;

  if (input.pointerActive && input.pointerPressed && input.pointerX !== null && input.pointerY !== null) {
    if (!state.swipeActive) {
      state.swipeActive = true;
      state.swipeStartX = input.pointerX;
      state.swipeStartY = input.pointerY;
      state.swipeConsumed = false;
    } else if (!state.swipeConsumed) {
      const dx = input.pointerX - state.swipeStartX;
      const dy = input.pointerY - state.swipeStartY;
      if (Math.abs(dx) >= SWIPE_THRESHOLD_NORM || Math.abs(dy) >= SWIPE_THRESHOLD_NORM) {
        state.swipeConsumed = true;
        if (Math.abs(dx) >= Math.abs(dy)) {
          if (dx < 0) {
            swipeLeft = true;
          } else {
            swipeRight = true;
          }
        } else if (dy < 0) {
          swipeJump = true;
        } else {
          swipeSlide = true;
        }
      }
    }
  } else {
    state.swipeActive = false;
    state.swipeConsumed = false;
  }

  // Lane switching (edge-triggered + intentional hold-repeat cooldown)
  const dirSign = input.moveX <= -0.5 ? -1 : input.moveX >= 0.5 ? 1 : 0;
  const prevSign = state.prevMoveX <= -0.5 ? -1 : state.prevMoveX >= 0.5 ? 1 : 0;
  let laneDelta = 0;

  if (dirSign !== 0) {
    if (dirSign !== prevSign) {
      laneDelta = dirSign;
      state.laneHoldTimer = LANE_HOLD_REPEAT_SECONDS;
    } else {
      state.laneHoldTimer -= dt;
      if (state.laneHoldTimer <= 0) {
        laneDelta = dirSign;
        state.laneHoldTimer = LANE_HOLD_REPEAT_SECONDS;
      }
    }
  } else {
    state.laneHoldTimer = 0;
  }

  if (swipeLeft) {
    laneDelta = -1;
  } else if (swipeRight) {
    laneDelta = 1;
  }

  if (laneDelta !== 0) {
    const nextLane = clamp(
      state.runner.targetLane + laneDelta,
      0,
      LANE_COUNT - 1
    ) as LaneIndex;
    if (nextLane !== state.runner.targetLane) {
      state.runner.targetLane = nextLane;
      events.switchedLane = true;
    }
  }
  state.prevMoveX = input.moveX;

  // Interpolate lane position smoothly and frame-rate independently
  const laneAlpha = 1 - Math.exp(-LANE_SWITCH_LERP_RATE * dt);
  state.runner.lanePos += (state.runner.targetLane - state.runner.lanePos) * laneAlpha;
  if (Math.abs(state.runner.targetLane - state.runner.lanePos) < 0.004) {
    state.runner.lanePos = state.runner.targetLane;
  }

  // Jump & Slide input edges
  const jumpPressedNow =
    input.moveY <= -0.5 || input.actionPressed || Boolean(input.actionJustPressed);
  const jumpEdge =
    (jumpPressedNow && !state.prevJumpPressed) ||
    Boolean(input.actionJustPressed) ||
    swipeJump;
  state.prevJumpPressed = jumpPressedNow;

  const slidePressedNow = input.moveY >= 0.5;
  const slideEdge = (slidePressedNow && !state.prevSlidePressed) || swipeSlide;
  state.prevSlidePressed = slidePressedNow;

  if (jumpEdge) {
    state.runner.jumpBufferTimer = JUMP_BUFFER_SECONDS;
  } else if (state.runner.jumpBufferTimer > 0) {
    state.runner.jumpBufferTimer = Math.max(0, state.runner.jumpBufferTimer - dt);
  }

  if (slideEdge) {
    if (state.runner.isGrounded) {
      state.runner.slideTimer = SLIDE_DURATION_SECONDS;
      events.slid = true;
    }
  }

  // Execute buffered jump if grounded (cancels slide cleanly!)
  if (state.runner.jumpBufferTimer > 0 && state.runner.isGrounded) {
    state.runner.isGrounded = false;
    state.runner.vy = JUMP_VELOCITY;
    state.runner.slideTimer = 0;
    state.runner.jumpBufferTimer = 0;
    events.jumped = true;
  }

  // Advance slide timer or vertical jump arc (midpoint integration for exact framerate independence)
  if (!state.runner.isGrounded) {
    const gravityScale = slidePressedNow || swipeSlide ? FAST_FALL_GRAVITY_MULTIPLIER : 1;
    const prevVy = state.runner.vy;
    const nextVy = prevVy + GRAVITY * gravityScale * dt;
    state.runner.vy = nextVy;
    state.runner.yHeight += (prevVy + nextVy) * 0.5 * dt;

    if (state.runner.yHeight <= 0) {
      state.runner.yHeight = 0;
      state.runner.vy = 0;
      state.runner.isGrounded = true;

      if (state.runner.jumpBufferTimer > 0) {
        state.runner.isGrounded = false;
        state.runner.vy = JUMP_VELOCITY;
        state.runner.slideTimer = 0;
        state.runner.jumpBufferTimer = 0;
        events.jumped = true;
      } else if (slidePressedNow) {
        state.runner.slideTimer = SLIDE_DURATION_SECONDS;
        events.slid = true;
      }
    }
  } else if (state.runner.slideTimer > 0) {
    state.runner.slideTimer = Math.max(0, state.runner.slideTimer - dt);
  }

  // Runner stride & timers
  state.runner.stridePhase += dt * (8 + state.worldSpeed * 8);
  if (state.runner.invulnerableTimer > 0) {
    state.runner.invulnerableTimer = Math.max(0, state.runner.invulnerableTimer - dt);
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

  // 3. Advance world entities & spawn new fair waves
  const dz = state.worldSpeed * dt;
  for (const obs of state.obstacles) {
    if (!obs.active) {
      continue;
    }
    obs.prevZ = obs.z;
    obs.z -= dz;
    if (obs.z < DESPAWN_Z) {
      obs.active = false;
    }
  }

  for (const cell of state.collectibles) {
    if (!cell.active) {
      continue;
    }
    cell.prevZ = cell.z;
    cell.z -= dz;
    cell.pulsePhase += dt * 6;
    if (cell.z < DESPAWN_Z) {
      cell.active = false;
    }
  }

  state.spawnCooldownSeconds -= dt;
  if (state.spawnCooldownSeconds <= 0) {
    spawnWaveAndCollectibles(state, rng);
    state.spawnCooldownSeconds = getWaveHeadwaySeconds(state.level, rng);
  }

  // 4. Swept-depth collision detection & collectible pickup
  const runnerBox = getRunnerHitboxVertical(state);
  const playerZMin = PLAYER_Z - PLAYER_Z_HALF_DEPTH;
  const playerZMax = PLAYER_Z + PLAYER_Z_HALF_DEPTH;
  const runnerProj = projectTrackPoint(state.runner.lanePos, runnerBox.bottom + 26, PLAYER_Z);

  // Energy pickups first
  for (const cell of state.collectibles) {
    if (!cell.active) {
      continue;
    }
    const sweptMin = Math.min(cell.z, cell.prevZ) - 0.032;
    const sweptMax = Math.max(cell.z, cell.prevZ) + 0.032;
    if (sweptMax < playerZMin || sweptMin > playerZMax) {
      continue;
    }
    if (Math.abs(state.runner.lanePos - cell.lane) > 0.56) {
      continue;
    }
    const cellBottom = cell.yHeight - 24;
    const cellTop = cell.yHeight + 24;
    if (runnerBox.bottom <= cellTop && runnerBox.top >= cellBottom) {
      cell.active = false;
      events.collectedEnergy = true;
      state.combo = Math.min(COMBO_MAX, state.combo + 1);
      state.comboTimer = COMBO_DURATION_SECONDS;
      state.bonusScore += CELL_BASE_POINTS * state.combo;
      state.energy = Math.min(ENERGY_MAX, state.energy + ENERGY_RESTORE_PER_CELL);
      emitParticles(state, runnerProj.x, runnerProj.y, '#b7ed50', 8, rng);
    }
  }

  // Obstacle collisions
  if (state.runner.invulnerableTimer <= 0) {
    for (const obs of state.obstacles) {
      if (!obs.active) {
        continue;
      }
      const sweptMin = Math.min(obs.z, obs.prevZ) - OBSTACLE_HALF_DEPTH;
      const sweptMax = Math.max(obs.z, obs.prevZ) + OBSTACLE_HALF_DEPTH;
      if (sweptMax < playerZMin || sweptMin > playerZMax) {
        continue;
      }
      if (Math.abs(state.runner.lanePos - obs.lane) > LANE_COLLISION_HALF_WIDTH) {
        continue;
      }
      if (runnerBox.bottom < obs.topY && runnerBox.top > obs.bottomY) {
        obs.active = false;
        events.collided = true;
        state.combo = 1;
        state.comboTimer = 0;
        state.energy = Math.max(0, state.energy - COLLISION_DAMAGE);
        state.runner.invulnerableTimer = INVULNERABLE_SECONDS;
        state.shakeTimer = 0.28;
        emitParticles(state, runnerProj.x, runnerProj.y, '#ff806f', 14, rng);

        if (state.energy <= 0) {
          state.isGameOver = true;
          events.gameOver = true;
        }
        break;
      }
    }
  }

  // 5. Particle updates & entity compaction
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i]!;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) {
      state.particles.splice(i, 1);
    }
  }

  if (state.obstacles.length > 48) {
    state.obstacles = state.obstacles.filter((o) => o.active);
  }
  if (state.collectibles.length > 64) {
    state.collectibles = state.collectibles.filter((c) => c.active);
  }

  state.score = Math.floor(state.distance * DISTANCE_SCORE_MULTIPLIER) + state.bonusScore;
  return events;
}
