export const ARENA_WIDTH = 800;
export const ARENA_HEIGHT = 600;

export const CENTER_X = ARENA_WIDTH / 2;
export const CENTER_Y = ARENA_HEIGHT / 2;

export const CORE_RADIUS = 32;
export const CORE_MAX_HEALTH = 100;
export const CORE_CRITICAL_THRESHOLD = 35;
export const WAVE_CORE_REPAIR = 10;

export const ORBIT_RADIUS = 94;
export const ORBIT_ANGULAR_SPEED = 3.6;
export const PLAYER_RADIUS = 14;
export const PLAYER_INVULNERABLE_SECONDS = 0.75;
export const POINTER_CENTER_DEADZONE = 44;

export const FIRE_COOLDOWN_SECONDS = 0.16;
export const PROJECTILE_SPEED = 680;
export const PROJECTILE_RADIUS = 6;
export const MAX_PROJECTILES = 36;

export const PULSE_START_CHARGE = 50;
export const PULSE_CHARGE_PER_KILL = 12;
export const PULSE_MAX_CHARGE = 100;
export const PULSE_COST = 100;
export const PULSE_RADIUS = 175;
export const PULSE_DAMAGE = 2;
export const PULSE_COOLDOWN_SECONDS = 1.0;

export const SPAWN_RADIUS = 276;
export const SPLIT_MIN_RADIUS = 135;

export const WAVE_BASE_QUOTA = 6;
export const WAVE_QUOTA_STEP = 3;
export const WAVE_MAX_QUOTA = 26;
export const WAVE_BREATHER_SECONDS = 1.6;
export const WAVE_CLEAR_BONUS_BASE = 150;

export const INITIAL_SPAWN_INTERVAL_SECONDS = 1.25;
export const MIN_SPAWN_INTERVAL_SECONDS = 0.48;
export const SPAWN_INTERVAL_STEP_SECONDS = 0.08;

export const SPEED_SCALING_PER_WAVE = 0.06;
export const MAX_ENEMY_SPEED_MULTIPLIER = 1.45;
export const MIN_INTERCEPTOR_ARRIVAL_SECONDS = 1.35;

export const REACTION_TIME_SECONDS = 0.2;
export const INTERCEPTION_MARGIN_SECONDS = 0.06;

export const COMBO_MAX = 5;
export const COMBO_DURATION_SECONDS = 4.5;

export const MAX_ENEMIES = 28;
export const MAX_PARTICLES = 90;
export const MAX_SHOCKWAVES = 6;

export const ENEMY_STATS = {
  scout: {
    hp: 1,
    radius: 12,
    baseSpeed: 92,
    coreDamage: 15,
    points: 100,
    weaveAmplitude: 0,
    weaveFreq: 0,
  },
  interceptor: {
    hp: 1,
    radius: 11,
    baseSpeed: 116,
    coreDamage: 15,
    points: 140,
    weaveAmplitude: 0.42,
    weaveFreq: 3.1,
  },
  armored: {
    hp: 3,
    radius: 20,
    baseSpeed: 62,
    coreDamage: 30,
    points: 260,
    weaveAmplitude: 0,
    weaveFreq: 0,
  },
  splitter: {
    hp: 2,
    radius: 16,
    baseSpeed: 76,
    coreDamage: 20,
    points: 180,
    weaveAmplitude: 0.14,
    weaveFreq: 2.2,
  },
  'mini-spark': {
    hp: 1,
    radius: 9,
    baseSpeed: 112,
    coreDamage: 10,
    points: 60,
    weaveAmplitude: 0.25,
    weaveFreq: 3.8,
  },
} as const;

export const DEFAULT_RUN_SEED = 0x4f524254;
