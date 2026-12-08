'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const GameLogic = require('../game-logic.js');

test('clamp restricts values to inclusive bounds', () => {
  assert.equal(GameLogic.clamp(5, 0, 10), 5);
  assert.equal(GameLogic.clamp(-3, 0, 10), 0);
  assert.equal(GameLogic.clamp(42, 0, 10), 10);
});

test('normalizeAngle wraps angles into [-PI, PI]', () => {
  assert.ok(Math.abs(GameLogic.normalizeAngle(0)) < 1e-9);
  assert.ok(Math.abs(GameLogic.normalizeAngle(Math.PI * 2)) < 1e-9);
  assert.ok(Math.abs(GameLogic.normalizeAngle(Math.PI * 3) - Math.PI) < 1e-9);
  assert.ok(Math.abs(GameLogic.normalizeAngle(-Math.PI * 2.5) + Math.PI * 0.5) < 1e-9);
});

test('pointToSegmentDist computes perpendicular and endpoint distances', () => {
  const mid = GameLogic.pointToSegmentDist(5, 3, 0, 0, 10, 0);
  assert.equal(mid.dist, 3);
  assert.equal(mid.cx, 5);
  assert.equal(mid.cy, 0);
  assert.equal(mid.nx, 0);
  assert.equal(mid.ny, 1);

  const end = GameLogic.pointToSegmentDist(14, 3, 0, 0, 10, 0);
  assert.equal(end.dist, 5);
  assert.equal(end.cx, 10);
  assert.equal(end.cy, 0);
});

test('computeAccuracy handles zero throws and rounds percentages', () => {
  assert.equal(GameLogic.computeAccuracy(0, 0, 100), 100);
  assert.equal(GameLogic.computeAccuracy(0, 0, 0), 0);
  assert.equal(GameLogic.computeAccuracy(3, 4), 75);
  assert.equal(GameLogic.computeAccuracy(2, 3), 67);
});

test('computeHitPoints caps combo multiplier at x5 and adds perfect bonus', () => {
  assert.equal(GameLogic.computeHitPoints(100, 1, false), 100);
  assert.equal(GameLogic.computeHitPoints(100, 3, false), 300);
  assert.equal(GameLogic.computeHitPoints(100, 8, false), 500);
  assert.equal(GameLogic.computeHitPoints(250, 2, true), 600);
});

test('calculateStars returns 1, 2, or 3 stars based on performance thresholds', () => {
  assert.equal(GameLogic.calculateStars(90, 30, 60, 5), 3);
  assert.equal(GameLogic.calculateStars(70, 12, 60, 3), 2);
  assert.equal(GameLogic.calculateStars(50, 2, 60, 1), 1);
});

test('stepVelocity applies wind, gravity, and exponential air drag', () => {
  const next = GameLogic.stepVelocity(0, -800, 200, 255, 0.14, 0.1);
  assert.ok(next.vx > 19 && next.vx < 20);
  assert.ok(next.vy > -800 && next.vy < -750);
});

test('getWindTier classifies deadzone and directional strength tiers', () => {
  assert.deepEqual(GameLogic.getWindTier(10), { sign: 0, tier: 0 });
  assert.deepEqual(GameLogic.getWindTier(50), { sign: 1, tier: 1 });
  assert.deepEqual(GameLogic.getWindTier(-150), { sign: -1, tier: 2 });
  assert.deepEqual(GameLogic.getWindTier(240), { sign: 1, tier: 3 });
});

test('isAngleInShieldArc detects both opposing rotating shield arcs', () => {
  assert.equal(GameLogic.isAngleInShieldArc(0.2, 0, 0.66), true);
  assert.equal(GameLogic.isAngleInShieldArc(Math.PI - 0.1, 0, 0.66), true);
  assert.equal(GameLogic.isAngleInShieldArc(Math.PI * 0.5, 0, 0.66), false);
});

test('mergeSaveData sanitizes malformed values and preserves defaults', () => {
  const sanitized = GameLogic.mergeSaveData({
    unlockedLevel: 99,
    levels: { 1: { completed: true, stars: 10, bestScore: -5, bestAccuracy: 150 } },
    settings: { sound: false, volume: 2.5 }
  });
  assert.equal(sanitized.unlockedLevel, 5);
  assert.equal(sanitized.levels[1].completed, true);
  assert.equal(sanitized.levels[1].stars, 3);
  assert.equal(sanitized.levels[1].bestScore, 0);
  assert.equal(sanitized.levels[1].bestAccuracy, 100);
  assert.equal(sanitized.settings.sound, false);
  assert.equal(sanitized.settings.music, true);
  assert.equal(sanitized.settings.screenShake, true);
  assert.equal(sanitized.settings.volume, 1);
});

test('edge cases: zero-length segment, negative wind tier, and NaN volume fallback', () => {
  const deg = GameLogic.pointToSegmentDist(3, 4, 0, 0, 0, 0);
  assert.equal(deg.dist, 5);
  assert.ok(Math.abs(deg.nx - 0.6) < 1e-9);
  assert.ok(Math.abs(deg.ny - 0.8) < 1e-9);

  assert.deepEqual(GameLogic.getWindTier(-250), { sign: -1, tier: 3 });

  const fallbackSave = GameLogic.mergeSaveData({ settings: { volume: 'invalid', screenShake: false } });
  assert.equal(fallbackSave.settings.volume, 0.85);
  assert.equal(fallbackSave.settings.screenShake, false);
});
