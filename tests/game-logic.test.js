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
