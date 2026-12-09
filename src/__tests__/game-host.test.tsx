import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { GameEngine } from '../arcade/GameEngine';
import { GameHost } from '../arcade/components/GameHost';
import type { ArcadeGameDefinition } from '../arcade/types';

function mockCanvasContext() {
  const ctx = {
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    fillStyle: '#000000',
  } as unknown as CanvasRenderingContext2D;

  return vi
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockImplementation(() => ctx);
}

function createHostTestDefinition(): {
  def: ArcadeGameDefinition;
  spies: {
    start: ReturnType<typeof vi.fn>;
    pause: ReturnType<typeof vi.fn>;
    resume: ReturnType<typeof vi.fn>;
    restart: ReturnType<typeof vi.fn>;
    destroy: ReturnType<typeof vi.fn>;
  };
} {
  const spies = {
    start: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    restart: vi.fn(),
    destroy: vi.fn(),
  };

    let triggerOver: ((score?: number) => void) | null = null;
    let triggerLevelComplete: ((summary?: { finalScore?: number; bonusPoints?: number }) => void) | null = null;
    let notifyHud: (() => void) | null = null;
    let score = 0;

  const def: ArcadeGameDefinition = {
    id: 'mg-host-test',
    slug: 'host-test',
    title: 'Host Test Game',
    tagline: 'Integration harness',
    description: 'Verifies React arcade host lifecycle UI.',
    logicalWidth: 800,
    logicalHeight: 600,
    orientationHint: 'Landscape & Portrait',
    touchMode: 'dpad',
    controls: {
      keys: 'WASD or Arrow keys, Escape to pause',
      touch: 'On-screen directional buttons',
      summary: 'Move and score',
    },
    instructions: ['Press Start Game to play.', 'Avoid barriers and collect cells.'],
    create: () => ({
      init: (ctx) => {
        triggerOver = ctx.requestGameOver;
        triggerLevelComplete = ctx.requestLevelComplete;
        notifyHud = ctx.notifyHudChanged;
      },
      start: spies.start,
      pause: spies.pause,
      resume: spies.resume,
      restart: () => {
        score = 0;
        spies.restart();
      },
      update: () => {},
      render: () => {},
      getSnapshot: () => ({
        score,
        distance: 25,
        level: 1,
        energy: 100,
        combo: 1,
        elapsedSeconds: 2,
      }),
      destroy: spies.destroy,
    }),
  };

  // Expose helper via global hook just for test control
  (globalThis as Record<string, unknown>).__testHostControl = {
    setScore: (next: number) => {
      score = next;
      notifyHud?.();
    },
    triggerLevelComplete: (bonusPoints: number) => {
      triggerLevelComplete?.({ bonusPoints });
    },
    triggerGameOver: (finalScore: number) => {
      score = finalScore;
      triggerOver?.(finalScore);
    },
  };

  return { def, spies };
}

