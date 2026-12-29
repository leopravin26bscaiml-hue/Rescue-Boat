/**
 * Responsive HTML5 Canvas initialization, DPI scaling, resize handling, and cleanup.
 */
import { GAME_WIDTH, GAME_HEIGHT } from "./config.js";

export function initResponsiveCanvas(canvasId = "gameCanvas") {
  const canvas = document.getElementById(canvasId);
  if (!canvas) {
    throw new Error(`Canvas element #${canvasId} not found`);
  }
  const ctx = canvas.getContext("2d");

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = GAME_WIDTH * dpr;
    canvas.height = GAME_HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();
  window.addEventListener("resize", resize);

  function toCanvasCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * GAME_WIDTH,
      y: ((event.clientY - rect.top) / rect.height) * GAME_HEIGHT,
    };
  }

  function destroy() {
    window.removeEventListener("resize", resize);
  }

  return { canvas, ctx, width: GAME_WIDTH, height: GAME_HEIGHT, toCanvasCoords, destroy };
}
