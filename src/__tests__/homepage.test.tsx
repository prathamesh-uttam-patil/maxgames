import { fireEvent, render, screen, waitForElementToBeRemoved, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { EmptyState } from '../components/EmptyState';
import { FavoritesProvider } from '../context/FavoritesContext';
import { ThemeProvider } from '../context/ThemeContext';

function renderHome(initialPath = '/') {
  return render(
    <ThemeProvider>
      <FavoritesProvider>
        <MemoryRouter initialEntries={[initialPath]}>
          <AppRoutes />
        </MemoryRouter>
      </FavoritesProvider>
    </ThemeProvider>
  );
}

describe('MaxGames homepage discovery & filtering (Milestone C)', () => {
  it('renders hero, MaxGames Originals, curated shelves, all-games grid (18 titles), and zero iframes', () => {
    const { container } = renderHome();

    expect(screen.queryByText(/milestone a/i)).not.toBeInTheDocument();
    expect(container.querySelectorAll('iframe')).toHaveLength(0);

    expect(
      screen.getByRole('heading', { level: 1, name: /less scrolling\.\s*more playing\./i })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /maxgames originals/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /featured games/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /trending games/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /popular games/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /recently added/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: /all games/i })).toBeInTheDocument();
    expect(screen.getByText('18 titles')).toBeInTheDocument();
    expect(
      screen.getAllByRole('link', { name: /play now\s+neon drift/i })[0]
    ).toHaveAttribute('href', '/play/neon-drift');
    expect(
      screen.getAllByRole('link', { name: /play now\s+prism breaker/i })[0]
    ).toHaveAttribute('href', '/play/prism-breaker');
    expect(
      screen.getAllByRole('link', { name: /play now\s+volt runner/i })[0]
    ).toHaveAttribute('href', '/play/volt-runner');
    expect(
      screen.getAllByRole('link', { name: /play now\s+orbit defender/i })[0]
    ).toHaveAttribute('href', '/play/orbit-defender');
    expect(screen.queryByRole('button', { name: /^play$/i })).not.toBeInTheDocument();
  });

  it('filters by title search, category chip, and combined AND logic with EmptyState recovery', () => {
    renderHome();

    const searchInput = screen.getByRole('searchbox', { name: /search games by title/i });
    fireEvent.change(searchInput, { target: { value: 'rally' } });
    expect(screen.getByRole('heading', { level: 2, name: '1 game found' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Apex Rally 88' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2, name: /trending games/i })).not.toBeInTheDocument();

    const sportsChip = screen.getByRole('button', { name: 'Sports' });
    fireEvent.click(sportsChip);
    expect(sportsChip).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('heading', { level: 2, name: '0 games found' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: /no matching games found/i })).toBeInTheDocument();

    const racingChip = screen.getByRole('button', { name: 'Racing' });
    fireEvent.click(racingChip);
    expect(screen.getByRole('heading', { level: 2, name: '1 game found' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Apex Rally 88' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /clear search/i }));
    expect(searchInput).toHaveValue('');
    expect(screen.getByRole('heading', { level: 2, name: '2 games found' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'All Categories' }));
    expect(screen.getByRole('heading', { level: 2, name: /featured games/i })).toBeInTheDocument();
  });

  it('recovers from EmptyState via reset filters button', () => {
    renderHome('/?q=nonexistent&category=Action');
    expect(screen.getByRole('heading', { level: 3, name: /no matching games found/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /reset filters/i }));
    expect(screen.getByRole('searchbox', { name: /search games by title/i })).toHaveValue('');
    expect(screen.getByRole('button', { name: 'All Categories' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('heading', { level: 2, name: /featured games/i })).toBeInTheDocument();
  });

  it('opens and closes accessible mobile navigation and renders complete footer links', async () => {
    renderHome();

    const menuButton = screen.getByRole('button', { name: /open navigation menu/i });
    fireEvent.click(menuButton);
    const dialog = screen.getByRole('dialog', { name: /mobile navigation/i });
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-modal', 'true');

    // Tab wraps smoothly inside dialog and Escape restores focus to trigger
    const closeBtn = within(dialog).getByRole('button', { name: /close navigation menu/i });
    closeBtn.focus();
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    expect(dialog.contains(document.activeElement)).toBe(true);

    fireEvent.keyDown(window, { key: 'Escape' });
    await waitForElementToBeRemoved(dialog);
    expect(menuButton).toHaveFocus();

    // Respect prefers-reduced-motion by dismissing immediately without exit timer delay
    const mmSpy = vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: () => false,
    }));
    fireEvent.click(menuButton);
    expect(screen.getByRole('dialog', { name: /mobile navigation/i })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: /mobile navigation/i })).not.toBeInTheDocument();
    expect(menuButton).toHaveFocus();
    mmSpy.mockRestore();

    const footerExplore = screen.getByRole('navigation', { name: /explore links/i });
    const footerInfo = screen.getByRole('navigation', { name: /company and legal links/i });
    expect(footerExplore).toHaveTextContent(/discover/i);
    expect(footerExplore).toHaveTextContent(/favorites/i);
    expect(footerInfo).toHaveTextContent(/about/i);
    expect(footerInfo).toHaveTextContent(/contact/i);
    expect(footerInfo).toHaveTextContent(/privacy/i);
    expect(footerInfo).toHaveTextContent(/terms/i);
  });

  it('renders reusable EmptyState cleanly with action callback', () => {
    let clicked = false;
    render(
      <EmptyState
        title="No matching games"
        description="Try resetting your filters."
        actionLabel="Reset filters"
        onAction={() => {
          clicked = true;
        }}
      />
    );

    expect(screen.getByRole('status')).toHaveTextContent(/no matching games/i);
    fireEvent.click(screen.getByRole('button', { name: /reset filters/i }));
    expect(clicked).toBe(true);
  });
});
