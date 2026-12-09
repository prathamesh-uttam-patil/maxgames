import type { ArcadeGameManifest } from '../../arcade/types';
import { ARENA_HEIGHT, ARENA_WIDTH, MAX_LIVES } from './constants';

export const PRISM_BREAKER_MANIFEST: ArcadeGameManifest = {
  id: 'mg-orig-02',
  slug: 'prism-breaker',
  title: 'Prism Breaker',
  tagline:
    'Deflect charged energy spheres, shatter layered prism walls, and chain power-up surges.',
  description:
    'Steer your magnetic reflector paddle across five handcrafted geometric arenas. Crack armored blocks, build up to x6 volley combos, and catch Wide Paddle, Multi-Ball, Slow Motion, and Prism Burst capsules.',
  logicalWidth: ARENA_WIDTH,
  logicalHeight: ARENA_HEIGHT,
  orientationHint: 'Mouse, Keyboard & Touch supported',
  touchMode: 'action-horizontal',
  hud: {
    secondaryLabel: 'Bricks',
    secondaryUnit: '',
    levelPrefix: 'Level',
    energyLabel: 'Lives',
    energyDisplay: 'lives',
    maxLives: MAX_LIVES,
    actionLabel: 'Launch ball',
  },
  controls: {
    keys: 'A/D, Arrow keys, or Mouse move to steer; Space or click to launch; Escape/P to pause',
    touch: 'Drag across arena or hold Left/Right buttons; Lightning button launches ball',
    summary:
      'Keep your energy ball alive, angle paddle bank shots, and collect prism capsules',
  },
  instructions: [
    'Move your paddle with A/D, Arrow keys, mouse movement, or touch drag/buttons; press Space, click, or tap Lightning to launch.',
    'Strike reinforced and armored bricks multiple times, chaining volley hits before touching the paddle to stack combos up to x6.',
    'Catch glowing W (Wide Paddle), M (Multi-Ball), S (Slow Motion), and B (Prism Burst) capsules while protecting your lives.',
  ],
};
