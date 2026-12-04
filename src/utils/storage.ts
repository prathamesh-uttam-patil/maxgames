/**
 * Safe wrappers around Web Storage (localStorage) so restricted contexts,
 * quota errors, or malformed JSON never crash rendering.
 */

export function safeGetStorageItem(key: string): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function safeSetStorageItem(key: string, value: string): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function safeRemoveStorageItem(key: string): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return false;
    }
    window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function safeReadJson<T>(
  key: string,
  fallback: T,
  isValid: (value: unknown) => value is T
): T {
  const raw = safeGetStorageItem(key);
  if (raw === null) {
    return fallback;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    return isValid(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function safeWriteJson(key: string, value: unknown): boolean {
  try {
    const serialized = JSON.stringify(value);
    return safeSetStorageItem(key, serialized);
  } catch {
    return false;
  }
}
