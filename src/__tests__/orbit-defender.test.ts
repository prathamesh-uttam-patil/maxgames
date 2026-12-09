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
  ARENA_WIDTH,
  CENTER_X,
  CENTER_Y,
  COMBO_MAX,
  CORE_MAX_HEALTH,
  CORE_RADIUS,
  ENEMY_STATS,
  FIRE_COOLDOWN_SECONDS,
  MAX_ENEMIES,
  MAX_ENEMY_SPEED_MULTIPLIER,
  MAX_PARTICLES,
  MAX_PROJECTILES,
  MAX_SHOCKWAVES,
  MIN_INTERCEPTOR_ARRIVAL_SECONDS,
  ORBIT_ANGULAR_SPEED,
  ORBIT_RADIUS,
  PLAYER_INVULNERABLE_SECONDS,
  PROJECTILE_RADIUS,
  PROJECTILE_SPEED,
  PULSE_CHARGE_PER_KILL,
  PULSE_COOLDOWN_SECONDS,
  PULSE_COST,
  PULSE_START_CHARGE,
  SPAWN_RADIUS,
  SPLIT_MIN_RADIUS,
  WAVE_BREATHER_SECONDS,
  WAVE_CORE_REPAIR,
} from '../games/orbit-defender/constants';
import {
  ORBIT_DEFENDER_DEFINITION,
  OrbitDefenderGame,
} from '../games/orbit-defender/OrbitDefenderGame';
import {
  canInterceptThreatSet,
  computeInterceptionWindowForEnemy,
  createInitialOrbitDefenderState,
  getWaveQuota,
  getWaveSpawnInterval,
  getWaveSpeedMultiplier,
  normalizeAngle,
  segmentCircleIntersect,
  stepOrbitDefenderState,
} from '../games/orbit-defender/OrbitDefenderSimulation';
import { OrbitRng } from '../games/orbit-defender/seededRandom';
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

