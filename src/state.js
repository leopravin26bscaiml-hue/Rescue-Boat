/**
 * Game state constants and state manager for G0270 – Rescue Boat.
 */
export const GAME_STATES = Object.freeze({
  MENU: "title",
  PLAYING: "playing",
  PAUSED: "paused",
  LEVEL_COMPLETE: "level_complete",
  GAME_OVER: "gameover",
  VICTORY: "victory",
});

export class GameStateManager {
  constructor(initialState = GAME_STATES.MENU) {
    this.current = initialState;
  }

  get state() {
    return this.current;
  }

  is(stateName) {
    return this.current === stateName;
  }

  isPlaying() {
    return this.current === GAME_STATES.PLAYING;
  }

  transition(nextState) {
    if (!Object.values(GAME_STATES).includes(nextState)) {
      throw new Error(`Invalid game state: ${nextState}`);
    }
    this.current = nextState;
    return this.current;
  }

  togglePause() {
    if (this.current === GAME_STATES.PLAYING) {
      return this.transition(GAME_STATES.PAUSED);
    }
    if (this.current === GAME_STATES.PAUSED) {
      return this.transition(GAME_STATES.PLAYING);
    }
    return this.current;
  }
}
