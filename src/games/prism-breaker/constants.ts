export const ARENA_WIDTH = 800;
export const ARENA_HEIGHT = 600;

export const PLAYFIELD_LEFT = 24;
export const PLAYFIELD_RIGHT = ARENA_WIDTH - 24;
export const PLAYFIELD_WIDTH = PLAYFIELD_RIGHT - PLAYFIELD_LEFT;
export const ARENA_TOP = 32;

export const PADDLE_Y = 544;
export const PADDLE_HEIGHT = 16;
export const PADDLE_WIDTH_DEFAULT = 116;
export const PADDLE_WIDTH_WIDE = 172;
export const PADDLE_SPEED = 560;
export const PADDLE_POINTER_MAX_SPEED = 1500;

export const BALL_RADIUS = 9;
export const MAX_SUBSTEP_TRAVEL = BALL_RADIUS * 0.5;
export const BASE_BALL_SPEED = 380;
export const SPEED_PER_LEVEL = 28;
export const RALLY_SPEED_STEP = 4;
export const MIN_BALL_SPEED = 240;
export const MAX_BALL_SPEED = 640;
export const MAX_PADDLE_BOUNCE_RAD = (62 * Math.PI) / 180;
export const MIN_VERTICAL_VELOCITY_RATIO = 0.28;
export const MIN_HORIZONTAL_NUDGE = 28;
export const MAX_BALLS = 6;

export const STARTING_LIVES = 3;
export const MAX_LIVES = 5;
export const COMBO_MAX = 6;
export const LEVEL_CLEAR_BASE_BONUS = 500;
export const LIFE_BONUS_POINTS = 200;

export const GRID_COLS = 10;
export const BRICK_WIDTH = 64;
export const BRICK_HEIGHT = 22;
export const BRICK_GAP = 8;
export const GRID_OFFSET_X =
  (ARENA_WIDTH - (GRID_COLS * BRICK_WIDTH + (GRID_COLS - 1) * BRICK_GAP)) / 2;
export const GRID_OFFSET_Y = 74;

export const BRICK_POINTS = {
  standard: { hit: 0, shatter: 100 },
  reinforced: { hit: 50, shatter: 180 },
  armored: { hit: 50, shatter: 280 },
  'prism-core': { hit: 60, shatter: 220 },
} as const;

export const POWERUP_WIDTH = 44;
export const POWERUP_HEIGHT = 20;
export const POWERUP_FALL_SPEED = 148;
export const POWERUP_DROP_CHANCE = 0.24;
export const MAX_ACTIVE_CAPSULES = 4;

export const POWERUP_DURATIONS = {
  widePaddle: 12,
  slowMotion: 8,
  prismBurst: 6,
} as const;

export const SLOW_MOTION_FACTOR = 0.65;
export const PRISM_BURST_RADIUS = 84;
export const PRISM_BURST_CATCH_BONUS = 75;

export const MAX_PARTICLES = 120;
export const MAX_SHOCKWAVES = 16;
export const MAX_TRAIL_POINTS = 7;

export const DEFAULT_RUN_SEED = 0x50524953;
