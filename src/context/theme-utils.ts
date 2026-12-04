import { createContext } from 'react';
import { safeGetStorageItem, safeSetStorageItem } from '../utils/storage';

export type ThemeMode = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'maxgames:theme-mode';

export interface ThemeContextValue {
  mode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setMode: (mode: ThemeMode) => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'system' || value === 'light' || value === 'dark';
}

export function getStoredThemeMode(): ThemeMode {
  const stored = safeGetStorageItem(THEME_STORAGE_KEY);
  return isThemeMode(stored) ? stored : 'system';
}

export function persistThemeMode(mode: ThemeMode): boolean {
  return safeSetStorageItem(THEME_STORAGE_KEY, mode);
}

export function getSystemTheme(): ResolvedTheme {
  try {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
  } catch {
    return 'light';
  }
  return 'light';
}

export function resolveTheme(mode: ThemeMode, systemTheme: ResolvedTheme): ResolvedTheme {
  return mode === 'system' ? systemTheme : mode;
}

export function applyThemeToDocument(resolved: ResolvedTheme, mode: ThemeMode): void {
  if (typeof document === 'undefined') {
    return;
  }
  const root = document.documentElement;
  root.dataset.theme = resolved;
  root.dataset.themeMode = mode;
  root.style.colorScheme = resolved;

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute('content', resolved === 'dark' ? '#14141b' : '#f8f8fc');
  }
}
