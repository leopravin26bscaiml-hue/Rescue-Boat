/**
 * Level definitions for G0270 – Rescue Boat.
 */
export const LEVELS = [
  {
    id: 1,
    name: "Level 1: Calm Cove (Tutorial)",
    timeLimit: 120,
    targetRescues: 6,
    tutorialSteps: [
      "Use WASD or Arrow Keys to steer and accelerate your rescue boat.",
      "Avoid the highlighted ocean current zones—they push your boat off course.",
      "Approach a stranded survivor and hold position (or press E) to rescue them.",
      "Return to the Safe Dock on the west shore to offload survivors!",
    ],
    currents: [
      {
        x: 420,
        y: 140,
        w: 240,
        h: 96,
        cornerR: 18,
        vx: 145,
        vy: 10,
        yawStrength: 1.35,
        directionLabel: "EAST →",
        label: "MILD CURRENT",
      },
      {
        x: 430,
        y: 495,
        w: 250,
        h: 96,
        cornerR: 18,
        vx: -145,
        vy: -10,
        yawStrength: 1.35,
        directionLabel: "WEST ←",
        label: "TIDAL DRIFT",
      },
    ],
    whirlpools: [],
    rescueLocations: [
      { name: "NORTH COVE", x: 478, y: 274, r: 42 },
      { name: "EAST BAY", x: 965, y: 212, r: 42 },
      { name: "SOUTH POINT", x: 878, y: 582, r: 42 },
      { name: "SOUTH CHANNEL", x: 640, y: 442, r: 42 },
    ],
  },
];
