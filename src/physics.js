/**
 * Delta-time boat hydrodynamics, inertia, drag, and steering physics.
 */
export function stepBoatPhysics(boat, controls, dt) {
  const { throttle, steer, boost } = controls;
  const mass = 1 + boat.onboard.length * 0.08;

  // Smooth throttle ramp
  const throttleBlend = 1 - Math.exp(-boat.throttleRampRate * dt);
  boat.throttleLevel += (throttle - boat.throttleLevel) * throttleBlend;
  if (Math.abs(boat.throttleLevel) < 0.01 && throttle === 0) boat.throttleLevel = 0;

  // Speed-responsive rudder turning with inertia
  const speedRatio = Math.min(1, Math.abs(boat.forwardSpeed) / 170);
  const speedFactor = (0.68 + 0.36 * speedRatio) / (1 + boat.onboard.length * 0.04);
  const targetAngularVel = steer * boat.maxTurnRate * speedFactor;
  const turnRate = steer !== 0 ? boat.turnAccel : boat.turnDamping;
  boat.angularVel += (targetAngularVel - boat.angularVel) * (1 - Math.exp(-turnRate * dt));
  if (Math.abs(boat.angularVel) < 0.002 && steer === 0) boat.angularVel = 0;
  boat.angle += boat.angularVel * dt;

  // Visual hull lean
  const targetLean = steer * (0.28 + 0.72 * speedRatio);
  boat.lean += (targetLean - boat.lean) * (1 - Math.exp(-7.5 * dt));

  const fx = Math.cos(boat.angle);
  const fy = Math.sin(boat.angle);
  const rx = -fy;
  const ry = fx;

  let forwardVel = boat.vx * fx + boat.vy * fy;
  let lateralVel = boat.vx * rx + boat.vy * ry;

  if (boost && boat.boost > 8) {
    boat.boosting = true;
    boat.boost = Math.max(0, boat.boost - 42 * dt);
  } else {
    boat.boosting = false;
    boat.boost = Math.min(boat.maxBoost, boat.boost + 22 * dt);
  }

  if (throttle !== 0 && throttle * forwardVel < -8) {
    forwardVel += ((throttle * boat.brakeDecel) / mass) * dt;
  } else if (boat.throttleLevel > 0) {
    const accel = boat.boosting ? boat.boostAccel : boat.accel;
    forwardVel += ((accel * boat.throttleLevel) / mass) * dt;
  } else if (boat.throttleLevel < 0) {
    forwardVel += ((boat.reverseAccel * boat.throttleLevel) / mass) * dt;
  }

  const linDrag = throttle !== 0 ? boat.linearDrag : boat.coastLinearDrag;
  const dragCoeff = (linDrag + boat.quadDrag * Math.abs(forwardVel)) / mass;
  forwardVel *= Math.exp(-dragCoeff * dt);

  const maxFwd = boat.boosting ? boat.boostSpeed : boat.baseSpeed;
  if (forwardVel > maxFwd) {
    forwardVel = maxFwd + (forwardVel - maxFwd) * Math.exp(-boat.overSpeedDrag * dt);
  } else if (forwardVel < -boat.reverseSpeed) {
    forwardVel = -boat.reverseSpeed + (forwardVel + boat.reverseSpeed) * Math.exp(-boat.overSpeedDrag * dt);
  }
  if (Math.abs(forwardVel) < 1.2 && throttle === 0) forwardVel = 0;

  lateralVel *= Math.exp(-(boat.lateralGrip / mass) * dt);
  if (Math.abs(lateralVel) < 0.8) lateralVel = 0;

  boat.vx = fx * forwardVel + rx * lateralVel;
  boat.vy = fy * forwardVel + ry * lateralVel;
  boat.forwardSpeed = forwardVel;
  boat.speed = Math.hypot(boat.vx, boat.vy);
}
