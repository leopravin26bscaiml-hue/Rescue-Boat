/**
 * Arena boundary clamping and dock deck collision prevention.
 */
import { GAME_WIDTH, WATER_TOP, WATER_BOTTOM } from "./config.js";

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function enforceArenaBoundaries(boat, dock) {
  boat.x = clamp(boat.x, boat.radius + 42, GAME_WIDTH - boat.radius - 8);
  boat.y = clamp(boat.y, WATER_TOP + boat.radius, WATER_BOTTOM - boat.radius);

  if (
    dock &&
    boat.y > dock.y - 4 &&
    boat.y < dock.y + dock.h + 4 &&
    boat.x < dock.x + dock.w + boat.radius
  ) {
    boat.x = dock.x + dock.w + boat.radius;
    if (boat.vx < 0) boat.vx *= -0.2;
  }
}
