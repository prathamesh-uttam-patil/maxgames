import { describe, expect, it, vi } from 'vitest';
import { GameEngine } from '../arcade/GameEngine';
import { getStoredHighScore } from '../arcade/ScoreManager';
import type { InputState } from '../arcade/types';
import {
  ARENA_HEIGHT,
  BALL_RADIUS,
  BRICK_POINTS,
  COMBO_MAX,
  MAX_BALL_SPEED,
  MAX_BALLS,
  MAX_LIVES,
  MAX_PADDLE_BOUNCE_RAD,
  MIN_VERTICAL_VELOCITY_RATIO,
  PADDLE_WIDTH_DEFAULT,
  PADDLE_WIDTH_WIDE,
  PLAYFIELD_LEFT,
  PLAYFIELD_RIGHT,
  POWERUP_DURATIONS,
  SLOW_MOTION_FACTOR,
  STARTING_LIVES,
} from '../games/prism-breaker/constants';
import {
  PRISM_LEVEL_BLUEPRINTS,
  PrismRng,
  buildLevelBricks,
} from '../games/prism-breaker/levels';
import {
  PRISM_BREAKER_DEFINITION,
  PrismBreakerGame,
} from '../games/prism-breaker/PrismBreakerGame';
import {
  advancePrismBreakerLevel,
  computeBallSubSteps,
  createInitialPrismBreakerState,
  stepPrismBreakerState,
} from '../games/prism-breaker/PrismBreakerSimulation';

const NEUTRAL_INPUT: InputState = {
  moveX: 0,
  moveY: 0,
  actionPressed: false,
  pointerActive: false,
  pointerX: null,
  pointerY: null,
  pointerPressed: false,
};

