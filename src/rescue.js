/**
 * Proximity-based survivor rescue mechanic with capacity guard and duplicate prevention.
 */
import { BOAT_CAPACITY, RESCUE_RANGE, RESCUE_HOLD_TIME } from "./config.js";

export function attemptRescue(boat, person) {
  if (!person || person.status !== "stranded") return false;
  if (boat.onboard.length >= BOAT_CAPACITY) return false;

  person.status = "onboard";
  person.rescueProgress = 0;
  boat.onboard.push(person);
  if (boat.rescueTarget === person) {
    boat.rescueTarget = null;
  }
  return true;
}

export function updateRescueProximity(boat, survivors, keys, dt, onRescued, onBoatFull) {
  let nearest = null;
  let nearestDist = RESCUE_RANGE;

  for (const person of survivors) {
    if (person.status !== "stranded") {
      person.rescueProgress = 0;
      continue;
    }
    const d = Math.hypot(boat.x - person.x, boat.y - person.y);
    if (d <= nearestDist) {
      nearestDist = d;
      nearest = person;
    }
  }

  boat.rescueTarget = nearest;

  for (const person of survivors) {
    if (person.status !== "stranded") continue;
    if (person !== nearest) {
      person.rescueProgress = Math.max(0, person.rescueProgress - dt * 1.8);
      continue;
    }

    if (boat.onboard.length < BOAT_CAPACITY) {
      if (keys.has("KeyE")) {
        if (attemptRescue(boat, person) && onRescued) onRescued(person);
        return;
      }
      person.rescueProgress = Math.min(1, person.rescueProgress + dt / RESCUE_HOLD_TIME);
      if (person.rescueProgress >= 1) {
        if (attemptRescue(boat, person) && onRescued) onRescued(person);
        return;
      }
    } else {
      person.rescueProgress = 0;
      if (onBoatFull) onBoatFull();
    }
  }
}
