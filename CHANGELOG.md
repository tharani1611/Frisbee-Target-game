# Changelog

## Improvements & Polish

### Features
- Extracted pure math, trajectory, scoring, star-rating, and save-data sanitization helpers into `game-logic.js` (UMD module compatible with browser `<script>` tags and Node unit tests).
- Added High-DPI (`devicePixelRatio`) Canvas scaling for crisp rendering on Retina/4K displays.
- Added unified Pointer Events (`pointermove`, `pointerdown`, `pointerup`, `pointercancel`) for mouse and touch support alongside keyboard controls (`Escape`, `P`, `R`, `M`, arrows/WASD, `Space`, `Enter`).
- Added Master Volume slider (`0–100%`) and Screen Shake toggle in Settings with `localStorage` persistence.
- Added visual feedback polish: aerodynamic frisbee tilt, bank-shot golden trail tint, slingshot pull-line, reload cooldown arc, target bullseye star emblems, double shockwaves on perfect hits, low-throws warning pill, score pop animation, and "New Level Record" badge.
- Added accessibility support: `aria-live` status announcements, focus management across overlays, dynamic `aria-label`/`aria-pressed` updates, `:focus-visible` outlines, and `prefers-reduced-motion` support.

### Fixes & Responsive Design
- Moved game entry point files to repository root (`index.html`, `style.css`, `script.js`).
- Added Canvas `roundRect` fallback helper for older browser compatibility.
- Tracked wind strength tier in HUD dirty-check cache and normalized screen-shake decay duration.
- Made overlays full-viewport on compact/portrait screens and compacted the HUD layout for `390px`–`640px` viewports.
- Reset procedural music beat counter on level start and added tab-visibility auto-pause.

### Testing & Documentation
- Added `tests/game-logic.test.js` covering math, physics, scoring, wind tiers, rotating shield arcs, and save-data sanitization.
- Added `README.md`, `.gitignore`, inline SVG favicon, and `CHANGELOG.md`.
