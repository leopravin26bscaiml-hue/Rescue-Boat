const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const WIDTH = canvas.width;
const HEIGHT = canvas.height;

// Layout constants
const HUD_TOP_HEIGHT = 72;
const HUD_BOTTOM_HEIGHT = 44;
const WATER_TOP = HUD_TOP_HEIGHT + 6;
const WATER_BOTTOM = HEIGHT - HUD_BOTTOM_HEIGHT - 6;

const TARGET_RESCUES = 10;
const BOAT_CAPACITY = 3;
const ACTIVE_SURVIVORS = 5;
const RESCUE_RANGE = 68;
const RESCUE_HOLD_TIME = 0.65;

const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';

// Primary rescue base (Safe Dock)
const DOCK = {
  x: 0,
  y: 235,
  w: 118,
  h: 250,
  zoneX: 118,
  zoneY: 220,
  zoneW: 90,
  zoneH: 280,
};

// Clearly marked designated rescue locations (pick-up bays / beacons)
const rescueLocations = [
  { name: "NORTH COVE", x: 478, y: 274, r: 42 },
  { name: "EAST BAY", x: 965, y: 212, r: 42 },
  { name: "SOUTH POINT", x: 878, y: 582, r: 42 },
  { name: "SOUTH CHANNEL", x: 640, y: 442, r: 42 },
  { name: "NORTH RAPID", x: 515, y: 168, r: 40 },
];

// Navigable channel buoys marking safe shipping lanes
const channelBuoys = [
  { x: 256, y: 292, side: "port" },
  { x: 256, y: 428, side: "starboard" },
  { x: 324, y: 292, side: "port" },
  { x: 324, y: 428, side: "starboard" },
  { x: 708, y: 252, side: "port" },
  { x: 708, y: 458, side: "starboard" },
  { x: 938, y: 318, side: "port" },
  { x: 938, y: 492, side: "starboard" },
];

// Safe lane guide paths (subtle dotted nautical routes)
const navigableLanes = [
  [
    { x: 212, y: 360 },
    { x: 335, y: 360 },
    { x: 415, y: 280 },
    { x: 710, y: 280 },
    { x: 710, y: 158 },
    { x: 965, y: 212 },
  ],
  [
    { x: 335, y: 360 },
    { x: 415, y: 446 },
    { x: 710, y: 446 },
    { x: 710, y: 582 },
    { x: 878, y: 582 },
  ],
  [
    { x: 710, y: 280 },
    { x: 938, y: 300 },
    { x: 938, y: 510 },
    { x: 878, y: 582 },
  ],
];

// Dangerous directional current regions (wide navigable gaps around each)
const currents = [
  {
    x: 365,
    y: 112,
    w: 295,
    h: 112,
    cornerR: 18,
    vx: 190,
    vy: 14,
    yawStrength: 1.75,
    directionLabel: "EAST →",
    label: "STRONG CURRENT",
    active: false,
    wasActive: false,
  },
  {
    x: 762,
    y: 195,
    w: 128,
    h: 290,
    cornerR: 18,
    vx: -10,
    vy: 195,
    yawStrength: 1.85,
    directionLabel: "SOUTH ↓",
    label: "DOWNDRAFT",
    active: false,
    wasActive: false,
  },
  {
    x: 360,
    y: 505,
    w: 320,
    h: 114,
    cornerR: 18,
    vx: -195,
    vy: -12,
    yawStrength: 1.85,
    directionLabel: "WEST ←",
    label: "RIP CURRENT",
    active: false,
    wasActive: false,
  },
];

// Rotating dangerous current (Whirlpool)
const whirlpool = {
  x: 1078,
  y: 412,
  radius: 92,
  pullStrength: 135,
  spinStrength: 215,
  yawStrength: 2.35,
  angle: 0,
  active: false,
  wasActive: false,
};

// Coastal land hazards (shared collision & shoreline rendering)
const islands = [
  {
    x: 560,
    y: 352,
    r: 26,
    shallowR: 58,
    kind: "sandbar",
    angle: 0.4,
  },
  {
    x: 1230,
    y: 128,
    r: 36,
    shallowR: 78,
    kind: "lighthouse",
    angle: 0,
  },
];

// Shoreline corner rocks (collision circles matching drawn west shoreline headlands)
const shorelineRocks = [
  { x: 64, y: 150, r: 28, angle: 0.4 },
  { x: 112, y: 118, r: 20, angle: 1.9 },
  { x: 66, y: 568, r: 30, angle: 1.1 },
  { x: 118, y: 604, r: 20, angle: 2.6 },
];

// Combined circular obstacle list for physics & spawning
const obstacles = [...islands, ...shorelineRocks];

// Game state ("title" | "playing" | "paused" | "level_complete" | "victory" | "gameover")
let state = "title";
let lastTimestamp = 0;
let timeElapsed = 0;
let missionTime = 0;
let score = 0;
let rescuedCount = 0;
let hudRescuePulse = 0;
let screenShake = 0;
let currentAlert = "";

// Input
const keys = new Set();
const mouse = { x: 0, y: 0 };

// UI hitboxes (canvas coordinates)
const uiButtons = {
  start: { x: WIDTH / 2 - 115, y: 436, w: 230, h: 52 },
  pause: { x: WIDTH - 148, y: 16, w: 60, h: 40 },
  restart: { x: WIDTH - 78, y: 16, w: 60, h: 40 },
  resume: { x: WIDTH / 2 - 115, y: 374, w: 230, h: 48 },
  playAgain: { x: WIDTH / 2 - 115, y: 420, w: 230, h: 52 },
};

// Player boat starting position & movement configuration
const BOAT_START = {
  x: 245,
  y: 360,
  angle: 0,
};

// Player-controlled rescue boat
const boat = {
  x: BOAT_START.x,
  y: BOAT_START.y,
  vx: 0,
  vy: 0,
  currentVx: 0,
  currentVy: 0,
  forwardSpeed: 0,
  speed: 0,
  throttleLevel: 0,
  angle: BOAT_START.angle,
  angularVel: 0,
  lean: 0,
  radius: 22,
  // Hydrodynamic movement & steering tuning
  baseSpeed: 260,
  boostSpeed: 405,
  reverseSpeed: 145,
  accel: 560,
  boostAccel: 940,
  reverseAccel: 340,
  brakeDecel: 700,
  throttleRampRate: 8.5,
  maxTurnRate: 3.05, // radians/sec
  turnAccel: 9.2,
  turnDamping: 6.4,
  linearDrag: 0.65,
  coastLinearDrag: 1.35,
  quadDrag: 0.0042,
  overSpeedDrag: 3.4,
  lateralGrip: 4.6,
  currentBlendRate: 5.0,
  currentTorque: 0,
  activeCurrentLabel: "",
  activeCurrentDir: "",
  activeZoneOverlap: 0,
  activeZoneContact: null,
  currentToastCooldown: 0,
  fullToastCooldown: 0,
  rescueTarget: null,
  // Status
  hull: 100,
  maxHull: 100,
  boost: 100,
  maxBoost: 100,
  boosting: false,
  onboard: [],
  hitCooldown: 0,
  inCurrent: false,
  inWhirlpool: false,
};

// Dynamic entities
let survivors = [];
let particles = [];
let ripples = [];
let floatTexts = [];
let waveLines = [];
let waterSparkles = [];

function initWaterDetails() {
  waveLines = [];
  for (let i = 0; i < 32; i++) {
    waveLines.push({
      x: Math.random() * WIDTH,
      y: HUD_TOP_HEIGHT + Math.random() * (HEIGHT - HUD_TOP_HEIGHT - HUD_BOTTOM_HEIGHT),
      length: 34 + Math.random() * 58,
      speed: 12 + Math.random() * 18,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.06 + Math.random() * 0.11,
    });
  }

  waterSparkles = [];
  for (let i = 0; i < 28; i++) {
    waterSparkles.push({
      x: 110 + Math.random() * (WIDTH - 140),
      y: WATER_TOP + 16 + Math.random() * (WATER_BOTTOM - WATER_TOP - 32),
      phase: Math.random() * Math.PI * 2,
      speed: 1.5 + Math.random() * 2.5,
      size: 1.5 + Math.random() * 2.2,
    });
  }
}

