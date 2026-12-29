/**
 * Visual effects: water wake ripples, rescue particles, and floating feedback text.
 */
export function createEffectsSystem() {
  const ripples = [];
  const particles = [];
  const floatTexts = [];

  function addRipple(x, y, color = "rgba(255, 255, 255, 0.5)", startR = 10, endR = 54, life = 0.65) {
    ripples.push({ x, y, color, startR, endR, life, maxLife: life });
  }

  function addFloatText(x, y, text, color = "#f8fafc") {
    floatTexts.push({ x, y, text, color, life: 1.3, maxLife: 1.3 });
  }

  function update(dt) {
    for (let i = ripples.length - 1; i >= 0; i--) {
      ripples[i].life -= dt;
      if (ripples[i].life <= 0) ripples.splice(i, 1);
    }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      floatTexts[i].life -= dt;
      floatTexts[i].y -= 28 * dt;
      if (floatTexts[i].life <= 0) floatTexts.splice(i, 1);
    }
  }

  function draw(ctx) {
    for (const r of ripples) {
      const t = 1 - r.life / r.maxLife;
      const radius = r.startR + (r.endR - r.startR) * t;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.textAlign = "center";
    ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
    for (const ft of floatTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }

  return { ripples, particles, floatTexts, addRipple, addFloatText, update, draw };
}
