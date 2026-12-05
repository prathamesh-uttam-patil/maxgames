export const ARENA_WIDTH = 800;
export const ARENA_HEIGHT = 600;

export const TRACK_LEFT = 95;
export const TRACK_RIGHT = 705;
export const TRACK_WIDTH = TRACK_RIGHT - TRACK_LEFT;

export const LANE_COUNT = 5;
export const LANE_WIDTH = TRACK_WIDTH / LANE_COUNT;

export const PLAYER_WIDTH = 44;
export const PLAYER_HEIGHT = 54;
export const PLAYER_START_X = ARENA_WIDTH / 2;
export const PLAYER_START_Y = ARENA_HEIGHT - 102;
export const PLAYER_MIN_Y = 120;
export const PLAYER_MAX_Y = ARENA_HEIGHT - 44;

export const PLAYER_MAX_SPEED_X = 430;
export const PLAYER_MAX_SPEED_Y = 310;
export const PLAYER_ACCEL = 2200;
export const PLAYER_DRAG = 10.5;

export const BASE_SCROLL_SPEED = 275;
export const MAX_SCROLL_SPEED = 660;
export const SPEED_GROWTH_PER_SECOND = 8.5;

export const ENERGY_MAX = 100;
export const ENERGY_DAMAGE_PER_HIT = 50;
export const ENERGY_RESTORE_PER_CELL = 15;
export const COLLISION_INVULNERABLE_SECONDS = 1.1;

export const CELL_BASE_POINTS = 75;
export const COMBO_MAX = 5;
export const COMBO_DURATION_SECONDS = 4.2;

export const DEFAULT_RUN_SEED = 20261205;
export const MAX_PARTICLES = 36;
