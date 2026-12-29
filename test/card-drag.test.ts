const test = require('node:test');
const assert = require('node:assert/strict');
const { nearestTarget } = require('../web/drag.ts');
const target = (left: number, top: number, right: number, bottom: number) => ({
  rect: { left, top, right, bottom },
});
test('snaps within the margin and rejects distant drops', () => {
  const a = target(10, 10, 60, 80);
  assert.equal(nearestTarget(65, 45, [a]), a);
  assert.equal(nearestTarget(100, 45, [a]), null);
});
test('chooses the closest center when snap areas overlap', () => {
  const a = target(0, 0, 50, 70),
    b = target(40, 0, 90, 70);
  assert.equal(nearestTarget(45, 35, [a, b]), a);
  assert.equal(nearestTarget(60, 35, [a, b]), b);
});
test('handles no legal targets', () => assert.equal(nearestTarget(0, 0, []), null));
