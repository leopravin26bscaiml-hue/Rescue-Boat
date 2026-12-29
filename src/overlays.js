/**
 * State overlay screens: Level Complete, Victory, and Game Over.
 */
import { GAME_WIDTH, GAME_HEIGHT, FONT_FAMILY } from "./config.js";

export const OVERLAY_BUTTON = Object.freeze({
  x: GAME_WIDTH / 2 - 120,
  y: 420,
  w: 240,
  h: 52,
});

export function drawLevelCompleteOverlay(ctx, { levelNumber, score, rescued, timeRemaining, isHovering }) {
  ctx.save();
  ctx.fillStyle = "rgba(4, 18, 32, 0.82)";
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.textAlign = "center";
  ctx.fillStyle = "#38bdf8";
  ctx.font = `700 16px ${FONT_FAMILY}`;
  ctx.fillText(`LEVEL ${levelNumber} COMPLETE`, GAME_WIDTH / 2, 190);

  ctx.fillStyle = "#f8fafc";
  ctx.font = `900 44px ${FONT_FAMILY}`;
  ctx.fillText("ALL SURVIVORS SAFE!", GAME_WIDTH / 2, 245);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = `600 18px ${FONT_FAMILY}`;
  ctx.fillText(`Score: ${score}  |  Rescued: ${rescued}  |  Time Bonus: ${Math.ceil(timeRemaining) * 10}`, GAME_WIDTH / 2, 305);

  const btn = OVERLAY_BUTTON;
  ctx.fillStyle = isHovering ? "#22c55e" : "#16a34a";
  ctx.beginPath();
  ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 10);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.font = `800 19px ${FONT_FAMILY}`;
  ctx.fillText("NEXT LEVEL", GAME_WIDTH / 2, btn.y + 33);
  ctx.restore();
}
