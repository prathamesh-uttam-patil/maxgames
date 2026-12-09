import {
  circleRectIntersect,
  clamp,
  rectsIntersect,
  type Rect,
} from '../../arcade/Collision';
import type { InputState } from '../../arcade/types';
import {
  ARENA_HEIGHT,
  ARENA_TOP,
  ARENA_WIDTH,
  BALL_RADIUS,
  BRICK_POINTS,
  COMBO_MAX,
  DEFAULT_RUN_SEED,
  LEVEL_CLEAR_BASE_BONUS,
  LIFE_BONUS_POINTS,
  MAX_ACTIVE_CAPSULES,
  MAX_BALL_SPEED,
  MAX_BALLS,
  MAX_LIVES,
  MAX_PARTICLES,
  MAX_PADDLE_BOUNCE_RAD,
  MAX_SHOCKWAVES,
  MAX_SUBSTEP_TRAVEL,
  MAX_TRAIL_POINTS,
  MIN_BALL_SPEED,
  MIN_HORIZONTAL_NUDGE,
  MIN_VERTICAL_VELOCITY_RATIO,
  PADDLE_HEIGHT,
  PADDLE_POINTER_MAX_SPEED,
  PADDLE_SPEED,
  PADDLE_WIDTH_DEFAULT,
  PADDLE_WIDTH_WIDE,
  PADDLE_Y,
  PLAYFIELD_LEFT,
  PLAYFIELD_RIGHT,
  PLAYFIELD_WIDTH,
  POWERUP_DROP_CHANCE,
  POWERUP_DURATIONS,
  POWERUP_FALL_SPEED,
  POWERUP_HEIGHT,
  POWERUP_WIDTH,
  PRISM_BURST_CATCH_BONUS,
  PRISM_BURST_RADIUS,
  RALLY_SPEED_STEP,
  SLOW_MOTION_FACTOR,
  STARTING_LIVES,
} from './constants';
import {
  PrismRng,
  buildLevelBricks,
  getLevelBallBaseSpeed,
} from './levels';
import type {
  BallEntity,
  BrickEntity,
  BrickKind,
  PowerUpKind,
  PrismBreakerState,
  PrismStepEvents,
} from './types';

const POWERUP_KINDS: readonly PowerUpKind[] = [
  'wide-paddle',
  'multi-ball',
  'slow-motion',
  'prism-burst',
];

function createEmptyEvents(): PrismStepEvents {
  return {
    launchedBall: false,
    hitPaddle: false,
    hitWall: false,
    hitBrick: false,
    hitBrickHpRemaining: 0,
    destroyedBrick: false,
    collectedPowerUp: null,
    prismBurstTriggered: false,
    lostLife: false,
    levelCompleted: false,
    levelBonus: 0,
    gameOver: false,
  };
}

function getBrickParticleColor(kind: BrickKind): string {
  switch (kind) {
    case 'standard':
      return '#a48aff';
    case 'reinforced':
      return '#ff806f';
    case 'armored':
      return '#38bdf8';
    case 'prism-core':
      return '#b7ed50';
  }
}

export function computeBallSubSteps(maxSpeed: number, dtSeconds: number): number {
  const maxTravel = Math.max(0, maxSpeed) * Math.max(0, dtSeconds);
  if (maxTravel <= 0) {
    return 1;
  }
  return Math.max(1, Math.ceil(maxTravel / MAX_SUBSTEP_TRAVEL));
}

function normalizeVelocityToSpeed(
  ball: BallEntity,
  targetSpeed: number,
  enforceVerticalComponent = true
): void {
  const safeSpeed = clamp(targetSpeed, MIN_BALL_SPEED, MAX_BALL_SPEED);
  let vx = ball.vx;
  let vy = ball.vy;
  let mag = Math.hypot(vx, vy);

  if (mag < 1e-4) {
    vx = safeSpeed * 0.3;
    vy = -safeSpeed * 0.95;
    mag = Math.hypot(vx, vy);
  }

  vx = (vx / mag) * safeSpeed;
  vy = (vy / mag) * safeSpeed;

  if (enforceVerticalComponent) {
    const minVy = safeSpeed * MIN_VERTICAL_VELOCITY_RATIO;
    if (Math.abs(vy) < minVy) {
      const signY = vy >= 0 ? 1 : -1;
      const signX = vx >= 0 ? 1 : -1;
      vy = signY * minVy;
      vx = signX * Math.sqrt(Math.max(0, safeSpeed * safeSpeed - vy * vy));
    }
  }

  ball.vx = vx;
  ball.vy = vy;
}