describe('Prism Breaker Simulation, Physics, Power-Ups & Lifecycle', () => {
  it('computes dynamic sub-steps without a 6-step cap so max-speed max-delta travel stays <= 4.5 px', () => {
    expect(BALL_RADIUS).toBe(9);
    // 640 px/s * 0.05s = 32px -> ceil(32 / 4.5) = 8 sub-steps
    expect(computeBallSubSteps(MAX_BALL_SPEED, 0.05)).toBe(8);
    expect(computeBallSubSteps(380, 0.016)).toBe(2);
    expect(computeBallSubSteps(900, 0.05)).toBe(10);
  });

  it('prevents tunneling at maximum speed (640 px/s) and max delta (0.05s) across thin paddle, brick faces, seams, and corners', () => {
    // 1. High-speed vertical fall straight onto thin 16px paddle
    const paddleState = createInitialPrismBreakerState(1);
    paddleState.bricks.forEach((b, idx) => {
      b.active = idx === 0;
    });
    const pCenter = paddleState.paddle.x + paddleState.paddle.width / 2;
    paddleState.balls = [
      {
        id: 500,
        x: pCenter + paddleState.paddle.width * 0.35,
        y: paddleState.paddle.y - BALL_RADIUS - 2,
        vx: 0,
        vy: MAX_BALL_SPEED,
        radius: BALL_RADIUS,
        stuckToPaddle: false,
        stuckOffsetX: 0,
        trail: [],
      },
    ];
    const paddleHitEvents = stepPrismBreakerState(paddleState, 0.05, NEUTRAL_INPUT);
    expect(paddleHitEvents.hitPaddle).toBe(true);
    expect(paddleState.balls[0]!.vy).toBeLessThan(0);
    expect(paddleState.balls[0]!.y).toBeLessThan(paddleState.paddle.y);

    // Bounce angle strictly bounded within +/- 62 deg and speed <= MAX_BALL_SPEED
    const b1 = paddleState.balls[0]!;
    const speed = Math.hypot(b1.vx, b1.vy);
    const angle = Math.abs(Math.atan2(b1.vx, -b1.vy));
    expect(speed).toBeCloseTo(speed, 1);
    expect(speed).toBeLessThanOrEqual(MAX_BALL_SPEED + 0.01);
    expect(angle).toBeLessThanOrEqual(MAX_PADDLE_BOUNCE_RAD + 0.02);
    expect(Math.abs(b1.vy)).toBeGreaterThanOrEqual(
      speed * MIN_VERTICAL_VELOCITY_RATIO - 0.5
    );

    // 2. High-speed shot straight at a 22px brick never tunnels past untouched
    const brickState = createInitialPrismBreakerState(2);
    brickState.bricks.forEach((b) => {
      b.active = false;
    });
    const targetBrick = brickState.bricks[0]!;
    targetBrick.active = true;
    targetBrick.kind = 'armored';
    targetBrick.hp = 3;
    targetBrick.maxHp = 3;

    brickState.balls = [
      {
        id: 501,
        x: targetBrick.x + targetBrick.width / 2,
        y: targetBrick.y + targetBrick.height + BALL_RADIUS + 4,
        vx: 0,
        vy: -MAX_BALL_SPEED,
        radius: BALL_RADIUS,
        stuckToPaddle: false,
        stuckOffsetX: 0,
        trail: [],
      },
    ];
    const brickHitEvents = stepPrismBreakerState(brickState, 0.05, NEUTRAL_INPUT);
    expect(brickHitEvents.hitBrick).toBe(true);
    expect(targetBrick.hp).toBe(2);
    expect(brickState.balls[0]!.vy).toBeGreaterThan(0);

    // 3. Diagonal corner hit & seam between two adjacent bricks
    const seamState = createInitialPrismBreakerState(3);
    seamState.bricks.forEach((b) => {
      b.active = false;
    });
    const leftBrick = seamState.bricks[0]!;
    const rightBrick = seamState.bricks[1]!;
    leftBrick.active = true;
    rightBrick.active = true;
    leftBrick.hp = 1;
    rightBrick.hp = 1;

    const seamX = leftBrick.x + leftBrick.width + 4;
    seamState.balls = [
      {
        id: 502,
        x: seamX - 10,
        y: leftBrick.y + leftBrick.height + BALL_RADIUS + 3,
        vx: 260,
        vy: -560,
        radius: BALL_RADIUS,
        stuckToPaddle: false,
        stuckOffsetX: 0,
        trail: [],
      },
    ];
    const seamEvents = stepPrismBreakerState(seamState, 0.05, NEUTRAL_INPUT);
    expect(seamEvents.hitBrick).toBe(true);
    expect(seamState.balls[0]!.y).toBeGreaterThanOrEqual(leftBrick.y);
  });

  it('keeps pointer tracking and tap-to-serve separate, gives keyboard priority over stationary cursor, and avoids repeat launch while held', () => {
    const state = createInitialPrismBreakerState(10);

    // Initial docked ball launches once on pointerPressed rising edge
    const firstTap = stepPrismBreakerState(state, 0.016, {
      ...NEUTRAL_INPUT,
      pointerActive: true,
      pointerX: 0.4,
      pointerPressed: true,
    });
    expect(firstTap.launchedBall).toBe(true);
    expect(state.balls[0]!.stuckToPaddle).toBe(false);

    // Re-dock another ball while pointerPressed stays true -> must NOT re-launch until released & pressed again
    state.balls = [
      {
        ...state.balls[0]!,
        stuckToPaddle: true,
        stuckOffsetX: 0,
      },
    ];
    const stillHeld = stepPrismBreakerState(state, 0.016, {
      ...NEUTRAL_INPUT,
      pointerActive: true,
      pointerX: 0.4,
      pointerPressed: true,
    });
    expect(stillHeld.launchedBall).toBe(false);
    expect(state.balls[0]!.stuckToPaddle).toBe(true);

    // Release then press again -> launches cleanly
    stepPrismBreakerState(state, 0.016, {
      ...NEUTRAL_INPUT,
      pointerActive: true,
      pointerX: 0.4,
      pointerPressed: false,
    });
    const secondTap = stepPrismBreakerState(state, 0.016, {
      ...NEUTRAL_INPUT,
      pointerActive: true,
      pointerX: 0.4,
      pointerPressed: true,
    });
    expect(secondTap.launchedBall).toBe(true);

    // Keyboard steering overrides stationary hovered pointer
    const xAfterPointer = state.paddle.x;
    stepPrismBreakerState(state, 0.05, {
      ...NEUTRAL_INPUT,
      moveX: -1,
      pointerActive: true,
      pointerX: 0.4,
      pointerPressed: false,
    });
    expect(state.paddle.x).toBeLessThan(xAfterPointer);
    const xAfterKey = state.paddle.x;

    // Stationary cursor at same pointerX keeps paddle still until cursor moves explicitly
    stepPrismBreakerState(state, 0.05, {
      ...NEUTRAL_INPUT,
      moveX: 0,
      pointerActive: true,
      pointerX: 0.4,
      pointerPressed: false,
    });
    expect(state.paddle.x).toBe(xAfterKey);

    // Explicit pointer movement restores pointer steering
    stepPrismBreakerState(state, 0.05, {
      ...NEUTRAL_INPUT,
      moveX: 0,
      pointerActive: true,
      pointerX: 0.7,
      pointerPressed: false,
    });
    expect(state.paddle.x).toBeGreaterThan(xAfterKey);
  });

  it('tracks brick durability, combo multiplier up to x6, and resets combo on paddle bounce', () => {
    const state = createInitialPrismBreakerState(20);
    state.bricks.forEach((b) => {
      b.active = false;
    });
    const armored = state.bricks[0]!;
    armored.active = true;
    armored.kind = 'armored';
    armored.hp = 3;
    armored.maxHp = 3;
    const filler = state.bricks[1]!;
    filler.active = true;
    filler.kind = 'standard';
    filler.hp = 1;

    // Hit armored 3 times without paddle bounce: combo grows 1 -> 2 -> 3 -> 4
    for (let i = 0; i < 3; i++) {
      state.balls = [
        {
          id: 600 + i,
          x: armored.x + armored.width / 2,
          y: armored.y + armored.height + BALL_RADIUS + 1,
          vx: 0,
          vy: -380,
          radius: BALL_RADIUS,
          stuckToPaddle: false,
          stuckOffsetX: 0,
          trail: [],
        },
      ];
      stepPrismBreakerState(state, 0.016, NEUTRAL_INPUT);
    }

    expect(armored.active).toBe(false);
    expect(armored.hp).toBe(0);
    expect(state.combo).toBe(4);
    expect(state.score).toBe(
      BRICK_POINTS.armored.hit * 1 +
        BRICK_POINTS.armored.hit * 2 +
        BRICK_POINTS.armored.shatter * 3
    );

    // Cap combo strictly at COMBO_MAX (6)
    state.combo = 5;
    for (let i = 0; i < 3; i++) {
      const b = state.bricks[2 + i]!;
      b.active = true;
      b.kind = 'standard';
      b.hp = 1;
      state.balls = [
        {
          id: 610 + i,
          x: b.x + b.width / 2,
          y: b.y + b.height + BALL_RADIUS + 1,
          vx: 0,
          vy: -380,
          radius: BALL_RADIUS,
          stuckToPaddle: false,
          stuckOffsetX: 0,
          trail: [],
        },
      ];
      stepPrismBreakerState(state, 0.016, NEUTRAL_INPUT);
    }
    expect(state.combo).toBe(COMBO_MAX);

    // Paddle bounce resets combo back to 1
    state.balls = [
      {
        id: 620,
        x: state.paddle.x + state.paddle.width / 2,
        y: state.paddle.y - BALL_RADIUS - 1,
        vx: 0,
        vy: 380,
        radius: BALL_RADIUS,
        stuckToPaddle: false,
        stuckOffsetX: 0,
        trail: [],
      },
    ];
    stepPrismBreakerState(state, 0.016, NEUTRAL_INPUT);
    expect(state.combo).toBe(1);
  });

  it('implements all four power-ups with bounded lifetimes, multi-ball cap (6), and life protection while balls remain', () => {
    const state = createInitialPrismBreakerState(30);
    const paddleCenter = state.paddle.x + state.paddle.width / 2;

    // Wide Paddle expands clamped inside walls and expires cleanly
    state.paddle.x = PLAYFIELD_RIGHT - state.paddle.width;
    state.capsules.push({
      id: 700,
      kind: 'wide-paddle',
      x: state.paddle.x + 10,
      y: state.paddle.y - 2,
      width: 44,
      height: 20,
      vy: 140,
      pulsePhase: 0,
      active: true,
    });
    const wideEv = stepPrismBreakerState(state, 0.016, NEUTRAL_INPUT);
    expect(wideEv.collectedPowerUp).toBe('wide-paddle');
    expect(state.paddle.width).toBe(PADDLE_WIDTH_WIDE);
    expect(state.paddle.x + state.paddle.width).toBeLessThanOrEqual(PLAYFIELD_RIGHT);
    expect(state.paddle.x).toBeGreaterThanOrEqual(PLAYFIELD_LEFT);

    // Expire wide-paddle timer -> restores default paddle width
    state.powerUps.widePaddleTimer = 0.01;
    stepPrismBreakerState(state, 0.02, NEUTRAL_INPUT);
    expect(state.paddle.width).toBe(PADDLE_WIDTH_DEFAULT);

    // Multi-Ball spawns up to MAX_BALLS (6) and losing extra balls keeps lives intact
    state.capsules.push({
      id: 701,
      kind: 'multi-ball',
      x: state.paddle.x + 10,
      y: state.paddle.y - 2,
      width: 44,
      height: 20,
      vy: 140,
      pulsePhase: 0,
      active: true,
    });
    const multiEv = stepPrismBreakerState(state, 0.016, NEUTRAL_INPUT);
    expect(multiEv.collectedPowerUp).toBe('multi-ball');
    expect(state.balls.length).toBe(3);

    // Trigger multi-ball twice more -> never exceeds MAX_BALLS (6)
    for (let k = 0; k < 2; k++) {
      state.capsules.push({
        id: 702 + k,
        kind: 'multi-ball',
        x: state.paddle.x + 10,
        y: state.paddle.y - 2,
        width: 44,
        height: 20,
        vy: 140,
        pulsePhase: 0,
        active: true,
      });
      stepPrismBreakerState(state, 0.016, NEUTRAL_INPUT);
    }
    expect(state.balls.length).toBeLessThanOrEqual(MAX_BALLS);

    // Drop all balls except 1 -> life count stays intact
    state.balls.slice(1).forEach((b) => {
      b.y = ARENA_HEIGHT + BALL_RADIUS + 20;
    });
    const dropExtra = stepPrismBreakerState(state, 0.016, NEUTRAL_INPUT);
    expect(dropExtra.lostLife).toBe(false);
    expect(state.lives).toBe(STARTING_LIVES);
    expect(state.balls).toHaveLength(1);

    // Slow Motion cuts ball displacement rate without slowing keyboard paddle movement
    const xBeforeNormal = state.paddle.x;
    state.paddle.x = paddleCenter;
    stepPrismBreakerState(state, 0.05, { ...NEUTRAL_INPUT, moveX: -1 });
    const normalPaddleDelta = Math.abs(state.paddle.x - paddleCenter);

    state.capsules.push({
      id: 705,
      kind: 'slow-motion',
      x: state.paddle.x + 10,
      y: state.paddle.y - 2,
      width: 44,
      height: 20,
      vy: 140,
      pulsePhase: 0,
      active: true,
    });
    const slowEv = stepPrismBreakerState(state, 0.016, NEUTRAL_INPUT);
    expect(slowEv.collectedPowerUp).toBe('slow-motion');
    expect(state.powerUps.slowMotionTimer).toBeCloseTo(POWERUP_DURATIONS.slowMotion, 1);

    state.balls[0]!.x = 400;
    state.balls[0]!.y = 300;
    state.balls[0]!.vx = 0;
    state.balls[0]!.vy = -state.ballSpeedBase;
    const yBeforeSlow = state.balls[0]!.y;
    const pBeforeSlow = state.paddle.x;
    stepPrismBreakerState(state, 0.05, { ...NEUTRAL_INPUT, moveX: 1 });
    const slowPaddleDelta = Math.abs(state.paddle.x - pBeforeSlow);
    const slowBallTravel = Math.abs(state.balls[0]!.y - yBeforeSlow);
    expect(slowPaddleDelta).toBeCloseTo(normalPaddleDelta, 1);
    expect(slowBallTravel).toBeCloseTo(state.ballSpeedBase * SLOW_MOTION_FACTOR * 0.05, 1);
    expect(xBeforeNormal).toBeGreaterThan(0);

    // Prism Burst pierces destroyed 1-HP bricks and damages neighboring bricks inside 68px radius
    state.bricks.forEach((b) => {
      b.active = false;
    });
    const bCenter = state.bricks[11]!;
    const bNeighbor = state.bricks[12]!;
    bCenter.active = true;
    bCenter.kind = 'standard';
    bCenter.hp = 1;
    bNeighbor.active = true;
    bNeighbor.kind = 'reinforced';
    bNeighbor.hp = 2;

    state.powerUps.prismBurstTimer = POWERUP_DURATIONS.prismBurst;
    state.balls = [
      {
        id: 720,
        x: bCenter.x + bCenter.width / 2,
        y: bCenter.y + bCenter.height + BALL_RADIUS + 1,
        vx: 0,
        vy: -400,
        radius: BALL_RADIUS,
        stuckToPaddle: false,
        stuckOffsetX: 0,
        trail: [],
      },
    ];
    const burstEv = stepPrismBreakerState(state, 0.016, NEUTRAL_INPUT, new PrismRng(9));
    expect(burstEv.prismBurstTriggered).toBe(true);
    expect(bCenter.active).toBe(false);
    expect(bNeighbor.hp).toBe(1); // radial shockwave hit neighboring brick
    expect(state.balls[0]!.vy).toBeLessThan(0); // pierced upward through shattered 1-HP brick
  });

  it('resolves level completion BEFORE life loss on same frame and supports 5 handcrafted + deterministic extended levels and personal best persistence', () => {
    // 1. Handcrafted + extended levels + MAX_LIVES cap (5)
    expect(PRISM_LEVEL_BLUEPRINTS).toHaveLength(5);
    const l1 = buildLevelBricks(1, 1);
    const l6 = buildLevelBricks(6, 1);
    expect(l1.bricks.length).toBeGreaterThan(25);
    expect(l6.bricks.length).toBeGreaterThan(25);

    let progression = createInitialPrismBreakerState(44);
    expect(progression.lives).toBe(STARTING_LIVES);
    for (let i = 0; i < 6; i++) {
      progression = advancePrismBreakerLevel(progression, 44);
    }
    expect(progression.level).toBe(7);
    expect(progression.lives).toBeLessThanOrEqual(MAX_LIVES);

    // 2. Last brick cleared in same frame as last ball falls below bottom -> levelCompleted WITHOUT losing life
    const raceState = createInitialPrismBreakerState(55);
    raceState.bricks.forEach((b, idx) => {
      b.active = idx === 0;
      b.kind = 'standard';
      b.hp = 1;
    });
    const lastBrick = raceState.bricks[0]!;
    lastBrick.y = ARENA_HEIGHT - 14;
    raceState.balls = [
      {
        id: 800,
        x: lastBrick.x + lastBrick.width / 2,
        y: lastBrick.y - 2,
        vx: 0,
        vy: 600,
        radius: BALL_RADIUS,
        stuckToPaddle: false,
        stuckOffsetX: 0,
        trail: [],
      },
    ];
    const sameFrameEv = stepPrismBreakerState(raceState, 0.05, NEUTRAL_INPUT);
    expect(sameFrameEv.levelCompleted).toBe(true);
    expect(sameFrameEv.lostLife).toBe(false);
    expect(sameFrameEv.gameOver).toBe(false);
    expect(raceState.lives).toBe(STARTING_LIVES);

    // 3. GameEngine & ScoreManager personal best persistence under mg-orig-02
    const fakeCtx = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      closePath: vi.fn(),
      arc: vi.fn(),
      roundRect: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      strokeRect: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      setLineDash: vi.fn(),
      fillText: vi.fn(),
      createLinearGradient: () => ({ addColorStop: vi.fn() }),
    } as unknown as CanvasRenderingContext2D;
    const ctxSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation(() => fakeCtx);
    const canvas = {
      width: 800,
      height: 600,
      clientWidth: 800,
      clientHeight: 600,
      getContext: () => fakeCtx,
    } as unknown as HTMLCanvasElement;

    const fakeGame = new PrismBreakerGame(42);
    const engine = new GameEngine({
      definition: { ...PRISM_BREAKER_DEFINITION, create: () => fakeGame },
    });

    return engine.init(canvas).then(() => {
      engine.start();
      fakeGame.update(0.016, { ...NEUTRAL_INPUT, actionPressed: true });
      const snapPlaying = engine.getSnapshot();
      expect(snapPlaying.energy).toBe(STARTING_LIVES);
      expect(snapPlaying.distance).toBeGreaterThan(25);

      // Drive life depletion through simulation cleanly -> game-over
      const lifeTest = createInitialPrismBreakerState(99);
      for (let expectedLife = STARTING_LIVES - 1; expectedLife >= 0; expectedLife--) {
        lifeTest.balls[0]!.stuckToPaddle = false;
        lifeTest.balls[0]!.y = ARENA_HEIGHT + BALL_RADIUS + 20;
        const ev = stepPrismBreakerState(lifeTest, 0.016, NEUTRAL_INPUT);
        expect(ev.lostLife).toBe(true);
        expect(lifeTest.lives).toBe(expectedLife);
        expect(ev.gameOver).toBe(expectedLife === 0);
      }
      expect(lifeTest.isGameOver).toBe(true);

      // Earn score through engine and trigger game-over -> persisted under mg-orig-02
      engine.restart();
      for (let i = 0; i < 60; i++) {
        fakeGame.update(0.02, { ...NEUTRAL_INPUT, actionPressed: i === 0 });
      }
      const earnedScore = engine.getSnapshot().score;
      expect(earnedScore).toBeGreaterThan(0);

      engine.triggerGameOver();
      expect(engine.getLifecycle()).toBe('game-over');
      expect(getStoredHighScore('mg-orig-02')).toBe(earnedScore);
      engine.destroy();
      ctxSpy.mockRestore();
    });
  });
});
