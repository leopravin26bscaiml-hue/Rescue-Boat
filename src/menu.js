/**
 * Main menu / title screen renderer with instructions and Start Game button.
 */
import { GAME_WIDTH, GAME_HEIGHT, FONT_FAMILY } from "./config.js";

export const MENU_START_BUTTON = Object.freeze({
  x: GAME_WIDTH / 2 - 120,
  y: 440,
  w: 240,
  h: 54,
});

export function drawMainMenu(ctx, isHoveringStart) {
  ctx.save();
  ctx.fillStyle = "rgba(4, 18, 32, 0.78)";
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.textAlign = "center";
  ctx.fillStyle = "#38bdf8";
  ctx.font = `700 16px ${FONT_FAMILY}`;
  ctx.fillText("G0270 – COAST GUARD MISSION", GAME_WIDTH / 2, 165);

  ctx.fillStyle = "#f8fafc";
  ctx.font = `900 56px ${FONT_FAMILY}`;
  ctx.fillText("RESCUE BOAT", GAME_WIDTH / 2, 226);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = `500 18px ${FONT_FAMILY}`;
  ctx.fillText("Reach stranded survivors and return them to the Safe Dock before time runs out.", GAME_WIDTH / 2, 274);

  ctx.fillStyle = "#94a3b8";
  ctx.font = `600 15px ${FONT_FAMILY}`;
  ctx.fillText("Controls: WASD / Arrow Keys to Steer & Throttle  |  SPACE: Boost  |  E: Quick Rescue  |  P: Pause", GAME_WIDTH / 2, 330);
  ctx.fillText("Avoid dangerous ocean currents, whirlpools, and rocky islands.", GAME_WIDTH / 2, 360);

  const btn = MENU_START_BUTTON;
  ctx.fillStyle = isHoveringStart ? "#0ea5e9" : "#0284c7";
  ctx.beginPath();
  ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 10);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = `800 20px ${FONT_FAMILY}`;
  ctx.fillText("START GAME", GAME_WIDTH / 2, btn.y + 34);
  ctx.restore();
}