function createDockedBall(id: number, paddle: Readonly<PrismBreakerState['paddle']>): BallEntity {
  const paddleCenter = paddle.x + paddle.width / 2;
  return {
    id,
    x: paddleCenter,
    y: paddle.y - BALL_RADIUS - 0.5,
    vx: 0,
    vy: 0,
    radius: BALL_RADIUS,
    stuckToPaddle: true,
    stuckOffsetX: 0,
    trail: [],
  };
}

function createStateForLevel(
  level: number,
  existing: {
    score: number;
    lives: number;
    elapsedSeconds: number;
    nextEntityId: number;
    seed: number;
  }
): PrismBreakerState {
  const paddle = {
    x: (ARENA_WIDTH - PADDLE_WIDTH_DEFAULT) / 2,
    y: PADDLE_Y,
    width: PADDLE_WIDTH_DEFAULT,
    height: PADDLE_HEIGHT,
    vx: 0,
  };

  let nextId = existing.nextEntityId;
  const built = buildLevelBricks(level, nextId, existing.seed);
  nextId = built.nextEntityId;
  const dockedBall = createDockedBall(nextId++, paddle);

  return {
    paddle,
    balls: [dockedBall],
    bricks: built.bricks,
    capsules: [],
    particles: [],
    shockwaves: [],
    powerUps: {
      widePaddleTimer: 0,
      slowMotionTimer: 0,
      prismBurstTimer: 0,
    },
    level,
    levelName: built.levelName,
    lives: existing.lives,
    totalLevelBricks: built.bricks.length,
    bricksDestroyedInLevel: 0,
    score: existing.score,
    combo: 1,
    ballSpeedBase: getLevelBallBaseSpeed(level),
    rallySpeedBonus: 0,
    elapsedSeconds: existing.elapsedSeconds,
    shakeTimer: 0,
    nextEntityId: nextId,
    prevActionPressed: false,
    prevPointerPressed: false,
    paddleControl: 'keyboard',
    lastPointerX: null,
    levelCompleted: false,
    isGameOver: false,
  };
}

export function createInitialPrismBreakerState(
  seed = DEFAULT_RUN_SEED
): PrismBreakerState {
  return createStateForLevel(1, {
    score: 0,
    lives: STARTING_LIVES,
    elapsedSeconds: 0,
    nextEntityId: 1,
    seed,
  });
}

export function advancePrismBreakerLevel(
  state: Readonly<PrismBreakerState>,
  seed = DEFAULT_RUN_SEED
): PrismBreakerState {
  const earnedLifeBonus = state.level % 2 === 0 ? 1 : 0;
  return createStateForLevel(state.level + 1, {
    score: state.score,
    lives: Math.min(MAX_LIVES, state.lives + earnedLifeBonus),
    elapsedSeconds: state.elapsedSeconds,
    nextEntityId: state.nextEntityId,
    seed,
  });
}

function spawnParticles(
  state: PrismBreakerState,
  x: number,
  y: number,
  color: string,
  count: number,
  rng: PrismRng
): void {
  for (let i = 0; i < count; i++) {
    if (state.particles.length >= MAX_PARTICLES) {
      state.particles.shift();
    }
    const angle = rng.next() * Math.PI * 2;
    const speed = 70 + rng.next() * 190;
    const maxLife = 0.24 + rng.next() * 0.24;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: maxLife,
      maxLife,
      color,
      size: 2.5 + rng.next() * 3,
    });
  }
}

