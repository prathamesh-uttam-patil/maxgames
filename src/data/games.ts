import abyssalEchoArt from '../assets/games/abyssal-echo.svg';
import apexRallyArt from '../assets/games/apex-rally-88.svg';
import breezyCourtArt from '../assets/games/breezy-court.svg';
import cinderTrailArt from '../assets/games/cinder-trail.svg';
import cipherVaultArt from '../assets/games/cipher-vault.svg';
import hexboundTacticsArt from '../assets/games/hexbound-tactics.svg';
import kineticPinballArt from '../assets/games/kinetic-pinball.svg';
import mossAndMortarArt from '../assets/games/moss-and-mortar.svg';
import nebulaDriftArt from '../assets/games/nebula-drift.svg';
import neonDriftArt from '../assets/games/neon-drift.svg';
import orbitDefenderArt from '../assets/games/orbit-defender.svg';
import prismBreakerArt from '../assets/games/prism-breaker.svg';
import prismCascadeArt from '../assets/games/prism-cascade.svg';
import skylineDashArt from '../assets/games/skyline-dash.svg';
import starfallBastionArt from '../assets/games/starfall-bastion.svg';
import strikerPulseArt from '../assets/games/striker-pulse.svg';
import voltBreakerArt from '../assets/games/volt-breaker.svg';
import voltRunnerArt from '../assets/games/volt-runner.svg';
import type { Game } from '../types/game';

/**
 * Centralized MaxGames catalogue:
 * - 14 preserved Phase 1 entries (`sourceStatus: 'catalogue-only'`)
 * - 4 verified first-party MaxGames Originals (`Neon Drift`, `Prism Breaker`, `Volt Runner`, `Orbit Defender`, `sourceStatus: 'playable'`)
 */