function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function lerpAngle(current, target, factor) {
  let diff = ((target - current + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return current + diff * factor;
}

function pointInRect(px, py, rect) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

// Accurate circle vs rounded-rectangle overlap (matches drawn current zone shape)
function getCurrentZoneOverlap(cx, cy, circleR, zone) {
  const cornerR = zone.cornerR || 18;
  const halfW = zone.w / 2;
  const halfH = zone.h / 2;
  const centerX = zone.x + halfW;
  const centerY = zone.y + halfH;

  const innerW = Math.max(0, halfW - cornerR);
  const innerH = Math.max(0, halfH - cornerR);
  const dx = cx - centerX;
  const dy = cy - centerY;
  const qx = clamp(dx, -innerW, innerW);
  const qy = clamp(dy, -innerH, innerH);
  const rx = dx - qx;
  const ry = dy - qy;
  const distToInner = Math.hypot(rx, ry);

  const signedDist = distToInner - cornerR;
  if (signedDist >= circleR) {
    return { colliding: false, overlap: 0, strengthFactor: 0, contactX: cx, contactY: cy };
  }

  const overlap = clamp((circleR - signedDist) / (circleR * 2), 0, 1);
  const strengthFactor = 0.25 + 0.75 * overlap;

  let contactX = cx;
  let contactY = cy;
  if (distToInner > 0.001) {
    contactX = centerX + qx + (rx / distToInner) * cornerR;
    contactY = centerY + qy + (ry / distToInner) * cornerR;
  }

  return { colliding: true, overlap, strengthFactor, contactX, contactY };
}

// Accurate circle vs whirlpool overlap (detects as soon as bow enters warning ring)
function getWhirlpoolOverlap(cx, cy, circleR, pool) {
  const dx = pool.x - cx;
  const dy = pool.y - cy;
  const d = Math.hypot(dx, dy);
  const combinedR = pool.radius + circleR;
  if (d >= combinedR) {
    return { colliding: false, overlap: 0, intensity: 0, dist: d, nx: 0, ny: 0, contactX: cx, contactY: cy };
  }

  const overlap = clamp((combinedR - d) / (circleR * 2), 0, 1);
  const radial = clamp(1 - d / pool.radius, 0, 1);
  const intensity = Math.max(0.22 * overlap, radial);
  const nx = d > 0.001 ? dx / d : 0;
  const ny = d > 0.001 ? dy / d : 0;
  const contactX = pool.x - nx * Math.min(d, pool.radius);
  const contactY = pool.y - ny * Math.min(d, pool.radius);

  return { colliding: true, overlap, intensity, dist: d, nx, ny, contactX, contactY };
}

function roundedRectPath(x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

const SURVIVOR_COLORS = ["#ff5a1f", "#facc15", "#f43f5e"];

function getRescueStats() {
  let stranded = 0;
  let onboard = 0;
  let rescued = 0;
  let pending = 0;
  for (const person of survivors) {
    if (person.status === "stranded") stranded++;
    else if (person.status === "onboard") onboard++;
    else if (person.status === "rescued") rescued++;
    else pending++;
  }
  return { stranded, onboard, rescued, pending, total: TARGET_RESCUES };
}

function getStrandedSurvivors() {
  return survivors.filter((p) => p.status === "stranded");
}

function syncBoatOnboardVisuals() {
  boat.onboard = survivors
    .filter((p) => p.status === "onboard")
    .map((p) => p.shirtColor);
}

function activatePendingSurvivors(announce = false) {
  let activeStranded = getStrandedSurvivors().length;
  if (activeStranded >= ACTIVE_SURVIVORS) return;

  for (const person of survivors) {
    if (activeStranded >= ACTIVE_SURVIVORS) break;
    if (person.status !== "pending") continue;

    // Pick a designated rescue location that does not currently have a stranded person
    const occupiedIndices = new Set(getStrandedSurvivors().map((p) => p.locationIndex));
    let locIdx = person.locationIndex;
    if (occupiedIndices.has(locIdx)) {
      const freeIdx = rescueLocations.findIndex((_, idx) => !occupiedIndices.has(idx));
      if (freeIdx !== -1) locIdx = freeIdx;
    }

    const loc = rescueLocations[locIdx];
    person.locationIndex = locIdx;
    person.locationName = loc.name;
    // Slight offset so repeat rescues feel alive while staying clearly inside the marked bay
    person.x = loc.x + (Math.random() - 0.5) * 18;
    person.y = loc.y + (Math.random() - 0.5) * 18;
    person.status = "stranded";
    activeStranded++;

    if (announce) {
      addRipple(person.x, person.y, "rgba(253, 224, 71, 0.85)", 10, 56, 0.6);
      addFloatText(person.x, person.y - 26, `NEW SOS: ${person.code}`, "#fde047");
    }
  }
}

function spawnInitialSurvivors() {
  survivors = [];
  for (let i = 0; i < TARGET_RESCUES; i++) {
    const locIdx = i % rescueLocations.length;
    const loc = rescueLocations[locIdx];
    survivors.push({
      id: i + 1,
      code: `P${i + 1}`,
      locationIndex: locIdx,
      locationName: loc.name,
      x: loc.x,
      y: loc.y,
      bobPhase: Math.random() * Math.PI * 2,
      wavePhase: Math.random() * Math.PI * 2,
      shirtColor: SURVIVOR_COLORS[i % SURVIVOR_COLORS.length],
      status: i < ACTIVE_SURVIVORS ? "stranded" : "pending",
      rescueProgress: 0,
    });
  }
  syncBoatOnboardVisuals();
}

function resetGame(nextState = "playing") {
  state = nextState;
  missionTime = 0;
  score = 0;
  rescuedCount = 0;
  hudRescuePulse = 0;
  screenShake = 0;
  currentAlert = "";

  boat.x = BOAT_START.x;
  boat.y = BOAT_START.y;
  boat.vx = 0;
  boat.vy = 0;
  boat.currentVx = 0;
  boat.currentVy = 0;
  boat.forwardSpeed = 0;
  boat.speed = 0;
  boat.throttleLevel = 0;
  boat.angle = BOAT_START.angle;
  boat.angularVel = 0;
  boat.lean = 0;
  boat.hull = boat.maxHull;
  boat.boost = boat.maxBoost;
  boat.boosting = false;
  boat.onboard = [];
  boat.hitCooldown = 0;
  boat.inCurrent = false;
  boat.inWhirlpool = false;
  boat.currentTorque = 0;
  boat.activeCurrentLabel = "";
  boat.activeCurrentDir = "";
  boat.activeZoneOverlap = 0;
  boat.activeZoneContact = null;
  boat.currentToastCooldown = 0;
  boat.fullToastCooldown = 0;
  boat.rescueTarget = null;
  for (const c of currents) {
    c.active = false;
    c.wasActive = false;
  }
  whirlpool.active = false;
  whirlpool.wasActive = false;

  particles = [];
  ripples = [];
  floatTexts = [];
  spawnInitialSurvivors();
}

function addFloatText(x, y, text, color = "#f8fafc") {
  floatTexts.push({
    x,
    y,
    text,
    color,
    life: 1.35,
    maxLife: 1.35,
    vy: -36,
  });
}

function addRipple(x, y, color = "rgba(255, 255, 255, 0.55)", startR = 12, endR = 68, life = 0.7) {
  ripples.push({
    x,
    y,
    color,
    startR,
    endR,
    life,
    maxLife: life,
  });
}

function addParticles(x, y, count, color, speedMin, speedMax, sizeMin, sizeMax, lifeMin, lifeMax) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = speedMin + Math.random() * (speedMax - speedMin);
    const life = lifeMin + Math.random() * (lifeMax - lifeMin);
    particles.push({
      x,
      y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      size: sizeMin + Math.random() * (sizeMax - sizeMin),
      color,
      life,
      maxLife: life,
    });
  }
}

function formatTime(seconds) {
  const s = Math.floor(seconds);
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function updateEnvironment(dt) {
  whirlpool.angle += dt * 2.1;

  for (const w of waveLines) {
    w.x -= w.speed * dt;
    if (w.x + w.length < -10) {
      w.x = WIDTH + 10;
      w.y = HUD_TOP_HEIGHT + Math.random() * (HEIGHT - HUD_TOP_HEIGHT - HUD_BOTTOM_HEIGHT);
    }
  }

  for (const person of survivors) {
    if (person.status === "stranded") {
      person.bobPhase += dt * 2.8;
      person.wavePhase += dt * 6.5;
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
    p.life -= dt;
    if (p.life <= 0) particles.splice(i, 1);
  }

  for (let i = ripples.length - 1; i >= 0; i--) {
    ripples[i].life -= dt;
    if (ripples[i].life <= 0) ripples.splice(i, 1);
  }

  for (let i = floatTexts.length - 1; i >= 0; i--) {
    const t = floatTexts[i];
    t.y += t.vy * dt;
    t.life -= dt;
    if (t.life <= 0) floatTexts.splice(i, 1);
  }

  screenShake = Math.max(0, screenShake - dt * 18);
  hudRescuePulse = Math.max(0, hudRescuePulse - dt * 2.2);
}

function applyCurrentInteractions(dt) {
  if (boat.currentToastCooldown > 0) boat.currentToastCooldown -= dt;

  boat.inCurrent = false;
  boat.inWhirlpool = false;
  boat.activeCurrentLabel = "";
  boat.activeCurrentDir = "";
  boat.activeZoneOverlap = 0;
  boat.activeZoneContact = null;

  let targetCurrentFx = 0;
  let targetCurrentFy = 0;
  let targetCurrentTorque = 0;
  let strongestWeight = 0;

  // 1) Directional rectangular current zones (hull-to-rounded-rect collision)
  for (const c of currents) {
    c.wasActive = c.active;
    const hit = getCurrentZoneOverlap(boat.x, boat.y, boat.radius, c);
    c.active = hit.colliding;

    if (hit.colliding) {
      boat.inCurrent = true;
      targetCurrentFx += c.vx * hit.strengthFactor;
      targetCurrentFy += c.vy * hit.strengthFactor;

      const flowAngle = Math.atan2(c.vy, c.vx);
      const angleDiff = ((flowAngle - boat.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      targetCurrentTorque += Math.sin(angleDiff) * c.yawStrength * hit.strengthFactor;

      if (hit.strengthFactor > strongestWeight) {
        strongestWeight = hit.strengthFactor;
        boat.activeCurrentLabel = c.label;
        boat.activeCurrentDir = c.directionLabel;
        boat.activeZoneOverlap = hit.overlap;
        boat.activeZoneContact = { x: hit.contactX, y: hit.contactY };
      }

      // Entry interaction event
      if (!c.wasActive) {
        addRipple(hit.contactX, hit.contactY, "rgba(253, 186, 116, 0.85)", 8, 44, 0.48);
        addParticles(hit.contactX, hit.contactY, 8, "rgba(224, 242, 254, 0.85)", 30, 95, 2, 4, 0.22, 0.48);
        screenShake = Math.max(screenShake, 2.8);
        if (boat.currentToastCooldown <= 0) {
          addFloatText(boat.x, boat.y - 30, `${c.label}!`, "#fdba74");
          boat.currentToastCooldown = 1.25;
        }
      }
    } else if (c.wasActive) {
      // Exit interaction event
      addRipple(boat.x, boat.y, "rgba(186, 230, 253, 0.55)", 14, 48, 0.42);
    }
  }

  // 2) Whirlpool rotating hazard zone (hull-to-circle collision)
  whirlpool.wasActive = whirlpool.active;
  const wp = getWhirlpoolOverlap(boat.x, boat.y, boat.radius, whirlpool);
  whirlpool.active = wp.colliding;

  if (wp.colliding) {
    boat.inWhirlpool = true;
    const tx = -wp.ny;
    const ty = wp.nx;
    // Soften radial inward pull right at the vortex eye so the boat orbits smoothly instead of jittering
    const eyeFactor = wp.dist < 16 ? wp.dist / 16 : 1;
    targetCurrentFx +=
      wp.nx * whirlpool.pullStrength * (0.45 + wp.intensity) * eyeFactor +
      tx * whirlpool.spinStrength * (0.55 + wp.intensity * 0.7);
    targetCurrentFy +=
      wp.ny * whirlpool.pullStrength * (0.45 + wp.intensity) * eyeFactor +
      ty * whirlpool.spinStrength * (0.55 + wp.intensity * 0.7);
    targetCurrentTorque += (0.85 + wp.intensity * 1.15) * whirlpool.yawStrength;

    // Whirlpool takes HUD priority when overlapping with a stream
    boat.activeCurrentLabel = "WHIRLPOOL";
    boat.activeCurrentDir = "SPIRAL PULL!";
    boat.activeZoneOverlap = wp.overlap;
    boat.activeZoneContact = { x: wp.contactX, y: wp.contactY };

    if (!whirlpool.wasActive) {
      addRipple(wp.contactX, wp.contactY, "rgba(248, 113, 113, 0.88)", 10, 52, 0.55);
      addParticles(wp.contactX, wp.contactY, 10, "rgba(224, 242, 254, 0.9)", 35, 110, 2.2, 4.5, 0.25, 0.52);
      screenShake = Math.max(screenShake, 3.6);
      if (boat.currentToastCooldown <= 0) {
        addFloatText(boat.x, boat.y - 32, "WHIRLPOOL PULL!", "#fca5a5");
        boat.currentToastCooldown = 1.25;
      }
    }
  } else if (whirlpool.wasActive) {
    addRipple(boat.x, boat.y, "rgba(186, 230, 253, 0.65)", 14, 54, 0.45);
  }

  // Smoothly blend external current momentum & directional torque
  const curBlend = 1 - Math.exp(-boat.currentBlendRate * dt);
  boat.currentVx += (targetCurrentFx - boat.currentVx) * curBlend;
  boat.currentVy += (targetCurrentFy - boat.currentVy) * curBlend;
  boat.currentTorque += (targetCurrentTorque - boat.currentTorque) * curBlend;

  if (Math.hypot(boat.currentVx, boat.currentVy) < 0.8 && targetCurrentFx === 0 && targetCurrentFy === 0) {
    boat.currentVx = 0;
    boat.currentVy = 0;
  }
  if (Math.abs(boat.currentTorque) < 0.01 && targetCurrentTorque === 0) {
    boat.currentTorque = 0;
  }

  // Apply rotational twist & translational drift from currents (player can counter-steer/boost out)
  boat.angle += boat.currentTorque * dt;
  boat.x += (boat.vx + boat.currentVx) * dt;
  boat.y += (boat.vy + boat.currentVy) * dt;

  // Scaled hazard hull wear & spray feedback based on overlap depth
  if (boat.inWhirlpool) {
    currentAlert = "whirlpool";
    boat.hull = Math.max(0, boat.hull - (9 + 8 * boat.activeZoneOverlap) * dt);
    screenShake = Math.max(screenShake, 1.4 + boat.activeZoneOverlap * 1.4);
    if (Math.random() < 0.45) {
      addParticles(boat.x, boat.y, 1, "rgba(224, 242, 254, 0.82)", 20, 75, 2, 4, 0.25, 0.5);
    }
  } else if (boat.inCurrent) {
    currentAlert = "current";
    boat.hull = Math.max(0, boat.hull - (3.5 + 4.5 * boat.activeZoneOverlap) * dt);
    if (Math.random() < 0.35) {
      const spX = boat.activeZoneContact ? boat.activeZoneContact.x : boat.x;
      const spY = boat.activeZoneContact ? boat.activeZoneContact.y : boat.y;
      addParticles(spX, spY, 1, "rgba(255, 255, 255, 0.75)", 15, 55, 2, 3.5, 0.2, 0.45);
    }
  } else {
    currentAlert = "";
  }
}

function rescuePerson(person) {
  if (!person || person.status !== "stranded") return false;
  if (boat.onboard.length >= BOAT_CAPACITY) return false;

  person.status = "onboard";
  person.rescueProgress = 1;
  boat.rescueTarget = null;
  syncBoatOnboardVisuals();
  const stats = getRescueStats();
  rescuedCount = stats.rescued + stats.onboard;
  hudRescuePulse = 1;
  score += 50;
  addRipple(person.x, person.y, "rgba(52, 211, 153, 0.9)", 12, 66, 0.62);
  addParticles(person.x, person.y, 12, "#fde047", 30, 100, 2.2, 4.5, 0.28, 0.55);
  addFloatText(
    person.x,
    person.y - 26,
    `${person.code} RESCUED! (${rescuedCount}/${TARGET_RESCUES})`,
    "#6ee7b7"
  );
  return true;
}

function updateRescueInteraction(dt) {
  if (boat.fullToastCooldown > 0) boat.fullToastCooldown -= dt;

  let nearest = null;
  let nearestDist = RESCUE_RANGE;

  for (const person of survivors) {
    if (person.status !== "stranded") {
      person.rescueProgress = 0;
      continue;
    }
    const d = dist(boat.x, boat.y, person.x, person.y);
    if (d <= nearestDist) {
      nearestDist = d;
      nearest = person;
    }
  }

  boat.rescueTarget = nearest;

  for (const person of survivors) {
    if (person.status !== "stranded") continue;
    if (person !== nearest) {
      person.rescueProgress = Math.max(0, person.rescueProgress - dt * 1.8);
      continue;
    }

    if (boat.onboard.length < BOAT_CAPACITY) {
      if (keys.has("KeyE")) {
        rescuePerson(person);
        return;
      }
      person.rescueProgress = Math.min(1, person.rescueProgress + dt / RESCUE_HOLD_TIME);
      if (person.rescueProgress >= 1) {
        rescuePerson(person);
        return;
      }
    } else {
      person.rescueProgress = 0;
      if (boat.fullToastCooldown <= 0) {
        boat.fullToastCooldown = 1.1;
        addFloatText(boat.x, boat.y - 32, "BOAT FULL — RETURN TO DOCK!", "#fbbf24");
      }
    }
  }
}

function updateBoat(dt) {
  missionTime += dt;
  if (boat.hitCooldown > 0) boat.hitCooldown -= dt;

  // Keyboard throttle & steering (boat-relative controls)
  // Forward: W / ArrowUp | Backward: S / ArrowDown | Turn Left/Right: A/D or ArrowLeft/ArrowRight
  let throttle = 0;
  if (keys.has("ArrowUp") || keys.has("KeyW")) throttle += 1;
  if (keys.has("ArrowDown") || keys.has("KeyS")) throttle -= 1;

  let steer = 0;
  if (keys.has("ArrowRight") || keys.has("KeyD")) steer += 1;
  if (keys.has("ArrowLeft") || keys.has("KeyA")) steer -= 1;

  // Passenger weight slightly affects inertia for a grounded rescue feel
  const mass = 1 + boat.onboard.length * 0.08;

  // Smooth throttle ramp for progressive acceleration (no harsh jolts)
  const throttleBlend = 1 - Math.exp(-boat.throttleRampRate * dt);
  boat.throttleLevel += (throttle - boat.throttleLevel) * throttleBlend;
  if (Math.abs(boat.throttleLevel) < 0.01 && throttle === 0) boat.throttleLevel = 0;

  // Smooth rudder turning with inertia & speed-responsive authority
  const speedRatio = Math.min(1, Math.abs(boat.forwardSpeed) / 170);
  const speedFactor = (0.68 + 0.36 * speedRatio) / (1 + boat.onboard.length * 0.04);
  const targetAngularVel = steer * boat.maxTurnRate * speedFactor;
  const turnRate = steer !== 0 ? boat.turnAccel : boat.turnDamping;
  boat.angularVel += (targetAngularVel - boat.angularVel) * (1 - Math.exp(-turnRate * dt));
  if (Math.abs(boat.angularVel) < 0.002 && steer === 0) boat.angularVel = 0;
  boat.angle += boat.angularVel * dt;

  // Subtle visual hull lean when carving turns at speed
  const targetLean = steer * (0.28 + 0.72 * speedRatio);
  boat.lean += (targetLean - boat.lean) * (1 - Math.exp(-7.5 * dt));

  // Heading & starboard unit vectors
  const fx = Math.cos(boat.angle);
  const fy = Math.sin(boat.angle);
  const rx = -fy;
  const ry = fx;

  // Decompose current velocity into forward thrust & lateral water drift
  let forwardVel = boat.vx * fx + boat.vy * fy;
  let lateralVel = boat.vx * rx + boat.vy * ry;

  // Turbo boost with Space while throttling forward
  const wantsBoost = keys.has("Space") && throttle > 0;
  if (wantsBoost && boat.boost > 8) {
    boat.boosting = true;
    boat.boost = Math.max(0, boat.boost - 42 * dt);
  } else {
    boat.boosting = false;
    boat.boost = Math.min(boat.maxBoost, boat.boost + 22 * dt);
  }

  // Acceleration, active reverse-braking, and reverse thrust
  if (throttle !== 0 && throttle * forwardVel < -8) {
    // Crisp prop braking when opposing current momentum (great for docking)
    forwardVel += ((throttle * boat.brakeDecel) / mass) * dt;
  } else if (boat.throttleLevel > 0) {
    const accel = boat.boosting ? boat.boostAccel : boat.accel;
    forwardVel += ((accel * boat.throttleLevel) / mass) * dt;
  } else if (boat.throttleLevel < 0) {
    forwardVel += ((boat.reverseAccel * boat.throttleLevel) / mass) * dt;
  }

  // Hydrodynamic resistance (low drag at low speed, stronger drag at high speed)
  const linDrag = throttle !== 0 ? boat.linearDrag : boat.coastLinearDrag;
  const dragCoeff = (linDrag + boat.quadDrag * Math.abs(forwardVel)) / mass;
  forwardVel *= Math.exp(-dragCoeff * dt);

  // Smooth over-speed bleed-off (e.g., after releasing Boost) instead of hard clipping
  const maxFwd = boat.boosting ? boat.boostSpeed : boat.baseSpeed;
  if (forwardVel > maxFwd) {
    forwardVel = maxFwd + (forwardVel - maxFwd) * Math.exp(-boat.overSpeedDrag * dt);
  } else if (forwardVel < -boat.reverseSpeed) {
    forwardVel = -boat.reverseSpeed + (forwardVel + boat.reverseSpeed) * Math.exp(-boat.overSpeedDrag * dt);
  }
  if (Math.abs(forwardVel) < 1.2 && throttle === 0) forwardVel = 0;

  // Keel lateral grip (smooth water carving with gentle drift momentum)
  lateralVel *= Math.exp(-(boat.lateralGrip / mass) * dt);
  if (Math.abs(lateralVel) < 0.8) lateralVel = 0;

  // Recombine into world velocity
  boat.vx = fx * forwardVel + rx * lateralVel;
  boat.vy = fy * forwardVel + ry * lateralVel;
  boat.forwardSpeed = forwardVel;
  boat.speed = Math.hypot(boat.vx, boat.vy);

  // Collision & interaction detection with dangerous current zones & whirlpool
  applyCurrentInteractions(dt);

  // Keep boat off the sandy west shoreline and within water bounds
  boat.x = clamp(boat.x, boat.radius + 42, WIDTH - boat.radius - 8);
  boat.y = clamp(boat.y, WATER_TOP + boat.radius, WATER_BOTTOM - boat.radius);

  // Prevent clipping onto wooden dock deck
  if (boat.y > DOCK.y - 4 && boat.y < DOCK.y + DOCK.h + 4 && boat.x < DOCK.x + DOCK.w + boat.radius) {
    boat.x = DOCK.x + DOCK.w + boat.radius;
    if (boat.vx < 0) boat.vx *= -0.2;
  }

  // Island & rock collisions
  for (const obs of obstacles) {
    const dx = boat.x - obs.x;
    const dy = boat.y - obs.y;
    const d = Math.hypot(dx, dy);
    const minDist = boat.radius + obs.r;
    if (d < minDist && d > 0.001) {
      const nx = dx / d;
      const ny = dy / d;
      const overlap = minDist - d;
      boat.x += nx * overlap;
      boat.y += ny * overlap;
      boat.vx += nx * 130;
      boat.vy += ny * 130;
      if (boat.hitCooldown <= 0) {
        boat.hitCooldown = 0.75;
        boat.hull = Math.max(0, boat.hull - 12);
        screenShake = 7;
        addFloatText(boat.x, boat.y - 26, "-12 HULL", "#fca5a5");
        addParticles(boat.x - nx * boat.radius, boat.y - ny * boat.radius, 12, "#e0f2fe", 45, 145, 2.5, 5, 0.25, 0.55);
      }
    }
  }

  // Wake trail particles (forward wake at stern, softer wash when reversing)
  const totalSpeed = Math.hypot(boat.vx + boat.currentVx * 0.4, boat.vy + boat.currentVy * 0.4);
  if (totalSpeed > 30) {
    const reversing = boat.forwardSpeed < -15;
    const anchorDist = reversing ? 18 : -24;
    const wakeX = boat.x + Math.cos(boat.angle) * anchorDist;
    const wakeY = boat.y + Math.sin(boat.angle) * anchorDist;
    const sideX = -Math.sin(boat.angle) * (reversing ? 11 : 9);
    const sideY = Math.cos(boat.angle) * (reversing ? 11 : 9);
    const dirSign = reversing ? 1 : -1;
    const wakeColor = boat.boosting
      ? "rgba(125, 211, 252, 0.85)"
      : reversing
        ? "rgba(224, 242, 254, 0.36)"
        : "rgba(255, 255, 255, 0.48)";
    if (Math.random() < (boat.boosting ? 0.95 : 0.68)) {
      const driftSpd = boat.boosting ? 45 : 18;
      particles.push({
        x: wakeX + sideX + (Math.random() - 0.5) * 4,
        y: wakeY + sideY + (Math.random() - 0.5) * 4,
        vx: Math.cos(boat.angle) * driftSpd * dirSign + (Math.random() - 0.5) * 14,
        vy: Math.sin(boat.angle) * driftSpd * dirSign + (Math.random() - 0.5) * 14,
        size: boat.boosting ? 4.5 : 3.2,
        color: wakeColor,
        life: 0.45,
        maxLife: 0.45,
      });
      particles.push({
        x: wakeX - sideX + (Math.random() - 0.5) * 4,
        y: wakeY - sideY + (Math.random() - 0.5) * 4,
        vx: Math.cos(boat.angle) * driftSpd * dirSign + (Math.random() - 0.5) * 14,
        vy: Math.sin(boat.angle) * driftSpd * dirSign + (Math.random() - 0.5) * 14,
        size: boat.boosting ? 4.5 : 3.2,
        color: wakeColor,
        life: 0.45,
        maxLife: 0.45,
      });
    }

    // Extra side carving spray when turning hard at speed
    if (Math.abs(lateralVel) > 22 && Math.random() < 0.72) {
      const outerSign = lateralVel > 0 ? 1 : -1;
      const sprayX = boat.x + rx * 14 * outerSign - fx * 4;
      const sprayY = boat.y + ry * 14 * outerSign - fy * 4;
      particles.push({
        x: sprayX,
        y: sprayY,
        vx: rx * 38 * outerSign + (Math.random() - 0.5) * 16,
        vy: ry * 38 * outerSign + (Math.random() - 0.5) * 16,
        size: 3.6,
        color: "rgba(224, 242, 254, 0.7)",
        life: 0.36,
        maxLife: 0.36,
      });
    }
  }

  // Rescue interaction: throw line, hold near or press E to bring stranded people onboard
  updateRescueInteraction(dt);

  // Drop off onboard people at Safe Dock & mark them as rescued
  const inDockZone =
    boat.x >= DOCK.zoneX - 8 &&
    boat.x <= DOCK.zoneX + DOCK.zoneW + 12 &&
    boat.y >= DOCK.zoneY &&
    boat.y <= DOCK.zoneY + DOCK.zoneH;

  if (inDockZone && boat.onboard.length > 0) {
    const delivered = survivors.filter((p) => p.status === "onboard");
    const count = delivered.length;
    for (const person of delivered) {
      person.status = "rescued";
    }
    syncBoatOnboardVisuals();
    const deliveryStats = getRescueStats();
    rescuedCount = deliveryStats.rescued + deliveryStats.onboard;
    hudRescuePulse = 1;
    const bonus = count > 1 ? (count - 1) * 50 : 0;
    const earned = count * 150 + bonus;
    score += earned;
    boat.hull = Math.min(boat.maxHull, boat.hull + count * 8);
    addRipple(boat.x, boat.y, "rgba(52, 211, 153, 0.9)", 16, 108, 0.85);
    addParticles(boat.x, boat.y, 16, "#6ee7b7", 40, 140, 3, 5.5, 0.35, 0.75);
    const codes = delivered.map((p) => p.code).join(", ");
    addFloatText(
      DOCK.zoneX + DOCK.zoneW / 2 + 28,
      boat.y - 28,
      bonus > 0 ? `DELIVERED ${codes}! +${earned} (COMBO)` : `DELIVERED ${codes}! +${earned}`,
      "#6ee7b7"
    );

    if (deliveryStats.rescued >= TARGET_RESCUES) {
      state = "victory";
      currentAlert = "";
    } else {
      activatePendingSurvivors(true);
    }
  }

  if (boat.hull <= 0) {
    boat.hull = 0;
    state = "gameover";
    currentAlert = "";
  }
}

// --- Rendering ---

function drawWaterBackground() {
  // Rich deep-to-mid coastal ocean base
  const grad = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  grad.addColorStop(0, "#146e96");
  grad.addColorStop(0.24, "#0f5c87");
  grad.addColorStop(0.68, "#0b4870");
  grad.addColorStop(1, "#073152");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Visible shallow coastal shelf along the west shoreline
  ctx.save();
  const shelfPulse = Math.sin(timeElapsed * 1.8) * 5;
  ctx.beginPath();
  ctx.moveTo(0, HUD_TOP_HEIGHT);
  ctx.lineTo(255 + shelfPulse, HUD_TOP_HEIGHT);
  ctx.bezierCurveTo(225, 195, 275 + shelfPulse, 300, 275, 360);
  ctx.bezierCurveTo(275 + shelfPulse, 430, 230, 520, 265 + shelfPulse, HEIGHT - HUD_BOTTOM_HEIGHT);
  ctx.lineTo(0, HEIGHT - HUD_BOTTOM_HEIGHT);
  ctx.closePath();
  ctx.fillStyle = "rgba(45, 180, 206, 0.22)";
  ctx.fill();

  // Inner bright turquoise shallows
  ctx.beginPath();
  ctx.moveTo(0, HUD_TOP_HEIGHT);
  ctx.lineTo(170 - shelfPulse * 0.5, HUD_TOP_HEIGHT);
  ctx.bezierCurveTo(138, 190, 178, 285, 178, 360);
  ctx.bezierCurveTo(178, 435, 145, 530, 180 - shelfPulse * 0.5, HEIGHT - HUD_BOTTOM_HEIGHT);
  ctx.lineTo(0, HEIGHT - HUD_BOTTOM_HEIGHT);
  ctx.closePath();
  ctx.fillStyle = "rgba(86, 212, 224, 0.24)";
  ctx.fill();

  // Shallow water rings around offshore islands
  for (const isl of islands) {
    const rOuter = isl.shallowR + Math.sin(timeElapsed * 2 + isl.x) * 3;
    ctx.fillStyle = "rgba(56, 189, 208, 0.26)";
    ctx.beginPath();
    ctx.arc(isl.x, isl.y, rOuter, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(186, 230, 253, 0.2)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(isl.x, isl.y, rOuter, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle depth contour lines in navigable water
  ctx.strokeStyle = "rgba(186, 230, 253, 0.065)";
  ctx.lineWidth = 2.5;
  for (let row = 0; row < 9; row++) {
    const baseY = 98 + row * 68;
    ctx.beginPath();
    for (let x = 0; x <= WIDTH; x += 28) {
      const y = baseY + Math.sin(x * 0.011 + timeElapsed * 1.15 + row * 1.3) * 6;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Drifting wave crests
  ctx.lineCap = "round";
  ctx.lineWidth = 2.2;
  for (const w of waveLines) {
    const bob = Math.sin(timeElapsed * 2.2 + w.phase) * 3;
    ctx.strokeStyle = `rgba(224, 242, 254, ${w.alpha})`;
    ctx.beginPath();
    ctx.moveTo(w.x, w.y + bob);
    ctx.quadraticCurveTo(w.x + w.length * 0.5, w.y + bob - 5, w.x + w.length, w.y + bob);
    ctx.stroke();
  }

  // Subtle water glint sparkles
  for (const sp of waterSparkles) {
    const twinkle = Math.max(0, Math.sin(timeElapsed * sp.speed + sp.phase));
    if (twinkle > 0.65) {
      ctx.fillStyle = `rgba(240, 249, 255, ${(twinkle - 0.65) * 1.25})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawCompassRose() {
  const cx = 258;
  const cy = 626;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = 0.28;
  ctx.strokeStyle = "#e0f2fe";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.stroke();

  // Crosshair points
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.lineTo(0, 28);
  ctx.moveTo(-28, 0);
  ctx.lineTo(28, 0);
  ctx.stroke();

  // North arrow triangle
  ctx.fillStyle = "#e0f2fe";
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(-4.5, -10);
  ctx.lineTo(4.5, -10);
  ctx.closePath();
  ctx.fill();

  ctx.font = `bold 9px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("N", 0, -34);
  ctx.restore();
}

function drawNavigableChannels() {
  ctx.save();
  // Subtle dotted nautical safe-lane guidelines
  ctx.setLineDash([8, 12]);
  ctx.lineDashOffset = -timeElapsed * 14;
  ctx.strokeStyle = "rgba(186, 230, 253, 0.24)";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const lane of navigableLanes) {
    ctx.beginPath();
    lane.forEach((pt, i) => {
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    });
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Subtle watermark label in central calm navigable corridor
  ctx.font = `bold 11px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(186, 230, 253, 0.42)";
  ctx.fillText("SAFE NAVIGABLE CHANNEL", 315, 360 - 92);

  // Lateral channel marker buoys
  for (const b of channelBuoys) {
    const bob = Math.sin(timeElapsed * 2.8 + b.x * 0.05) * 2;
    const bx = b.x;
    const by = b.y + bob;
    const isPort = b.side === "port";
    ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
    ctx.beginPath();
    ctx.arc(bx, by, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isPort ? "#10b981" : "#ef4444";
    ctx.beginPath();
    ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawWestShoreline() {
  ctx.save();
  const surf = Math.sin(timeElapsed * 2.6) * 4;

  // Animated white surf line lapping against the sandy beach
  ctx.beginPath();
  ctx.moveTo(0, HUD_TOP_HEIGHT);
  ctx.lineTo(106 + surf, HUD_TOP_HEIGHT);
  ctx.bezierCurveTo(100 + surf, 130, 56 + surf, 185, 48 + surf, 255);
  ctx.lineTo(44 + surf, 470);
  ctx.bezierCurveTo(56 + surf, 535, 110 + surf, 595, 128 + surf, HEIGHT - HUD_BOTTOM_HEIGHT);
  ctx.lineTo(0, HEIGHT - HUD_BOTTOM_HEIGHT);
  ctx.closePath();
  ctx.strokeStyle = "rgba(240, 249, 255, 0.55)";
  ctx.lineWidth = 5;
  ctx.stroke();

  // Dry warm sandy shoreline
  ctx.beginPath();
  ctx.moveTo(0, HUD_TOP_HEIGHT);
  ctx.lineTo(98, HUD_TOP_HEIGHT);
  ctx.bezierCurveTo(92, 130, 48, 185, 38, 255);
  ctx.lineTo(34, 470);
  ctx.bezierCurveTo(48, 535, 100, 595, 118, HEIGHT - HUD_BOTTOM_HEIGHT);
  ctx.lineTo(0, HEIGHT - HUD_BOTTOM_HEIGHT);
  ctx.closePath();
  ctx.fillStyle = "#e2c08d";
  ctx.fill();
  ctx.strokeStyle = "#c9a063";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Coastal grassy ridge inside shoreline
  ctx.beginPath();
  ctx.moveTo(0, HUD_TOP_HEIGHT);
  ctx.lineTo(54, HUD_TOP_HEIGHT);
  ctx.bezierCurveTo(48, 125, 22, 180, 18, 250);
  ctx.lineTo(16, 472);
  ctx.bezierCurveTo(22, 535, 58, 595, 74, HEIGHT - HUD_BOTTOM_HEIGHT);
  ctx.lineTo(0, HEIGHT - HUD_BOTTOM_HEIGHT);
  ctx.closePath();
  ctx.fillStyle = "#3f7d4c";
  ctx.fill();

  // Small top-down coastal shrubs on grass
  const shrubs = [
    { x: 18, y: 112, r: 10 },
    { x: 32, y: 98, r: 8 },
    { x: 14, y: 162, r: 9 },
    { x: 14, y: 535, r: 10 },
    { x: 26, y: 585, r: 11 },
    { x: 46, y: 632, r: 10 },
  ];
  for (const s of shrubs) {
    ctx.fillStyle = "#2d5f38";
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#529a60";
    ctx.beginPath();
    ctx.arc(s.x - 2, s.y - 2, s.r * 0.65, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawSafeDock() {
  const pulse = 0.55 + Math.sin(timeElapsed * 3.2) * 0.2;
  const activeHighlight = boat.onboard.length > 0;
  ctx.save();

  // Glowing drop-off water bay
  roundedRectPath(DOCK.zoneX - 6, DOCK.zoneY, DOCK.zoneW + 6, DOCK.zoneH, 14);
  ctx.fillStyle = activeHighlight
    ? `rgba(16, 185, 129, ${0.24 + pulse * 0.14})`
    : "rgba(45, 212, 191, 0.14)";
  ctx.fill();
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -timeElapsed * 22;
  ctx.lineWidth = activeHighlight ? 3 : 2;
  ctx.strokeStyle = activeHighlight
    ? `rgba(110, 231, 183, ${0.75 + pulse * 0.25})`
    : "rgba(94, 234, 212, 0.62)";
  ctx.stroke();
  ctx.setLineDash([]);

  // Pier shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
  ctx.fillRect(DOCK.x, DOCK.y + 8, DOCK.w + 4, DOCK.h);

  // Wooden pier deck
  ctx.fillStyle = "#a46d3f";
  ctx.fillRect(DOCK.x, DOCK.y, DOCK.w, DOCK.h);

  // Wooden planks
  ctx.strokeStyle = "#6f4522";
  ctx.lineWidth = 2;
  for (let py = DOCK.y + 18; py < DOCK.y + DOCK.h; py += 20) {
    ctx.beginPath();
    ctx.moveTo(DOCK.x, py);
    ctx.lineTo(DOCK.x + DOCK.w, py);
    ctx.stroke();
  }

  // Pier border trim
  ctx.strokeStyle = "#d4a373";
  ctx.lineWidth = 3;
  ctx.strokeRect(DOCK.x - 2, DOCK.y, DOCK.w + 2, DOCK.h);

  // Rescue station roof on upper pier with red cross emblem
  ctx.fillStyle = "#f8fafc";
  roundedRectPath(DOCK.x + 12, DOCK.y + 20, 62, 54, 6);
  ctx.fill();
  ctx.strokeStyle = "#475569";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#dc2626";
  ctx.fillRect(DOCK.x + 38, DOCK.y + 33, 10, 28);
  ctx.fillRect(DOCK.x + 29, DOCK.y + 42, 28, 10);

  // Mooring posts
  const posts = [
    [DOCK.w - 10, DOCK.y + 14],
    [DOCK.w - 10, DOCK.y + DOCK.h - 14],
    [28, DOCK.y + DOCK.h - 14],
  ];
  for (const [px, py] of posts) {
    ctx.fillStyle = "#4a2c15";
    ctx.beginPath();
    ctx.arc(px, py, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.arc(px, py, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pulsing green beacon light on pier corner
  const beaconR = 7 + Math.sin(timeElapsed * 4) * 3;
  ctx.fillStyle = "rgba(52, 211, 153, 0.35)";
  ctx.beginPath();
  ctx.arc(DOCK.w - 10, DOCK.y + DOCK.h / 2, beaconR + 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#34d399";
  ctx.beginPath();
  ctx.arc(DOCK.w - 10, DOCK.y + DOCK.h / 2, 5, 0, Math.PI * 2);
  ctx.fill();

  // Clear Safe Dock badge
  ctx.fillStyle = "rgba(6, 78, 59, 0.92)";
  roundedRectPath(DOCK.x + 12, DOCK.y + DOCK.h / 2 - 22, 86, 54, 8);
  ctx.fill();
  ctx.strokeStyle = "#34d399";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#a7f3d0";
  ctx.font = `bold 13px ${FONT}`;
  ctx.fillText("SAFE", DOCK.x + 55, DOCK.y + DOCK.h / 2 - 4);
  ctx.fillText("DOCK", DOCK.x + 55, DOCK.y + DOCK.h / 2 + 14);

  // Drop-off bay label
  ctx.fillStyle = activeHighlight ? "#ecfdf5" : "rgba(204, 251, 241, 0.85)";
  ctx.font = `bold 12px ${FONT}`;
  ctx.fillText(activeHighlight ? "DROP OFF" : "RESCUE", DOCK.zoneX + DOCK.zoneW / 2, DOCK.zoneY + 22);
  ctx.fillText(activeHighlight ? "HERE!" : "BASE", DOCK.zoneX + DOCK.zoneW / 2, DOCK.zoneY + 37);

  ctx.restore();
}

function drawRescueLocations() {
  for (let idx = 0; idx < rescueLocations.length; idx++) {
    const loc = rescueLocations[idx];
    const hasStranded = survivors.some((p) => p.locationIndex === idx && p.status === "stranded");
    const hasOnboard = survivors.some((p) => p.locationIndex === idx && p.status === "onboard");
    const pulse = 0.5 + Math.sin(timeElapsed * (hasStranded ? 3.8 : 2.2) + loc.x * 0.01) * 0.25;

    ctx.save();

    // Status-tinted zone circle
    if (hasStranded) {
      ctx.fillStyle = `rgba(250, 204, 21, ${0.12 + pulse * 0.08})`;
    } else if (hasOnboard) {
      ctx.fillStyle = "rgba(56, 189, 248, 0.1)";
    } else {
      ctx.fillStyle = `rgba(45, 212, 191, ${0.07 + pulse * 0.04})`;
    }
    ctx.beginPath();
    ctx.arc(loc.x, loc.y, loc.r, 0, Math.PI * 2);
    ctx.fill();

    // Dashed perimeter matching rescue status
    ctx.setLineDash([7, 7]);
    ctx.lineDashOffset = -timeElapsed * (hasStranded ? 24 : 14);
    ctx.strokeStyle = hasStranded
      ? `rgba(253, 224, 71, ${0.68 + pulse * 0.28})`
      : hasOnboard
        ? "rgba(125, 211, 252, 0.62)"
        : `rgba(52, 211, 153, ${0.5 + pulse * 0.2})`;
    ctx.lineWidth = hasStranded ? 2.6 : 1.9;
    ctx.beginPath();
    ctx.arc(loc.x, loc.y, loc.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Status label badge below circle
    const labelText = hasStranded
      ? `✚ ${loc.name} • SOS`
      : hasOnboard
        ? `⛵ ${loc.name} • EN ROUTE`
        : `✓ ${loc.name} • CLEAR`;
    ctx.font = `bold 9.2px ${FONT}`;
    const pillW = Math.max(88, ctx.measureText(labelText).width + 16);
    ctx.fillStyle = hasStranded
      ? "rgba(127, 29, 29, 0.9)"
      : hasOnboard
        ? "rgba(12, 74, 110, 0.88)"
        : "rgba(6, 78, 59, 0.85)";
    roundedRectPath(loc.x - pillW / 2, loc.y + loc.r - 4, pillW, 18, 9);
    ctx.fill();
    ctx.strokeStyle = hasStranded ? "#fde047" : hasOnboard ? "#7dd3fc" : "#34d399";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = hasStranded ? "#fef9c3" : hasOnboard ? "#e0f2fe" : "#a7f3d0";
    ctx.fillText(labelText, loc.x, loc.y + loc.r + 5.5);

    ctx.restore();
  }
}

function drawCurrents() {
  for (const c of currents) {
    ctx.save();
    roundedRectPath(c.x, c.y, c.w, c.h, 18);

    // Darker rushing water tint (intensifies while boat is inside)
    ctx.fillStyle = c.active ? "rgba(124, 45, 18, 0.34)" : "rgba(7, 24, 44, 0.46)";
    ctx.fill();

    // Foaming turbulent edge outline
    ctx.setLineDash([12, 8]);
    ctx.lineDashOffset = -timeElapsed * (c.active ? 68 : 44);
    ctx.lineWidth = c.active ? 3.4 : 2.6;
    ctx.strokeStyle = c.active ? "rgba(253, 186, 116, 0.98)" : "rgba(251, 146, 60, 0.78)";
    ctx.stroke();
    ctx.setLineDash([]);

    // Clip to zone for animated chevrons & whitewater streaks
    ctx.clip();

    const angle = Math.atan2(c.vy, c.vx);
    const speed = Math.hypot(c.vx, c.vy);
    const cx = c.x + c.w / 2;
    const cy = c.y + c.h / 2;

    ctx.translate(cx, cy);
    ctx.rotate(angle);

    const isMostlyHorizontal = Math.abs(c.vx) >= Math.abs(c.vy);
    const length = isMostlyHorizontal ? c.w : c.h;
    const breadth = isMostlyHorizontal ? c.h : c.w;

    const colSpacing = 54;
    const rowSpacing = 33;
    const scroll = (timeElapsed * speed * 0.55) % colSpacing;

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (let lx = -length / 2 - colSpacing; lx < length / 2 + colSpacing; lx += colSpacing) {
      const px = lx + scroll;
      for (let ly = -breadth / 2 + 20; ly <= breadth / 2 - 16; ly += rowSpacing) {
        ctx.strokeStyle = "rgba(251, 191, 36, 0.82)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(px - 10, ly - 8);
        ctx.lineTo(px + 6, ly);
        ctx.lineTo(px - 10, ly + 8);
        ctx.stroke();

        ctx.strokeStyle = "rgba(186, 230, 253, 0.36)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px - 30, ly);
        ctx.lineTo(px - 10, ly);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Small amber corner caution buoys
    const corners = [
      [c.x + 12, c.y + 12],
      [c.x + c.w - 12, c.y + 12],
      [c.x + 12, c.y + c.h - 12],
      [c.x + c.w - 12, c.y + c.h - 12],
    ];
    for (const [bx, by] of corners) {
      ctx.save();
      ctx.fillStyle = "#f97316";
      ctx.beginPath();
      ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fef3c7";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }

    // Label chip
    ctx.save();
    ctx.font = `bold 11px ${FONT}`;
    const labelW = ctx.measureText(`⚠ ${c.label}`).width + 16;
    const lx = c.x + c.w / 2 - labelW / 2;
    const ly = c.y - 11;
    ctx.fillStyle = "rgba(124, 45, 18, 0.92)";
    roundedRectPath(lx, ly, labelW, 20, 10);
    ctx.fill();
    ctx.strokeStyle = "rgba(251, 146, 60, 0.92)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#ffedd5";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`⚠ ${c.label}`, c.x + c.w / 2, ly + 10.5);
    ctx.restore();
  }
}

function drawWhirlpool() {
  const { x, y, radius, angle } = whirlpool;
  ctx.save();

  const grad = ctx.createRadialGradient(x, y, 8, x, y, radius);
  grad.addColorStop(0, "rgba(2, 12, 27, 0.92)");
  grad.addColorStop(0.5, whirlpool.active ? "rgba(127, 29, 29, 0.5)" : "rgba(12, 42, 74, 0.58)");
  grad.addColorStop(0.85, whirlpool.active ? "rgba(248, 113, 113, 0.38)" : "rgba(249, 115, 22, 0.24)");
  grad.addColorStop(1, "rgba(249, 115, 22, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius + 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.setLineDash([9, 8]);
  ctx.lineDashOffset = -timeElapsed * (whirlpool.active ? 64 : 35);
  ctx.strokeStyle = whirlpool.active ? "rgba(254, 202, 202, 0.96)" : "rgba(248, 113, 113, 0.78)";
  ctx.lineWidth = whirlpool.active ? 3.5 : 2.6;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.translate(x, y);
  ctx.rotate(angle);
  for (let arm = 0; arm < 4; arm++) {
    ctx.save();
    ctx.rotate((arm * Math.PI) / 2);
    ctx.beginPath();
    for (let t = 0; t <= 1; t += 0.05) {
      const r = 10 + t * (radius - 14);
      const a = t * 2.5;
      const sx = Math.cos(a) * r;
      const sy = Math.sin(a) * r;
      if (t === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.strokeStyle = arm % 2 === 0 ? "rgba(186, 230, 253, 0.58)" : "rgba(251, 146, 60, 0.55)";
    ctx.lineWidth = arm % 2 === 0 ? 3 : 2;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = "rgba(2, 10, 24, 0.92)";
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.font = `bold 11px ${FONT}`;
  const text = "⚠ WHIRLPOOL";
  const tw = ctx.measureText(text).width + 16;
  ctx.fillStyle = "rgba(127, 29, 29, 0.92)";
  roundedRectPath(x - tw / 2, y - radius - 12, tw, 20, 10);
  ctx.fill();
  ctx.strokeStyle = "rgba(248, 113, 113, 0.95)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = "#fee2e2";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y - radius - 1.5);
  ctx.restore();
}

function drawIslandsAndRocks() {
  // Coastal headland rocks
  for (const rock of shorelineRocks) {
    ctx.save();
    ctx.translate(rock.x, rock.y);

    const foamPulse = 1 + Math.sin(timeElapsed * 2.5 + rock.angle) * 0.06;
    ctx.strokeStyle = "rgba(224, 242, 254, 0.38)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, rock.r * 1.18 * foamPulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "rgba(4, 18, 34, 0.38)";
    ctx.beginPath();
    ctx.arc(4, 5, rock.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(rock.angle);
    ctx.beginPath();
    const sides = 7;
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const rad = rock.r * (0.86 + ((i * 37) % 10) * 0.02);
      const rx = Math.cos(a) * rad;
      const ry = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(rx, ry);
      else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.fillStyle = "#52606d";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#334155";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(-rock.r * 0.18, -rock.r * 0.2, rock.r * 0.44, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(148, 163, 184, 0.45)";
    ctx.fill();

    ctx.restore();
  }

  // Offshore islands (sandbar + lighthouse point)
  for (const isl of islands) {
    ctx.save();
    ctx.translate(isl.x, isl.y);

    // Lapping surf ring
    const foam = 1 + Math.sin(timeElapsed * 2.4 + isl.x * 0.02) * 0.05;
    ctx.strokeStyle = "rgba(240, 249, 255, 0.48)";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, isl.r * 1.15 * foam, 0, Math.PI * 2);
    ctx.stroke();

    // Sandy beach base
    ctx.fillStyle = "#e2c08d";
    ctx.beginPath();
    ctx.arc(0, 0, isl.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#c9a063";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Inner grassy crest
    ctx.fillStyle = "#3f7d4c";
    ctx.beginPath();
    ctx.arc(0, 0, isl.r * 0.66, 0, Math.PI * 2);
    ctx.fill();

    if (isl.kind === "lighthouse") {
      // Rotating subtle light beam sweeping water
      const beamAngle = timeElapsed * 0.85;
      ctx.save();
      ctx.rotate(beamAngle);
      const beamGrad = ctx.createRadialGradient(0, 0, 6, 0, 0, 125);
      beamGrad.addColorStop(0, "rgba(254, 240, 138, 0.48)");
      beamGrad.addColorStop(1, "rgba(254, 240, 138, 0)");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 125, -0.26, 0.26);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Lighthouse tower top-down
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Central sandbar reef warning beacon
      const blink = Math.sin(timeElapsed * 4.5) > 0;
      ctx.fillStyle = "#334155";
      ctx.beginPath();
      ctx.arc(-5, -4, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = blink ? "#f97316" : "#fbbf24";
      ctx.beginPath();
      ctx.arc(-5, -4, 3, 0, Math.PI * 2);
      ctx.fill();

      // Coastal bush
      ctx.fillStyle = "#2d5f38";
      ctx.beginPath();
      ctx.arc(7, 5, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawSurvivors() {
  for (const person of survivors) {
    if (person.status !== "stranded") continue;

    const bobY = Math.sin(person.bobPhase) * 2.5;
    const rippleT = (person.bobPhase * 0.34) % 1;
    const rippleT2 = (person.bobPhase * 0.34 + 0.5) % 1;

    ctx.save();
    ctx.translate(person.x, person.y + bobY);

    // Warm high-contrast spotlight glow on water for instant visibility
    const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
    halo.addColorStop(0, "rgba(254, 240, 138, 0.45)");
    halo.addColorStop(0.55, "rgba(251, 146, 60, 0.2)");
    halo.addColorStop(1, "rgba(251, 146, 60, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();

    // Dual staggered expanding SOS sonar ripples
    ctx.strokeStyle = `rgba(254, 240, 138, ${(1 - rippleT) * 0.72})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 14 + rippleT * 30, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - rippleT2) * 0.5})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 14 + rippleT2 * 26, 0, Math.PI * 2);
    ctx.stroke();

    // Floating red-and-white striped life ring
    ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#dc2626";
    for (let i = 0; i < 4; i++) {
      const sa = i * (Math.PI / 2) + person.bobPhase * 0.1;
      ctx.beginPath();
      ctx.arc(0, 0, 15, sa - 0.3, sa + 0.3);
      ctx.arc(0, 0, 9, sa + 0.3, sa - 0.3, true);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "#0e5078";
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();

    // Waving arms
    const wave = Math.sin(person.wavePhase) * 5.5;
    ctx.strokeStyle = "#fef08a";
    ctx.lineWidth = 3.8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(-15.5, -7.5 + wave);
    ctx.moveTo(6, 0);
    ctx.lineTo(15.5, -7.5 - wave);
    ctx.stroke();

    // High-visibility safety life vest with white reflective harness stripes
    ctx.fillStyle = person.shirtColor;
    ctx.beginPath();
    ctx.ellipse(0, 1.5, 9.5, 6.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#431407";
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-4, -3.5);
    ctx.lineTo(-2.5, 6);
    ctx.moveTo(4, -3.5);
    ctx.lineTo(2.5, 6);
    ctx.stroke();

    // Head with crisp dark outline
    ctx.fillStyle = "#fef08a";
    ctx.beginPath();
    ctx.arc(0, -2, 5.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Vivid floating distress status badge with person ID (or live rescue prompt when in range)
    const isTarget = state === "playing" && boat.rescueTarget === person;
    const isFull = isTarget && boat.onboard.length >= BOAT_CAPACITY;
    const badgeY = -31 + Math.sin(person.bobPhase * 1.4) * 2;
    const badgeText = isTarget
      ? isFull
        ? "BOAT FULL!"
        : `[E] RESCUE ${person.code}`
      : `SOS • ${person.code}`;
    ctx.font = `bold 9.8px ${FONT}`;
    const bw = Math.max(isTarget ? 78 : 54, ctx.measureText(badgeText).width + 14);
    ctx.fillStyle = isTarget ? (isFull ? "#b45309" : "#047857") : "#dc2626";
    roundedRectPath(-bw / 2, badgeY - 9, bw, 17, 8);
    ctx.fill();
    ctx.strokeStyle = isTarget ? (isFull ? "#fde68a" : "#6ee7b7") : "#fef08a";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Downward pointer arrow beneath badge
    ctx.fillStyle = isTarget ? (isFull ? "#fde68a" : "#6ee7b7") : "#fef08a";
    ctx.beginPath();
    ctx.moveTo(-4, badgeY + 8);
    ctx.lineTo(4, badgeY + 8);
    ctx.lineTo(0, badgeY + 13);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(badgeText, 0, badgeY);

    ctx.restore();
  }
}

function drawRescueInteraction() {
  if (state !== "playing" || !boat.rescueTarget) return;
  const person = boat.rescueTarget;
  if (person.status !== "stranded") return;

  const isFull = boat.onboard.length >= BOAT_CAPACITY;
  ctx.save();

  // Rescue tow-line rope thrown from boat deck to the stranded person
  if (!isFull) {
    const midX = (boat.x + person.x) / 2;
    const midY = (boat.y + person.y) / 2 + 8;
    ctx.strokeStyle = "rgba(254, 240, 138, 0.92)";
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 4]);
    ctx.lineDashOffset = -timeElapsed * 42;
    ctx.beginPath();
    ctx.moveTo(boat.x, boat.y);
    ctx.quadraticCurveTo(midX, midY, person.x, person.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Circular rescue progress ring filling up around the person
    ctx.strokeStyle = "rgba(15, 23, 42, 0.55)";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(person.x, person.y, 24, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "#34d399";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(person.x, person.y, 24, -Math.PI / 2, -Math.PI / 2 + person.rescueProgress * Math.PI * 2);
    ctx.stroke();
  } else {
    // Amber ring signaling boat capacity is full
    ctx.strokeStyle = "rgba(251, 191, 36, 0.78)";
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(person.x, person.y, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

function drawGuidanceArrow() {
  if (state !== "playing") return;

  let tx = DOCK.zoneX + DOCK.zoneW / 2;
  let ty = DOCK.zoneY + DOCK.zoneH / 2;
  let color = "#34d399";

  const strandedList = getStrandedSurvivors();
  if (boat.onboard.length === 0 && strandedList.length > 0) {
    let nearest = strandedList[0];
    let bestD = dist(boat.x, boat.y, nearest.x, nearest.y);
    for (let i = 1; i < strandedList.length; i++) {
      const d = dist(boat.x, boat.y, strandedList[i].x, strandedList[i].y);
      if (d < bestD) {
        bestD = d;
        nearest = strandedList[i];
      }
    }
    tx = nearest.x;
    ty = nearest.y;
    color = "#fde047";
  }

  const d = dist(boat.x, boat.y, tx, ty);
  if (d < 85) return;

  const angle = Math.atan2(ty - boat.y, tx - boat.x);
  const ax = boat.x + Math.cos(angle) * 44;
  const ay = boat.y + Math.sin(angle) * 44;

  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.strokeStyle = "rgba(2, 12, 27, 0.7)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(9, 0);
  ctx.lineTo(-6, -6);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-6, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawStartBerth() {
  const pulse = 0.5 + Math.sin(timeElapsed * 2.5) * 0.25;
  ctx.save();
  ctx.translate(BOAT_START.x, BOAT_START.y);

  // Subtle dashed launch ring marking the starting location
  ctx.setLineDash([6, 6]);
  ctx.lineDashOffset = -timeElapsed * 10;
  ctx.strokeStyle = `rgba(224, 242, 254, ${0.32 + pulse * 0.2})`;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Small crisp label beneath starting berth
  ctx.font = `bold 9.5px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(224, 242, 254, 0.72)";
  ctx.fillText("START", 0, 44);
  ctx.restore();
}

function drawBoat() {
  // Subtle idle water bobbing so the boat feels alive on the water
  const bobScale = 1 + Math.sin(timeElapsed * 3.1) * 0.018;
  const bobOffsetY = Math.sin(timeElapsed * 2.4) * 1.4;

  ctx.save();
  ctx.translate(boat.x, boat.y + bobOffsetY);

  // Soft animated ripple rings around the hull when resting or cruising slowly
  if (boat.speed < 80) {
    const rPhase = (timeElapsed * 0.65) % 1;
    ctx.strokeStyle = `rgba(224, 242, 254, ${(1 - rPhase) * 0.34})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26 + rPhase * 16, 17 + rPhase * 12, boat.angle, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Danger ring when inside strong current, whirlpool, or recent impact
  if (boat.inCurrent || boat.inWhirlpool || boat.hitCooldown > 0.35) {
    const warnAlpha = 0.45 + Math.sin(timeElapsed * 14) * 0.3;
    ctx.strokeStyle = boat.inWhirlpool
      ? `rgba(248, 113, 113, ${warnAlpha})`
      : `rgba(251, 146, 60, ${warnAlpha})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, boat.radius + 10, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Visual current-push vector arrow showing how the water is pushing the boat
  const driftMag = Math.hypot(boat.currentVx, boat.currentVy);
  if (driftMag > 20) {
    const driftAngle = Math.atan2(boat.currentVy, boat.currentVx);
    const arrowLen = clamp(24 + driftMag * 0.16, 30, 58);
    ctx.save();
    ctx.rotate(driftAngle);
    ctx.strokeStyle = boat.inWhirlpool ? "rgba(252, 165, 165, 0.92)" : "rgba(253, 186, 116, 0.92)";
    ctx.fillStyle = boat.inWhirlpool ? "#f87171" : "#fb923c";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(arrowLen, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(arrowLen + 7, 0);
    ctx.lineTo(arrowLen - 3, -5.5);
    ctx.lineTo(arrowLen - 3, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  ctx.rotate(boat.angle);
  const thrustStretch = 1 + Math.max(0, boat.throttleLevel) * (boat.boosting ? 0.045 : 0.02);
  const turnSquash = 1 - Math.abs(boat.lean) * 0.055;
  ctx.scale(bobScale * thrustStretch, bobScale * turnSquash);
  if (Math.abs(boat.lean) > 0.01) {
    ctx.transform(1, boat.lean * 0.05, 0, 1, 0, 0);
  }

  // Subtle forward movement-ready indicator when stationary
  if (boat.speed < 12 && (state === "title" || state === "playing")) {
    const nudge = Math.sin(timeElapsed * 4) * 3;
    ctx.fillStyle = "rgba(254, 240, 138, 0.72)";
    ctx.beginPath();
    ctx.moveTo(42 + nudge, 0);
    ctx.lineTo(35 + nudge, -5);
    ctx.lineTo(35 + nudge, 5);
    ctx.closePath();
    ctx.fill();
  }

  // Water contact shadow beneath hull
  ctx.fillStyle = "rgba(3, 15, 30, 0.42)";
  ctx.beginPath();
  ctx.moveTo(33, 5);
  ctx.quadraticCurveTo(18, 22, -23, 20);
  ctx.lineTo(-27, -12);
  ctx.quadraticCurveTo(18, -14, 33, 5);
  ctx.closePath();
  ctx.fill();

  // Twin outboard engine thrust / boost plumes
  if (boat.boosting) {
    const plume = 18 + Math.random() * 12;
    ctx.fillStyle = "rgba(125, 211, 252, 0.88)";
    ctx.beginPath();
    ctx.moveTo(-28, -9);
    ctx.lineTo(-28 - plume, -6);
    ctx.lineTo(-28, -3);
    ctx.moveTo(-28, 3);
    ctx.lineTo(-28 - plume, 6);
    ctx.lineTo(-28, 9);
    ctx.fill();
  } else if (boat.speed > 25) {
    ctx.fillStyle = "rgba(224, 242, 254, 0.5)";
    ctx.beginPath();
    ctx.arc(-30, -6, 3.2, 0, Math.PI * 2);
    ctx.arc(-30, 6, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Twin outboard motors mounted on stern
  ctx.fillStyle = "#1e293b";
  roundedRectPath(-30, -10.5, 8, 7, 2);
  ctx.fill();
  roundedRectPath(-30, 3.5, 8, 7, 2);
  ctx.fill();
  ctx.fillStyle = "#64748b";
  ctx.fillRect(-29, -8.5, 3, 3);
  ctx.fillRect(-29, 5.5, 3, 3);

  // Outer orange RIB rescue pontoon / bumper hull
  ctx.beginPath();
  ctx.moveTo(32, 0);
  ctx.quadraticCurveTo(18, 19, -23, 17);
  ctx.quadraticCurveTo(-27, 17, -27, 12);
  ctx.lineTo(-27, -12);
  ctx.quadraticCurveTo(-27, -17, -23, -17);
  ctx.quadraticCurveTo(18, -19, 32, 0);
  ctx.closePath();
  ctx.fillStyle = "#f97316";
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = "#9a3412";
  ctx.stroke();

  // Inner crisp white fiberglass hull
  ctx.beginPath();
  ctx.moveTo(27, 0);
  ctx.quadraticCurveTo(15, 13.5, -21, 12.5);
  ctx.lineTo(-23, -12.5);
  ctx.quadraticCurveTo(15, -13.5, 27, 0);
  ctx.closePath();
  ctx.fillStyle = "#f8fafc";
  ctx.fill();

  // High-visibility black pontoon grip patches (side details)
  ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
  ctx.fillRect(-8, -16.8, 12, 2.2);
  ctx.fillRect(-8, 14.6, 12, 2.2);

  // Recessed rear passenger deck
  ctx.fillStyle = "#cbd5e1";
  roundedRectPath(-20, -9.5, 22, 19, 3.5);
  ctx.fill();

  // High-visibility bow stripe & rescue cross on foredeck
  ctx.fillStyle = "#dc2626";
  ctx.beginPath();
  ctx.moveTo(26.5, 0);
  ctx.quadraticCurveTo(19, 7.5, 12, 9.5);
  ctx.lineTo(12, -9.5);
  ctx.quadraticCurveTo(19, -7.5, 26.5, 0);
  ctx.closePath();
  ctx.fill();

  // Crisp white cross on bow
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(16.2, -4.2, 2.6, 8.4);
  ctx.fillRect(13.3, -1.3, 8.4, 2.6);

  // Mini side-mounted orange life ring on rear rail
  ctx.strokeStyle = "#ef4444";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(-19, -13.5, 3.4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(-19, -13.5, 3.4, 0, Math.PI * 0.5);
  ctx.stroke();

  // Onboard passenger seats (displaying rescued survivors in life vests)
  const slotPositions = [
    [-9.5, -5.2],
    [-9.5, 5.2],
    [-16, 0],
  ];
  for (let i = 0; i < BOAT_CAPACITY; i++) {
    const [sx, sy] = slotPositions[i];
    if (i < boat.onboard.length) {
      ctx.fillStyle = boat.onboard[i];
      ctx.beginPath();
      ctx.arc(sx, sy, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = "rgba(100, 116, 139, 0.25)";
      ctx.beginPath();
      ctx.arc(sx, sy, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(71, 85, 105, 0.55)";
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  }

  // Wheelhouse cabin roof
  ctx.fillStyle = "#0f172a";
  roundedRectPath(-3, -8.5, 14, 17, 3.5);
  ctx.fill();
  ctx.fillStyle = "#f8fafc";
  roundedRectPath(-2, -6.5, 10, 13, 2.5);
  ctx.fill();

  // Wrap-around tinted windshield facing bow
  ctx.fillStyle = "#38bdf8";
  ctx.beginPath();
  ctx.moveTo(5.5, -6.5);
  ctx.lineTo(9.8, -5.2);
  ctx.lineTo(9.8, 5.2);
  ctx.lineTo(5.5, 6.5);
  ctx.closePath();
  ctx.fill();

  // Subtle windshield glare highlight
  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  ctx.fillRect(6.5, -5.2, 1.8, 4.5);

  // Maritime navigation lights (port = red, starboard = green)
  ctx.fillStyle = "#ef4444";
  ctx.beginPath();
  ctx.arc(2.5, -8.5, 1.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#22c55e";
  ctx.beginPath();
  ctx.arc(2.5, 8.5, 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Blinking rooftop emergency rescue beacon
  const beaconPulse = Math.sin(timeElapsed * 7.5);
  const beaconColor = beaconPulse > 0 ? "#ef4444" : "#f59e0b";
  ctx.fillStyle = beaconPulse > 0 ? "rgba(239, 68, 68, 0.32)" : "rgba(245, 158, 11, 0.32)";
  ctx.beginPath();
  ctx.arc(2, 0, 7 + Math.abs(beaconPulse) * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = beaconColor;
  ctx.beginPath();
  ctx.arc(2, 0, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#fef9c3";
  ctx.beginPath();
  ctx.arc(2, 0, 1.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawRipplesAndParticles() {
  for (const r of ripples) {
    const t = 1 - r.life / r.maxLife;
    const rad = r.startR + (r.endR - r.startR) * t;
    ctx.save();
    ctx.globalAlpha = 1 - t;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 3 * (1 - t * 0.6);
    ctx.beginPath();
    ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const p of particles) {
    const alpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawFloatTexts() {
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `bold 15px ${FONT}`;
  for (const t of floatTexts) {
    const alpha = clamp(t.life / t.maxLife, 0, 1);
    ctx.globalAlpha = alpha;
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(7, 25, 41, 0.9)";
    ctx.strokeText(t.text, t.x, t.y);
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.restore();
}

function drawHUD() {
  ctx.save();
  ctx.fillStyle = "rgba(7, 22, 38, 0.86)";
  ctx.fillRect(0, 0, WIDTH, HUD_TOP_HEIGHT);
  ctx.fillStyle = "rgba(56, 189, 248, 0.28)";
  ctx.fillRect(0, HUD_TOP_HEIGHT - 2, WIDTH, 2);

  // Rescued card (pulses emerald immediately when a person is rescued or delivered)
  ctx.fillStyle =
    hudRescuePulse > 0.05
      ? `rgba(6, 78, 59, ${0.65 + hudRescuePulse * 0.3})`
      : "rgba(15, 41, 68, 0.92)";
  roundedRectPath(16, 12, 134, 48, 10);
  ctx.fill();
  ctx.strokeStyle =
    hudRescuePulse > 0.05
      ? `rgba(110, 231, 183, ${0.55 + hudRescuePulse * 0.45})`
      : "rgba(52, 211, 153, 0.45)";
  ctx.lineWidth = hudRescuePulse > 0.05 ? 2.4 : 1.5;
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = hudRescuePulse > 0.05 ? "#d1fae5" : "#94a3b8";
  ctx.font = `bold 10px ${FONT}`;
  ctx.fillText("RESCUED", 28, 19);
  ctx.fillStyle = hudRescuePulse > 0.05 ? "#a7f3d0" : "#6ee7b7";
  ctx.font = `bold 21px ${FONT}`;
  ctx.fillText(`${rescuedCount} / ${TARGET_RESCUES}`, 28, 33);

  // Onboard card
  ctx.fillStyle = "rgba(15, 41, 68, 0.92)";
  roundedRectPath(162, 12, 146, 48, 10);
  ctx.fill();
  ctx.strokeStyle =
    boat.onboard.length >= BOAT_CAPACITY ? "rgba(251, 191, 36, 0.85)" : "rgba(148, 163, 184, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#94a3b8";
  ctx.font = `bold 10px ${FONT}`;
  ctx.fillText(boat.onboard.length >= BOAT_CAPACITY ? "ONBOARD (FULL!)" : "ONBOARD", 174, 19);

  for (let i = 0; i < BOAT_CAPACITY; i++) {
    const cx = 186 + i * 28;
    const cy = 44;
    if (i < boat.onboard.length) {
      ctx.fillStyle = boat.onboard[i];
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(cx, cy, 3.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = "rgba(30, 58, 95, 0.7)";
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  ctx.fillStyle = "#e2e8f0";
  ctx.font = `bold 13px ${FONT}`;
  ctx.textBaseline = "middle";
  ctx.fillText(`${boat.onboard.length}/${BOAT_CAPACITY}`, 266, 44);

  // Score & Time card
  ctx.textBaseline = "top";
  ctx.fillStyle = "rgba(15, 41, 68, 0.92)";
  roundedRectPath(320, 12, 166, 48, 10);
  ctx.fill();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#94a3b8";
  ctx.font = `bold 10px ${FONT}`;
  ctx.fillText("SCORE", 332, 19);
  ctx.fillText("TIME", 422, 19);
  ctx.fillStyle = "#f8fafc";
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText(`${score}`, 332, 33);
  ctx.fillStyle = "#bae6fd";
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillText(formatTime(missionTime), 422, 34);

  // Center water status pill
  let statusText = "SAFE WATERS";
  let statusBg = "rgba(12, 74, 110, 0.92)";
  let statusBorder = "rgba(56, 189, 248, 0.65)";
  let statusColor = "#e0f2fe";

  if (currentAlert === "whirlpool") {
    statusText = "⚠ WHIRLPOOL — SPIRAL PULL!";
    statusBg = Math.sin(timeElapsed * 14) > 0 ? "rgba(185, 28, 28, 0.96)" : "rgba(127, 29, 29, 0.94)";
    statusBorder = "#fca5a5";
    statusColor = "#fef2f2";
  } else if (currentAlert === "current") {
    statusText = `⚠ ${boat.activeCurrentLabel || "STRONG CURRENT"} — ${boat.activeCurrentDir || "PUSHING!"}`;
    statusBg = Math.sin(timeElapsed * 12) > 0 ? "rgba(194, 65, 12, 0.95)" : "rgba(124, 45, 18, 0.94)";
    statusBorder = "#fdba74";
    statusColor = "#fff7ed";
  } else if (boat.onboard.length >= BOAT_CAPACITY) {
    statusText = "RETURN TO SAFE DOCK ←";
    statusBg = "rgba(6, 95, 70, 0.92)";
    statusBorder = "#34d399";
    statusColor = "#ecfdf5";
  }

  ctx.font = `bold 13px ${FONT}`;
  const pillW = Math.max(198, ctx.measureText(statusText).width + 36);
  const pillX = WIDTH / 2 - pillW / 2;
  ctx.fillStyle = statusBg;
  roundedRectPath(pillX, 18, pillW, 36, 18);
  ctx.fill();
  ctx.strokeStyle = statusBorder;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = statusColor;
  ctx.fillText(statusText, WIDTH / 2, 36.5);

  // Hull bar
  const hullX = 782;
  const hullPct = boat.hull / boat.maxHull;
  const hullColor = hullPct > 0.55 ? "#22c55e" : hullPct > 0.28 ? "#f59e0b" : "#ef4444";

  ctx.fillStyle = "rgba(15, 41, 68, 0.92)";
  roundedRectPath(hullX, 12, 166, 48, 10);
  ctx.fill();
  ctx.strokeStyle = hullPct <= 0.28 ? "#f87171" : "rgba(148, 163, 184, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#94a3b8";
  ctx.font = `bold 10px ${FONT}`;
  ctx.fillText("BOAT HULL", hullX + 12, 19);
  ctx.textAlign = "right";
  ctx.fillStyle = hullColor;
  ctx.fillText(`${Math.ceil(boat.hull)}%`, hullX + 154, 19);

  ctx.fillStyle = "rgba(2, 12, 27, 0.85)";
  roundedRectPath(hullX + 12, 36, 142, 14, 7);
  ctx.fill();
  if (hullPct > 0) {
    ctx.fillStyle = hullColor;
    roundedRectPath(hullX + 12, 36, Math.max(8, 142 * hullPct), 14, 7);
    ctx.fill();
  }

  // Boost bar
  const boostX = 960;
  const boostPct = boat.boost / boat.maxBoost;
  ctx.fillStyle = "rgba(15, 41, 68, 0.92)";
  roundedRectPath(boostX, 12, 160, 48, 10);
  ctx.fill();
  ctx.strokeStyle = boat.boosting ? "#38bdf8" : "rgba(148, 163, 184, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#94a3b8";
  ctx.font = `bold 10px ${FONT}`;
  ctx.fillText("BOOST (SPACE)", boostX + 12, 19);
  ctx.textAlign = "right";
  ctx.fillStyle = "#38bdf8";
  ctx.fillText(`${Math.round(boat.boost)}%`, boostX + 148, 19);

  ctx.fillStyle = "rgba(2, 12, 27, 0.85)";
  roundedRectPath(boostX + 12, 36, 136, 14, 7);
  ctx.fill();
  if (boostPct > 0.02) {
    ctx.fillStyle = boat.boosting ? "#7dd3fc" : "#0ea5e9";
    roundedRectPath(boostX + 12, 36, Math.max(8, 136 * boostPct), 14, 7);
    ctx.fill();
  }

  drawSmallHudButton(uiButtons.pause, state === "paused" ? "▶" : "❚❚", "P");
  drawSmallHudButton(uiButtons.restart, "↻", "R");

  // Compact live per-person rescue status tracker (P1..P10)
  const stats = getRescueStats();
  const trX = 16;
  const trY = HUD_TOP_HEIGHT + 8;
  const trW = 266;
  const trH = 44;
  ctx.fillStyle = "rgba(7, 22, 38, 0.86)";
  roundedRectPath(trX, trY, trW, trH, 10);
  ctx.fill();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = `bold 9.5px ${FONT}`;
  ctx.fillStyle = "#fca5a5";
  ctx.fillText(`● SOS: ${stats.stranded}`, trX + 11, trY + 13);
  ctx.fillStyle = "#fde047";
  ctx.fillText(`● BOAT: ${stats.onboard}`, trX + 74, trY + 13);
  ctx.fillStyle = "#6ee7b7";
  ctx.fillText(`● SAFE: ${stats.rescued}/${stats.total}`, trX + 144, trY + 13);

  for (let i = 0; i < survivors.length; i++) {
    const p = survivors[i];
    const px = trX + 11 + i * 24.5;
    const py = trY + 24;
    let bg = "rgba(51, 65, 85, 0.72)";
    let border = "rgba(148, 163, 184, 0.4)";
    let fg = "#cbd5e1";
    let mark = `${p.id}`;

    if (p.status === "stranded") {
      bg = "#dc2626";
      border = "#fef08a";
      fg = "#ffffff";
    } else if (p.status === "onboard") {
      bg = "#ca8a04";
      border = "#fef08a";
      fg = "#fefce8";
    } else if (p.status === "rescued") {
      bg = "#059669";
      border = "#a7f3d0";
      fg = "#ecfdf5";
      mark = "✓";
    }

    ctx.fillStyle = bg;
    roundedRectPath(px, py, 21, 14, 4);
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = fg;
    ctx.font = `bold 8.5px ${FONT}`;
    ctx.fillText(mark, px + 10.5, py + 7.5);
  }

  // Bottom bar with clear map legend
  const barY = HEIGHT - HUD_BOTTOM_HEIGHT;
  ctx.fillStyle = "rgba(7, 22, 38, 0.86)";
  ctx.fillRect(0, barY, WIDTH, HUD_BOTTOM_HEIGHT);
  ctx.fillStyle = "rgba(56, 189, 248, 0.22)";
  ctx.fillRect(0, barY, WIDTH, 1.5);

  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const midY = barY + HUD_BOTTOM_HEIGHT / 2;

  drawLegendDot(24, midY, "#38bdd0", "Shallows");
  drawLegendDot(112, midY, "#99f6e4", "Rescue Location");
  drawLegendDot(242, midY, "#ff6b2b", "SOS Person");
  drawLegendDot(344, midY, "#fb923c", "Current / Whirlpool");
  drawLegendDot(492, midY, "#34d399", "Safe Dock");
  drawLegendDot(588, midY, "#e2c08d", "Shore / Islands");

  ctx.textAlign = "right";
  ctx.fillStyle = "#cbd5e1";
  ctx.font = `600 11.2px ${FONT}`;
  ctx.fillText("W/↑ Fwd • S/↓ Back • A/D ←/→ Turn • E Rescue • Space Boost • P Pause • R Reset", WIDTH - 18, midY);

  ctx.restore();
}

function drawLegendDot(x, y, color, label) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#e2e8f0";
  ctx.font = `600 11.5px ${FONT}`;
  ctx.fillText(label, x + 11, y + 0.5);
}

function drawSmallHudButton(rect, symbol, keyHint) {
  const hovered = pointInRect(mouse.x, mouse.y, rect);
  ctx.fillStyle = hovered ? "rgba(30, 64, 102, 0.96)" : "rgba(15, 41, 68, 0.92)";
  roundedRectPath(rect.x, rect.y, rect.w, rect.h, 9);
  ctx.fill();
  ctx.strokeStyle = hovered ? "#7dd3fc" : "rgba(148, 163, 184, 0.42)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f8fafc";
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillText(symbol, rect.x + rect.w / 2, rect.y + rect.h / 2 - 4);
  ctx.fillStyle = "#94a3b8";
  ctx.font = `bold 9px ${FONT}`;
  ctx.fillText(keyHint, rect.x + rect.w / 2, rect.y + rect.h - 7);
}

function drawButton(rect, label, fill, hoverFill) {
  const hovered = pointInRect(mouse.x, mouse.y, rect);
  ctx.save();
  ctx.fillStyle = hovered ? hoverFill : fill;
  roundedRectPath(rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = `bold 19px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
  ctx.restore();
}

function drawTitleOverlay() {
  ctx.save();
  ctx.fillStyle = "rgba(4, 18, 34, 0.52)";
  ctx.fillRect(0, HUD_TOP_HEIGHT, WIDTH, HEIGHT - HUD_TOP_HEIGHT - HUD_BOTTOM_HEIGHT);

  const cardW = 600;
  const cardH = 276;
  const cardX = WIDTH / 2 - cardW / 2;
  const cardY = HEIGHT / 2 - cardH / 2 + 12;

  ctx.fillStyle = "rgba(9, 29, 49, 0.92)";
  roundedRectPath(cardX, cardY, cardW, cardH, 18);
  ctx.fill();
  ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f8fafc";
  ctx.font = `bold 56px ${FONT}`;
  ctx.fillText("RESCUE BOAT", WIDTH / 2, cardY + 72);

  ctx.fillStyle = "#f95738";
  roundedRectPath(WIDTH / 2 - 110, cardY + 112, 220, 5, 3);
  ctx.fill();

  ctx.fillStyle = "#bae6fd";
  ctx.font = `500 16px ${FONT}`;
  ctx.fillText(`Navigate safe channels to rescue ${TARGET_RESCUES} people and return to the Safe Dock.`, WIDTH / 2, cardY + 148);
  ctx.fillStyle = "#fdba74";
  ctx.font = `500 14.5px ${FONT}`;
  ctx.fillText("Avoid shorelines, rocks, and use Boost (Space) to escape strong currents!", WIDTH / 2, cardY + 174);

  drawButton(uiButtons.start, "START RESCUE", "#f95738", "#fb7156");
  ctx.restore();
}

function drawPauseOverlay() {
  ctx.save();
  ctx.fillStyle = "rgba(4, 18, 34, 0.58)";
  ctx.fillRect(0, HUD_TOP_HEIGHT, WIDTH, HEIGHT - HUD_TOP_HEIGHT - HUD_BOTTOM_HEIGHT);

  ctx.fillStyle = "rgba(9, 29, 49, 0.94)";
  roundedRectPath(WIDTH / 2 - 180, 260, 360, 190, 16);
  ctx.fill();
  ctx.strokeStyle = "rgba(125, 211, 252, 0.5)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#f8fafc";
  ctx.font = `bold 38px ${FONT}`;
  ctx.fillText("PAUSED", WIDTH / 2, 316);
  ctx.fillStyle = "#94a3b8";
  ctx.font = `500 14px ${FONT}`;
  ctx.fillText("Press P or click below to continue", WIDTH / 2, 348);

  drawButton(uiButtons.resume, "RESUME", "#0ea5e9", "#38bdf8");
  ctx.restore();
}

function drawEndOverlay(isVictory) {
  ctx.save();
  ctx.fillStyle = "rgba(4, 18, 34, 0.68)";
  ctx.fillRect(0, HUD_TOP_HEIGHT, WIDTH, HEIGHT - HUD_TOP_HEIGHT - HUD_BOTTOM_HEIGHT);

  const cardW = 460;
  const cardH = 264;
  const cardX = WIDTH / 2 - cardW / 2;
  const cardY = 232;

  ctx.fillStyle = "rgba(9, 29, 49, 0.95)";
  roundedRectPath(cardX, cardY, cardW, cardH, 18);
  ctx.fill();
  ctx.strokeStyle = isVictory ? "#34d399" : "#f87171";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = isVictory ? "#6ee7b7" : "#fca5a5";
  ctx.font = `bold 40px ${FONT}`;
  ctx.fillText(isVictory ? "ALL RESCUED!" : "BOAT DISABLED", WIDTH / 2, cardY + 58);

  ctx.fillStyle = "#e2e8f0";
  ctx.font = `600 17px ${FONT}`;
  ctx.fillText(`Rescued: ${rescuedCount} / ${TARGET_RESCUES}   •   Time: ${formatTime(missionTime)}`, WIDTH / 2, cardY + 112);
  ctx.fillStyle = "#fde047";
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillText(`Score: ${score}`, WIDTH / 2, cardY + 148);

  drawButton(
    uiButtons.playAgain,
    "PLAY AGAIN",
    isVictory ? "#10b981" : "#f95738",
    isVictory ? "#34d399" : "#fb7156"
  );
  ctx.restore();
}

function render() {
  ctx.save();
  if (screenShake > 0.1) {
    const sx = (Math.random() - 0.5) * screenShake;
    const sy = (Math.random() - 0.5) * screenShake;
    ctx.translate(sx, sy);
  }

  drawWaterBackground();
  drawNavigableChannels();
  drawCompassRose();
  drawRescueLocations();
  drawCurrents();
  drawWhirlpool();
  drawWestShoreline();
  drawSafeDock();
  drawStartBerth();
  drawRipplesAndParticles();
  drawIslandsAndRocks();
  drawSurvivors();
  drawRescueInteraction();
  drawGuidanceArrow();
  drawBoat();
  drawFloatTexts();
  ctx.restore();

  drawHUD();

  if (state === "title") {
    drawTitleOverlay();
  } else if (state === "paused") {
    drawPauseOverlay();
  } else if (state === "victory") {
    drawEndOverlay(true);
  } else if (state === "gameover") {
    drawEndOverlay(false);
  }
}

function updateCursor() {
  let pointer = false;
  if (pointInRect(mouse.x, mouse.y, uiButtons.pause) || pointInRect(mouse.x, mouse.y, uiButtons.restart)) {
    pointer = true;
  } else if (state === "title" && pointInRect(mouse.x, mouse.y, uiButtons.start)) {
    pointer = true;
  } else if (state === "paused" && pointInRect(mouse.x, mouse.y, uiButtons.resume)) {
    pointer = true;
  } else if ((state === "victory" || state === "gameover") && pointInRect(mouse.x, mouse.y, uiButtons.playAgain)) {
    pointer = true;
  }
  canvas.style.cursor = pointer ? "pointer" : "default";
}

function toCanvasCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * WIDTH,
    y: ((event.clientY - rect.top) / rect.height) * HEIGHT,
  };
}

// --- Events ---
window.addEventListener("keydown", (event) => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) {
    event.preventDefault();
  }

  keys.add(event.code);

  if (event.code === "KeyP" || event.code === "Escape") {
    if (state === "playing") state = "paused";
    else if (state === "paused") state = "playing";
  } else if (event.code === "KeyE" && state === "playing" && boat.rescueTarget && boat.onboard.length < BOAT_CAPACITY) {
    rescuePerson(boat.rescueTarget);
  } else if (event.code === "KeyR") {
    if (state !== "title") resetGame("playing");
  } else if (event.code === "Enter" || event.code === "Space") {
    if (state === "title") {
      resetGame("playing");
    } else if (state === "victory" || state === "gameover") {
      resetGame("playing");
    }
  }
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.code);
});

window.addEventListener("blur", () => {
  keys.clear();
});

canvas.addEventListener("mousemove", (event) => {
  const pos = toCanvasCoords(event);
  mouse.x = pos.x;
  mouse.y = pos.y;
  updateCursor();
});

canvas.addEventListener("click", (event) => {
  canvas.focus();
  const pos = toCanvasCoords(event);
  mouse.x = pos.x;
  mouse.y = pos.y;

  if (pointInRect(pos.x, pos.y, uiButtons.restart)) {
    resetGame("playing");
    return;
  }
  if (pointInRect(pos.x, pos.y, uiButtons.pause)) {
    if (state === "playing") state = "paused";
    else if (state === "paused") state = "playing";
    return;
  }

  if (state === "title" && pointInRect(pos.x, pos.y, uiButtons.start)) {
    resetGame("playing");
  } else if (state === "paused" && pointInRect(pos.x, pos.y, uiButtons.resume)) {
    state = "playing";
  } else if ((state === "victory" || state === "gameover") && pointInRect(pos.x, pos.y, uiButtons.playAgain)) {
    resetGame("playing");
  }
});

// --- Main Loop ---
function loop(timestamp) {
  if (!lastTimestamp) lastTimestamp = timestamp;
  const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
  lastTimestamp = timestamp;

  timeElapsed += dt;

  if (state === "playing") {
    updateEnvironment(dt);
    updateBoat(dt);
  } else if (state === "title") {
    updateEnvironment(dt);
  }

  updateCursor();
  render();
  requestAnimationFrame(loop);
}

initWaterDetails();
spawnInitialSurvivors();
requestAnimationFrame(loop);