function spawnShockwave(
  state: PrismBreakerState,
  x: number,
  y: number,
  maxRadius: number,
  color: string
): void {
  if (state.shockwaves.length >= MAX_SHOCKWAVES) {
    state.shockwaves.shift();
  }
  state.shockwaves.push({
    x,
    y,
    radius: 10,
    maxRadius,
    life: 0.32,
    maxLife: 0.32,
    color,
  });
}

function setPaddleWidthCentered(state: PrismBreakerState, nextWidth: number): void {
  const centerX = state.paddle.x + state.paddle.width / 2;
  state.paddle.width = nextWidth;
  state.paddle.x = clamp(
    centerX - nextWidth / 2,
    PLAYFIELD_LEFT,
    PLAYFIELD_RIGHT - nextWidth
  );
}

function updatePaddleMovement(
  state: PrismBreakerState,
  dt: number,
  input: Readonly<InputState>
): void {
  const prevX = state.paddle.x;
  const maxX = PLAYFIELD_RIGHT - state.paddle.width;

  if (Math.abs(input.moveX) > 1e-3) {
    state.paddleControl = 'keyboard';
    state.paddle.x = clamp(
      state.paddle.x + input.moveX * PADDLE_SPEED * dt,
      PLAYFIELD_LEFT,
      maxX
    );
    if (input.pointerActive && input.pointerX !== null) {
      state.lastPointerX = input.pointerX;
    } else if (!input.pointerActive) {
      state.lastPointerX = null;
    }
  } else if (input.pointerActive && input.pointerX !== null) {
    const pointerDelta =
      state.lastPointerX === null
        ? Infinity
        : Math.abs(input.pointerX - state.lastPointerX);
    const pointerTapped =
      Boolean(input.pointerPressed) && !state.prevPointerPressed;

    if (pointerDelta > 0.002 || pointerTapped) {
      state.paddleControl = 'pointer';
    }
    state.lastPointerX = input.pointerX;

    if (state.paddleControl === 'pointer') {
      const normalized01 = clamp((input.pointerX + 1) * 0.5, 0, 1);
      const targetCenter = PLAYFIELD_LEFT + normalized01 * PLAYFIELD_WIDTH;
      const targetX = clamp(
        targetCenter - state.paddle.width / 2,
        PLAYFIELD_LEFT,
        maxX
      );
      const maxDelta = PADDLE_POINTER_MAX_SPEED * dt;
      const diff = targetX - state.paddle.x;
      state.paddle.x =
        Math.abs(diff) <= maxDelta
          ? targetX
          : state.paddle.x + Math.sign(diff) * maxDelta;
    }
  } else {
    state.lastPointerX = null;
  }

  state.paddle.vx = dt > 0 ? (state.paddle.x - prevX) / dt : 0;
}

function getEffectiveBallScalarSpeed(state: Readonly<PrismBreakerState>): number {
  const baseSpeed = clamp(
    state.ballSpeedBase + state.rallySpeedBonus,
    MIN_BALL_SPEED,
    MAX_BALL_SPEED
  );
  return state.powerUps.slowMotionTimer > 0
    ? Math.max(MIN_BALL_SPEED, baseSpeed * SLOW_MOTION_FACTOR)
    : baseSpeed;
}

function launchDockedBalls(
  state: PrismBreakerState,
  rng: PrismRng
): boolean {
  let launched = false;
  const speed = getEffectiveBallScalarSpeed(state);

  for (const ball of state.balls) {
    if (!ball.stuckToPaddle) {
      continue;
    }
    ball.stuckToPaddle = false;
    const nudgeRatio =
      clamp(ball.stuckOffsetX / Math.max(1, state.paddle.width * 0.5), -0.6, 0.6) +
      (rng.next() - 0.5) * 0.08;
    const baseAngle = clamp(nudgeRatio + 0.28, -0.75, 0.75);
    ball.vx = speed * Math.sin(baseAngle);
    ball.vy = -speed * Math.cos(baseAngle);
    normalizeVelocityToSpeed(ball, speed);
    launched = true;
  }
  return launched;
}

