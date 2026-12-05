import { describe, expect, it, vi } from 'vitest';
import { GameEngine } from '../arcade/GameEngine';
import { getStoredHighScore } from '../arcade/ScoreManager';
import type { InputState } from '../arcade/types';
import {
  ARENA_WIDTH,
  ENERGY_DAMAGE_PER_HIT,
  ENERGY_MAX,
  LANE_COUNT,
  PLAYER_MAX_Y,
  PLAYER_MIN_Y,
  TRACK_LEFT,
  TRACK_RIGHT,
} from '../games/neon-drift/constants';
import { NEON_DRIFT_DEFINITION, NeonDriftGame } from '../games/neon-drift/NeonDriftGame';
import {
  createInitialNeonDriftState,
  stepNeonDriftState,
} from '../games/neon-drift/NeonDriftSimulation';
import { SeededRng } from '../games/neon-drift/seededRandom';

const NEUTRAL_INPUT: InputState = {
  moveX: 0,
  moveY: 0,
  actionPressed: false,
  pointerActive: false,
  pointerX: null,
  pointerY: null,
};

describe('Neon Drift Simulation & Game Lifecycle (Step 2)', () => {
  it('initializes clean starting state and clamps player inside highway track boundaries', () => {
    const state = createInitialNeonDriftState();
    const rng = new SeededRng(42);

    expect(state.player.x).toBe(ARENA_WIDTH / 2);
    expect(state.energy).toBe(ENERGY_MAX);
    expect(state.score).toBe(0);
    expect(state.level).toBe(1);
    expect(state.isGameOver).toBe(false);

    // Hold hard left and up repeatedly -> clamped strictly inside track rails & vertical bounds
    const leftUpInput: InputState = { ...NEUTRAL_INPUT, moveX: -1, moveY: -1 };
    for (let i = 0; i < 120; i++) {
      stepNeonDriftState(state, 0.016, leftUpInput, rng);
    }
    expect(state.player.x).toBeGreaterThanOrEqual(TRACK_LEFT);
    expect(state.player.y).toBeGreaterThanOrEqual(PLAYER_MIN_Y);

    // Hold hard right and down repeatedly -> clamped inside right rail & lower bound
    const rightDownInput: InputState = { ...NEUTRAL_INPUT, moveX: 1, moveY: 1 };
    for (let i = 0; i < 180; i++) {
      stepNeonDriftState(state, 0.016, rightDownInput, rng);
    }
    expect(state.player.x).toBeLessThanOrEqual(TRACK_RIGHT);
    expect(state.player.y).toBeLessThanOrEqual(PLAYER_MAX_Y);
  });

  it('spawns deterministic waves with guaranteed safe lanes and no unavoidable obstacles', () => {
    const state = createInitialNeonDriftState();
    const rng = new SeededRng(1001);
    let maxWaveObs = 0;

    for (let step = 0; step < 600; step++) {
      const beforeWave = state.waveCount;
      stepNeonDriftState(state, 0.04, NEUTRAL_INPUT, rng);
      if (state.waveCount > beforeWave) {
        // Count newly spawned hazards near top of screen (y < 0)
        const newestWave = state.obstacles.filter((o) => o.y < 0);
        maxWaveObs = Math.max(maxWaveObs, newestWave.length);
        expect(newestWave.length).toBeLessThan(LANE_COUNT);
      }
      // Keep energy from ending simulation early during corridor inspection
      state.energy = ENERGY_MAX;
      state.isGameOver = false;
      state.player.invulnerableTimer = 0;
    }

    expect(state.waveCount).toBeGreaterThan(8);
    expect(maxWaveObs).toBeGreaterThanOrEqual(1);
    expect(maxWaveObs).toBeLessThanOrEqual(LANE_COUNT - 1);
  });

  it('scores collectible energy pickups, advances difficulty tiers, and triggers game over after barrier impacts', () => {
    const state = createInitialNeonDriftState();
    const rng = new SeededRng(77);

    state.energy = 80;
    state.collectibles.push({
      id: 99,
      x: state.player.x,
      y: state.player.y,
      radius: 14,
      pulsePhase: 0,
      active: true,
    });

    const pickupEvents = stepNeonDriftState(state, 0.016, NEUTRAL_INPUT, rng);
    expect(pickupEvents.collectedEnergy).toBe(true);
    expect(state.combo).toBe(2);
    expect(state.energy).toBe(95);
    expect(state.bonusScore).toBe(150);

    // Advance survival time & distance -> speed & tier level rise
    const startSpeed = state.scrollSpeed;
    for (let i = 0; i < 220; i++) {
      stepNeonDriftState(state, 0.04, NEUTRAL_INPUT, rng);
      state.player.invulnerableTimer = 0;
      state.energy = 100;
    }
    expect(state.scrollSpeed).toBeGreaterThan(startSpeed);
    expect(state.level).toBeGreaterThanOrEqual(2);

    // First direct obstacle impact reduces shield without ending run yet
    state.energy = 100;
    state.player.invulnerableTimer = 0;
    state.obstacles.push({
      id: 201,
      kind: 'barrier',
      x: state.player.x - 20,
      y: state.player.y - 10,
      width: 40,
      height: 24,
      vx: 0,
      swayPhase: 0,
      swayAmplitude: 0,
      baseX: state.player.x - 20,
      active: true,
    });

    const firstHit = stepNeonDriftState(state, 0.016, NEUTRAL_INPUT, rng);
    expect(firstHit.collided).toBe(true);
    expect(firstHit.gameOver).toBe(false);
    expect(state.energy).toBe(100 - ENERGY_DAMAGE_PER_HIT);
    expect(state.combo).toBe(1);

    // Second impact once invulnerability clears triggers fatal game over
    state.player.invulnerableTimer = 0;
    state.obstacles.push({
      id: 202,
      kind: 'barrier',
      x: state.player.x - 20,
      y: state.player.y - 10,
      width: 40,
      height: 24,
      vx: 0,
      swayPhase: 0,
      swayAmplitude: 0,
      baseX: state.player.x - 20,
      active: true,
    });

    const fatalHit = stepNeonDriftState(state, 0.016, NEUTRAL_INPUT, rng);
    expect(fatalHit.collided).toBe(true);
    expect(fatalHit.gameOver).toBe(true);
    expect(state.energy).toBe(0);
    expect(state.isGameOver).toBe(true);
  });

  it('restarts cleanly and updates personal best through GameEngine', async () => {
    const callbacks = new Map<number, FrameRequestCallback>();
    let frameId = 1;
    const scheduler = {
      requestFrame: (cb: FrameRequestCallback) => {
        const id = frameId++;
        callbacks.set(id, cb);
        return id;
      },
      cancelFrame: (id: number) => {
        callbacks.delete(id);
      },
      now: () => 0,
    };

    const ctx = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      fillRect: vi.fn(),
      fillRectStyle: '#000',
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      closePath: vi.fn(),
      arc: vi.fn(),
      roundRect: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      setLineDash: vi.fn(),
      createLinearGradient: () => ({ addColorStop: vi.fn() }),
    } as unknown as CanvasRenderingContext2D;

    const canvas = {
      width: 800,
      height: 600,
      clientWidth: 800,
      clientHeight: 600,
      getContext: () => ctx,
    } as unknown as HTMLCanvasElement;

    const engine = new GameEngine({
      definition: {
        ...NEON_DRIFT_DEFINITION,
        create: () => new NeonDriftGame(999),
      },
      scheduler,
    });

    await engine.init(canvas);
    engine.start();

    let ts = 100;
    for (let i = 0; i < 40; i++) {
      ts += 32;
      const pending = Array.from(callbacks.values());
      callbacks.clear();
      for (const cb of pending) {
        cb(ts);
      }
    }

    const activeSnapshot = engine.getSnapshot();
    expect(activeSnapshot.score).toBeGreaterThan(0);
    expect(activeSnapshot.distance).toBeGreaterThan(0);

    engine.triggerGameOver();
    const overSnapshot = engine.getSnapshot();
    expect(overSnapshot.lifecycle).toBe('game-over');
    expect(overSnapshot.bestScore).toBe(overSnapshot.score);
    expect(getStoredHighScore(NEON_DRIFT_DEFINITION.id)).toBe(overSnapshot.score);

    engine.restart();
    const restarted = engine.getSnapshot();
    expect(restarted.lifecycle).toBe('playing');
    expect(restarted.score).toBe(0);
    expect(restarted.distance).toBe(0);
    expect(restarted.bestScore).toBe(overSnapshot.score);

    engine.destroy();
  });
});
