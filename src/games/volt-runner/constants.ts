export const ARENA_WIDTH = 800;
export const ARENA_HEIGHT = 600;

export const HORIZON_Y = 204;
export const GROUND_Y = 564;

export const LANE_COUNT = 3;
export const STARTING_LANE = 1 as const;
export const LANE_SPREAD_HORIZON = 44;
export const LANE_SPREAD_GROUND = 228;

export const PLAYER_Z = 0.14;
export const PLAYER_Z_HALF_DEPTH = 0.032;
export const LANE_COLLISION_HALF_WIDTH = 0.42;

export const LANE_SWITCH_LERP_RATE = 18;
export const LANE_HOLD_REPEAT_SECONDS = 0.24;
export const SWIPE_THRESHOLD_NORM = 0.14;

// Runner vertical hitbox heights (ground yHeight = 0 upward in logical px)
export const RUNNER_STAND_HEIGHT = 76;
export const RUNNER_SLIDE_HEIGHT = 34;

// Jump & Slide physics (~122px peak height, ~0.71s total airtime)
export const JUMP_VELOCITY = 690;
export const GRAVITY = -1950;
export const FAST_FALL_GRAVITY_MULTIPLIER = 2.25;
export const JUMP_BUFFER_SECONDS = 0.12;
export const SLIDE_DURATION_SECONDS = 0.62;

// Obstacle vertical clearance bounds & depth slab
export const OBSTACLE_HALF_DEPTH = 0.022;
export const GROUND_BARRIER_BOTTOM = 0;
export const GROUND_BARRIER_TOP = 48;
export const OVERHEAD_BEAM_BOTTOM = 46;
export const OVERHEAD_BEAM_TOP = 152;
export const FULL_PYLON_BOTTOM = 0;
export const FULL_PYLON_TOP = 215;

// Forward depth movement & difficulty scaling
export const SPAWN_Z = 1.04;
export const DESPAWN_Z = -0.14;
export const INITIAL_SPAWN_DELAY = 0.95;
export const BASE_WORLD_SPEED = 0.5;
export const MAX_WORLD_SPEED = 1.04;
export const SPEED_GROWTH_PER_SECOND = 0.011;
export const METERS_PER_DEPTH_UNIT = 52;
export const DISTANCE_SCORE_MULTIPLIER = 2;
export const TIER_DISTANCE_STEP = 260;

// Reachability & fairness invariants across consecutive obstacle waves
export const LANE_SWITCH_COST_SECONDS = 0.15;
export const STAND_TO_JUMP_COST_SECONDS = 0.09;
export const STAND_TO_SLIDE_COST_SECONDS = 0.05;
export const JUMP_LAND_RECOVERY_SECONDS = 0.58;
export const JUMP_TO_JUMP_COST_SECONDS = 0.78;
export const JUMP_TO_SLIDE_COST_SECONDS = 0.52;
export const SLIDE_TO_STAND_COST_SECONDS = 0.12;
export const SLIDE_TO_JUMP_COST_SECONDS = 0.09;
export const SLIDE_TO_SLIDE_COST_SECONDS = 0.42;
export const MIN_REACTION_MARGIN_SECONDS = 0.2;
export const MIN_WAVE_HEADWAY_SECONDS = 0.58;
export const BASE_WAVE_HEADWAY_SECONDS = 0.96;

// Volt Shield, energy cells & combo system
export const ENERGY_MAX = 100;
export const COLLISION_DAMAGE = 50;
export const ENERGY_RESTORE_PER_CELL = 10;
export const INVULNERABLE_SECONDS = 1.15;

export const CELL_BASE_POINTS = 50;
export const CELL_RADIUS = 18;
export const COMBO_MAX = 5;
export const COMBO_DURATION_SECONDS = 4.0;

export const MAX_PARTICLES = 40;
export const DEFAULT_RUN_SEED = 0x564f4c54;
