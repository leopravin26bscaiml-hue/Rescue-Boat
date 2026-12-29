/**
 * Countdown timer that ticks only during active gameplay and triggers GAME_OVER on expiration.
 */
import { GAME_STATES } from "./state.js";

export class CountdownTimer {
  constructor(initialSeconds = 120) {
    this.initialSeconds = initialSeconds;
    this.remaining = initialSeconds;
  }

  reset(seconds = this.initialSeconds) {
    this.initialSeconds = seconds;
    this.remaining = seconds;
  }

  update(dt, stateManager) {
    if (!stateManager.isPlaying()) return false;
    this.remaining = Math.max(0, this.remaining - dt);
    if (this.remaining <= 0) {
      stateManager.transition(GAME_STATES.GAME_OVER);
      return true;
    }
    return false;
  }

  format() {
    const total = Math.ceil(this.remaining);
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }
}
