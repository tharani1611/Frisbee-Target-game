# Frisbee Target

A 2D arcade sports target-throwing game built with HTML5 Canvas, CSS3, and vanilla JavaScript with zero external dependencies or asset files.

## Game Overview

Step onto the illuminated stadium turf and throw glowing frisbees at moving targets across five escalating arena levels. Account for projectile gravity, air drag, side-wall bank shots, rotating target shields, moving barriers, plasma hazards, and shifting crosswinds while building combo multipliers up to `x5`.

## Features

- **5 Progressive Levels:**
  1. **Rookie Throw** — Hit 5 normal targets in 60s (12 throws) with contextual hints.
  2. **Moving Targets** — Hit 8 targets in 55s (14 throws) featuring Normal, Fast, Zig-Zag, and Bonus targets.
  3. **Hazard Arena** — Hit 10 targets in 55s (16 throws) while avoiding animated plasma hazard bars and danger zones (3 strikes end the run).
  4. **Precision Challenge** — Hit 12 targets in 50s (22 throws) with rotating shielded targets, solid deflector barriers, dynamic crosswind, and a 60% minimum accuracy requirement.
  5. **Ultimate Frisbee Master** — Hit 15 targets in 50s (24 throws) combining all target types (including Golden `+500` targets), hazards, shifting wind, and escalating target speed.
- **Target Variety & Scoring:**
  - Normal (`+100`), Fast (`+150`), Zig-Zag (`+200`), Rotating (`+225`), Bonus (`+250`), and Golden (`+500`).
  - **Perfect Bullseye Hit:** `+100` bonus for center hits.
  - **Combo Multiplier:** Consecutive hits multiply base target points up to `x5`.
  - **Time Bonus:** Remaining seconds at level completion award bonus points (`+15` per second).
- **Physics & Arena Mechanics:**
  - Trajectory preview arc, gravity, air drag, and dynamic wind deflection.
  - Side-wall bank shots (up to 2 rebounds per throw).
  - Rotating armored shield arcs that deflect off-angle throws.
- **Synthesized Web Audio & Visual Effects:**
  - Procedural Web Audio sound effects (throws, hits, rebounds, hazard impacts, combo milestones), toggleable ambient arena synth music, and a persisted **Master Volume** slider (`0–100%`).
  - High-DPI (`devicePixelRatio`) Canvas rendering, particle bursts, shockwaves, bank-shot trails, crowd animation, and toggleable **Screen Shake**.
- **Accessibility & Persistent Career Progress:**
  - Keyboard focus management, `aria-live` status announcements, `prefers-reduced-motion` support, and auto-pause on tab switch.
  - Saves unlocked levels, star ratings (`0–15 ★`), best scores, accuracy, and settings in `localStorage`.
- **Responsive Design:**
  - Scales cleanly in a 16:9 container across desktop, tablet, and mobile viewports with both mouse/touch pointer and keyboard support.

## Technologies Used

- **HTML5** — Semantic layout, HUD overlays, and `<canvas>` arena.
- **CSS3** — Responsive 16:9 viewport scaling, glassmorphism panels, SVG timer ring, and animations.
- **JavaScript (ES6+)** — Physics simulation, sub-stepped collision detection, Canvas 2D rendering, Web Audio API synthesis, and `localStorage` persistence.

## How to Run Locally

1. Clone the repository:
   ```bash
   git clone https://github.com/tharani1611/Frisbee-Target-game.git
   cd Frisbee-Target-game
   ```
2. Open `index.html` directly in your web browser, **or** serve the root folder with a local HTTP server:
   ```bash
   python -m http.server 8000
   ```
   Then visit `http://localhost:8000` in your browser.

## Controls and Instructions

### Mouse & Touch
- **Move / Drag:** Aim the frisbee trajectory toward the pointer.
- **Click & Hold / Release:** Hold to charge the power meter, then release to throw (or drag downward behind the thrower for slingshot-style angle and power control).
- **Mouse Wheel:** Fine-tune throw power directly.

### Keyboard
- `←` / `→` or `A` / `D` — Aim throw angle left or right.
- `↑` / `↓` or `W` / `S` — Adjust throw power.
- `SPACE` — Tap to throw at the current power, or hold to charge and release to throw.
- `P` or `ESC` — Pause / Resume gameplay (also closes menu sub-screens).
- `R` — Restart the current level.
- `M` — Mute / Unmute sound effects.

## Project Structure

- `index.html` — Game markup, HUD, and overlay screens.
- `style.css` — Responsive 16:9 layout, glassmorphism styling, and reduced-motion rules.
- `game-logic.js` — Pure UMD module for math, physics steps, scoring, star ratings, and save sanitization.
- `script.js` — Canvas rendering, Web Audio engine, pointer/keyboard input, and game loop.
- `tests/game-logic.test.js` — Unit tests for `GameLogic` using Node's built-in test runner.

## Running Unit Tests

If you have Node.js installed, you can verify the pure physics, scoring, and save-data helpers locally:

```bash
node --test tests/game-logic.test.js
```

## Future Improvements

- Optional difficulty presets (Casual / Standard / Hard) alongside the current challenge tuning.
- Additional arena themes and endless survival mode after clearing Level 5.
- Local leaderboard history for individual levels.
