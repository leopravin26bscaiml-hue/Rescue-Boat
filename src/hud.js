/**
 * Responsive gameplay HUD displaying level, score, countdown timer, hull health, and rescues.
 */
import { GAME_WIDTH, HUD_TOP_HEIGHT, FONT_FAMILY } from "./config.js";

export function drawGameplayHUD(ctx, { levelNumber, score, timerText, isLowTime, hull, maxHull, rescued, targetRescues, onboardCount, capacity }) {
  ctx.save();
  ctx.fillStyle = "rgba(7, 25, 41, 0.88)";
  ctx.fillRect(0, 0, GAME_WIDTH, HUD_TOP_HEIGHT);
  ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, HUD_TOP_HEIGHT);
  ctx.lineTo(GAME_WIDTH, HUD_TOP_HEIGHT);
  ctx.stroke();

  ctx.font = `700 15px ${FONT_FAMILY}`;
  ctx.textAlign = "left";
  ctx.fillStyle = "#38bdf8";
  ctx.fillText(`LEVEL ${levelNumber}`, 20, 28);

  ctx.fillStyle = "#f8fafc";
  ctx.fillText(`SCORE: ${score}`, 20, 52);

  // Countdown timer
  ctx.textAlign = "center";
  ctx.font = `800 24px ${FONT_FAMILY}`;
  ctx.fillStyle = isLowTime ? "#f87171" : "#f8fafc";
  ctx.fillText(timerText, GAME_WIDTH / 2, 44);

  // Hull bar
  const barX = 220;
  const barY = 26;
  const barW = 160;
  const barH = 16;
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(barX, barY, barW, barH);
  const ratio = Math.max(0, Math.min(1, hull / maxHull));
  ctx.fillStyle = ratio > 0.5 ? "#22c55e" : ratio > 0.25 ? "#f59e0b" : "#ef4444";
  ctx.fillRect(barX, barY, barW * ratio, barH);
  ctx.strokeStyle = "#94a3b8";
  ctx.strokeRect(barX, barY, barW, barH);

  ctx.font = `600 13px ${FONT_FAMILY}`;
  ctx.textAlign = "left";
  ctx.fillStyle = "#cbd5e1";
  ctx.fillText(`HULL ${Math.ceil(hull)}%`, barX, 58);

  // Rescued & onboard
  ctx.textAlign = "right";
  ctx.font = `700 16px ${FONT_FAMILY}`;
  ctx.fillStyle = "#fbbf24";
  ctx.fillText(`RESCUED: ${rescued} / ${targetRescues}`, GAME_WIDTH - 175, 30);
  ctx.fillStyle = "#93c5fd";
  ctx.font = `600 13px ${FONT_FAMILY}`;
  ctx.fillText(`ONBOARD: ${onboardCount} / ${capacity}`, GAME_WIDTH - 175, 52);
  ctx.restore();
}