function maybeSpawnCapsule(
  state: PrismBreakerState,
  brick: Readonly<BrickEntity>,
  rng: PrismRng
): void {
  if (state.capsules.length >= MAX_ACTIVE_CAPSULES) {
    return;
  }

  const guaranteed = brick.kind === 'prism-core';
  if (!guaranteed && rng.next() > POWERUP_DROP_CHANCE) {
    return;
  }

  const kind = rng.pick(POWERUP_KINDS);
  state.capsules.push({
    id: state.nextEntityId++,
    kind,
    x: clamp(
      brick.x + brick.width / 2 - POWERUP_WIDTH / 2,
      PLAYFIELD_LEFT + 6,
      PLAYFIELD_RIGHT - POWERUP_WIDTH - 6
    ),
    y: brick.y + brick.height / 2 - POWERUP_HEIGHT / 2,
    width: POWERUP_WIDTH,
    height: POWERUP_HEIGHT,
    vy: POWERUP_FALL_SPEED,
    pulsePhase: rng.next() * Math.PI * 2,
    active: true,
  });
}

function damageSingleBrick(
  state: PrismBreakerState,
  brick: BrickEntity,
  events: PrismStepEvents,
  rng: PrismRng,
  allowDrop: boolean
): number {
  if (!brick.active) {
    return 0;
  }

  brick.hp -= 1;
  events.hitBrick = true;

  const pointsConfig = BRICK_POINTS[brick.kind];
  if (brick.hp <= 0) {
    brick.hp = 0;
    brick.active = false;
    state.bricksDestroyedInLevel += 1;
    events.destroyedBrick = true;

    const gained = pointsConfig.shatter * state.combo;
    state.score += gained;
    state.combo = Math.min(COMBO_MAX, state.combo + 1);
    state.rallySpeedBonus = Math.min(120, state.rallySpeedBonus + RALLY_SPEED_STEP);

    spawnParticles(
      state,
      brick.x + brick.width / 2,
      brick.y + brick.height / 2,
      getBrickParticleColor(brick.kind),
      10,
      rng
    );

    if (allowDrop) {
      maybeSpawnCapsule(state, brick, rng);
    }
  } else {
    state.score += pointsConfig.hit * state.combo;
    state.combo = Math.min(COMBO_MAX, state.combo + 1);
    spawnParticles(
      state,
      brick.x + brick.width / 2,
      brick.y + brick.height / 2,
      getBrickParticleColor(brick.kind),
      4,
      rng
    );
  }

  events.hitBrickHpRemaining = brick.hp;
  return brick.hp;
}

function triggerPrismShockwave(
  state: PrismBreakerState,
  originBrick: Readonly<BrickEntity>,
  events: PrismStepEvents,
  rng: PrismRng
): void {
  const cx = originBrick.x + originBrick.width / 2;
  const cy = originBrick.y + originBrick.height / 2;
  const radiusSq = PRISM_BURST_RADIUS * PRISM_BURST_RADIUS;

  events.prismBurstTriggered = true;
  state.shakeTimer = Math.max(state.shakeTimer, 0.16);
  spawnShockwave(state, cx, cy, PRISM_BURST_RADIUS * 1.15, '#ff806f');

  for (const neighbor of state.bricks) {
    if (!neighbor.active || neighbor.id === originBrick.id) {
      continue;
    }
    const nx = neighbor.x + neighbor.width / 2;
    const ny = neighbor.y + neighbor.height / 2;
    const dx = nx - cx;
    const dy = ny - cy;
    if (dx * dx + dy * dy <= radiusSq) {
      damageSingleBrick(state, neighbor, events, rng, false);
    }
  }
}

