/**
 * Boat hull health, damage cooldown, and failure state integration.
 */
import { GAME_STATES } from "./state.js";

export function applyHullDamage(boat, amount, stateManager, cooldownSeconds = 0.65) {
  if (boat.hitCooldown > 0) return false;

  boat.hull = Math.max(0, boat.hull - amount);
  boat.hitCooldown = cooldownSeconds;

  if (boat.hull <= 0 && stateManager) {
    stateManager.transition(GAME_STATES.GAME_OVER);
  }
  return true;
}

export function healHull(boat, amount) {
  boat.hull = Math.min(boat.maxHull, boat.hull + amount);
}

export function updateDamageCooldown(boat, dt) {
  if (boat.hitCooldown > 0) {
    boat.hitCooldown = Math.max(0, boat.hitCooldown - dt);
  }
}
