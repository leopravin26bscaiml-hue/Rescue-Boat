/**
 * 2D Ocean environment generator and renderer (water gradient, waves, sparkles).
 */
import { GAME_WIDTH, GAME_HEIGHT, WATER_TOP, WATER_BOTTOM } from "./config.js";

export function createOceanDetails(waveCount = 32, sparkleCount = 24) {
  const waveLines = [];
  for (let i = 0; i < waveCount; i++) {
    waveLines.push({
      x: Math.random() * GAME_WIDTH,
      y: WATER_TOP + 16 + Math.random() * (WATER_BOTTOM - WATER_TOP - 32),
      len: 28 + Math.random() * 44,
      speed: 14 + Math.random() * 18,
      phase: Math.random() * Math.PI * 2,
    });
  }

  const waterSparkles = [];
  for (let i = 0; i < sparkleCount; i++) {
    waterSparkles.push({
      x: 160 + Math.random() * (GAME_WIDTH - 200),
      y: WATER_TOP + 20 + Math.random() * (WATER_BOTTOM - WATER_TOP - 40),
      phase: Math.random() * Math.PI * 2,
      speed: 1.5 + Math.random() * 2,
    });
  }

  return { waveLines, waterSparkles };
}

export function updateOceanDetails(details, dt) {
  for (const w of details.waveLines) {
    w.x += w.speed * dt;
    if (w.x - w.len > GAME_WIDTH) {
      w.x = -w.len;
      w.y = WATER_TOP + 16 + Math.random() * (WATER_BOTTOM - WATER_TOP - 32);
    }
  }
}

export function drawOceanBackground(ctx, details, timeElapsed) {
  const grad = ctx.createLinearGradient(0, 0, GAME_WIDTH, GAME_HEIGHT);
  grad.addColorStop(0, "#0a3c5f");
  grad.addColorStop(0.55, "#0d4f7c");
  grad.addColorStop(1, "#093758");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.strokeStyle = "rgba(186, 230, 253, 0.14)";
  ctx.lineWidth = 2;
  for (const w of details.waveLines) {
    const offset = Math.sin(timeElapsed * 1.8 + w.phase) * 3;
    ctx.beginPath();
    ctx.moveTo(w.x, w.y + offset);
    ctx.quadraticCurveTo(w.x + w.len * 0.5, w.y - 4 + offset, w.x + w.len, w.y + offset);
    ctx.stroke();
  }

  for (const s of details.waterSparkles) {
    const alpha = 0.08 + 0.16 * Math.max(0, Math.sin(timeElapsed * s.speed + s.phase));
    ctx.fillStyle = `rgba(224, 242, 254, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}
