/**
 * Rescue boat procedural sprite renderer with hull, cabin, passengers, and collision radius.
 */
export const BOAT_SPRITE_DIMENSIONS = Object.freeze({
  length: 52,
  beam: 26,
  collisionRadius: 22,
});

export function drawRescueBoatSprite(ctx, boat, timeElapsed) {
  ctx.save();
  ctx.translate(boat.x, boat.y);
  ctx.rotate(boat.angle);
  ctx.scale(1, 1 - Math.abs(boat.lean) * 0.08);

  // Drop shadow
  ctx.fillStyle = "rgba(2, 6, 23, 0.35)";
  ctx.beginPath();
  ctx.ellipse(-2, 5, 27, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hull
  ctx.fillStyle = "#f97316";
  ctx.strokeStyle = "#fff7ed";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.quadraticCurveTo(14, -14, -20, -12);
  ctx.lineTo(-24, 0);
  ctx.lineTo(-20, 12);
  ctx.quadraticCurveTo(14, 14, 26, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cabin
  ctx.fillStyle = "#f8fafc";
  ctx.beginPath();
  ctx.roundRect(-8, -7, 18, 14, 4);
  ctx.fill();

  // Windshield
  ctx.fillStyle = "#0ea5e9";
  ctx.beginPath();
  ctx.roundRect(4, -5, 5, 10, 2);
  ctx.fill();

  // Emergency beacon
  const beaconPulse = 0.5 + 0.5 * Math.sin(timeElapsed * 8);
  ctx.fillStyle = `rgba(239, 68, 68, ${0.55 + 0.45 * beaconPulse})`;
  ctx.beginPath();
  ctx.arc(-2, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
