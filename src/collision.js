/**
 * Bounding-shape collision detection (circle-circle, circle-rounded-rect, point-in-rect).
 */
import { clamp } from "./boundaries.js";

export function pointInRect(px, py, rect) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

export function circleOverlap(ax, ay, ar, bx, by, br) {
  const dx = ax - bx;
  const dy = ay - by;
  const minDist = ar + br;
  const distSq = dx * dx + dy * dy;
  if (distSq >= minDist * minDist) return null;
  const d = Math.sqrt(distSq) || 0.001;
  return { nx: dx / d, ny: dy / d, overlap: minDist - d, dist: d };
}

export function getCurrentZoneOverlap(cx, cy, circleR, zone) {
  const r = Math.min(zone.cornerR || 0, zone.w * 0.5, zone.h * 0.5);
  const innerLeft = zone.x + r;
  const innerRight = zone.x + zone.w - r;
  const innerTop = zone.y + r;
  const innerBottom = zone.y + zone.h - r;

  const coreX = clamp(cx, innerLeft, innerRight);
  const coreY = clamp(cy, innerTop, innerBottom);
  const dx = cx - coreX;
  const dy = cy - coreY;
  const distToCore = Math.hypot(dx, dy);
  const maxReach = r + circleR;

  if (distToCore >= maxReach) return null;

  return {
    intensity: clamp((maxReach - distToCore) / (circleR * 1.45), 0.18, 1),
    nx: distToCore > 0.001 ? dx / distToCore : 0,
    ny: distToCore > 0.001 ? dy / distToCore : -1,
  };
}
