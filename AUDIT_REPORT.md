# Baseline Audit Report – Rescue Boat (G0270)

## 1. Project Structure
- `index.html` (18 lines): HTML5 entry point with `<canvas id="gameCanvas" width="1280" height="720">`.
- `style.css` (41 lines): Responsive 16:9 centered canvas layout.
- `game.js` (2,848 lines): Monolithic vanilla JavaScript game loop, physics, collision, rendering, and HUD.
- No `package.json`, `README.md`, build scripts, or automated tests.

## 2. Syntax & Runtime Checks
- `node --check game.js`: Passed (exit code 0, no syntax errors).

## 3. Working Features
- Delta-time (`dt`) boat movement (`WASD` / Arrow keys, `Space` boost, reverse braking).
- Procedural ocean environment, waves, buoys, navigable lanes, west shoreline, safe dock, islands, and rocks.
- Dangerous currents (3 directional zones + 1 rotating whirlpool) with rounded-rect and circle overlap detection.
- Stranded survivors (5 active, capacity 3, hold-to-rescue or `KeyE`, dock offloading toward 10 rescues).
- HUD, score, count-up mission timer, pause (`P`/`Esc`), restart (`R` / button), and title/victory/gameover overlays.

## 4. Broken & Missing Features
- `KeyE` instant rescue in `keydown` listener bypasses `boat.onboard.length < BOAT_CAPACITY`.
- `<canvas>` lacks `tabindex="0"` for keyboard focus in embedded contexts.
- No countdown timer or time-out lose condition.
- Only 1 level exists (missing Level 1 tutorial and Level 2 with competing/moving currents).
- No `LEVEL_COMPLETE` state, no audio/SFX, no mobile touch controls.
