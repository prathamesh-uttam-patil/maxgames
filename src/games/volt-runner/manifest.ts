import type { ArcadeGameManifest } from '../../arcade/types';
import { ARENA_HEIGHT, ARENA_WIDTH } from './constants';

export const VOLT_RUNNER_MANIFEST: ArcadeGameManifest = {
  id: 'mg-orig-03',
  slug: 'volt-runner',
  title: 'Volt Runner',
  tagline:
    'Sprint across a three-lane cyber skyline—switch lanes, leap barriers, slide laser gates, and bank volt cells.',
  description:
    'Dash through a glowing neo-city expressway. Switch across three perspective lanes, jump over ground shock hurdles, slide beneath overhead gantries, and chain lime energy cells to boost your Volt Shield and score multiplier.',
  logicalWidth: ARENA_WIDTH,
  logicalHeight: ARENA_HEIGHT,
  orientationHint: 'Keyboard, D-pad & Touch Swipes supported',
  touchMode: 'dpad',
  hud: {
    secondaryLabel: 'Distance',
    secondaryUnit: 'm',
    levelPrefix: 'Tier',
    energyLabel: 'Shield',
    energyDisplay: 'bar',
    upLabel: 'Jump',
    downLabel: 'Slide',
  },
  controls: {
    keys: 'A/D or Left/Right switch lanes; W/Up/Space jump; S/Down slide; Escape/P pause',
    touch: 'On-screen D-pad (Left/Right lanes, Jump, Slide) or swipe directly across the track',
    summary:
      'Anticipate approaching lane patterns, chain lime volt cells up to x5, and guard your Volt Shield',
  },
  instructions: [
    'Use A/D or Left/Right (or swipe/tap Left & Right) to switch sharply between the three cyber lanes.',
    'Press W, Up, or Space to jump cleanly over coral ground barriers—jumping cancels an active slide immediately.',
    'Press S or Down to slide under overhead laser beams and recover fast mid-air, collecting lime cells up to x5 combo.',
  ],
};
