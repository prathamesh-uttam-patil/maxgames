import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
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
});
