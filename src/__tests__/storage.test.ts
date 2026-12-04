import { describe, expect, it, vi } from 'vitest';
import {
  safeGetStorageItem,
  safeReadJson,
  safeRemoveStorageItem,
  safeSetStorageItem,
  safeWriteJson,
} from '../utils/storage';

describe('storage utilities', () => {
  it('writes, reads, and removes primitive string entries', () => {
    expect(safeSetStorageItem('test:key', 'dark')).toBe(true);
    expect(safeGetStorageItem('test:key')).toBe('dark');
    expect(safeRemoveStorageItem('test:key')).toBe(true);
    expect(safeGetStorageItem('test:key')).toBeNull();
  });

  it('falls back safely when JSON is malformed or fails validation', () => {
    window.localStorage.setItem('test:bad-json', '{broken');
    const isStringArray = (v: unknown): v is string[] =>
      Array.isArray(v) && v.every((item) => typeof item === 'string');

    expect(safeReadJson('test:bad-json', [], isStringArray)).toEqual([]);

    window.localStorage.setItem('test:wrong-shape', JSON.stringify({ nope: true }));
    expect(safeReadJson('test:wrong-shape', ['default'], isStringArray)).toEqual(['default']);

    expect(safeWriteJson('test:valid', ['a', 'b'])).toBe(true);
    expect(safeReadJson('test:valid', [], isStringArray)).toEqual(['a', 'b']);
  });

  it('survives localStorage throwing SecurityError or QuotaExceededError', () => {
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

    expect(safeGetStorageItem('any')).toBeNull();
    expect(safeSetStorageItem('any', 'value')).toBe(false);

    getSpy.mockRestore();
    setSpy.mockRestore();
  });
});
