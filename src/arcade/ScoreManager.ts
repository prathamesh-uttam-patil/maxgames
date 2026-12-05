import { safeReadJson, safeWriteJson } from '../utils/storage';
import type { ScoreTracker } from './types';

export const HIGH_SCORE_STORAGE_PREFIX = 'maxgames:highscore:';

interface StoredHighScore {
  bestScore: number;
  updatedAt: string;
}

function sanitizeScoreValue(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    return 0;
  }
  return Math.floor(value);
}

function isStoredHighScore(value: unknown): value is StoredHighScore {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.bestScore === 'number' &&
    Number.isFinite(candidate.bestScore) &&
    candidate.bestScore >= 0
  );
}

export function getHighScoreStorageKey(gameId: string): string {
  return `${HIGH_SCORE_STORAGE_PREFIX}${gameId}`;
}

export function getStoredHighScore(gameId: string): number {
  const stored = safeReadJson<StoredHighScore | null>(
    getHighScoreStorageKey(gameId),
    null,
    (value): value is StoredHighScore | null => isStoredHighScore(value)
  );
  return stored ? sanitizeScoreValue(stored.bestScore) : 0;
}

export class ScoreManager implements ScoreTracker {
  private readonly gameId: string;
  private score = 0;
  private bestScore: number;
  private runIsNewBest = false;

  constructor(gameId: string) {
    this.gameId = gameId;
    this.bestScore = getStoredHighScore(gameId);
  }

  getScore(): number {
    return this.score;
  }

  getBestScore(): number {
    return this.bestScore;
  }

  isNewBest(): boolean {
    return this.runIsNewBest;
  }

  setScore(value: number): void {
    const normalized = sanitizeScoreValue(value);
    this.score = normalized;
    if (normalized > this.bestScore) {
      this.bestScore = normalized;
      this.runIsNewBest = true;
    }
  }

  addPoints(delta: number): void {
    if (!Number.isFinite(delta) || delta <= 0) {
      return;
    }
    this.setScore(this.score + delta);
  }

  commitRun(): boolean {
    const storedBest = getStoredHighScore(this.gameId);
    const highest = Math.max(this.bestScore, storedBest, this.score);
    const achievedNewBest = this.score > storedBest && this.score > 0;

    this.bestScore = highest;
    this.runIsNewBest = achievedNewBest || this.runIsNewBest;

    if (highest > 0) {
      safeWriteJson(getHighScoreStorageKey(this.gameId), {
        bestScore: highest,
        updatedAt: new Date().toISOString(),
      } satisfies StoredHighScore);
    }

    return this.runIsNewBest;
  }

  resetRun(): void {
    this.score = 0;
    this.runIsNewBest = false;
  }
}
