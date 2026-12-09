import {
  BASE_BALL_SPEED,
  BRICK_GAP,
  BRICK_HEIGHT,
  BRICK_WIDTH,
  DEFAULT_RUN_SEED,
  GRID_COLS,
  GRID_OFFSET_X,
  GRID_OFFSET_Y,
  MAX_BALL_SPEED,
  SPEED_PER_LEVEL,
} from './constants';
import type { BrickEntity, BrickKind } from './types';

export class PrismRng {
  private state: number;

  constructor(seed = DEFAULT_RUN_SEED) {
    this.state = seed >>> 0 || DEFAULT_RUN_SEED;
  }

  next(): number {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  pick<T>(items: readonly T[]): T {
    const idx = Math.floor(this.next() * items.length);
    return items[idx] ?? items[0]!;
  }
}

export interface LevelBlueprint {
  name: string;
  rows: readonly string[];
}

export const PRISM_LEVEL_BLUEPRINTS: readonly LevelBlueprint[] = [
  {
    name: 'Neon Horizon',
    rows: [
      '.11111111.',
      '112P11P211',
      '1111221111',
      '.1P1111P1.',
    ],
  },
  {
    name: 'Twin Pyramids',
    rows: [
      '.2......2.',
      '2P2....2P2',
      '1112..2111',
      '1211..1121',
      '.1P1..1P1.',
    ],
  },
  {
    name: 'Matrix Fortress',
    rows: [
      '3121331213',
      '1P112211P1',
      '2131111312',
      '112P11P211',
      '.11122111.',
    ],
  },
  {
    name: 'Diamond Cascade',
    rows: [
      '....33....',
      '...3223...',
      '..32PP23..',
      '.21122112.',
      '..1P11P1..',
      '...1111...',
    ],
  },
  {
    name: 'Hyper Prism Reactor',
    rows: [
      '321P22P123',
      '2321331232',
      '12P2112P21',
      '3121P11213',
      '.21122112.',
    ],
  },
] as const;

function codeToBrickKind(code: string): BrickKind | null {
  switch (code) {
    case '1':
      return 'standard';
    case '2':
      return 'reinforced';
    case '3':
      return 'armored';
    case 'P':
      return 'prism-core';
    default:
      return null;
  }
}

export function getBrickMaxHp(kind: BrickKind): number {
  switch (kind) {
    case 'standard':
      return 1;
    case 'reinforced':
    case 'prism-core':
      return 2;
    case 'armored':
      return 3;
  }
}

export function getLevelBallBaseSpeed(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.min(
    MAX_BALL_SPEED - 80,
    BASE_BALL_SPEED + (safeLevel - 1) * SPEED_PER_LEVEL
  );
}

export function buildLevelBricks(
  level: number,
  startEntityId: number,
  seed = DEFAULT_RUN_SEED
): {
  levelName: string;
  bricks: BrickEntity[];
  nextEntityId: number;
} {
  const safeLevel = Math.max(1, Math.floor(level));
  const blueprintIndex = (safeLevel - 1) % PRISM_LEVEL_BLUEPRINTS.length;
  const blueprint = PRISM_LEVEL_BLUEPRINTS[blueprintIndex]!;
  const isExtendedTier = safeLevel > PRISM_LEVEL_BLUEPRINTS.length;
  const rng = new PrismRng((seed ^ Math.imul(safeLevel, 2654435761)) >>> 0);
  const upgradeChance = isExtendedTier
    ? Math.min(0.45, (safeLevel - PRISM_LEVEL_BLUEPRINTS.length) * 0.1)
    : 0;

  const bricks: BrickEntity[] = [];
  let entityId = startEntityId;

  blueprint.rows.forEach((rowStr, rowIdx) => {
    for (let colIdx = 0; colIdx < GRID_COLS; colIdx++) {
      const code = rowStr[colIdx] ?? '.';
      let kind = codeToBrickKind(code);
      if (!kind) {
        continue;
      }

      if (isExtendedTier && rng.next() < upgradeChance) {
        if (kind === 'standard') {
          kind = 'reinforced';
        } else if (kind === 'reinforced') {
          kind = 'armored';
        }
      }

      const maxHp = getBrickMaxHp(kind);
      bricks.push({
        id: entityId++,
        row: rowIdx,
        col: colIdx,
        x: GRID_OFFSET_X + colIdx * (BRICK_WIDTH + BRICK_GAP),
        y: GRID_OFFSET_Y + rowIdx * (BRICK_HEIGHT + BRICK_GAP),
        width: BRICK_WIDTH,
        height: BRICK_HEIGHT,
        kind,
        hp: maxHp,
        maxHp,
        active: true,
      });
    }
  });

  // In extended loop tiers, guarantee at least two prism-core bricks for variety
  if (isExtendedTier) {
    let prismCount = bricks.filter((b) => b.kind === 'prism-core').length;
    for (let i = 0; i < bricks.length && prismCount < 2; i++) {
      const b = bricks[i]!;
      if (b.kind === 'standard') {
        b.kind = 'prism-core';
        b.maxHp = 2;
        b.hp = 2;
        prismCount += 1;
      }
    }
  }

  return {
    levelName: isExtendedTier
      ? `${blueprint.name} II+${safeLevel - PRISM_LEVEL_BLUEPRINTS.length}`
      : blueprint.name,
    bricks,
    nextEntityId: entityId,
  };
}