function resolveBallWallBounds(
  ball: BallEntity,
  events: PrismStepEvents,
  scalarSpeed: number
): void {
  if (ball.x - ball.radius < PLAYFIELD_LEFT) {
    ball.x = PLAYFIELD_LEFT + ball.radius;
    ball.vx = Math.abs(ball.vx);
    if (Math.abs(ball.vx) < MIN_HORIZONTAL_NUDGE) {
      ball.vx = MIN_HORIZONTAL_NUDGE;
      normalizeVelocityToSpeed(ball, scalarSpeed);
    }
    events.hitWall = true;
  } else if (ball.x + ball.radius > PLAYFIELD_RIGHT) {
    ball.x = PLAYFIELD_RIGHT - ball.radius;
    ball.vx = -Math.abs(ball.vx);
    if (Math.abs(ball.vx) < MIN_HORIZONTAL_NUDGE) {
      ball.vx = -MIN_HORIZONTAL_NUDGE;
      normalizeVelocityToSpeed(ball, scalarSpeed);
    }
    events.hitWall = true;
  }

  if (ball.y - ball.radius < ARENA_TOP) {
    ball.y = ARENA_TOP + ball.radius;
    ball.vy = Math.abs(ball.vy);
    if (Math.abs(ball.vx) < 16) {
      ball.vx = (ball.vx >= 0 ? 1 : -1) * MIN_HORIZONTAL_NUDGE;
      normalizeVelocityToSpeed(ball, scalarSpeed);
    }
    events.hitWall = true;
  }
}

function resolveBallPaddleBounce(
  state: PrismBreakerState,
  ball: BallEntity,
  events: PrismStepEvents,
  scalarSpeed: number
): void {
  if (ball.vy <= 0) {
    return;
  }

  const paddleRect: Rect = state.paddle;
  if (!circleRectIntersect(ball, paddleRect)) {
    return;
  }

  // Only perform top reflection if ball center hasn't already dropped well beneath the paddle top
  if (ball.y <= paddleRect.y + paddleRect.height * 0.65) {
    const paddleCenter = paddleRect.x + paddleRect.width / 2;
    const halfWidth = Math.max(1, paddleRect.width / 2);
    const hitOffset = clamp((ball.x - paddleCenter) / halfWidth, -1, 1);
    const bounceAngle = hitOffset * MAX_PADDLE_BOUNCE_RAD;

    ball.y = paddleRect.y - ball.radius - 0.5;
    ball.vx = scalarSpeed * Math.sin(bounceAngle);
    ball.vy = -scalarSpeed * Math.cos(bounceAngle);
    if (Math.abs(ball.vx) < 18) {
      ball.vx += hitOffset >= 0 ? 18 : -18;
    }
    normalizeVelocityToSpeed(ball, scalarSpeed);
    state.combo = 1;
    events.hitPaddle = true;
    return;
  }

  // Lower side-edge graze: push horizontally outward so the ball never snaps upward from under the paddle
  if (ball.x < paddleRect.x + paddleRect.width / 2) {
    ball.x = paddleRect.x - ball.radius - 0.5;
    ball.vx = -Math.abs(ball.vx);
  } else {
    ball.x = paddleRect.x + paddleRect.width + ball.radius + 0.5;
    ball.vx = Math.abs(ball.vx);
  }
  events.hitPaddle = true;
}

