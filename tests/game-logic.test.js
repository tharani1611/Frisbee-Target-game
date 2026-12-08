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