describe('Orbit Defender Simulation, Combat, Fairness & Lifecycle', () => {
  it('rotates continuously with 2pi angle wrapping, frame-rate independence, pointer tracking, and keyboard priority', () => {
    const fast = createInitialOrbitDefenderState(10);
    const slow = createInitialOrbitDefenderState(10);
    fast.spawnTimer = 99;
    slow.spawnTimer = 99;

    const cwInput: InputState = { ...NEUTRAL_INPUT, moveX: 1 };
    for (let i = 0; i < 62; i++) {
      stepOrbitDefenderState(fast, 1 / 62, cwInput);
    }
    for (let i = 0; i < 20; i++) {
      stepOrbitDefenderState(slow, 0.05, cwInput);
    }

    // After 1.0s at 3.6 rad/s from -pi/2 (3pi/2), both wrap past 2pi identically
    const expected = normalizeAngle(-Math.PI / 2 + ORBIT_ANGULAR_SPEED);
    expect(fast.craft.orbitAngle).toBeCloseTo(expected, 4);
    expect(slow.craft.orbitAngle).toBeCloseTo(expected, 4);
    expect(Math.hypot(fast.craft.x - CENTER_X, fast.craft.y - CENTER_Y)).toBeCloseTo(
      ORBIT_RADIUS,
      3
    );

    // Unpressed pointer hover does not steer craft
    const startAngle = fast.craft.orbitAngle;
    stepOrbitDefenderState(
      fast,
      0.05,
      { ...NEUTRAL_INPUT, pointerActive: true, pointerX: -1, pointerY: 0, pointerPressed: false }
    );
    expect(fast.craft.orbitAngle).toBeCloseTo(startAngle, 5);

    // Pressed pointer steers toward pointer angle, capped by angular speed
    stepOrbitDefenderState(
      fast,
      0.05,
      { ...NEUTRAL_INPUT, pointerActive: true, pointerX: -1, pointerY: 0, pointerPressed: true }
    );
    expect(fast.craft.orbitAngle).not.toBeCloseTo(startAngle, 3);

    // Keyboard CCW (-1) overrides pressed pointer pointing CW (+X)
    const beforeKeyboard = fast.craft.orbitAngle;
    stepOrbitDefenderState(
      fast,
      0.05,
      {
        ...NEUTRAL_INPUT,
        moveX: -1,
        pointerActive: true,
        pointerX: 1,
        pointerY: 0,
        pointerPressed: true,
      }
    );
    expect(fast.craft.orbitAngle).toBeCloseTo(
      normalizeAngle(beforeKeyboard - ORBIT_ANGULAR_SPEED * 0.05),
      4
    );
  });

  it('fires radial projectiles at bounded cooldown and catches fast bolts via swept segment collision', () => {
    const state = createInitialOrbitDefenderState(20);
    state.spawnTimer = 99;
    state.craft.orbitAngle = 0; // Aim right (+X)

    const fireInput: InputState = {
      ...NEUTRAL_INPUT,
      actionPressed: true,
      actionJustPressed: true,
    };
    const e1 = stepOrbitDefenderState(state, 0.016, fireInput);
    expect(e1.fired).toBe(true);
    expect(state.projectiles).toHaveLength(1);
    expect(state.projectiles[0]!.vx).toBeCloseTo(PROJECTILE_SPEED, 1);
    expect(state.projectiles[0]!.vy).toBeCloseTo(0, 3);

    // Holding fire inside cooldown does not fire duplicate projectile
    const e2 = stepOrbitDefenderState(state, 0.05, fireInput);
    expect(e2.fired).toBe(false);
    expect(state.projectiles).toHaveLength(1);

    // After FIRE_COOLDOWN_SECONDS passes, next projectile fires cleanly
    for (let i = 0; i < 3; i++) {
      stepOrbitDefenderState(state, FIRE_COOLDOWN_SECONDS / 3 + 0.01, fireInput);
    }
    expect(state.projectiles.length).toBeGreaterThanOrEqual(2);

    // Anti-tunneling at max delta 0.05s (34px step vs 11px Interceptor radius)
    expect(
      segmentCircleIntersect(0, 300, 34, 300, 17, 300, PROJECTILE_RADIUS + 11)
    ).toBe(true);

    const tunnelState = createInitialOrbitDefenderState(21);
    tunnelState.spawnTimer = 99;
    tunnelState.craft.orbitAngle = 0;
    tunnelState.projectiles.push({
      id: 90,
      x: 520,
      y: CENTER_Y,
      prevX: 520,
      prevY: CENTER_Y,
      vx: PROJECTILE_SPEED,
      vy: 0,
      radius: PROJECTILE_RADIUS,
      active: true,
    });
    tunnelState.enemies.push({
      id: 91,
      kind: 'interceptor',
      x: 536,
      y: CENTER_Y,
      angle: 0,
      radialDist: 136,
      speed: 100,
      radius: ENEMY_STATS.interceptor.radius,
      hp: 1,
      maxHp: 1,
      coreDamage: 15,
      points: 140,
      weavePhase: 0,
      weaveAmplitude: 0,
      weaveFreq: 0,
      hitFlashTimer: 0,
      active: true,
    });
    const hitEvents = stepOrbitDefenderState(tunnelState, 0.05, NEUTRAL_INPUT);
    expect(hitEvents.destroyedEnemy).toBe(true);
    expect(tunnelState.enemies).toHaveLength(0);
  });

  it('handles Armored multi-HP, Splitter offspring rules, craft contact invulnerability, and Core breach Game Over', () => {
    const state = createInitialOrbitDefenderState(30);
    state.spawnTimer = 99;
    state.craft.orbitAngle = 0;

    // 1. Armored Bastion takes 3 projectile hits (remains alive at 2 HP after craft bump)
    state.enemies.push({
      id: 10,
      kind: 'armored',
      x: CENTER_X + ORBIT_RADIUS,
      y: CENTER_Y,
      angle: 0,
      radialDist: ORBIT_RADIUS + 10,
      speed: 0,
      radius: ENEMY_STATS.armored.radius,
      hp: 3,
      maxHp: 3,
      coreDamage: 30,
      points: 260,
      weavePhase: 0,
      weaveAmplitude: 0,
      weaveFreq: 0,
      hitFlashTimer: 0,
      active: true,
    });
    const contactEv = stepOrbitDefenderState(state, 0.016, NEUTRAL_INPUT);
    expect(contactEv.damagedArmor).toBe(true);
    expect(contactEv.destroyedEnemy).toBe(false);
    expect(state.enemies[0]!.hp).toBe(2);
    expect(state.craft.invulnerableTimer).toBeCloseTo(PLAYER_INVULNERABLE_SECONDS, 2);

    // Invulnerability window prevents immediate duplicate collision on next frame
    const dupEv = stepOrbitDefenderState(state, 0.016, NEUTRAL_INPUT);
    expect(dupEv.damagedArmor).toBe(false);
    expect(state.enemies[0]!.hp).toBe(2);

    // Smaller Scout intercepted cleanly by craft contact without core damage
    state.craft.invulnerableTimer = 0;
    state.enemies = [
      {
        id: 11,
        kind: 'scout',
        x: state.craft.x,
        y: state.craft.y,
        angle: 0,
        radialDist: ORBIT_RADIUS,
        speed: 80,
        radius: ENEMY_STATS.scout.radius,
        hp: 1,
        maxHp: 1,
        coreDamage: 15,
        points: 100,
        weavePhase: 0,
        weaveAmplitude: 0,
        weaveFreq: 0,
        hitFlashTimer: 0,
        active: true,
      },
    ];
    const scoutContact = stepOrbitDefenderState(state, 0.016, NEUTRAL_INPUT);
    expect(scoutContact.destroyedEnemy).toBe(true);
    expect(state.coreHealth).toBe(CORE_MAX_HEALTH);

    // 2. Splitter Core splits into 2 Mini-Sparks when shot outside SPLIT_MIN_RADIUS (135)
    state.enemies = [
      {
        id: 12,
        kind: 'splitter',
        x: CENTER_X + 190,
        y: CENTER_Y,
        angle: 0,
        radialDist: 190,
        speed: 0,
        radius: ENEMY_STATS.splitter.radius,
        hp: 1,
        maxHp: 2,
        coreDamage: 20,
        points: 180,
        weavePhase: 0,
        weaveAmplitude: 0,
        weaveFreq: 0,
        hitFlashTimer: 0,
        active: true,
      },
    ];
    expect(190).toBeGreaterThan(SPLIT_MIN_RADIUS);
    state.projectiles.push({
      id: 13,
      x: CENTER_X + 185,
      y: CENTER_Y,
      prevX: CENTER_X + 160,
      prevY: CENTER_Y,
      vx: PROJECTILE_SPEED,
      vy: 0,
      radius: PROJECTILE_RADIUS,
      active: true,
    });
    const splitEv = stepOrbitDefenderState(state, 0.016, NEUTRAL_INPUT);
    expect(splitEv.destroyedEnemy).toBe(true);
    expect(state.enemies.filter((e) => e.kind === 'mini-spark')).toHaveLength(2);

    // 3. Core breach reduces health, resets combo, fires critical cue <= 35, and ends game at 0
    state.enemies = [
      {
        id: 14,
        kind: 'armored',
        x: CENTER_X + CORE_RADIUS,
        y: CENTER_Y,
        angle: 0,
        radialDist: CORE_RADIUS + 5,
        speed: 60,
        radius: ENEMY_STATS.armored.radius,
        hp: 3,
        maxHp: 3,
        coreDamage: 30,
        points: 260,
        weavePhase: 0,
        weaveAmplitude: 0,
        weaveFreq: 0,
        hitFlashTimer: 0,
        active: true,
      },
    ];
    state.combo = 4;
    state.coreHealth = 45;
    const breach1 = stepOrbitDefenderState(state, 0.05, NEUTRAL_INPUT);
    expect(breach1.coreDamaged).toBe(true);
    expect(breach1.coreCritical).toBe(true);
    expect(state.coreHealth).toBe(15);
    expect(state.combo).toBe(1);

    state.enemies = [
      {
        id: 15,
        kind: 'scout',
        x: CENTER_X + CORE_RADIUS,
        y: CENTER_Y,
        angle: 0,
        radialDist: CORE_RADIUS + 5,
        speed: 60,
        radius: ENEMY_STATS.scout.radius,
        hp: 1,
        maxHp: 1,
        coreDamage: 15,
        points: 100,
        weavePhase: 0,
        weaveAmplitude: 0,
        weaveFreq: 0,
        hitFlashTimer: 0,
        active: true,
      },
    ];
    const breach2 = stepOrbitDefenderState(state, 0.05, NEUTRAL_INPUT);
    expect(breach2.gameOver).toBe(true);
    expect(state.coreHealth).toBe(0);
    expect(state.isGameOver).toBe(true);
  });

  it('validates actual combat-window fairness, 1.35s+ Interceptor window, deterministic spawning, and entity bounds', () => {
    // 1. Worst-case 180-degree opposite Interceptor even at max capped speed (>= 1.35s arrival and interceptable)
    const maxWaveWindow = computeInterceptionWindowForEnemy(0, Math.PI, 'interceptor', 20);
    expect(maxWaveWindow.breachTime).toBeGreaterThanOrEqual(MIN_INTERCEPTOR_ARRIVAL_SECONDS);
    expect(maxWaveWindow.fair).toBe(true);
    expect(maxWaveWindow.interceptTime).toBeLessThan(maxWaveWindow.breachTime);

    // Full spawn circle fits completely inside 800x600 visible bounds (max enemy radius = 20)
    expect(SPAWN_RADIUS + ENEMY_STATS.armored.radius).toBeLessThan(ARENA_WIDTH / 2);
    expect(SPAWN_RADIUS + ENEMY_STATS.armored.radius).toBeLessThan(300);

    // Unfair simultaneous opposite-side urgent Interceptor set is rejected by canInterceptThreatSet
    const unfair = canInterceptThreatSet(0, [
      { angle: 0, radialDist: 105, speed: 160, radius: 11, hp: 1 },
      { angle: Math.PI, radialDist: 120, speed: 160, radius: 11, hp: 1 },
    ]);
    expect(unfair).toBe(false);

    // Seeded determinism & bounded entity caps across prolonged high-wave run
    const s1 = createInitialOrbitDefenderState(555);
    const s2 = createInitialOrbitDefenderState(555);
    const r1 = new OrbitRng(555);
    const r2 = new OrbitRng(555);

    for (let i = 0; i < 450; i++) {
      stepOrbitDefenderState(s1, 0.05, { ...NEUTRAL_INPUT, moveX: 1, actionPressed: true }, r1);
      stepOrbitDefenderState(s2, 0.05, { ...NEUTRAL_INPUT, moveX: 1, actionPressed: true }, r2);
      expect(s1.enemies.length).toBeLessThanOrEqual(MAX_ENEMIES);
      expect(s1.projectiles.length).toBeLessThanOrEqual(MAX_PROJECTILES);
      expect(s1.particles.length).toBeLessThanOrEqual(MAX_PARTICLES);
      expect(s1.shockwaves.length).toBeLessThanOrEqual(MAX_SHOCKWAVES);
      expect(s1.score).toBe(s2.score);
      expect(s1.wave).toBe(s2.wave);
      s1.coreHealth = CORE_MAX_HEALTH;
      s1.isGameOver = false;
      s2.coreHealth = CORE_MAX_HEALTH;
      s2.isGameOver = false;
    }
  });

  it('charges Energy Pulse cleanly, enforces rising-edge & cooldown, clears enemies without Splitter split, and advances waves with +10 Core repair', () => {
    const state = createInitialOrbitDefenderState(44);
    state.spawnTimer = 99;
    expect(state.pulseCharge).toBe(PULSE_START_CHARGE);

    // Insufficient charge ignores Down input, then release button cleanly
    const earlyPulse = stepOrbitDefenderState(state, 0.016, { ...NEUTRAL_INPUT, moveY: 1 });
    expect(earlyPulse.triggeredPulse).toBe(false);
    stepOrbitDefenderState(state, 0.016, NEUTRAL_INPUT);

    // Reach full charge (50 + 5*12 -> clamped at PULSE_COST = 100)
    state.pulseCharge = PULSE_COST;
    state.enemies.push(
      {
        id: 50,
        kind: 'splitter',
        x: CENTER_X + 150,
        y: CENTER_Y,
        angle: 0,
        radialDist: 150,
        speed: 0,
        radius: ENEMY_STATS.splitter.radius,
        hp: 2,
        maxHp: 2,
        coreDamage: 20,
        points: 180,
        weavePhase: 0,
        weaveAmplitude: 0,
        weaveFreq: 0,
        hitFlashTimer: 0,
        active: true,
      },
      {
        id: 51,
        kind: 'scout',
        x: CENTER_X,
        y: CENTER_Y + 250,
        angle: Math.PI / 2,
        radialDist: 250,
        speed: 0,
        radius: ENEMY_STATS.scout.radius,
        hp: 1,
        maxHp: 1,
        coreDamage: 15,
        points: 100,
        weavePhase: 0,
        weaveAmplitude: 0,
        weaveFreq: 0,
        hitFlashTimer: 0,
        active: true,
      }
    );

    const pulseEv = stepOrbitDefenderState(state, 0.016, { ...NEUTRAL_INPUT, moveY: 1 });
    expect(pulseEv.triggeredPulse).toBe(true);
    expect(pulseEv.destroyedEnemy).toBe(true);
    expect(state.pulseCharge).toBe(PULSE_CHARGE_PER_KILL); // 0 + 12 from Splitter kill
    expect(state.pulseCooldown).toBeCloseTo(PULSE_COOLDOWN_SECONDS, 2);
    // Splitter inside 175px radius destroyed by 2 damage WITHOUT spawning Mini-Sparks!
    expect(state.enemies.filter((e) => e.kind === 'mini-spark')).toHaveLength(0);
    // Scout at r=250 outside PULSE_RADIUS remains alive
    expect(state.enemies).toHaveLength(1);
    expect(state.shockwaves).toHaveLength(1);

    // Holding Down continuously does not re-trigger
    state.pulseCharge = 100;
    state.pulseCooldown = 0;
    const heldPulse = stepOrbitDefenderState(state, 0.016, { ...NEUTRAL_INPUT, moveY: 1 });
    expect(heldPulse.triggeredPulse).toBe(false);

    // Clean wave completion advances wave, awards bonus, and repairs +10 Core health (capped at 100)
    state.enemies = [];
    state.waveSpawnedCount = state.waveQuota;
    state.coreHealth = 85;
    state.combo = COMBO_MAX;
    const waveEv = stepOrbitDefenderState(state, 0.016, NEUTRAL_INPUT);
    expect(waveEv.waveCompleted).toBe(true);
    expect(state.wave).toBe(2);
    expect(state.waveQuota).toBe(getWaveQuota(2));
    expect(state.coreHealth).toBe(Math.min(CORE_MAX_HEALTH, 85 + WAVE_CORE_REPAIR));
    expect(state.waveBreatherTimer).toBeCloseTo(WAVE_BREATHER_SECONDS, 2);
    expect(getWaveSpawnInterval(100)).toBe(0.48);
    expect(getWaveSpeedMultiplier(100)).toBe(MAX_ENEMY_SPEED_MULTIPLIER);
  });

  it('integrates with GameEngine lifecycle, persists personal best, cleans up listeners, and registers dynamically', async () => {
    ensureArcadeGamesRegistered();
    expect(hasRegisteredGame('orbit-defender')).toBe(true);
    expect(getRegisteredManifest('orbit-defender')?.id).toBe('mg-orig-04');
    const loadedDef = await loadRegisteredGame('orbit-defender');
    expect(loadedDef?.title).toBe('Orbit Defender');

    const catalogEntry = getGameBySlug(GAMES_CATALOGUE, 'orbit-defender');
    expect(catalogEntry).toBeDefined();
    expect(isGamePlayable(catalogEntry!)).toBe(true);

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
      rect: vi.fn(),
      strokeRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      closePath: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      fillText: vi.fn(),
      setLineDash: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      createRadialGradient: () => ({ addColorStop: vi.fn() }),
    } as unknown as CanvasRenderingContext2D;

    const canvas = {
      width: 800,
      height: 600,
      clientWidth: 800,
      clientHeight: 600,
      getContext: vi.fn(() => ctx),
    } as unknown as HTMLCanvasElement;

    const game = new OrbitDefenderGame(7007);
    const engine = new GameEngine({
      definition: { ...ORBIT_DEFENDER_DEFINITION, create: () => game },
      scheduler,
    });

    await engine.init(canvas);
    expect(engine.getLifecycle()).toBe('ready');

    engine.start();
    expect(engine.getLifecycle()).toBe('playing');
    expect(engine.getLifecycle()).not.toBe('level-complete');

    engine.pause();
    expect(engine.getLifecycle()).toBe('paused');
    expect(frames.size).toBe(0);

    engine.resume();
    expect(engine.getLifecycle()).toBe('playing');

    // Simulate an actual enemy interception via engine update + frame ticks
    const targetEnemy = {
      id: 99,
      kind: 'scout' as const,
      x: CENTER_X,
      y: CENTER_Y - ORBIT_RADIUS,
      angle: normalizeAngle(-Math.PI / 2),
      radialDist: ORBIT_RADIUS,
      speed: 80,
      radius: ENEMY_STATS.scout.radius,
      hp: 1,
      maxHp: 1,
      coreDamage: 15,
      points: 100,
      weavePhase: 0,
      weaveAmplitude: 0,
      weaveFreq: 0,
      hitFlashTimer: 0,
      active: true,
    };
    (game as unknown as { state: { enemies: typeof targetEnemy[] } }).state.enemies.push(
      targetEnemy
    );
    const pending = Array.from(frames.values());
    frames.clear();
    pending.forEach((cb) => cb(16));

    const expectedScore = engine.getSnapshot().score;
    expect(expectedScore).toBeGreaterThan(0);
    engine.triggerGameOver();
    expect(engine.getLifecycle()).toBe('game-over');
    expect(getStoredHighScore('mg-orig-04')).toBe(expectedScore);

    engine.restart();
    expect(engine.getLifecycle()).toBe('playing');
    expect(engine.getSnapshot().score).toBe(0);

    const removeWindowSpy = vi.spyOn(window, 'removeEventListener');
    const inputDestroySpy = vi.spyOn(InputManager.prototype, 'destroy');
    engine.destroy();
    expect(frames.size).toBe(0);
    expect(inputDestroySpy).toHaveBeenCalledTimes(1);
    expect(removeWindowSpy).toHaveBeenCalled();

    removeWindowSpy.mockRestore();
    inputDestroySpy.mockRestore();
  });
});
