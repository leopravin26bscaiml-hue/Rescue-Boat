/**
 * Keyboard input controller for boat movement (WASD + Arrow keys) and actions.
 */
export function createInputController() {
  const keys = new Set();

  function onKeyDown(event) {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) {
      event.preventDefault();
    }
    keys.add(event.code);
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function onBlur() {
    keys.clear();
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);

  function getBoatControls() {
    let throttle = 0;
    if (keys.has("ArrowUp") || keys.has("KeyW")) throttle += 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) throttle -= 1;

    let steer = 0;
    if (keys.has("ArrowRight") || keys.has("KeyD")) steer += 1;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) steer -= 1;

    const boost = keys.has("Space") && throttle > 0;
    return { throttle, steer, boost };
  }

  function destroy() {
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", onBlur);
  }

  return { keys, getBoatControls, destroy };
}
