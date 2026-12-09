import type { ArcadeGameManifest } from '../../arcade/types';
import { ARENA_HEIGHT, ARENA_WIDTH } from './constants';

export const ORBIT_DEFENDER_MANIFEST: ArcadeGameManifest = {
  id: 'mg-orig-04',
  slug: 'orbit-defender',
  title: 'Orbit Defender',
  tagline:
    'Pilot an orbital interceptor around a luminous energy core, intercept approaching threats, and unleash Energy Pulse waves.',
  description:
    'Guard the central energy core from 360-degree space swarms. Orbit smoothly around the core perimeter, fire radial pulses outward to break Scout Drones, Swift Interceptors, Armored Bastions, and Splitter Cores, and spend full Nova Charge on defensive Energy Pulse blasts.',
  logicalWidth: ARENA_WIDTH,
  logicalHeight: ARENA_HEIGHT,
  orientationHint: 'Keyboard, Pointer Drag & Dual-Action Touch supported',
  touchMode: 'dual-action-horizontal',
  hud: {
    secondaryLabel: 'Intercepts',
    secondaryUnit: '',
    levelPrefix: 'Wave',
    energyLabel: 'Core',
    energyDisplay: 'bar',
    leftLabel: 'Orbit left',
    rightLabel: 'Orbit right',
    actionLabel: 'Fire blaster',
    downLabel: 'Energy pulse',
  },
  controls: {
    keys: 'A/D or Left/Right to orbit; Space, W, or Up to fire; S or Down for Energy Pulse; Escape/P pause',
    touch: 'Left/Right buttons (or arena drag) to orbit; Lightning button to fire; Shield button for Energy Pulse',
    summary:
      'Position your craft along the core perimeter to intercept incoming threats and build x5 combos',
  },
  instructions: [
    'Orbit counter-clockwise or clockwise using A/D, Left/Right, pointer drag, or the Left/Right touch controls.',
    'Fire outward along your radial vector with Space, W/Up, mouse click, or Lightning to shatter incoming waves up to x5 combo.',
    'Charge your meter via interceptions to 100%, then press S/Down or tap Shield to fire an Energy Pulse shockwave that suppresses Splitter splits.',
  ],
};
