import test from "node:test";
import assert from "node:assert/strict";
import { GameStateManager, GAME_STATES } from "../src/state.js";
import { attemptRescue } from "../src/rescue.js";
import { createSurvivor } from "../src/survivors.js";
import { ScoreTracker } from "../src/score.js";
import { CountdownTimer } from "../src/timer.js";
import { getCurrentZoneOverlap, circleOverlap } from "../src/collision.js";
import { applyHullDamage } from "../src/health.js";
import { LEVELS } from "../src/levels.js";

test("GameStateManager transitions and pause toggle", () => {
  const sm = new GameStateManager(GAME_STATES.MENU);
  assert.equal(sm.isPlaying(), false);
  sm.transition(GAME_STATES.PLAYING);
  assert.equal(sm.isPlaying(), true);
  sm.togglePause();
  assert.equal(sm.state, GAME_STATES.PAUSED);
  sm.togglePause();
  assert.equal(sm.state, GAME_STATES.PLAYING);
});

test("attemptRescue enforces boat capacity and prevents duplicate rescue", () => {
  const boat = { onboard: [], rescueTarget: null };
  const s1 = createSurvivor(1, 100, 100);
  const s2 = createSurvivor(2, 120, 120);
  const s3 = createSurvivor(3, 140, 140);
  const s4 = createSurvivor(4, 160, 160);

  assert.equal(attemptRescue(boat, s1), true);
  assert.equal(attemptRescue(boat, s1), false); // duplicate
  assert.equal(attemptRescue(boat, s2), true);
  assert.equal(attemptRescue(boat, s3), true);
  assert.equal(attemptRescue(boat, s4), false); // capacity 3
  assert.equal(boat.onboard.length, 3);
});

test("ScoreTracker prevents duplicate scoring", () => {
  const tracker = new ScoreTracker();
  assert.equal(tracker.awardPickup(1, 100), 100);
  assert.equal(tracker.awardPickup(1, 100), 0);
  assert.equal(tracker.score, 100);
});

test("CountdownTimer ticks only while playing and triggers GAME_OVER", () => {
  const sm = new GameStateManager(GAME_STATES.PAUSED);
  const timer = new CountdownTimer(5);
  timer.update(2, sm);
  assert.equal(timer.remaining, 5);

  sm.transition(GAME_STATES.PLAYING);
  const expired = timer.update(6, sm);
  assert.equal(expired, true);
  assert.equal(sm.state, GAME_STATES.GAME_OVER);
});

test("Collision detection and hull damage", () => {
  const hit = circleOverlap(0, 0, 20, 30, 0, 20);
  assert.ok(hit);
  const zoneHit = getCurrentZoneOverlap(450, 150, 22, { x: 420, y: 140, w: 240, h: 96, cornerR: 18 });
  assert.ok(zoneHit);

  const sm = new GameStateManager(GAME_STATES.PLAYING);
  const boat = { hull: 20, maxHull: 100, hitCooldown: 0 };
  applyHullDamage(boat, 25, sm);
  assert.equal(boat.hull, 0);
  assert.equal(sm.state, GAME_STATES.GAME_OVER);
});

test("Levels 1 and 2 are configured", () => {
  assert.equal(LEVELS.length, 2);
  assert.equal(LEVELS[0].id, 1);
  assert.equal(LEVELS[1].id, 2);
});