function resolveNearestBrickCollision(
  state: PrismBreakerState,
  ball: BallEntity,
  events: PrismStepEvents,
  rng: PrismRng,
  scalarSpeed: number
): void {
  let nearestBrick: BrickEntity | null = null;
  let bestDistSq = Infinity;
  let bestClosestX = 0;
  let bestClosestY = 0;

  for (const brick of state.bricks) {
    if (!brick.active) {
      continue;
    }
    const closestX = clamp(ball.x, brick.x, brick.x + brick.width);
    const closestY = clamp(ball.y, brick.y, brick.y + brick.height);
    const dx = ball.x - closestX;
    const dy = ball.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq <= ball.radius * ball.radius && distSq < bestDistSq) {
      bestDistSq = distSq;
      nearestBrick = brick;
      bestClosestX = closestX;
      bestClosestY = closestY;
    }
  }

  if (!nearestBrick) {
    return;
  }

  const prismActive = state.powerUps.prismBurstTimer > 0;
  const remainingHp = damageSingleBrick(state, nearestBrick, events, rng, true);

  if (prismActive) {
    triggerPrismShockwave(state, nearestBrick, events, rng);
    if (remainingHp <= 0) {
      // Piercing Prism Burst ball passes cleanly through shattered bricks
      return;
    }
  }

  const insideHorizontalSpan =
    ball.x >= nearestBrick.x && ball.x <= nearestBrick.x + nearestBrick.width;
  const insideVerticalSpan =
    ball.y >= nearestBrick.y && ball.y <= nearestBrick.y + nearestBrick.height;

  if (bestDistSq === 0 || (insideHorizontalSpan && insideVerticalSpan)) {
    const overlapLeft = Math.abs(ball.x - nearestBrick.x);
    const overlapRight = Math.abs(nearestBrick.x + nearestBrick.width - ball.x);
    const overlapTop = Math.abs(ball.y - nearestBrick.y);
    const overlapBottom = Math.abs(nearestBrick.y + nearestBrick.height - ball.y);
    const minHoriz = Math.min(overlapLeft, overlapRight);
    const minVert = Math.min(overlapTop, overlapBottom);

    if (minHoriz < minVert) {
      ball.vx = overlapLeft < overlapRight ? -Math.abs(ball.vx) : Math.abs(ball.vx);
      ball.x =
        overlapLeft < overlapRight
          ? nearestBrick.x - ball.radius - 0.1
          : nearestBrick.x + nearestBrick.width + ball.radius + 0.1;
    } else {
      ball.vy = overlapTop < overlapBottom ? -Math.abs(ball.vy) : Math.abs(ball.vy);
      ball.y =
        overlapTop < overlapBottom
          ? nearestBrick.y - ball.radius - 0.1
          : nearestBrick.y + nearestBrick.height + ball.radius + 0.1;
    }
  } else if (insideHorizontalSpan) {
    const centerY = nearestBrick.y + nearestBrick.height / 2;
    if (ball.y < centerY) {
      ball.y = nearestBrick.y - ball.radius - 0.1;
      ball.vy = -Math.abs(ball.vy);
    } else {
      ball.y = nearestBrick.y + nearestBrick.height + ball.radius + 0.1;
      ball.vy = Math.abs(ball.vy);
    }
  } else if (insideVerticalSpan) {
    const centerX = nearestBrick.x + nearestBrick.width / 2;
    if (ball.x < centerX) {
      ball.x = nearestBrick.x - ball.radius - 0.1;
      ball.vx = -Math.abs(ball.vx);
    } else {
      ball.x = nearestBrick.x + nearestBrick.width + ball.radius + 0.1;
      ball.vx = Math.abs(ball.vx);
    }
  } else {
    // True corner normal reflection
    const dx = ball.x - bestClosestX;
    const dy = ball.y - bestClosestY;
    const len = Math.max(1e-4, Math.hypot(dx, dy));
    const nx = dx / len;
    const ny = dy / len;
    ball.x = bestClosestX + nx * (ball.radius + 0.1);
    ball.y = bestClosestY + ny * (ball.radius + 0.1);
    const dot = ball.vx * nx + ball.vy * ny;
    if (dot < 0) {
      ball.vx -= 2 * dot * nx;
      ball.vy -= 2 * dot * ny;
    }
  }

  normalizeVelocityToSpeed(ball, scalarSpeed);
}