describe('Arcade React GameHost Integration (Step 1)', () => {
  it('renders menu, starts, pauses/resumes, handles game over & restart, and cleans up on unmount', async () => {
    const ctxSpy = mockCanvasContext();
    const { def, spies } = createHostTestDefinition();
    const { unmount } = render(
      <MemoryRouter>
        <GameHost definition={def} backTo="/games/host-test" />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', { level: 1, name: 'Host Test Game' })
    ).toBeInTheDocument();
    const startButton = await screen.findByRole('button', { name: /start game/i });

    fireEvent.click(startButton);
    expect(spies.start).toHaveBeenCalledTimes(1);

    const leftPad = screen.getByRole('button', { name: 'Move left' });
    const upPad = screen.getByRole('button', { name: 'Move forward' });

    fireEvent.pointerDown(leftPad, { pointerId: 1 });
    fireEvent.pointerDown(upPad, { pointerId: 2 });
    expect(leftPad).toHaveAttribute('aria-pressed', 'true');
    expect(upPad).toHaveAttribute('aria-pressed', 'true');

    fireEvent.pointerUp(leftPad, { pointerId: 1 });
    expect(leftPad).toHaveAttribute('aria-pressed', 'false');
    expect(upPad).toHaveAttribute('aria-pressed', 'true');

    fireEvent.pointerUp(upPad, { pointerId: 2 });
    expect(upPad).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(screen.getByRole('button', { name: 'Pause game' }));
    expect(screen.queryByLabelText('Touch arcade controls')).not.toBeInTheDocument();
    expect(spies.pause).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole('dialog', { name: /host test game paused/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /resume game/i }));
    expect(spies.resume).toHaveBeenCalledTimes(1);

    const ctrl = (globalThis as Record<string, unknown>).__testHostControl as {
      triggerGameOver: (score: number) => void;
    };
    act(() => {
      ctrl.triggerGameOver(420);
    });

    expect(
      await screen.findByRole('dialog', { name: /host test game game over/i })
    ).toBeInTheDocument();
    expect(screen.getByText('New Personal Best')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /play again/i }));
    expect(spies.restart).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /mute game audio/i }));
    expect(screen.getByRole('button', { name: /unmute game audio/i })).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    unmount();
    expect(spies.destroy).toHaveBeenCalledTimes(1);
    ctxSpy.mockRestore();
  });

  it('transitions gracefully to error recovery UI when Canvas 2D context is unavailable', async () => {
    const nullSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation(() => null);
    const { def } = createHostTestDefinition();

    render(
      <MemoryRouter>
        <GameHost definition={def} backTo="/games/host-test" />
      </MemoryRouter>
    );

    expect(await screen.findByText('Runtime Paused Safely')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /return to maxgames/i })).toHaveAttribute(
      'href',
      '/games/host-test'
    );
    nullSpy.mockRestore();
  });

  it('reserves identical stage container dimensions from loading through ready and handles mid-load unmount safely', async () => {
    const ctxSpy = mockCanvasContext();
    const { def, spies } = createHostTestDefinition();
    let resolveLoader!: (loaded: ArcadeGameDefinition) => void;
    const loadDefinition = () =>
      new Promise<ArcadeGameDefinition>((resolve) => {
        resolveLoader = resolve;
      });

    const { unmount } = render(
      <MemoryRouter>
        <GameHost manifest={def} loadDefinition={loadDefinition} backTo="/games/host-test" />
      </MemoryRouter>
    );

    const loadingStatus = screen.getByRole('status', { name: /loading host test game/i });
    const stageContainer = loadingStatus.parentElement!.parentElement!;
    expect(stageContainer.className).toContain('min-h-[380px]');

    act(() => {
      resolveLoader(def);
    });

    expect(await screen.findByRole('button', { name: /start game/i })).toBeInTheDocument();
    expect(stageContainer.className).toContain('min-h-[380px]');

    unmount();
    expect(spies.destroy).toHaveBeenCalledTimes(1);

    // Second render: unmount BEFORE dynamic import finishes -> instance never leaks
    let resolveSecond!: (loaded: ArcadeGameDefinition) => void;
    const createSpy = vi.fn(def.create);
    const secondRender = render(
      <MemoryRouter>
        <GameHost
          manifest={def}
          loadDefinition={() =>
            new Promise<ArcadeGameDefinition>((resolve) => {
              resolveSecond = resolve;
            })
          }
          backTo="/games/host-test"
        />
      </MemoryRouter>
    );
    secondRender.unmount();

    await act(async () => {
      resolveSecond({ ...def, create: createSpy });
    });
    expect(createSpy).not.toHaveBeenCalled();
    ctxSpy.mockRestore();
  });

  it('forwards normalized canvas pointer input, renders manifest HUD metadata, action-horizontal controls, and handles level-complete overlays cleanly', async () => {
    const ctxSpy = mockCanvasContext();
    const pointerSpy = vi.spyOn(GameEngine.prototype, 'setPointerState');
    const { def, spies } = createHostTestDefinition();
    const advanceSpy = vi.fn();

    const customDef: ArcadeGameDefinition = {
      ...def,
      touchMode: 'action-horizontal',
      hud: {
        secondaryLabel: 'Bricks',
        secondaryUnit: '',
        levelPrefix: 'Level',
        energyLabel: 'Lives',
        energyDisplay: 'lives',
        maxLives: 5,
        actionLabel: 'Launch ball',
      },
      create: () => {
        const base = def.create();
        return {
          ...base,
          advanceLevel: advanceSpy,
        };
      },
    };

    const { unmount } = render(
      <MemoryRouter>
        <GameHost definition={customDef} backTo="/games/host-test" />
      </MemoryRouter>
    );

    expect(await screen.findByText('Bricks')).toBeInTheDocument();
    expect(screen.getByText('Level 1')).toBeInTheDocument();
    expect(screen.getByLabelText(/lives remaining: 100|lives remaining: 5/i)).toBeInTheDocument();

    fireEvent.click(await screen.findByRole('button', { name: /start game/i }));
    expect(spies.start).toHaveBeenCalledTimes(1);

    // Custom action label for action-horizontal touch mode
    expect(screen.getByRole('button', { name: /launch ball/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /move left/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /move right/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /move forward/i })).not.toBeInTheDocument();

    const canvas = screen.getByLabelText(/host test game arcade canvas/i) as HTMLCanvasElement;
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 400,
      height: 300,
      right: 400,
      bottom: 300,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    const dispatchPointer = (
      type: string,
      opts: { clientX?: number; clientY?: number; pointerId?: number; pointerType?: string }
    ) => {
      const ev = new MouseEvent(type, {
        bubbles: true,
        cancelable: true,
        clientX: opts.clientX ?? 0,
        clientY: opts.clientY ?? 0,
      });
      Object.defineProperty(ev, 'pointerId', { value: opts.pointerId ?? 1 });
      Object.defineProperty(ev, 'pointerType', { value: opts.pointerType ?? 'mouse' });
      Object.defineProperty(ev, 'isPrimary', { value: true });
      canvas.dispatchEvent(ev);
    };

    dispatchPointer('pointerdown', {
      clientX: 300,
      clientY: 150,
      pointerId: 3,
      pointerType: 'touch',
    });
    expect(pointerSpy).toHaveBeenLastCalledWith(true, 0.5, 0, true);

    dispatchPointer('pointermove', {
      clientX: 100,
      clientY: 150,
      pointerId: 3,
      pointerType: 'touch',
    });
    expect(pointerSpy).toHaveBeenLastCalledWith(true, -0.5, 0, true);

    dispatchPointer('pointercancel', { pointerId: 3, pointerType: 'touch' });
    expect(pointerSpy).toHaveBeenLastCalledWith(false, null, null, false);

    // Mouse hover + release keeps hover position without pressed state, then lostpointercapture clears
    dispatchPointer('pointerdown', {
      clientX: 200,
      clientY: 150,
      pointerId: 4,
      pointerType: 'mouse',
    });
    expect(pointerSpy).toHaveBeenLastCalledWith(true, 0, 0, true);
    dispatchPointer('pointerup', {
      clientX: 250,
      clientY: 150,
      pointerId: 4,
      pointerType: 'mouse',
    });
    expect(pointerSpy).toHaveBeenLastCalledWith(true, 0.25, 0, false);

    dispatchPointer('lostpointercapture', { pointerId: 4, pointerType: 'mouse' });
    expect(pointerSpy).toHaveBeenLastCalledWith(false, null, null, false);

    const ctrl = (globalThis as Record<string, unknown>).__testHostControl as {
      triggerLevelComplete: (bonus: number) => void;
    };
    act(() => {
      ctrl.triggerLevelComplete(600);
    });

    expect(
      await screen.findByRole('dialog', { name: /host test game level 1 complete/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/\+600 clear bonus/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /next level/i }));
    expect(advanceSpy).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByRole('dialog', { name: /level 1 complete/i })
    ).not.toBeInTheDocument();

    unmount();
    expect(pointerSpy).toHaveBeenLastCalledWith(false, null, null, false);
    pointerSpy.mockRestore();
    ctxSpy.mockRestore();
  });

  it('supports configurable upLabel and downLabel in dpad touch controls while keeping defaults intact', async () => {
    const ctxSpy = mockCanvasContext();
    const { def } = createHostTestDefinition();
    const customDpadDef: ArcadeGameDefinition = {
      ...def,
      touchMode: 'dpad',
      hud: {
        secondaryLabel: 'Distance',
        secondaryUnit: 'm',
        levelPrefix: 'Tier',
        energyLabel: 'Shield',
        energyDisplay: 'bar',
        upLabel: 'Jump',
        downLabel: 'Slide',
      },
    };

    const { unmount } = render(
      <MemoryRouter>
        <GameHost definition={customDpadDef} backTo="/games/host-test" />
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole('button', { name: /start game/i }));
    const jumpPad = screen.getByRole('button', { name: 'Jump' });
    const slidePad = screen.getByRole('button', { name: 'Slide' });
    expect(jumpPad).toBeInTheDocument();
    expect(slidePad).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Move forward' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Move back' })).not.toBeInTheDocument();

    fireEvent.pointerDown(jumpPad, { pointerId: 7 });
    expect(jumpPad).toHaveAttribute('aria-pressed', 'true');
    fireEvent.pointerUp(jumpPad, { pointerId: 7 });
    expect(jumpPad).toHaveAttribute('aria-pressed', 'false');

    unmount();
    ctxSpy.mockRestore();
  });

  it('supports dual-action-horizontal touch controls with custom left/right/action/down labels and independent multi-touch release', async () => {
    const ctxSpy = mockCanvasContext();
    const { def } = createHostTestDefinition();
    const dualActionDef: ArcadeGameDefinition = {
      ...def,
      touchMode: 'dual-action-horizontal',
      hud: {
        secondaryLabel: 'Intercepts',
        secondaryUnit: '',
        levelPrefix: 'Wave',
        energyLabel: 'Core',
        energyDisplay: 'bar',
        leftLabel: 'Orbit left',
        rightLabel: 'Orbit right',
        actionLabel: 'Fire blaster',
        downLabel: 'Energy pulse',
      },
    };

    const { unmount } = render(
      <MemoryRouter>
        <GameHost definition={dualActionDef} backTo="/games/host-test" />
      </MemoryRouter>
    );

    fireEvent.click(await screen.findByRole('button', { name: /start game/i }));
    const orbitLeft = screen.getByRole('button', { name: 'Orbit left' });
    const orbitRight = screen.getByRole('button', { name: 'Orbit right' });
    const fireBtn = screen.getByRole('button', { name: 'Fire blaster' });
    const pulseBtn = screen.getByRole('button', { name: 'Energy pulse' });

    expect(orbitLeft).toBeInTheDocument();
    expect(orbitRight).toBeInTheDocument();
    expect(fireBtn).toBeInTheDocument();
    expect(pulseBtn).toBeInTheDocument();

    fireEvent.pointerDown(orbitLeft, { pointerId: 10 });
    fireEvent.pointerDown(fireBtn, { pointerId: 11 });
    expect(orbitLeft).toHaveAttribute('aria-pressed', 'true');
    expect(fireBtn).toHaveAttribute('aria-pressed', 'true');

    fireEvent.pointerUp(orbitLeft, { pointerId: 10 });
    expect(orbitLeft).toHaveAttribute('aria-pressed', 'false');
    expect(fireBtn).toHaveAttribute('aria-pressed', 'true');

    fireEvent.pointerDown(pulseBtn, { pointerId: 12 });
    expect(pulseBtn).toHaveAttribute('aria-pressed', 'true');
    fireEvent.pointerUp(fireBtn, { pointerId: 11 });
    fireEvent.pointerCancel(pulseBtn, { pointerId: 12 });
    expect(fireBtn).toHaveAttribute('aria-pressed', 'false');
    expect(pulseBtn).toHaveAttribute('aria-pressed', 'false');

    unmount();
    ctxSpy.mockRestore();
  });
});
