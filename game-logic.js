/* ==========================================================================
   FRISBEE TARGET — Pure Game Logic & Math Utilities
   Works in both browser global scope (<script src="game-logic.js">) and Node.
   ========================================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.GameLogic = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /** Clamps a numeric value to the inclusive [min, max] range. */
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  /** Normalizes an angle in radians to the [-PI, PI] interval. */
  function normalizeAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  /** Computes shortest distance and unit normal from point P to segment AB. */
  function pointToSegmentDist(px, py, ax, ay, bx, by) {
    const abx = bx - ax;
    const aby = by - ay;
    const abLenSq = abx * abx + aby * aby;
    if (abLenSq === 0) {
      const d = Math.hypot(px - ax, py - ay);
      return {
        dist: d,
        nx: d > 0.0001 ? (px - ax) / d : 0,
        ny: d > 0.0001 ? (py - ay) / d : -1,
        cx: ax,
        cy: ay
      };
    }
    const t = clamp(((px - ax) * abx + (py - ay) * aby) / abLenSq, 0, 1);
    const cx = ax + t * abx;
    const cy = ay + t * aby;
    const dx = px - cx;
    const dy = py - cy;
    const dist = Math.hypot(dx, dy);
    const nx = dist > 0.0001 ? dx / dist : 0;
    const ny = dist > 0.0001 ? dy / dist : -1;
    return { dist, nx, ny, cx, cy };
  }

  /** Advances frisbee velocity by dt under wind, gravity, and exponential air drag. */
  function stepVelocity(vx, vy, wind, gravity, airDrag, dt) {
    const dragFactor = Math.exp(-airDrag * dt);
    return {
      vx: (vx + wind * dt) * dragFactor,
      vy: (vy + gravity * dt) * dragFactor
    };
  }

  /** Classifies wind magnitude into sign (-1, 0, 1) and arrow tier (0..3). */
  function getWindTier(wind) {
    const absWind = Math.abs(wind);
    if (absWind < 15) return { sign: 0, tier: 0 };
    const sign = wind > 0 ? 1 : -1;
    const tier = absWind > 210 ? 3 : absWind > 110 ? 2 : 1;
    return { sign, tier };
  }

  /** Checks whether a point angle relative to target rotation hits either 76-deg shield arc. */
  function isAngleInShieldArc(pointAngle, shieldRotation, halfArc = 0.66) {
    const rel = normalizeAngle(pointAngle - shieldRotation);
    return Math.abs(rel) < halfArc || Math.abs(normalizeAngle(rel - Math.PI)) < halfArc;
  }

  /** Computes rounded hit accuracy percentage (returns fallback when throwsUsed is 0). */
  function computeAccuracy(successfulHits, throwsUsed, fallback = 100) {
    if (!throwsUsed || throwsUsed <= 0) return fallback;
    return Math.round((successfulHits / throwsUsed) * 100);
  }

  /** Computes points earned for a single target hit including combo and bullseye bonus. */
  function computeHitPoints(baseScore, combo, isPerfect) {
    const multiplier = Math.min(5, Math.max(1, combo));
    const perfectBonus = isPerfect ? 100 : 0;
    return baseScore * multiplier + perfectBonus;
  }

  /** Calculates 1–3 star rating from accuracy, remaining time ratio, and best combo. */
  function calculateStars(accuracy, timeLeft, timeTotal, bestCombo) {
    let pts = 0;
    if (accuracy >= 85) pts += 2;
    else if (accuracy >= 65) pts += 1;

    const timeRatio = timeTotal > 0 ? timeLeft / timeTotal : 0;
    if (timeRatio >= 0.35) pts += 1.5;
    else if (timeRatio >= 0.18) pts += 0.5;

    if (bestCombo >= 5) pts += 1.5;
    else if (bestCombo >= 3) pts += 0.5;

    if (pts >= 3.5) return 3;
    if (pts >= 1.5) return 2;
    return 1;
  }

  /** Creates a fresh default career and settings save structure. */
  function createDefaultSave() {
    const levels = {};
    for (let i = 1; i <= 5; i++) {
      levels[i] = {
        completed: false,
        stars: 0,
        bestScore: 0,
        bestAccuracy: 0,
        bestCombo: 0
      };
    }
    return {
      unlockedLevel: 1,
      levels,
      career: {
        highestScore: 0,
        bestAccuracy: 0,
        bestCombo: 0,
        totalTargetsHit: 0
      },
      settings: {
        sound: true,
        music: true,
        particles: true,
        screenShake: true,
        volume: 0.85
      }
    };
  }

  /** Sanitizes and merges parsed save JSON into a valid save object. */
  function mergeSaveData(parsed) {
    const merged = createDefaultSave();
    if (!parsed || typeof parsed !== 'object') return merged;

    merged.unlockedLevel = clamp(Number(parsed.unlockedLevel) || 1, 1, 5);
    if (parsed.levels && typeof parsed.levels === 'object') {
      for (let i = 1; i <= 5; i++) {
        const lvl = parsed.levels[i];
        if (lvl && typeof lvl === 'object') {
          merged.levels[i] = {
            completed: Boolean(lvl.completed),
            stars: clamp(Number(lvl.stars) || 0, 0, 3),
            bestScore: Math.max(0, Number(lvl.bestScore) || 0),
            bestAccuracy: clamp(Number(lvl.bestAccuracy) || 0, 0, 100),
            bestCombo: Math.max(0, Number(lvl.bestCombo) || 0)
          };
        }
      }
    }
    if (parsed.career && typeof parsed.career === 'object') {
      merged.career = {
        highestScore: Math.max(0, Number(parsed.career.highestScore) || 0),
        bestAccuracy: clamp(Number(parsed.career.bestAccuracy) || 0, 0, 100),
        bestCombo: Math.max(0, Number(parsed.career.bestCombo) || 0),
        totalTargetsHit: Math.max(0, Number(parsed.career.totalTargetsHit) || 0)
      };
    }
    if (parsed.settings && typeof parsed.settings === 'object') {
      const rawVol = Number(parsed.settings.volume);
      merged.settings = {
        sound: parsed.settings.sound !== false,
        music: parsed.settings.music !== false,
        particles: parsed.settings.particles !== false,
        screenShake: parsed.settings.screenShake !== false,
        volume: Number.isFinite(rawVol) ? clamp(rawVol, 0, 1) : 0.85
      };
    }
    return merged;
  }

  return {
    clamp,
    normalizeAngle,
    pointToSegmentDist,
    stepVelocity,
    getWindTier,
    isAngleInShieldArc,
    computeAccuracy,
    computeHitPoints,
    calculateStars,
    createDefaultSave,
    mergeSaveData
  };
});
