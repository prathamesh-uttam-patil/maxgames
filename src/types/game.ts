export type GameCategory =
  | 'Action'
  | 'Adventure'
  | 'Puzzle'
  | 'Racing'
  | 'Sports'
  | 'Arcade'
  | 'Strategy'
  | 'Casual';

export type GameSourceStatus = 'catalogue-only' | 'playable';

/**
 * Phase 2 extension hook for verified playable game integrations.
 * Phase 1 entries strictly use `sourceStatus: 'catalogue-only'`.
 */
export interface PlayableIntegration {
  kind: 'verified-iframe' | 'local-module';
  verifiedOrigin?: string;
  entryPath?: string;
  attribution?: string;
}

export interface Game {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: GameCategory;
  thumbnail: string;
  aspectRatio: '16/9' | '4/3' | '1/1';
  featured: boolean;
  trending: boolean;
  popularityRank?: number;
  addedAt: string;
  sourceStatus: GameSourceStatus;
  assetLicense: string;
  isOriginal?: boolean;
  instructions?: readonly string[];
  playableIntegration?: PlayableIntegration;
}