export const GAMES_CATALOGUE: readonly Game[] = [
  {
    id: 'mg-orig-01',
    slug: 'neon-drift',
    title: 'Neon Drift',
    description:
      'Pilot an agile interceptor down a high-speed neon highway, dodging coral hazards while gathering lime energy cells.',
    category: 'Arcade',
    thumbnail: neonDriftArt,
    aspectRatio: '4/3',
    featured: false,
    trending: false,
    popularityRank: 15,
    addedAt: '2026-12-05',
    sourceStatus: 'playable',
    isOriginal: true,
    assetLicense: 'MaxGames Originals first-party vector artwork & engine',
    instructions: [
      'Use WASD, Arrow keys, or the on-screen directional pad to steer smoothly across five highway lanes.',
      'Collect lime energy cells to build up to x5 combo multipliers and recharge shield energy.',
      'Avoid coral barriers, interceptor drones, and surging mines as highway speed ramps upward.',
    ],
    playableIntegration: {
      kind: 'local-module',
      entryPath: 'neon-drift',
      attribution: 'MaxGames Originals',
    },
  },
  {
    id: 'mg-orig-02',
    slug: 'prism-breaker',
    title: 'Prism Breaker',
    description:
      'Command a magnetic reflector paddle, crack multi-layer prism formations, build x6 combos, and trigger energy power-ups.',
    category: 'Arcade',
    thumbnail: prismBreakerArt,
    aspectRatio: '4/3',
    featured: false,
    trending: false,
    popularityRank: 16,
    addedAt: '2026-12-05',
    sourceStatus: 'playable',
    isOriginal: true,
    assetLicense: 'MaxGames Originals first-party vector artwork & engine',
    instructions: [
      'Move with A/D, Arrow keys, mouse movement, or touch drag/buttons; press Space, click, or tap Lightning to launch.',
      'Break standard, reinforced, armored, and prism-core blocks while chaining volley combos up to x6.',
      'Catch Wide Paddle, Multi-Ball, Slow Motion, and Prism Burst capsules without losing your final ball.',
    ],
    playableIntegration: {
      kind: 'local-module',
      entryPath: 'prism-breaker',
      attribution: 'MaxGames Originals',
    },
  },
  {
    id: 'mg-orig-03',
    slug: 'volt-runner',
    title: 'Volt Runner',
    description:
      'Sprint through a three-lane cyber skyline—switch lanes, leap coral ground hurdles, slide overhead gantries, and collect lime volt cells.',
    category: 'Arcade',
    thumbnail: voltRunnerArt,
    aspectRatio: '4/3',
    featured: false,
    trending: false,
    popularityRank: 17,
    addedAt: '2026-12-09',
    sourceStatus: 'playable',
    isOriginal: true,
    assetLicense: 'MaxGames Originals first-party vector artwork & engine',
    instructions: [
      'Use A/D, Left/Right, or touch swipes/D-pad to switch across the three perspective skyline lanes.',
      'Press W, Up, or Space (or tap Jump) to clear low ground barriers; jumping cancels an active slide.',
      'Press S or Down (or tap Slide) to duck beneath overhead laser beams and chain lime cells up to x5.',
    ],
    playableIntegration: {
      kind: 'local-module',
      entryPath: 'volt-runner',
      attribution: 'MaxGames Originals',
    },
  },
  {
    id: 'mg-orig-04',
    slug: 'orbit-defender',
    title: 'Orbit Defender',
    description:
      'Orbit a central luminous energy core, fire outward to intercept Scout, Interceptor, Armored, and Splitter threats, and trigger Energy Pulse blasts.',
    category: 'Arcade',
    thumbnail: orbitDefenderArt,
    aspectRatio: '4/3',
    featured: false,
    trending: false,
    popularityRank: 18,
    addedAt: '2026-12-09',
    sourceStatus: 'playable',
    isOriginal: true,
    assetLicense: 'MaxGames Originals first-party vector artwork & engine',
    instructions: [
      'Orbit smoothly counter-clockwise or clockwise with A/D, Left/Right, pointer drag, or Orbit touch buttons.',
      'Press Space, W/Up, click, or tap Fire blaster to shoot radially outward along your orbit angle.',
      'Charge Nova meters via interceptions to 100%, then press S/Down or Shield to deploy an Energy Pulse wave.',
    ],
    playableIntegration: {
      kind: 'local-module',
      entryPath: 'orbit-defender',
      attribution: 'MaxGames Originals',
    },
  },
  {
    id: 'mg-01',
    slug: 'nebula-drift',
    title: 'Nebula Drift',
    description:
      'Thread zero-gravity orbital hairpins and chain speed boosts through sunlit asteroid ribbons.',
    category: 'Racing',
    thumbnail: nebulaDriftArt,
    aspectRatio: '16/9',
    featured: true,
    trending: true,
    popularityRank: 1,
    addedAt: '2026-11-12',
    sourceStatus: 'catalogue-only',
    assetLicense: 'Original MaxGames vector cover artwork',
    instructions: [
      'Hold left or right steering controls before orbital apex markers to initiate a clean drift arc.',
      'Release drift cleanly through lime boost gates to sustain chain velocity.',
      'Avoid outer ring debris to preserve shield momentum across three laps.',
    ],
  },
  {
    id: 'mg-02',
    slug: 'volt-breaker',
    title: 'Volt Breaker',
    description:
      'Deflect kinetic energy orbs through multi-layer vector walls with tight paddle bank shots.',
    category: 'Arcade',
    thumbnail: voltBreakerArt,
    aspectRatio: '4/3',
    featured: true,
    trending: true,
    popularityRank: 2,
    addedAt: '2026-11-18',
    sourceStatus: 'catalogue-only',
    assetLicense: 'Original MaxGames vector cover artwork',
    instructions: [
      'Slide the deflector paddle smoothly to angle rebounds into upper coral barrier rows.',
      'Strike matching color clusters consecutively to widen the active pulse wave.',
      'Catch falling capacitor capsules while keeping the main orb in play.',
    ],
  },
  {
    id: 'mg-03',
    slug: 'prism-cascade',
    title: 'Prism Cascade',
    description:
      'Rotate refractive crystal blocks to route dual-color light beams across geometric vaults.',
    category: 'Puzzle',
    thumbnail: prismCascadeArt,
    aspectRatio: '4/3',
    featured: true,
    trending: false,
    popularityRank: 3,
    addedAt: '2026-11-08',
    sourceStatus: 'catalogue-only',
    assetLicense: 'Original MaxGames vector cover artwork',
    instructions: [
      'Select any isometric prism tile to rotate its beam splitters in 90-degree steps.',
      'Match incoming beam colors with each vault receptor simultaneously.',
      'Solve puzzles within par move counts to unlock mirror chamber layouts.',
    ],
  },
  {
    id: 'mg-04',
    slug: 'skyline-dash',
    title: 'Skyline Dash',
    description:
      'Sprint across twilight rooftops, time clean vault arcs, and keep momentum alive across gaps.',
    category: 'Action',
    thumbnail: skylineDashArt,
    aspectRatio: '4/3',
    featured: false,
    trending: true,
    popularityRank: 4,
    addedAt: '2026-11-22',
    sourceStatus: 'catalogue-only',
    assetLicense: 'Original MaxGames vector cover artwork',
    instructions: [
      'Tap jump right at rooftop ledges to convert forward speed into a long vault arc.',
      'Trigger mid-air dash bursts to reach elevated lime zip platforms.',
      'Chain clean landings without stumbling against rooftop vents.',
    ],
  },
  {
    id: 'mg-05',
    slug: 'apex-rally-88',
    title: 'Apex Rally 88',
    description:
      'Slide through dusty canyon switchbacks and nail clean apex exits against crisp stage clocks.',
    category: 'Racing',
    thumbnail: apexRallyArt,
    aspectRatio: '4/3',
    featured: false,
    trending: true,
    popularityRank: 5,
    addedAt: '2026-11-04',
    sourceStatus: 'catalogue-only',
    assetLicense: 'Original MaxGames vector cover artwork',
    instructions: [
      'Feather braking ahead of hairpin crests to keep rear traction controlled on gravel.',
      'Clip inner apex curbs for clean exit acceleration down desert straights.',
      'Beat target sector split times across four canyon stages.',
    ],
  },
  {
    id: 'mg-06',
    slug: 'hexbound-tactics',
    title: 'Hexbound Tactics',
    description:
      'Outmaneuver rival squads on compact hex islands using elevation control and turn-order timing.',
    category: 'Strategy',
    thumbnail: hexboundTacticsArt,
    aspectRatio: '4/3',
    featured: false,
    trending: true,
    popularityRank: 6,
    addedAt: '2026-11-15',
    sourceStatus: 'catalogue-only',
    assetLicense: 'Original MaxGames vector cover artwork',
    instructions: [
      'Position ranged units on high-ground hexes for extended line of sight.',
      'Use vanguard shields to lock chokepoint bridges between islands.',
      'Preview enemy action order before committing end-of-turn swaps.',
    ],
  },
  {
    id: 'mg-07',
    slug: 'striker-pulse',
    title: 'Striker Pulse',
    description:
      'Bend curling set-pieces past compact defensive walls in crisp three-minute tactical matches.',
    category: 'Sports',
    thumbnail: strikerPulseArt,
    aspectRatio: '4/3',
    featured: false,
    trending: false,
    popularityRank: 7,
    addedAt: '2026-11-25',
    sourceStatus: 'catalogue-only',
    assetLicense: 'Original MaxGames vector cover artwork',
    instructions: [
      'Drag an aiming arc from the ball to balance shot curve against wind angle.',
      'Pass diagonally into open half-spaces before calling for a one-touch strike.',
      'Time goalkeeper dives on counter-attack breakaways.',
    ],
  },
  {
    id: 'mg-08',
    slug: 'abyssal-echo',
    title: 'Abyssal Echo',
    description:
      'Ping sonar arcs through sunken ridges to chart thermal trenches and recover lost dive logs.',
    category: 'Adventure',
    thumbnail: abyssalEchoArt,
    aspectRatio: '4/3',
    featured: false,
    trending: false,
    popularityRank: 8,
    addedAt: '2026-11-29',
    sourceStatus: 'catalogue-only',
    assetLicense: 'Original MaxGames vector cover artwork',
    instructions: [
      'Emit short sonar pulses to reveal dark canyon walls without disturbing deep wildlife.',
      'Ride gentle thermal updrafts to conserve bathysphere battery reserve.',
      'Scan sunken beacon capsules to piece together the expedition map.',
    ],
  },
  {
    id: 'mg-09',
    slug: 'moss-and-mortar',
    title: 'Moss & Mortar',
    description:
      'Arrange sunlit courtyard planters, arched stones, and terraced greenery at your own pace.',
    category: 'Casual',
    thumbnail: mossAndMortarArt,
    aspectRatio: '4/3',
    featured: false,
    trending: false,
    popularityRank: 9,
    addedAt: '2026-12-01',
    sourceStatus: 'catalogue-only',
    assetLicense: 'Original MaxGames vector cover artwork',
    instructions: [
      'Place arched stone blocks and wooden planters freely onto sunlit grid terraces.',
      'Pair shade ferns beneath tall arches to unlock warm courtyard blooms.',
      'Rotate camera perspectives to inspect your garden sanctuary with zero timers.',
    ],
  },
  {
    id: 'mg-10',
    slug: 'kinetic-pinball',
    title: 'Kinetic Pinball',
    description:
      'Launch high-speed steel spheres through angled bumpers, twin ramps, and coral multiplier targets.',
    category: 'Arcade',
    thumbnail: kineticPinballArt,
    aspectRatio: '4/3',
    featured: false,
    trending: true,
    popularityRank: 10,
    addedAt: '2026-11-28',
    sourceStatus: 'catalogue-only',
    assetLicense: 'Original MaxGames vector cover artwork',
    instructions: [
      'Control left and right flippers independently to catch and cradle fast rebounds.',
      'Hit upper coral drop-targets in sequence to light the central multiplier ring.',
      'Apply gentle table nudges carefully without triggering a tilt lock.',
    ],
  },
  {
    id: 'mg-11',
    slug: 'cipher-vault',
    title: 'Cipher Vault',
    description:
      'Align rotating mechanical rings and notch logic keys to unlock layered clockwork safes.',
    category: 'Puzzle',
    thumbnail: cipherVaultArt,
    aspectRatio: '4/3',
    featured: false,
    trending: false,
    popularityRank: 11,
    addedAt: '2026-11-24',
    sourceStatus: 'catalogue-only',
    assetLicense: 'Original MaxGames vector cover artwork',
    instructions: [
      'Rotate inner and outer dial rings while watching coupled gear pins.',
      'Align all three lime notch markers onto the vertical keyhole axis.',
      'Toggle pin locks to freeze solved rings while adjusting inner tumblers.',
    ],
  },
  {
    id: 'mg-12',
    slug: 'starfall-bastion',
    title: 'Starfall Bastion',
    description:
      'Rotate orbital shield arcs and intercept incoming meteor showers before they breach core sectors.',
    category: 'Strategy',
    thumbnail: starfallBastionArt,
    aspectRatio: '4/3',
    featured: false,
    trending: false,
    popularityRank: 12,
    addedAt: '2026-11-30',
    sourceStatus: 'catalogue-only',
    assetLicense: 'Original MaxGames vector cover artwork',
    instructions: [
      'Sweep defensive shield segments around the central bastion ring.',
      'Prioritize fast coral comet clusters before allocating energy to outer turrets.',
      'Rebuild damaged relay nodes between meteor waves.',
    ],
  },
  {
    id: 'mg-13',
    slug: 'cinder-trail',
    title: 'Cinder Trail',
    description:
      'Traverse volcanic ridge paths, light ancient stone lanterns, and chart high-altitude passes.',
    category: 'Adventure',
    thumbnail: cinderTrailArt,
    aspectRatio: '4/3',
    featured: false,
    trending: false,
    popularityRank: 13,
    addedAt: '2026-11-20',
    sourceStatus: 'catalogue-only',
    assetLicense: 'Original MaxGames vector cover artwork',
    instructions: [
      'Follow lantern markers across shifting basalt steps before ember winds rise.',
      'Ignite ridge shrines to establish safe checkpoints along steep climbs.',
      'Observe ash wind gusts to time crossings over narrow stone bridges.',
    ],
  },
  {
    id: 'mg-14',
    slug: 'breezy-court',
    title: 'Breezy Court',
    description:
      'Trade snappy diagonal volleys and drop shots on sunlit rooftop paddle-tennis courts.',
    category: 'Sports',
    thumbnail: breezyCourtArt,
    aspectRatio: '4/3',
    featured: false,
    trending: false,
    popularityRank: 14,
    addedAt: '2026-12-02',
    sourceStatus: 'catalogue-only',
    assetLicense: 'Original MaxGames vector cover artwork',
    instructions: [
      'Move across the baseline and hold swing briefly to charge crisp crosscourt drives.',
      'Tap soft net volleys when opponents pull deep behind the service line.',
      'Win best-of-three rooftop tiebreaks across shifting afternoon wind gusts.',
    ],
  },
] as const;
