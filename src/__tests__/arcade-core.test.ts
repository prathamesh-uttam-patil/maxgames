import { afterEach, describe, expect, it, vi } from 'vitest';
import { AudioManager, AUDIO_SETTINGS_STORAGE_KEY } from '../arcade/AudioManager';
import {
  circleRectIntersect,
  circlesIntersect,
  clamp,
  lerp,
  rectsIntersect,
} from '../arcade/Collision';
import { GameEngine, canTransitionLifecycle } from '../arcade/GameEngine';
import { GameLoop } from '../arcade/GameLoop';
import {
  clearRegisteredGamesForTest,
  getRegisteredGame,
  getRegisteredManifest,
  hasRegisteredGame,
  listRegisteredGames,
  loadRegisteredGame,
  registerGame,
  registerGameManifest,
} from '../arcade/GameRegistry';
import { InputManager } from '../arcade/InputManager';
import {
  HIGH_SCORE_STORAGE_PREFIX,
  ScoreManager,
  getStoredHighScore,
} from '../arcade/ScoreManager';
import type { ArcadeGameDefinition, InputState } from '../arcade/types';

function createFakeScheduler() {
  let nextId = 1;
  const callbacks = new Map<number, FrameRequestCallback>();

  return {
    scheduler: {
      requestFrame(cb: FrameRequestCallback) {
        const id = nextId++;
        callbacks.set(id, cb);
        return id;
      },
      cancelFrame(id: number) {
        callbacks.delete(id);
      },
      now: () => 0,
    },
    get activeCount() {
      return callbacks.size;
    },
    step(timestampMs: number) {
      const pending = Array.from(callbacks.entries());
      callbacks.clear();
      for (const [, cb] of pending) {
        cb(timestampMs);
      }
    },
  };
}

function createFakeCanvas(): HTMLCanvasElement {
  const ctx = {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    fillStyle: '#000000',
  } as unknown as CanvasRenderingContext2D;

  return {
    width: 800,
    height: 600,
    clientWidth: 800,
    clientHeight: 600,
    getContext: vi.fn(() => ctx),
  } as unknown as HTMLCanvasElement;
}

