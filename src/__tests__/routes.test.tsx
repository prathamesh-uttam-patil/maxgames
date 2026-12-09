import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { PlayRouteFallback } from '../components/PlayRouteFallback';
import { FavoritesProvider } from '../context/FavoritesContext';
import { ThemeProvider } from '../context/ThemeContext';

function renderAt(path: string) {
  return render(
    <ThemeProvider>
      <FavoritesProvider>
        <MemoryRouter initialEntries={[path]}>
          <AppRoutes />
        </MemoryRouter>
      </FavoritesProvider>
    </ThemeProvider>
  );
}

describe('Phase 1 + Phase 2 routing and lazy route geometry', () => {
  it('renders homepage synchronously at /', () => {
    renderAt('/');
    expect(
      screen.getByRole('heading', { level: 1, name: /less scrolling\.\s*more playing\./i })
    ).toBeInTheDocument();
    expect(document.title).toBe('MaxGames — Less scrolling. More playing.');
  });

  it('renders full game detail view at /games/:slug lazily with honest preview status and related games', async () => {
    renderAt('/games/nebula-drift');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Nebula Drift' })
    ).toBeInTheDocument();
    expect(document.title).toBe('Nebula Drift — Catalogue Preview | MaxGames');
    expect(screen.getByText(/catalogue preview only/i)).toBeInTheDocument();
    expect(screen.getByText('Honest Catalogue Preview')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: /game overview & controls/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: /related games/i })
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^play$/i })).not.toBeInTheDocument();
  });

  it('handles invalid game slugs gracefully on /games/:slug', async () => {
    renderAt('/games/invalid-game-slug');
    expect(
      await screen.findByRole('heading', { level: 1, name: /game not found/i })
    ).toBeInTheDocument();
    expect(document.title).toBe('Game Not Found | MaxGames');
    expect(screen.getByText(/invalid-game-slug/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse all games/i })).toHaveAttribute(
      'href',
      '/'
    );
  });

  it('renders favorites route at /favorites lazily with empty state CTA when none are saved', async () => {
    renderAt('/favorites');
    expect(
      await screen.findByRole('heading', { level: 1, name: /your favorites/i })
    ).toBeInTheDocument();
    expect(document.title).toBe('Your Favorites | MaxGames');
    expect(
      screen.getByRole('heading', { level: 2, name: /no favorite games yet/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse games/i })).toHaveAttribute(
      'href',
      '/'
    );
  });

  it.each([
    ['/about', /a cleaner way to discover browser games/i, 'About MaxGames | MaxGames'],
    ['/contact', /get in touch with the maxgames team/i, 'Contact | MaxGames'],
    ['/privacy', /how maxgames phase 1 handles browser data/i, 'Privacy Policy | MaxGames'],
    ['/terms', /maxgames phase 1 terms overview/i, 'Terms of Use | MaxGames'],
  ])(
    'renders lazy informational route %s with honest content',
    async (route, headingPattern, expectedTitle) => {
      renderAt(route);
      expect(
        await screen.findByRole('heading', { level: 1, name: headingPattern })
      ).toBeInTheDocument();
      expect(document.title).toBe(expectedTitle);
    }
  );

  it('renders Neon Drift, Prism Breaker, and Volt Runner detail pages with Verified Playable badge and Play Now launch links', async () => {
    const neonDetail = renderAt('/games/neon-drift');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Neon Drift' })
    ).toBeInTheDocument();
    expect(document.title).toBe('Neon Drift — Play Now | MaxGames');
    expect(screen.getByText('Verified Playable')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^play now$/i })).toHaveAttribute(
      'href',
      '/play/neon-drift'
    );
    neonDetail.unmount();

    const prismDetail = renderAt('/games/prism-breaker');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Prism Breaker' })
    ).toBeInTheDocument();
    expect(document.title).toBe('Prism Breaker — Play Now | MaxGames');
    expect(screen.getByText('Verified Playable')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^play now$/i })).toHaveAttribute(
      'href',
      '/play/prism-breaker'
    );
    prismDetail.unmount();

    const voltDetail = renderAt('/games/volt-runner');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Volt Runner' })
    ).toBeInTheDocument();
    expect(document.title).toBe('Volt Runner — Play Now | MaxGames');
    expect(screen.getByText('Verified Playable')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^play now$/i })).toHaveAttribute(
      'href',
      '/play/volt-runner'
    );
    voltDetail.unmount();

    renderAt('/games/orbit-defender');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Orbit Defender' })
    ).toBeInTheDocument();
    expect(document.title).toBe('Orbit Defender — Play Now | MaxGames');
    expect(screen.getByText('Verified Playable')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^play now$/i })).toHaveAttribute(
      'href',
      '/play/orbit-defender'
    );
  });

  it('renders structural PlayRouteFallback mirroring /play/:slug geometry for all playable originals', () => {
    const neonFallback = render(
      <MemoryRouter initialEntries={['/play/neon-drift']}>
        <Routes>
          <Route path="/play/:slug" element={<PlayRouteFallback />} />
        </Routes>
      </MemoryRouter>
    );

    expect(
      screen.getByRole('link', { name: /back to neon drift/i })
    ).toHaveAttribute('href', '/games/neon-drift');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Neon Drift' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: /how to play/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/loading arcade runtime/i)).toBeInTheDocument();
    neonFallback.unmount();

    const prismFallback = render(
      <MemoryRouter initialEntries={['/play/prism-breaker']}>
        <Routes>
          <Route path="/play/:slug" element={<PlayRouteFallback />} />
        </Routes>
      </MemoryRouter>
    );

    expect(
      screen.getByRole('link', { name: /back to prism breaker/i })
    ).toHaveAttribute('href', '/games/prism-breaker');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Prism Breaker' })
    ).toBeInTheDocument();
    expect(screen.getByText('Bricks')).toBeInTheDocument();
    expect(screen.getByText('Level 1')).toBeInTheDocument();
    prismFallback.unmount();

    const voltFallback = render(
      <MemoryRouter initialEntries={['/play/volt-runner']}>
        <Routes>
          <Route path="/play/:slug" element={<PlayRouteFallback />} />
        </Routes>
      </MemoryRouter>
    );

    expect(
      screen.getByRole('link', { name: /back to volt runner/i })
    ).toHaveAttribute('href', '/games/volt-runner');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Volt Runner' })
    ).toBeInTheDocument();
    expect(screen.getByText('Distance')).toBeInTheDocument();
    expect(screen.getByText('Shield')).toBeInTheDocument();
    voltFallback.unmount();

    render(
      <MemoryRouter initialEntries={['/play/orbit-defender']}>
        <Routes>
          <Route path="/play/:slug" element={<PlayRouteFallback />} />
        </Routes>
      </MemoryRouter>
    );

    expect(
      screen.getByRole('link', { name: /back to orbit defender/i })
    ).toHaveAttribute('href', '/games/orbit-defender');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Orbit Defender' })
    ).toBeInTheDocument();
    expect(screen.getByText('Intercepts')).toBeInTheDocument();
    expect(screen.getByText('Wave 1')).toBeInTheDocument();
    expect(screen.getByText('Core')).toBeInTheDocument();
  });

  it('launches Neon Drift, Prism Breaker, Volt Runner, and Orbit Defender on their /play routes and guards catalogue-only or unknown play routes', async () => {
    const ctx = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      fillRect: vi.fn(),
      rect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      closePath: vi.fn(),
      arc: vi.fn(),
      ellipse: vi.fn(),
      roundRect: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      strokeRect: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      setLineDash: vi.fn(),
      fillText: vi.fn(),
      createLinearGradient: () => ({ addColorStop: vi.fn() }),
      createRadialGradient: () => ({ addColorStop: vi.fn() }),
    } as unknown as CanvasRenderingContext2D;
    const ctxSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation(() => ctx);

    const playRender = renderAt('/play/neon-drift');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Neon Drift' })
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('button', { name: /start game/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /back to neon drift/i })
    ).toHaveAttribute('href', '/games/neon-drift');
    playRender.unmount();

    const prismRender = renderAt('/play/prism-breaker');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Prism Breaker' })
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('button', { name: /start game/i })
    ).toBeInTheDocument();
    expect(screen.getByText('Bricks')).toBeInTheDocument();
    expect(screen.getByText('Level 1')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /back to prism breaker/i })
    ).toHaveAttribute('href', '/games/prism-breaker');
    prismRender.unmount();

    const voltRender = renderAt('/play/volt-runner');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Volt Runner' })
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('button', { name: /start game/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /back to volt runner/i })
    ).toHaveAttribute('href', '/games/volt-runner');
    voltRender.unmount();

    const orbitRender = renderAt('/play/orbit-defender');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Orbit Defender' })
    ).toBeInTheDocument();
    expect(
      await screen.findByRole('button', { name: /start game/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /back to orbit defender/i })
    ).toHaveAttribute('href', '/games/orbit-defender');
    orbitRender.unmount();

    const previewOnlyRender = renderAt('/play/nebula-drift');
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /nebula drift is a catalogue preview/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /view game details/i })).toHaveAttribute(
      'href',
      '/games/nebula-drift'
    );
    previewOnlyRender.unmount();

    const prismPreviewOnlyRender = renderAt('/play/prism-cascade');
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /prism cascade is a catalogue preview/i,
      })
    ).toBeInTheDocument();
    prismPreviewOnlyRender.unmount();

    renderAt('/play/unknown-slug-x');
    expect(
      await screen.findByRole('heading', { level: 1, name: /playable game not found/i })
    ).toBeInTheDocument();

    ctxSpy.mockRestore();
  });

  it('renders custom 404 page lazily on unknown routes', async () => {
    renderAt('/this-route-does-not-exist');
    expect(
      await screen.findByRole('heading', { level: 1, name: /page not found/i })
    ).toBeInTheDocument();
    expect(document.title).toBe('Page Not Found | MaxGames');
  });
});
