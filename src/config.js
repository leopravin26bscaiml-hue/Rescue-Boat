/**
 * Game configuration and layout constants for G0270 – Rescue Boat.
 */
export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export const HUD_TOP_HEIGHT = 72;
export const HUD_BOTTOM_HEIGHT = 44;
export const WATER_TOP = HUD_TOP_HEIGHT + 6;
export const WATER_BOTTOM = GAME_HEIGHT - HUD_BOTTOM_HEIGHT - 6;

export const TARGET_RESCUES = 10;
export const BOAT_CAPACITY = 3;
export const ACTIVE_SURVIVORS = 5;
export const RESCUE_RANGE = 68;
export const RESCUE_HOLD_TIME = 0.65;

export const FONT_FAMILY = '"Segoe UI", system-ui, -apple-system, sans-serif';

export const BOAT_START = {
  x: 245,
  y: 360,
  angle: 0,
};

export const BOAT_TUNING = {
  radius: 22,
  baseSpeed: 260,
  boostSpeed: 405,
  reverseSpeed: 145,
  accel: 560,
  boostAccel: 940,
  reverseAccel: 340,
  brakeDecel: 700,
  throttleRampRate: 8.5,
  maxTurnRate: 3.05,
  turnAccel: 9.2,
  turnDamping: 6.4,
  linearDrag: 0.65,
  coastLinearDrag: 1.35,
  quadDrag: 0.0042,
  overSpeedDrag: 3.4,
  lateralGrip: 4.6,
  currentBlendRate: 5.0,
};