function applyPowerUpEffect(
  state: PrismBreakerState,
  kind: PowerUpKind,
  rng: PrismRng,
  events: PrismStepEvents
): void {
  events.collectedPowerUp = kind;
  const paddleCenter = state.paddle.x + state.paddle.width / 2;

  switch (kind) {
    case 'wide-paddle': {
      state.powerUps.widePaddleTimer = POWERUP_DURATIONS.widePaddle;
      setPaddleWidthCentered(state, PADDLE_WIDTH_WIDE);
      spawnShockwave(state, paddleCenter, state.paddle.y, 64, '#a48aff');
      break;
    }
    case 'multi-ball': {
      launchDockedBalls(state, rng);
      const speed = getEffectiveBallScalarSpeed(state);
      const sources = [...state.balls];
      const angleOffsets = [-0.28, 0.28];

      for (const source of sources) {
        if (state.balls.length >= MAX_BALLS) {
          break;
        }
        const sourceAngle = Math.atan2(source.vx, -source.vy);
        for (const offset of angleOffsets) {
          if (state.balls.length >= MAX_BALLS) {
            break;
          }
          const nextAngle = sourceAngle + offset;
          const clone: BallEntity = {
            id: state.nextEntityId++,
            x: source.x,
            y: source.y,
            vx: speed * Math.sin(nextAngle),
            vy: -speed * Math.cos(nextAngle),
            radius: source.radius,
            stuckToPaddle: false,
            stuckOffsetX: 0,
            trail: [],
          };
          normalizeVelocityToSpeed(clone, speed);
          state.balls.push(clone);
        }
      }
      spawnShockwave(state, paddleCenter, state.paddle.y, 64, '#b7ed50');
      break;
    }
    case 'slow-motion': {
      state.powerUps.slowMotionTimer = POWERUP_DURATIONS.slowMotion;
      spawnShockwave(state, paddleCenter, state.paddle.y, 64, '#38bdf8');
      break;
    }
    case 'prism-burst': {
      state.powerUps.prismBurstTimer = POWERUP_DURATIONS.prismBurst;
      state.score += PRISM_BURST_CATCH_BONUS;
      events.prismBurstTriggered = true;
      spawnShockwave(state, paddleCenter, state.paddle.y, 78, '#ff806f');
      break;
    }
  }
}

