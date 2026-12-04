import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '../App';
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

describe('Phase 1 routing and catalogue detail pages', () => {
  it('renders homepage at /', () => {
    renderAt('/');
    expect(
      screen.getByRole('heading', { level: 1, name: /less scrolling\. more playing\./i })
    ).toBeInTheDocument();
    expect(document.title).toBe('MaxGames — Less scrolling. More playing.');
  });

  it('renders full game detail view at /games/:slug with honest preview status and related games', () => {
    renderAt('/games/nebula-drift');
    expect(screen.getByRole('heading', { level: 1, name: 'Nebula Drift' })).toBeInTheDocument();
    expect(document.title).toBe('Nebula Drift — Catalogue Preview | MaxGames');
    expect(screen.getByText(/catalogue preview only/i)).toBeInTheDocument();
    expect(screen.getByText('Honest Catalogue Preview')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /game overview & controls/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /related games/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^play$/i })).not.toBeInTheDocument();
  });

  it('handles invalid game slugs gracefully on /games/:slug', () => {
    renderAt('/games/invalid-game-slug');
    expect(screen.getByRole('heading', { level: 1, name: /game not found/i })).toBeInTheDocument();
    expect(document.title).toBe('Game Not Found | MaxGames');
    expect(screen.getByText(/invalid-game-slug/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse all games/i })).toHaveAttribute('href', '/');
  });

  it('renders favorites route at /favorites with empty state CTA when none are saved', () => {
    renderAt('/favorites');
    expect(screen.getByRole('heading', { level: 1, name: /your favorites/i })).toBeInTheDocument();
    expect(document.title).toBe('Your Favorites | MaxGames');
    expect(screen.getByRole('heading', { level: 2, name: /no favorite games yet/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse games/i })).toHaveAttribute('href', '/');
  });

  it.each([
    ['/about', /a cleaner way to discover browser games/i, 'About MaxGames | MaxGames'],
    ['/contact', /get in touch with the maxgames team/i, 'Contact | MaxGames'],
    ['/privacy', /how maxgames phase 1 handles browser data/i, 'Privacy Policy | MaxGames'],
    ['/terms', /maxgames phase 1 terms overview/i, 'Terms of Use | MaxGames'],
  ])('renders informational route %s with honest content', (route, headingPattern, expectedTitle) => {
    renderAt(route);
    expect(screen.getByRole('heading', { level: 1, name: headingPattern })).toBeInTheDocument();
    expect(document.title).toBe(expectedTitle);
  });

  it('renders custom 404 page on unknown routes', () => {
    renderAt('/this-route-does-not-exist');
    expect(screen.getByRole('heading', { level: 1, name: /page not found/i })).toBeInTheDocument();
    expect(document.title).toBe('Page Not Found | MaxGames');
  });
});
