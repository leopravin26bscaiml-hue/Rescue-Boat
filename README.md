# G0270 – RESCUE BOAT

An HTML5 Canvas 2D racing/vehicle rescue game where you pilot a coast guard rescue boat, navigate dangerous ocean currents, and bring stranded survivors safely back to the Safe Dock.

## Features
- **Two Playable Levels**:
  - **Level 1 (Calm Cove – Tutorial)**: Guided onboarding, calm waters, basic current zones, and 6 rescue targets.
  - **Level 2 (Riptide Strait)**: Competing and moving current patterns, whirlpool hazards, and 10 rescue targets.
- **Hydrodynamic Boat Physics**: Frame-rate-independent (`dt`) acceleration, reverse braking, turbo boost, inertia, and lateral keel grip.
- **Rescue & Scoring**: Proximity hold-to-rescue or `E` quick-rescue, 3-passenger boat capacity, Safe Dock offloading, and duplicate-score protection.
- **Countdown Timer & HUD**: Real-time hull health, boost, score, rescued counter, and countdown timer.
- **Procedural Audio & Effects**: Web Audio API sound effects with mute toggle and water wake/ripple effects.

## Controls
- **Steer & Throttle**: `W A S D` or `Arrow Keys`
- **Turbo Boost**: `Space` (while moving forward)
- **Quick Rescue**: `E` (when within range of a survivor)
- **Pause / Resume**: `P` or `Esc`
- **Restart**: `R` or HUD Restart button

## Running Locally
```bash
# Serve the project over HTTP (required for ES modules)
npx serve .

# Run automated unit tests
npm test
```

## Release Checklist
- [x] `node --test tests/game.test.js` (6/6 passing)
- [x] Level 1 & Level 2 configurations verified
- [x] Clean repository with modular `src/` architecture