export function stepPrismBreakerState(
  state: PrismBreakerState,
  dtSeconds: number,
  input: Readonly<InputState>,
  rng = new PrismRng(DEFAULT_RUN_SEED)
): PrismStepEvents {
  const events = createEmptyEvents();
  if (state.isGameOver || state.levelCompleted) {
    return events;
  }

  const dt = clamp(Number.isFinite(dtSeconds) ? dtSeconds : 0, 0, 0.05);
  state.elapsedSeconds += dt;
  state.shakeTimer = Math.max(0, state.shakeTimer - dt);

  // Update power-up countdowns cleanly
  if (state.powerUps.widePaddleTimer > 0) {
    state.powerUps.widePaddleTimer = Math.max(
      0,
      state.powerUps.widePaddleTimer - dt
    );
    if (state.powerUps.widePaddleTimer === 0) {
      setPaddleWidthCentered(state, PADDLE_WIDTH_DEFAULT);
    }
  }
  if (state.powerUps.slowMotionTimer > 0) {
    state.powerUps.slowMotionTimer = Math.max(
      0,
      state.powerUps.slowMotionTimer - dt
    );
  }
  if (state.powerUps.prismBurstTimer > 0) {
    state.powerUps.prismBurstTimer = Math.max(
      0,
      state.powerUps.prismBurstTimer - dt
    );
  }

  // Move paddle cleanly at full 1.0x speed
  updatePaddleMovement(state, dt, input);

  // Sync docked balls with paddle and check single rising-edge launch signals
  for (const ball of state.balls) {
    if (ball.stuckToPaddle) {
      ball.x = clamp(
        state.paddle.x + state.paddle.width / 2 + ball.stuckOffsetX,
        PLAYFIELD_LEFT + ball.radius,
        PLAYFIELD_RIGHT - ball.radius
      );
      ball.y = state.paddle.y - ball.radius - 0.5;
    }
  }

  const actionTrigger =
    Boolean(input.actionJustPressed) ||
    (input.actionPressed && !state.prevActionPressed);
  const pointerTrigger =
    Boolean(input.pointerJustPressed) ||
    (Boolean(input.pointerPressed) && !state.prevPointerPressed);

  if (actionTrigger || pointerTrigger) {
    if (launchDockedBalls(state, rng)) {
      events.launchedBall = true;
    }
  }

  state.prevActionPressed = input.actionPressed;
  state.prevPointerPressed = Boolean(input.pointerPressed);

  // Sub-stepped ball integration (strictly <= 4.5 px travel per sub-step)
  const targetSpeed = getEffectiveBallScalarSpeed(state);
  let maxActiveSpeed = 0;
  for (const ball of state.balls) {
    if (!ball.stuckToPaddle) {
      normalizeVelocityToSpeed(ball, targetSpeed);
      const speed = Math.hypot(ball.vx, ball.vy);
      if (speed > maxActiveSpeed) {
        maxActiveSpeed = speed;
      }
    }
  }

  const subSteps = computeBallSubSteps(maxActiveSpeed, dt);
  const subDt = dt / subSteps;

  for (const ball of state.balls) {
    if (ball.stuckToPaddle) {
      continue;
    }
    ball.trail.push({ x: ball.x, y: ball.y });
    if (ball.trail.length > MAX_TRAIL_POINTS) {
      ball.trail.shift();
    }
  }

  for (let stepIdx = 0; stepIdx < subSteps; stepIdx++) {
    for (const ball of state.balls) {
      if (ball.stuckToPaddle) {
        continue;
      }
      ball.x += ball.vx * subDt;
      ball.y += ball.vy * subDt;

      resolveBallWallBounds(ball, events, targetSpeed);
      resolveBallPaddleBounce(state, ball, events, targetSpeed);
      resolveNearestBrickCollision(state, ball, events, rng, targetSpeed);
    }
  }

  // Filter dropped balls below bottom edge
  state.balls = state.balls.filter(
    (ball) => ball.stuckToPaddle || ball.y - ball.radius <= ARENA_HEIGHT
  );

  // Move and collect falling capsules
  const paddleRect: Rect = state.paddle;
  for (const capsule of state.capsules) {
    if (!capsule.active) {
      continue;
    }
    capsule.y += capsule.vy * dt;
    capsule.pulsePhase += dt * 6;

    if (rectsIntersect(capsule, paddleRect)) {
      capsule.active = false;
      applyPowerUpEffect(state, capsule.kind, rng, events);
    } else if (capsule.y > ARENA_HEIGHT + 24) {
      capsule.active = false;
    }
  }
  state.capsules = state.capsules.filter((c) => c.active);

  // Advance visual particles and shockwaves
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  for (const wave of state.shockwaves) {
    wave.life -= dt;
    const progress = 1 - Math.max(0, wave.life / wave.maxLife);
    wave.radius = 10 + (wave.maxRadius - 10) * progress;
  }
  state.shockwaves = state.shockwaves.filter((w) => w.life > 0);

  // IMPORTANT: Check level completion BEFORE life loss when last brick clears in same frame
  const remainingBricks = state.bricks.reduce(
    (count, brick) => count + (brick.active ? 1 : 0),
    0
  );

  if (remainingBricks === 0 && !state.levelCompleted) {
    state.levelCompleted = true;
    const levelBonus =
      LEVEL_CLEAR_BASE_BONUS * state.level + state.lives * LIFE_BONUS_POINTS;
    state.score += levelBonus;
    events.levelCompleted = true;
    events.levelBonus = levelBonus;
    return events;
  }

  // Lose life ONLY when zero balls remain in arena
  if (state.balls.length === 0) {
    events.lostLife = true;
    state.lives = Math.max(0, state.lives - 1);
    state.combo = 1;
    state.rallySpeedBonus = 0;
    state.capsules = [];
    state.powerUps.widePaddleTimer = 0;
    state.powerUps.slowMotionTimer = 0;
    state.powerUps.prismBurstTimer = 0;
    setPaddleWidthCentered(state, PADDLE_WIDTH_DEFAULT);
    state.shakeTimer = 0.22;

    if (state.lives === 0) {
      state.isGameOver = true;
      events.gameOver = true;
    } else {
      state.paddle.x = (ARENA_WIDTH - state.paddle.width) / 2;
      state.balls = [createDockedBall(state.nextEntityId++, state.paddle)];
    }
  }

  return events;
}
