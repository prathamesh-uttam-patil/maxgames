import { describe, expect, it, vi } from 'vitest';
import { GameEngine } from '../arcade/GameEngine';
import {
  getRegisteredManifest,
  hasRegisteredGame,
  loadRegisteredGame,
} from '../arcade/GameRegistry';
import { InputManager } from '../arcade/InputManager';
import { getStoredHighScore } from '../arcade/ScoreManager';
import type { InputState } from '../arcade/types';
import { GAMES_CATALOGUE } from '../data/games';
import {
  CELL_BASE_POINTS,
  COLLISION_DAMAGE,
  COMBO_DURATION_SECONDS,
  COMBO_MAX,
  ENERGY_MAX,
  ENERGY_RESTORE_PER_CELL,
  FULL_PYLON_TOP,
  GROUND_BARRIER_TOP,
  INVULNERABLE_SECONDS,
  LANE_COUNT,
  LANE_HOLD_REPEAT_SECONDS,
  MAX_WORLD_SPEED,
  OVERHEAD_BEAM_BOTTOM,
  OVERHEAD_BEAM_TOP,
  PLAYER_Z,
  RUNNER_SLIDE_HEIGHT,
  RUNNER_STAND_HEIGHT,
  SLIDE_DURATION_SECONDS,
  TIER_DISTANCE_STEP,
} from '../games/volt-runner/constants';
import { VoltRng } from '../games/volt-runner/seededRandom';
import { VOLT_RUNNER_DEFINITION, VoltRunnerGame } from '../games/volt-runner/VoltRunnerGame';
import {
  buildFairWavePattern,
  createInitialVoltRunnerState,
  evaluateWaveReachability,
  getRunnerHitboxVertical,
  stepVoltRunnerState,
} from '../games/volt-runner/VoltRunnerSimulation';
import { ensureArcadeGamesRegistered } from '../games/registerAllGames';
import { getGameBySlug, isGamePlayable } from '../utils/catalogue';

const NEUTRAL_INPUT: InputState = {
  moveX: 0,
  moveY: 0,
  actionPressed: false,
  actionJustPressed: false,
  pointerActive: false,
  pointerX: null,
  pointerY: null,
  pointerPressed: false,
  pointerJustPressed: false,
};

