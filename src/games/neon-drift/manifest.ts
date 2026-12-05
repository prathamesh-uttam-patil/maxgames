import type { ArcadeGameManifest } from '../../arcade/types';
import { ARENA_HEIGHT, ARENA_WIDTH } from './constants';

export const NEON_DRIFT_MANIFEST: ArcadeGameManifest = {
  id: 'mg-orig-01',
  slug: 'neon-drift',
  title: 'Neon Drift',
  tagline:
    'Weave through neon highway hazards, gather energy cells, and chase new personal bests.',
  description:
    'Pilot an agile interceptor down a high-speed neon highway. Dodge coral barriers, interceptor drones, and pulsing mines while chaining lime energy pickups.',
  logicalWidth: ARENA_WIDTH,
  logicalHeight: ARENA_HEIGHT,
  orientationHint: 'Portrait & Landscape supported (Landscape gives wider comfort)',
  touchMode: 'dpad',
  controls: {
    keys: 'WASD or Arrow keys to steer, Escape or P to pause',
    touch: 'On-screen directional buttons anchored in the bottom arena corners',
    summary:
      'Steer smoothly and collect lime cells for shield recovery and combo points',
  },
  instructions: [
    'Use WASD, Arrow keys, or the on-screen touch pad to steer across all five highway lanes.',
    'Collect lime energy cells to build combo multipliers up to x5 and recharge shield energy.',
    'Survive rising speed tiers—two unshielded coral barrier collisions end the run.',
  ],
};