describe('Arcade Core Runtime (Step 1)', () => {
  afterEach(() => {
    clearRegisteredGamesForTest();
  });

  it('computes collision helpers accurately', () => {
    expect(clamp(15, 0, 10)).toBe(10);
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(lerp(10, 20, 0.5)).toBe(15);

    expect(
      rectsIntersect(
        { x: 0, y: 0, width: 10, height: 10 },
        { x: 5, y: 5, width: 10, height: 10 }
      )
    ).toBe(true);
    expect(
      rectsIntersect(
        { x: 0, y: 0, width: 10, height: 10 },
        { x: 10, y: 10, width: 10, height: 10 }
      )
    ).toBe(false);

    expect(
      circlesIntersect(
        { x: 0, y: 0, radius: 5 },
        { x: 8, y: 0, radius: 3 }
      )
    ).toBe(true);
    expect(
      circlesIntersect(
        { x: 0, y: 0, radius: 5 },
        { x: 12, y: 0, radius: 3 }
      )
    ).toBe(false);

    expect(
      circleRectIntersect(
        { x: 12, y: 5, radius: 3 },
        { x: 0, y: 0, width: 10, height: 10 }
      )
    ).toBe(true);
    expect(
      circleRectIntersect(
        { x: 16, y: 16, radius: 3 },
        { x: 0, y: 0, width: 10, height: 10 }
      )
    ).toBe(false);
  });

  it('prevents duplicate loops, clamps large frame gaps, and stops cleanly', () => {
    const fake = createFakeScheduler();
    const deltas: number[] = [];
    const loop = new GameLoop((dt) => deltas.push(dt), {
      scheduler: fake.scheduler,
      maxDeltaSeconds: 0.05,
    });

    loop.start();
    loop.start(); // Duplicate start must not schedule another RAF callback
    expect(loop.isRunning()).toBe(true);
    expect(fake.activeCount).toBe(1);

    fake.step(100);
    fake.step(116);
    fake.step(3000); // Large delay after background tab gets clamped to 0.05s

    expect(deltas[0]).toBeCloseTo(1 / 60, 4);
    expect(deltas[1]).toBeCloseTo(0.016, 4);
    expect(deltas[2]).toBe(0.05);

    loop.stop();
    expect(loop.isRunning()).toBe(false);
    expect(fake.activeCount).toBe(0);
  });

  it('tracks keyboard and virtual touch inputs, blocks key repeat on pause, and cleans up on blur/destroy', () => {
    let pauseCount = 0;
    let active = true;
    const input = new InputManager({
      isGameplayActive: () => active,
      onPauseToggle: () => {
        pauseCount += 1;
      },
    });

    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight' }));
    expect(input.getState().moveX).toBe(1);

    // Virtual + keyboard cancel cleanly & diagonal normalizes
    input.setVirtualDirection('up', true);
    const diag = input.getState();
    expect(diag.moveX).toBeCloseTo(Math.SQRT1_2, 4);
    expect(diag.moveY).toBeCloseTo(-Math.SQRT1_2, 4);

    // Window blur releases held keys/touch states so movement never sticks
    window.dispatchEvent(new Event('blur'));
    expect(input.getState().moveX).toBe(0);
    expect(input.getState().moveY).toBe(0);

    // Repeat Escape events are ignored
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', repeat: false }));
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', repeat: true }));
    expect(pauseCount).toBe(1);

    // Outside active gameplay, directional keys are ignored
    active = false;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyA' }));
    expect(input.getState().moveX).toBe(0);

    // Destroy detaches listeners
    input.destroy();
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
    expect(pauseCount).toBe(1);
  });

  it('tracks current score, validates personal-best persistence, and survives blocked storage', () => {
    window.localStorage.setItem(`${HIGH_SCORE_STORAGE_PREFIX}test-game`, '{bad');
    expect(getStoredHighScore('test-game')).toBe(0);

    const manager = new ScoreManager('test-game');
    manager.setScore(-100);
    expect(manager.getScore()).toBe(0);

    manager.addPoints(150);
    manager.addPoints(-20);
    expect(manager.getScore()).toBe(150);
    expect(manager.commitRun()).toBe(true);
    expect(getStoredHighScore('test-game')).toBe(150);

    // Second run with lower score keeps 150 personal best
    manager.resetRun();
    manager.setScore(80);
    expect(manager.commitRun()).toBe(false);
    expect(manager.getBestScore()).toBe(150);

    // Storage failure does not throw
    const storageProto = Object.getPrototypeOf(window.localStorage) as Storage;
    const setSpy = vi
      .spyOn(storageProto, 'setItem')
      .mockImplementation(() => {
        throw new Error('blocked');
      });

    manager.resetRun();
    manager.setScore(320);
    expect(manager.commitRun()).toBe(true);
    expect(manager.getBestScore()).toBe(320);
    setSpy.mockRestore();
  });

  it('falls back safely when Web Audio is unavailable and cleans up AudioContext on destroy', () => {
    const audio = new AudioManager();
    expect(audio.isSupported()).toBe(false);
    expect(() => {
      audio.unlock();
      audio.playTone({ frequency: 440, durationSeconds: 0.1 });
      audio.playNoiseBurst(0.1);
      audio.setMuted(true);
      audio.setVolume(0.4);
      audio.destroy();
    }).not.toThrow();

    expect(window.localStorage.getItem(AUDIO_SETTINGS_STORAGE_KEY)).toBe(
      JSON.stringify({ muted: true, volume: 0.4 })
    );

    const oscStop = vi.fn();
    const closeMock = vi.fn(async () => {});
    const resumeMock = vi.fn(async () => {});
    const createMockAudioContext = () =>
      ({
        state: 'running' as AudioContextState,
        currentTime: 0,
        sampleRate: 44100,
        destination: {},
        createGain: () => ({
          gain: {
            value: 1,
            setValueAtTime: vi.fn(),
            linearRampToValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn(),
          },
          connect: vi.fn(),
          disconnect: vi.fn(),
        }),
        createOscillator: () => ({
          type: 'triangle',
          frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
          connect: vi.fn(),
          disconnect: vi.fn(),
          start: vi.fn(),
          stop: oscStop,
          onended: null,
        }),
        createBiquadFilter: () => ({
          type: 'bandpass',
          frequency: { value: 380 },
          connect: vi.fn(),
          disconnect: vi.fn(),
        }),
        createBuffer: () => ({
          getChannelData: () => new Float32Array(256),
        }),
        createBufferSource: () => ({
          buffer: null,
          connect: vi.fn(),
          disconnect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn(),
          onended: null,
        }),
        resume: resumeMock,
        close: closeMock,
      }) as unknown as AudioContext;

    const factory = vi.fn(createMockAudioContext);
    const managed = new AudioManager({ contextFactory: factory });
    expect(managed.isSupported()).toBe(true);
    // AudioContext must not be instantiated before explicit user gesture unlock
    expect(factory).not.toHaveBeenCalled();

    managed.unlock();
    expect(factory).toHaveBeenCalledTimes(1);

    managed.setMuted(false);
    managed.playTone({ frequency: 520, durationSeconds: 0.15 });
    managed.destroy();
    expect(oscStop).toHaveBeenCalled();
    expect(closeMock).toHaveBeenCalledTimes(1);
  });

  it('registers and resolves lightweight manifests separately from async game loaders', async () => {
    const createFn = vi.fn(() => ({
      init: () => {},
      start: () => {},
      pause: () => {},
      resume: () => {},
      restart: () => {},
      update: () => {},
      render: () => {},
      getSnapshot: () => ({
        score: 0,
        distance: 0,
        level: 1,
        energy: 100,
        combo: 1,
        elapsedSeconds: 0,
      }),
      destroy: () => {},
    }));

    const stubManifest = {
      id: 'mg-stub',
      slug: 'stub-game',
      title: 'Stub Game',
      tagline: 'Test entry',
      description: 'Stub description',
      logicalWidth: 800,
      logicalHeight: 600,
      orientationHint: 'Landscape',
      touchMode: 'dpad' as const,
      controls: { keys: 'WASD', touch: 'D-Pad', summary: 'Move' },
      instructions: ['Move around'],
    };

    const loaderSpy = vi.fn(async () => ({
      ...stubManifest,
      create: createFn,
    }));

    expect(hasRegisteredGame('stub-game')).toBe(false);
    registerGameManifest(stubManifest, loaderSpy);

    expect(hasRegisteredGame('stub-game')).toBe(true);
    expect(getRegisteredManifest('STUB-GAME')?.id).toBe('mg-stub');
    expect(getRegisteredGame('stub-game')).toBeUndefined();
    expect(loaderSpy).not.toHaveBeenCalled();

    const loaded = await loadRegisteredGame('stub-game');
    expect(loaderSpy).toHaveBeenCalledTimes(1);
    expect(loaded?.id).toBe('mg-stub');
    expect(getRegisteredGame('stub-game')?.id).toBe('mg-stub');

    // Sync registerGame compatibility also populates manifests & lists cleanly
    registerGame({ ...stubManifest, slug: 'sync-stub', id: 'mg-sync', create: createFn });
    expect(listRegisteredGames()).toHaveLength(2);
  });

  it('cancels pending async game initialization cleanly when unmounted mid-load', async () => {
    const createSpy = vi.fn();
    const snapshotSpy = vi.fn();
    let resolveLoad!: (def: ArcadeGameDefinition) => void;
    const pendingDef = new Promise<ArcadeGameDefinition>((resolve) => {
      resolveLoad = resolve;
    });

    const manifest = {
      id: 'mg-async-cancel',
      slug: 'async-cancel',
      title: 'Async Cancel',
      tagline: 'Cancel test',
      description: 'Tests async abort on destroy',
      logicalWidth: 800,
      logicalHeight: 600,
      orientationHint: 'Landscape',
      touchMode: 'dpad' as const,
      controls: { keys: 'Arrows', touch: 'Pad', summary: 'Test' },
      instructions: ['Test cancel'],
    };

    const engine = new GameEngine({
      manifest,
      loadDefinition: () => pendingDef,
      onSnapshot: snapshotSpy,
    });

    const initPromise = engine.init(createFakeCanvas());
    expect(engine.getLifecycle()).toBe('loading');
    const snapshotsBeforeDestroy = snapshotSpy.mock.calls.length;

    // Simulate navigating away before dynamic import finishes
    engine.destroy();

    resolveLoad({
      ...manifest,
      create: createSpy,
    });
    await initPromise;

    expect(createSpy).not.toHaveBeenCalled();
    expect(snapshotSpy.mock.calls.length).toBe(snapshotsBeforeDestroy);
  });

  it('enforces GameEngine lifecycle transitions, auto-pause on tab hide, error boundary state, and cleanup', async () => {
    expect(canTransitionLifecycle('ready', 'playing')).toBe(true);
    expect(canTransitionLifecycle('ready', 'paused')).toBe(false);

    const fake = createFakeScheduler();
    const calls = {
      start: 0,
      pause: 0,
      resume: 0,
      restart: 0,
      destroy: 0,
      updates: [] as InputState[],
    };
    let shouldThrowInUpdate = false;

    const definition: ArcadeGameDefinition = {
      id: 'mg-engine-test',
      slug: 'engine-test',
      title: 'Engine Test',
      tagline: 'Lifecycle test',
      description: 'Tests engine transitions',
      logicalWidth: 800,
      logicalHeight: 600,
      orientationHint: 'All orientations',
      touchMode: 'dpad',
      controls: { keys: 'Arrows', touch: 'Pad', summary: 'Test' },
      instructions: ['Start and play'],
      create: () => ({
        init: () => {},
        start: () => {
          calls.start += 1;
        },
        pause: () => {
          calls.pause += 1;
        },
        resume: () => {
          calls.resume += 1;
        },
        restart: () => {
          calls.restart += 1;
        },
        update: (_dt, inp) => {
          if (shouldThrowInUpdate) {
            throw new Error('simulated tick crash');
          }
          calls.updates.push({ ...inp });
        },
        render: (renderer) => {
          renderer.clear('#14141b');
        },
        getSnapshot: () => ({
          score: 42,
          distance: 10,
          level: 1,
          energy: 100,
          combo: 1,
          elapsedSeconds: 1,
        }),
        destroy: () => {
          calls.destroy += 1;
        },
      }),
    };

    const engine = new GameEngine({
      definition,
      scheduler: fake.scheduler,
    });
    const canvas = createFakeCanvas();

    await engine.init(canvas);
    expect(engine.getLifecycle()).toBe('ready');

    // Pausing before start is ignored
    engine.pause();
    expect(engine.getLifecycle()).toBe('ready');

    engine.start();
    expect(engine.getLifecycle()).toBe('playing');
    expect(calls.start).toBe(1);

    // Duplicate start is ignored
    engine.start();
    expect(calls.start).toBe(1);

    fake.step(100);
    expect(calls.updates).toHaveLength(1);

    // Hidden browser tab auto-pauses active play
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(engine.getLifecycle()).toBe('paused');
    expect(calls.pause).toBe(1);

    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    engine.resume();
    expect(engine.getLifecycle()).toBe('playing');
    expect(calls.resume).toBe(1);

    // Runtime error moves safely into 'error' state without uncaught crash
    shouldThrowInUpdate = true;
    fake.step(116);
    expect(engine.getLifecycle()).toBe('error');
    expect(engine.getSnapshot().errorMessage).toBe('simulated tick crash');

    // Destroy cleans up instance and loop
    engine.destroy();
    expect(calls.destroy).toBe(1);
    expect(fake.activeCount).toBe(0);
  });

  it('supports idempotent level-complete lifecycle transitions, loop suspension, nextLevel, restart, and pointerPressed cleanup', async () => {
    expect(canTransitionLifecycle('playing', 'level-complete')).toBe(true);
    expect(canTransitionLifecycle('level-complete', 'playing')).toBe(true);
    expect(canTransitionLifecycle('ready', 'level-complete')).toBe(false);
    expect(canTransitionLifecycle('paused', 'level-complete')).toBe(false);
    expect(canTransitionLifecycle('game-over', 'level-complete')).toBe(false);

    const fake = createFakeScheduler();
    const advanceSpy = vi.fn();
    const restartSpy = vi.fn();
    let pointerSnapshot: InputState | null = null;
    const harness: {
      triggerLevelFn:
        | ((summary?: { finalScore?: number; bonusPoints?: number }) => void)
        | null;
    } = { triggerLevelFn: null };

    const definition: ArcadeGameDefinition = {
      id: 'mg-level-test',
      slug: 'level-test',
      title: 'Level Test',
      tagline: 'Checks level-complete lifecycle',
      description: 'Tests idempotent level completion and pointerPressed.',
      logicalWidth: 800,
      logicalHeight: 600,
      orientationHint: 'All',
      touchMode: 'action-horizontal',
      controls: { keys: 'Arrows', touch: 'Buttons', summary: 'Clear bricks' },
      instructions: ['Clear all bricks'],
      create: () => ({
        init: (ctx) => {
          harness.triggerLevelFn = ctx.requestLevelComplete;
        },
        start: () => {},
        pause: () => {},
        resume: () => {},
        advanceLevel: advanceSpy,
        restart: restartSpy,
        update: (_dt, input) => {
          pointerSnapshot = { ...input };
        },
        render: () => {},
        getSnapshot: () => ({
          score: 0,
          distance: 5,
          level: 1,
          energy: 3,
          combo: 2,
          elapsedSeconds: 10,
        }),
        destroy: () => {},
      }),
    };

    const engine = new GameEngine({
      definition,
      scheduler: fake.scheduler,
    });
    await engine.init(createFakeCanvas());

    // Invalid transition from ready must be rejected
    engine.triggerLevelComplete({ bonusPoints: 500 });
    expect(engine.getLifecycle()).toBe('ready');
    expect(engine.getSnapshot().score).toBe(0);

    engine.start();
    expect(engine.getLifecycle()).toBe('playing');
    expect(fake.activeCount).toBe(1);

    // Pointer state carries pressed bit and clears on blur / release
    engine.setPointerState(true, 0.5, -0.25, true);
    fake.step(100);
    expect(pointerSnapshot).toMatchObject({
      pointerActive: true,
      pointerX: 0.5,
      pointerY: -0.25,
      pointerPressed: true,
      pointerJustPressed: true,
    });

    // Rapid sub-frame tap (press + release before next animation frame) must still latch pointerJustPressed for 1 frame
    engine.setPointerState(true, 0.2, 0, false);
    fake.step(110);
    expect(pointerSnapshot).toMatchObject({
      pointerPressed: false,
      pointerJustPressed: false,
    });

    engine.setPointerState(true, 0.25, 0, true);
    engine.setPointerState(false, null, null, false);
    fake.step(126);
    expect(pointerSnapshot).toMatchObject({
      pointerPressed: false,
      pointerJustPressed: true,
    });
    fake.step(142);
    expect(pointerSnapshot).toMatchObject({
      pointerJustPressed: false,
    });

    window.dispatchEvent(new Event('blur'));
    fake.step(158);
    expect(pointerSnapshot).toMatchObject({
      pointerActive: false,
      pointerX: null,
      pointerY: null,
      pointerPressed: false,
      pointerJustPressed: false,
    });

    // Idempotent level completion stops GameLoop and avoids duplicate bonuses
    harness.triggerLevelFn?.({ bonusPoints: 500 });
    expect(engine.getLifecycle()).toBe('level-complete');
    expect(engine.getSnapshot().score).toBe(500);
    expect(engine.getSnapshot().levelCompleteBonus).toBe(500);
    expect(fake.activeCount).toBe(0);

    // Duplicate call in the same level-complete state is ignored cleanly
    harness.triggerLevelFn?.({ bonusPoints: 500 });
    expect(engine.getSnapshot().score).toBe(500);

    // Next level advances into playing and restarts GameLoop
    engine.nextLevel();
    expect(advanceSpy).toHaveBeenCalledTimes(1);
    expect(engine.getLifecycle()).toBe('playing');
    expect(fake.activeCount).toBe(1);

    // Restart from level-complete works cleanly
    harness.triggerLevelFn?.({ bonusPoints: 300 });
    expect(engine.getLifecycle()).toBe('level-complete');
    engine.restart();
    expect(restartSpy).toHaveBeenCalledTimes(1);
    expect(engine.getLifecycle()).toBe('playing');
    expect(engine.getSnapshot().score).toBe(0);

    engine.destroy();
  });
});