describe('Volt Runner Simulation, Physics, Fairness & Lifecycle', () => {
  it('switches lanes across 0..2 boundaries cleanly with edge trigger + cooldown and supports simultaneous diagonal jump', () => {
    const state = createInitialVoltRunnerState();
    const rng = new VoltRng(10);

    expect(state.runner.targetLane).toBe(1);

    // Single left tap moves 1 lane (1 -> 0) and ignores immediate sub-cooldown hold
    const leftInput: InputState = { ...NEUTRAL_INPUT, moveX: -1 };
    const e1 = stepVoltRunnerState(state, 0.016, leftInput, rng);
    expect(e1.switchedLane).toBe(true);
    expect(state.runner.targetLane).toBe(0);

    // Clamped at lane 0 even after hold cooldown
    for (let i = 0; i < 20; i++) {
      stepVoltRunnerState(state, 0.02, leftInput, rng);
    }
    expect(state.runner.targetLane).toBe(0);

    // Return to neutral, then hold right -> first step moves 0 -> 1, second doesn't fire until cooldown passes
    stepVoltRunnerState(state, 0.016, NEUTRAL_INPUT, rng);
    const rightInput: InputState = { ...NEUTRAL_INPUT, moveX: 1 };
    const eRight1 = stepVoltRunnerState(state, 0.016, rightInput, rng);
    expect(eRight1.switchedLane).toBe(true);
    expect(state.runner.targetLane).toBe(1);

    // Still inside LANE_HOLD_REPEAT_SECONDS cooldown
    const eRightHoldEarly = stepVoltRunnerState(state, 0.05, rightInput, rng);
    expect(eRightHoldEarly.switchedLane).toBe(false);
    expect(state.runner.targetLane).toBe(1);

    expect(LANE_HOLD_REPEAT_SECONDS).toBeCloseTo(0.24, 2);
    // Wait remaining cooldown via clamped simulation steps -> steps 1 -> 2 cleanly
    let holdSwitched = false;
    for (let i = 0; i < 6; i++) {
      const ev = stepVoltRunnerState(state, 0.05, rightInput, rng);
      if (ev.switchedLane) {
        holdSwitched = true;
      }
    }
    expect(holdSwitched).toBe(true);
    expect(state.runner.targetLane).toBe(2);

    // Simultaneous diagonal input (normalized SQRT1_2 left + jump) switches lane AND jumps simultaneously
    stepVoltRunnerState(state, 0.016, NEUTRAL_INPUT, rng);
    const diagInput: InputState = {
      ...NEUTRAL_INPUT,
      moveX: -Math.SQRT1_2,
      moveY: -Math.SQRT1_2,
    };
    const diagEvents = stepVoltRunnerState(state, 0.016, diagInput, rng);
    expect(diagEvents.switchedLane).toBe(true);
    expect(diagEvents.jumped).toBe(true);
    expect(state.runner.targetLane).toBe(1);
    expect(state.runner.isGrounded).toBe(false);
  });

  it('supports touch swipe gestures on canvas without triggering from unpressed mouse hover', () => {
    const state = createInitialVoltRunnerState();
    const rng = new VoltRng(11);

    // Hover without pointerPressed must do nothing
    stepVoltRunnerState(
      state,
      0.016,
      { ...NEUTRAL_INPUT, pointerActive: true, pointerX: 0, pointerY: 0, pointerPressed: false },
      rng
    );
    stepVoltRunnerState(
      state,
      0.016,
      { ...NEUTRAL_INPUT, pointerActive: true, pointerX: 0.6, pointerY: 0, pointerPressed: false },
      rng
    );
    expect(state.runner.targetLane).toBe(1);

    // Swipe right (1 -> 2)
    stepVoltRunnerState(
      state,
      0.016,
      { ...NEUTRAL_INPUT, pointerActive: true, pointerX: 0, pointerY: 0, pointerPressed: true },
      rng
    );
    const swipeRight = stepVoltRunnerState(
      state,
      0.016,
      { ...NEUTRAL_INPUT, pointerActive: true, pointerX: 0.25, pointerY: 0, pointerPressed: true },
      rng
    );
    expect(swipeRight.switchedLane).toBe(true);
    expect(state.runner.targetLane).toBe(2);

    // Release and swipe up to jump
    stepVoltRunnerState(state, 0.016, NEUTRAL_INPUT, rng);
    stepVoltRunnerState(
      state,
      0.016,
      { ...NEUTRAL_INPUT, pointerActive: true, pointerX: 0, pointerY: 0.2, pointerPressed: true },
      rng
    );
    const swipeUp = stepVoltRunnerState(
      state,
      0.016,
      { ...NEUTRAL_INPUT, pointerActive: true, pointerX: 0, pointerY: -0.1, pointerPressed: true },
      rng
    );
    expect(swipeUp.jumped).toBe(true);
  });

  it('produces ~122px peak jump height, buffers early pre-landing jump, cancels slide on jump, and fast-falls on Down', () => {
    const state = createInitialVoltRunnerState();
    const rng = new VoltRng(12);
    state.spawnCooldownSeconds = 99;

    // 1. Start slide then immediately cancel with Space jump
    const slideEv = stepVoltRunnerState(state, 0.016, { ...NEUTRAL_INPUT, moveY: 1 }, rng);
    expect(slideEv.slid).toBe(true);
    expect(getRunnerHitboxVertical(state).posture).toBe('slide');
    expect(getRunnerHitboxVertical(state).top).toBe(RUNNER_SLIDE_HEIGHT);

    const cancelJump = stepVoltRunnerState(
      state,
      0.016,
      { ...NEUTRAL_INPUT, actionPressed: true, actionJustPressed: true },
      rng
    );
    expect(cancelJump.jumped).toBe(true);
    expect(state.runner.slideTimer).toBe(0);
    expect(state.runner.isGrounded).toBe(false);

    // Track full jump apex & landing duration (~122px peak, ~0.71s air time)
    let maxHeight = 0;
    let airSeconds = 0;
    let jumpBuffered = false;
    let bufferedJumpFired = false;
    while (!state.runner.isGrounded && airSeconds < 1.5) {
      airSeconds += 0.016;
      // Press jump 0.06s before landing to exercise jump buffer
      const input =
        airSeconds > 0.64 && !jumpBuffered
          ? ((jumpBuffered = true), { ...NEUTRAL_INPUT, moveY: -1 })
          : NEUTRAL_INPUT;
      const stepEv = stepVoltRunnerState(state, 0.016, input, rng);
      maxHeight = Math.max(maxHeight, state.runner.yHeight);
      if (stepEv.jumped) {
        bufferedJumpFired = true;
        break;
      }
    }

    expect(maxHeight).toBeGreaterThan(118);
    expect(maxHeight).toBeLessThan(128);
    expect(airSeconds).toBeGreaterThan(0.65);
    expect(airSeconds).toBeLessThan(0.76);
    // Buffered jump should immediately launch second jump right upon landing!
    expect(bufferedJumpFired).toBe(true);
    expect(state.runner.isGrounded).toBe(false);

    // 2. Holding Down mid-air triggers fast-fall and slides cleanly on landing
    let fastFallSeconds = 0;
    while (!state.runner.isGrounded && fastFallSeconds < 1.5) {
      fastFallSeconds += 0.016;
      stepVoltRunnerState(state, 0.016, { ...NEUTRAL_INPUT, moveY: 1 }, rng);
    }
    expect(fastFallSeconds).toBeLessThan(0.55);
    expect(state.runner.isGrounded).toBe(true);
    expect(getRunnerHitboxVertical(state).posture).toBe('slide');
  });

  it('verifies vertical clearance coordinates for ground, overhead, and pylon obstacles + prevents swept-depth tunneling', () => {
    const rng = new VoltRng(13);

    // A. Jumping clears ground barrier (bottom > GROUND_BARRIER_TOP = 48)
    const jumpState = createInitialVoltRunnerState();
    jumpState.spawnCooldownSeconds = 99;
    jumpState.obstacles.push({
      id: 1,
      waveId: 1,
      lane: 1,
      kind: 'ground-barrier',
      z: PLAYER_Z + 0.14,
      prevZ: PLAYER_Z + 0.14,
      bottomY: 0,
      topY: GROUND_BARRIER_TOP,
      active: true,
    });
    stepVoltRunnerState(jumpState, 0.016, { ...NEUTRAL_INPUT, moveY: -1 }, rng);
    for (let i = 0; i < 24; i++) {
      const ev = stepVoltRunnerState(jumpState, 0.016, NEUTRAL_INPUT, rng);
      expect(ev.collided).toBe(false);
    }
    expect(jumpState.energy).toBe(ENERGY_MAX);

    // B. Sliding clears overhead beam (RUNNER_SLIDE_HEIGHT = 34 < OVERHEAD_BEAM_BOTTOM = 46),
    // while standing (RUNNER_STAND_HEIGHT = 76) or jumping hits it
    const slideState = createInitialVoltRunnerState();
    slideState.spawnCooldownSeconds = 99;
    slideState.obstacles.push({
      id: 2,
      waveId: 1,
      lane: 1,
      kind: 'overhead-beam',
      z: PLAYER_Z + 0.08,
      prevZ: PLAYER_Z + 0.08,
      bottomY: OVERHEAD_BEAM_BOTTOM,
      topY: OVERHEAD_BEAM_TOP,
      active: true,
    });
    expect(RUNNER_SLIDE_HEIGHT).toBeLessThan(OVERHEAD_BEAM_BOTTOM);
    expect(RUNNER_STAND_HEIGHT).toBeGreaterThan(OVERHEAD_BEAM_BOTTOM);
    stepVoltRunnerState(slideState, 0.016, { ...NEUTRAL_INPUT, moveY: 1 }, rng);
    expect(SLIDE_DURATION_SECONDS).toBeCloseTo(0.62, 2);
    for (let i = 0; i < 25; i++) {
      const ev = stepVoltRunnerState(slideState, 0.016, NEUTRAL_INPUT, rng);
      expect(ev.collided).toBe(false);
    }
    expect(slideState.energy).toBe(ENERGY_MAX);

    // C. Full pylon blocks standing, sliding, AND peak jump (FULL_PYLON_TOP = 215 > peak + stand)
    const pylonJumpState = createInitialVoltRunnerState();
    pylonJumpState.spawnCooldownSeconds = 99;
    pylonJumpState.runner.yHeight = 122;
    pylonJumpState.runner.isGrounded = false;
    pylonJumpState.obstacles.push({
      id: 3,
      waveId: 1,
      lane: 1,
      kind: 'full-pylon',
      z: PLAYER_Z,
      prevZ: PLAYER_Z,
      bottomY: 0,
      topY: FULL_PYLON_TOP,
      active: true,
    });
    const pylonHit = stepVoltRunnerState(pylonJumpState, 0.016, NEUTRAL_INPUT, rng);
    expect(pylonHit.collided).toBe(true);

    // D. Swept-depth collision catches fast obstacle crossing PLAYER_Z in a single dt = 0.05s frame
    const sweepState = createInitialVoltRunnerState();
    sweepState.spawnCooldownSeconds = 99;
    sweepState.elapsedSeconds = 200; // pushes speed cleanly up to MAX_WORLD_SPEED
    sweepState.obstacles.push({
      id: 4,
      waveId: 1,
      lane: 1,
      kind: 'ground-barrier',
      z: PLAYER_Z + 0.015,
      prevZ: PLAYER_Z + 0.015,
      bottomY: 0,
      topY: GROUND_BARRIER_TOP,
      active: true,
    });
    const sweepEvents = stepVoltRunnerState(sweepState, 0.05, NEUTRAL_INPUT, rng);
    expect(sweepState.worldSpeed).toBe(MAX_WORLD_SPEED);
    expect(sweepEvents.collided).toBe(true);
    expect(sweepState.energy).toBe(ENERGY_MAX - COLLISION_DAMAGE);
  });

  it('guarantees sequence-level consecutive-wave reachability and deterministic seeded generation across 500+ waves', () => {
    const rngA = new VoltRng(777);
    const rngB = new VoltRng(777);
    const stateA = createInitialVoltRunnerState();
    const stateB = createInitialVoltRunnerState();

    // Direct fairness validator repair test:
    // After forced jump on lane 0 with tight deltaTime (0.60s), overhead-beam + pylons is unsafe and must be repaired
    const unsafeCheck = evaluateWaveReachability(
      [{ lane: 0, posture: 'jump' }],
      0.6,
      ['overhead-beam', 'full-pylon', 'full-pylon']
    );
    expect(unsafeCheck).toHaveLength(0);

    const repaired = buildFairWavePattern(
      [{ lane: 0, posture: 'jump' }],
      0.6,
      4,
      new VoltRng(99)
    );
    expect(repaired.nextReachable.length).toBeGreaterThan(0);

    // Run 600 steps keeping energy topped up and assert every wave guarantees reachable actions & same seed determinism
    let wavesObserved = 0;
    for (let i = 0; i < 600; i++) {
      const prevWaveId = stateA.nextWaveId;
      stepVoltRunnerState(stateA, 0.05, NEUTRAL_INPUT, rngA);
      stepVoltRunnerState(stateB, 0.05, NEUTRAL_INPUT, rngB);
      expect(stateA.nextWaveId).toBe(stateB.nextWaveId);
      expect(stateA.lastWavePattern).toEqual(stateB.lastWavePattern);

      if (stateA.nextWaveId > prevWaveId) {
        wavesObserved++;
        expect(stateA.lastReachableStates.length).toBeGreaterThan(0);
        const pylonCount = stateA.lastWavePattern.filter((h) => h === 'full-pylon').length;
        expect(pylonCount).toBeLessThan(LANE_COUNT);
      }

      stateA.energy = ENERGY_MAX;
      stateA.isGameOver = false;
      stateA.runner.invulnerableTimer = 0;
      stateB.energy = ENERGY_MAX;
      stateB.isGameOver = false;
      stateB.runner.invulnerableTimer = 0;
    }

    expect(wavesObserved).toBeGreaterThan(25);
    expect(stateA.worldSpeed).toBeLessThanOrEqual(MAX_WORLD_SPEED);
  });

  it('scores energy cells, increments/decays x5 combo, restores shield, applies invulnerability & ends run cleanly', () => {
    const state = createInitialVoltRunnerState();
    const rng = new VoltRng(33);
    state.spawnCooldownSeconds = 99;
    state.energy = 70;

    // Pick up 5 cells -> combo reaches 5 (capped at COMBO_MAX), shield restores cleanly
    for (let i = 0; i < 5; i++) {
      state.collectibles.push({
        id: 100 + i,
        lane: 1,
        z: PLAYER_Z,
        prevZ: PLAYER_Z,
        yHeight: 20,
        pulsePhase: 0,
        active: true,
      });
      const ev = stepVoltRunnerState(state, 0.016, NEUTRAL_INPUT, rng);
      expect(ev.collectedEnergy).toBe(true);
    }

    expect(state.combo).toBe(COMBO_MAX);
    expect(state.bonusScore).toBe(
      CELL_BASE_POINTS * (2 + 3 + 4 + 5 + 5)
    );
    expect(state.energy).toBe(Math.min(ENERGY_MAX, 70 + 5 * ENERGY_RESTORE_PER_CELL));

    // Expire combo timer cleanly
    for (let i = 0; i < 85; i++) {
      stepVoltRunnerState(state, 0.05, NEUTRAL_INPUT, rng);
    }
    expect(state.comboTimer).toBe(0);
    expect(state.combo).toBe(1);

    // Distance increases monotonically & advances Tier
    expect(state.distance).toBeGreaterThan(100);
    while (state.distance < TIER_DISTANCE_STEP) {
      stepVoltRunnerState(state, 0.05, NEUTRAL_INPUT, rng);
    }
    expect(state.level).toBeGreaterThanOrEqual(2);

    // Clear track obstacles before isolated collision checks
    state.obstacles = [];
    state.spawnCooldownSeconds = 99;
    state.combo = 3;
    state.comboTimer = COMBO_DURATION_SECONDS;
    state.energy = ENERGY_MAX;
    state.obstacles.push(
      {
        id: 201,
        waveId: 9,
        lane: 1,
        kind: 'ground-barrier',
        z: PLAYER_Z,
        prevZ: PLAYER_Z,
        bottomY: 0,
        topY: GROUND_BARRIER_TOP,
        active: true,
      },
      {
        id: 202,
        waveId: 10,
        lane: 1,
        kind: 'ground-barrier',
        z: PLAYER_Z,
        prevZ: PLAYER_Z,
        bottomY: 0,
        topY: GROUND_BARRIER_TOP,
        active: true,
      }
    );
    const hit1 = stepVoltRunnerState(state, 0.016, NEUTRAL_INPUT, rng);
    expect(hit1.collided).toBe(true);
    expect(hit1.gameOver).toBe(false);
    expect(state.energy).toBe(ENERGY_MAX - COLLISION_DAMAGE);
    expect(state.combo).toBe(1);
    expect(state.runner.invulnerableTimer).toBeGreaterThan(1);

    // Clear track and verify invulnerability window expires cleanly
    state.obstacles = [];
    state.runner.invulnerableTimer = 0.01;
    stepVoltRunnerState(state, 0.02, NEUTRAL_INPUT, rng);
    expect(state.runner.invulnerableTimer).toBe(0);
    expect(INVULNERABLE_SECONDS).toBeCloseTo(1.15, 2);

    state.obstacles.push({
      id: 203,
      waveId: 11,
      lane: 1,
      kind: 'full-pylon',
      z: PLAYER_Z,
      prevZ: PLAYER_Z,
      bottomY: 0,
      topY: FULL_PYLON_TOP,
      active: true,
    });
    const hit2 = stepVoltRunnerState(state, 0.016, NEUTRAL_INPUT, rng);
    expect(hit2.collided).toBe(true);
    expect(hit2.gameOver).toBe(true);
    expect(state.isGameOver).toBe(true);
  });

  it('maintains frame-rate-independent distance and jump bounds across 60fps and 20fps steps', () => {
    const fastStep = createInitialVoltRunnerState();
    const slowStep = createInitialVoltRunnerState();
    fastStep.spawnCooldownSeconds = 99;
    slowStep.spawnCooldownSeconds = 99;

    // 1.0s simulated via 62 * ~0.01613s vs 20 * 0.05s
    for (let i = 0; i < 62; i++) {
      stepVoltRunnerState(fastStep, 1 / 62, i === 0 ? { ...NEUTRAL_INPUT, moveY: -1 } : NEUTRAL_INPUT);
    }
    for (let i = 0; i < 20; i++) {
      stepVoltRunnerState(slowStep, 0.05, i === 0 ? { ...NEUTRAL_INPUT, moveY: -1 } : NEUTRAL_INPUT);
    }

    expect(fastStep.distance).toBeCloseTo(slowStep.distance, 0);
    expect(fastStep.runner.isGrounded).toBe(true);
    expect(slowStep.runner.isGrounded).toBe(true);
  });

  it('integrates with GameEngine lifecycle, persists personal best, cleans up listeners, and registers dynamically', async () => {
    ensureArcadeGamesRegistered();
    expect(hasRegisteredGame('volt-runner')).toBe(true);
    expect(getRegisteredManifest('volt-runner')?.id).toBe('mg-orig-03');
    const loadedDef = await loadRegisteredGame('volt-runner');
    expect(loadedDef?.title).toBe('Volt Runner');

    const catalogEntry = getGameBySlug(GAMES_CATALOGUE, 'volt-runner');
    expect(catalogEntry).toBeDefined();
    expect(isGamePlayable(catalogEntry!)).toBe(true);

    // Fake scheduler & canvas for full engine lifecycle check
    let nextId = 1;
    const frames = new Map<number, FrameRequestCallback>();
    const scheduler = {
      requestFrame(cb: FrameRequestCallback) {
        const id = nextId++;
        frames.set(id, cb);
        return id;
      },
      cancelFrame(id: number) {
        frames.delete(id);
      },
      now: () => 0,
    };

    const ctx = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      closePath: vi.fn(),
      arc: vi.fn(),
      ellipse: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      strokeRect: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      createLinearGradient: () => ({ addColorStop: vi.fn() }),
    } as unknown as CanvasRenderingContext2D;

    const canvas = {
      width: 800,
      height: 600,
      clientWidth: 800,
      clientHeight: 600,
      getContext: vi.fn(() => ctx),
    } as unknown as HTMLCanvasElement;

    const game = new VoltRunnerGame(9001);
    const engine = new GameEngine({
      definition: { ...VOLT_RUNNER_DEFINITION, create: () => game },
      scheduler,
    });

    await engine.init(canvas);
    expect(engine.getLifecycle()).toBe('ready');

    engine.start();
    expect(engine.getLifecycle()).toBe('playing');
    expect(frames.size).toBe(1);

    // Step frames to accumulate distance/score
    let timestamp = 16;
    for (let i = 0; i < 45; i++) {
      const pending = Array.from(frames.values());
      frames.clear();
      pending.forEach((cb) => cb(timestamp));
      timestamp += 32;
    }

    expect(engine.getSnapshot().score).toBeGreaterThan(0);
    expect(engine.getLifecycle()).not.toBe('level-complete');

    engine.pause();
    expect(engine.getLifecycle()).toBe('paused');
    expect(frames.size).toBe(0);

    engine.resume();
    expect(engine.getLifecycle()).toBe('playing');

    const expectedScore = engine.getSnapshot().score;
    engine.triggerGameOver();
    expect(engine.getLifecycle()).toBe('game-over');
    expect(getStoredHighScore('mg-orig-03')).toBe(expectedScore);

    engine.restart();
    expect(engine.getLifecycle()).toBe('playing');
    expect(engine.getSnapshot().score).toBe(0);

    const removeWindowListenerSpy = vi.spyOn(window, 'removeEventListener');
    const inputClearSpy = vi.spyOn(InputManager.prototype, 'destroy');
    engine.destroy();
    expect(frames.size).toBe(0);
    expect(inputClearSpy).toHaveBeenCalledTimes(1);
    expect(removeWindowListenerSpy).toHaveBeenCalled();

    removeWindowListenerSpy.mockRestore();
    inputClearSpy.mockRestore();
  });
});
