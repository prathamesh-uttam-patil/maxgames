import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MotionConfig } from 'framer-motion';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../App';
import { FavoritesProvider } from '../context/FavoritesContext';
import {
  FAVORITES_STORAGE_KEY,
  sanitizeFavoriteIds,
} from '../context/favorites-utils';
import { ThemeProvider } from '../context/ThemeContext';

function renderApp(initialPath = '/') {
  return render(
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <FavoritesProvider>
          <MemoryRouter initialEntries={[initialPath]}>
            <AppRoutes />
          </MemoryRouter>
        </FavoritesProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}

describe('Milestone D favourites persistence and synchronization', () => {
  it('syncs favourite state across HomePage, FavoritesPage, and GameDetailPage and persists across remount', () => {
    const firstRender = renderApp('/');

    const saveNebulaButtons = screen.getAllByRole('button', {
      name: 'Save Nebula Drift to favorites',
    });
    expect(saveNebulaButtons[0]).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(saveNebulaButtons[0]!);

    expect(
      screen.getAllByRole('button', {
        name: 'Remove Nebula Drift from favorites',
      })[0]
    ).toHaveAttribute('aria-pressed', 'true');
    expect(window.localStorage.getItem(FAVORITES_STORAGE_KEY)).toBe(
      JSON.stringify(['mg-01'])
    );

    const primaryNav = screen.getByRole('navigation', {
      name: /primary navigation/i,
    });
    const navFavoritesLink = within(primaryNav).getByRole('link', {
      name: /favorites/i,
    });
    expect(navFavoritesLink).toHaveTextContent(/1 saved/i);

    // Navigate to /favorites and verify saved game renders
    fireEvent.click(navFavoritesLink);
    expect(
      screen.getByRole('heading', { level: 1, name: /your favorites/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Nebula Drift' })
    ).toBeInTheDocument();

    // Remove it directly from /favorites -> shows empty state with Browse Games CTA
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove Nebula Drift from favorites' })
    );
    expect(
      screen.getByRole('heading', { level: 2, name: /no favorite games yet/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse Games' })).toHaveAttribute(
      'href',
      '/'
    );
    expect(window.localStorage.getItem(FAVORITES_STORAGE_KEY)).toBe(
      JSON.stringify([])
    );

    // Navigate back to Discover and confirm Nebula Drift is unfavourited
    fireEvent.click(
      within(primaryNav).getByRole('link', { name: 'Discover' })
    );
    expect(
      screen.getAllByRole('button', {
        name: 'Save Nebula Drift to favorites',
      })[0]
    ).toHaveAttribute('aria-pressed', 'false');

    // Open game detail page and add favourite from detail view
    fireEvent.click(screen.getByRole('link', { name: /view spotlight preview/i }));
    expect(
      screen.getByRole('heading', { level: 1, name: 'Nebula Drift' })
    ).toBeInTheDocument();
    const detailFavBtn = screen.getByRole('button', {
      name: 'Save Nebula Drift to favorites',
    });
    fireEvent.click(detailFavBtn);
    expect(detailFavBtn).toHaveAttribute('aria-pressed', 'true');
    expect(window.localStorage.getItem(FAVORITES_STORAGE_KEY)).toBe(
      JSON.stringify(['mg-01'])
    );

    // Simulate page reload via unmount + fresh mount at /favorites
    firstRender.unmount();
    renderApp('/favorites');
    expect(
      screen.getByRole('heading', { level: 3, name: 'Nebula Drift' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Remove Nebula Drift from favorites' })
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('safely ignores malformed JSON, wrong shapes, duplicates, and invalid stored game IDs', () => {
    expect(
      sanitizeFavoriteIds(['mg-01', 'invalid-id', 123, null, 'mg-01', 'mg-05'])
    ).toEqual(['mg-01', 'mg-05']);

    window.localStorage.setItem(FAVORITES_STORAGE_KEY, '{not-valid-json');
    const badJsonRender = renderApp('/favorites');
    expect(
      screen.getByRole('heading', { level: 2, name: /no favorite games yet/i })
    ).toBeInTheDocument();
    badJsonRender.unmount();

    window.localStorage.setItem(
      FAVORITES_STORAGE_KEY,
      JSON.stringify(['ghost-game-999', 'mg-03', 'mg-03'])
    );
    renderApp('/favorites');
    expect(
      screen.getByRole('heading', { level: 3, name: 'Prism Cascade' })
    ).toBeInTheDocument();
    expect(screen.getByText('1 saved game')).toBeInTheDocument();
  });

  it('keeps working in memory when localStorage throws SecurityError or QuotaExceededError', () => {
    const storageProto = Object.getPrototypeOf(window.localStorage) as Storage;
    const getSpy = vi
      .spyOn(storageProto, 'getItem')
      .mockImplementation(() => {
        throw new Error('blocked');
      });
    const setSpy = vi
      .spyOn(storageProto, 'setItem')
      .mockImplementation(() => {
        throw new Error('quota');
      });

    renderApp('/games/cipher-vault');
    const favBtn = screen.getByRole('button', {
      name: 'Save Cipher Vault to favorites',
    });
    expect(favBtn).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(favBtn);
    expect(
      screen.getByRole('button', { name: 'Remove Cipher Vault from favorites' })
    ).toHaveAttribute('aria-pressed', 'true');

    const primaryNav = screen.getByRole('navigation', {
      name: /primary navigation/i,
    });
    fireEvent.click(
      within(primaryNav).getByRole('link', { name: /favorites/i })
    );
    expect(
      screen.getByRole('heading', { level: 3, name: 'Cipher Vault' })
    ).toBeInTheDocument();

    getSpy.mockRestore();
    setSpy.mockRestore();
  });

  it('synchronizes cross-tab StorageEvent updates and Clear all resets safely', () => {
    renderApp('/favorites');
    expect(
      screen.getByRole('heading', { level: 2, name: /no favorite games yet/i })
    ).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: FAVORITES_STORAGE_KEY,
          newValue: JSON.stringify(['mg-01', 'unknown-id', 'mg-11']),
        })
      );
    });

    expect(screen.getByText('2 saved games')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Nebula Drift' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 3, name: 'Cipher Vault' })
    ).toBeInTheDocument();

    // Malformed cross-tab JSON falls back cleanly without throwing
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: FAVORITES_STORAGE_KEY,
          newValue: '{corrupt-json',
        })
      );
    });
    expect(
      screen.getByRole('heading', { level: 2, name: /no favorite games yet/i })
    ).toBeInTheDocument();

    // Repopulate then test Clear all button + cross-tab localStorage.clear() (key: null)
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: FAVORITES_STORAGE_KEY,
          newValue: JSON.stringify(['mg-02']),
        })
      );
    });
    expect(screen.getByText('1 saved game')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /clear all/i }));
    expect(
      screen.getByRole('heading', { level: 2, name: /no favorite games yet/i })
    ).toBeInTheDocument();
    expect(window.localStorage.getItem(FAVORITES_STORAGE_KEY)).toBe(
      JSON.stringify([])
    );

    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: FAVORITES_STORAGE_KEY,
          newValue: JSON.stringify(['mg-04']),
        })
      );
    });
    expect(screen.getByText('1 saved game')).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: null,
          newValue: null,
        })
      );
    });
    expect(
      screen.getByRole('heading', { level: 2, name: /no favorite games yet/i })
    ).toBeInTheDocument();
  });
});
