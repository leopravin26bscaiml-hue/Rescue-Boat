/**
 * Stranded survivor entities, spawning, and visual indicators.
 */
export function createSurvivor(id, x, y, locationName = "OPEN WATER") {
  return {
    id,
    x,
    y,
    radius: 14,
    locationName,
    status: "stranded", // "stranded" | "onboard" | "rescued"
    rescueProgress: 0,
    bobPhase: Math.random() * Math.PI * 2,
  };
}

export function drawSurvivor(ctx, person, timeElapsed) {
  if (person.status !== "stranded") return;
  const bob = Math.sin(timeElapsed * 3.2 + person.bobPhase) * 2.5;
  const px = person.x;
  const py = person.y + bob;

  ctx.save();
  // Distress ring
  const pulse = 0.5 + 0.5 * Math.sin(timeElapsed * 4.5 + person.bobPhase);
  ctx.strokeStyle = `rgba(251, 191, 36, ${0.35 + 0.35 * pulse})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px, py, 20 + pulse * 6, 0, Math.PI * 2);
  ctx.stroke();

  // Life vest / buoy
  ctx.fillStyle = "#f97316";
  ctx.strokeStyle = "#fff7ed";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px, py, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.fillStyle = "#fde68a";
  ctx.beginPath();
  ctx.arc(px, py - 2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
