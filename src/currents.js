/**
 * Dangerous ocean current zones and whirlpools with configurable force, direction, and oscillation.
 */
export function createCurrentZone(config) {
  return {
    x: config.x,
    y: config.y,
    baseX: config.x,
    baseY: config.y,
    w: config.w,
    h: config.h,
    cornerR: config.cornerR ?? 18,
    vx: config.vx,
    vy: config.vy,
    yawStrength: config.yawStrength ?? 1.75,
    directionLabel: config.directionLabel ?? "CURRENT",
    label: config.label ?? "STRONG CURRENT",
    moveAmpX: config.moveAmpX ?? 0,
    moveAmpY: config.moveAmpY ?? 0,
    moveSpeed: config.moveSpeed ?? 0,
    phase: config.phase ?? 0,
    active: false,
    wasActive: false,
  };
}

export function updateCurrentZones(zones, timeElapsed) {
  for (const z of zones) {
    if (z.moveSpeed > 0) {
      z.x = z.baseX + Math.sin(timeElapsed * z.moveSpeed + z.phase) * z.moveAmpX;
      z.y = z.baseY + Math.cos(timeElapsed * z.moveSpeed + z.phase) * z.moveAmpY;
    }
  }
}

export function drawCurrentZone(ctx, zone, timeElapsed) {
  ctx.save();
  ctx.fillStyle = zone.active ? "rgba(239, 68, 68, 0.24)" : "rgba(56, 189, 248, 0.16)";
  ctx.strokeStyle = zone.active ? "rgba(248, 113, 113, 0.75)" : "rgba(125, 211, 252, 0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(zone.x, zone.y, zone.w, zone.h, zone.cornerR);
  ctx.fill();
  ctx.stroke();

  // Direction label
  ctx.fillStyle = "rgba(224, 242, 254, 0.85)";
  ctx.font = '600 12px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = "center";
  ctx.fillText(`${zone.label} ${zone.directionLabel}`, zone.x + zone.w / 2, zone.y + 18);
  ctx.restore();
}
