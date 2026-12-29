/**
 * Pause, resume, and full state restart controller (no duplicate event listeners).
 */
import { BOAT_START } from "./config.js";
import { GAME_STATES } from "./state.js";

export function resetBoatState(boat) {
  boat.x = BOAT_START.x;
  boat.y = BOAT_START.y;
  boat.vx = 0;
  boat.vy = 0;
  boat.forwardSpeed = 0;
  boat.speed = 0;
  boat.throttleLevel = 0;
  boat.angle = BOAT_START.angle;
  boat.angularVel = 0;
  boat.lean = 0;
  boat.hull = boat.maxHull;
  boat.boost = boat.maxBoost;
  boat.boosting = false;
  boat.onboard = [];
  boat.hitCooldown = 0;
  boat.rescueTarget = null;
}

export function performFullRestart({ boat, scoreTracker, timer, stateManager, levelConfig, spawnSurvivors }) {
  resetBoatState(boat);
  scoreTracker.reset();
  timer.reset(levelConfig.timeLimit);
  if (spawnSurvivors) spawnSurvivors();
  stateManager.transition(GAME_STATES.PLAYING);
}
