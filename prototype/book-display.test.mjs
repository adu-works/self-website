import test from 'node:test';
import assert from 'node:assert/strict';
import { shelfIndex, coverPose, shelfBooks, shelfMarkup } from './dist/book-display.mjs';

test('history selection recovers safely from stale or malformed values', () => {
  for (const bad of [undefined, null, NaN, Infinity, '2', 1.5]) assert.equal(shelfIndex(bad), 0);
  assert.equal(shelfIndex(-1), 0);
  assert.equal(shelfIndex(20), 2);
  assert.equal(shelfIndex(2, 1), 0);
});
test('cover poses focus every book, wrap to both sides and reverse without accumulated drift', () => {
  for (let active = 0; active < 3; active++) {
    const center = coverPose(active, active);
    assert.equal(center.x, 0); assert.equal(center.z, -0); assert.equal(center.angle, -0);
    for (let index = 0; index < 3; index++) {
      const pose = coverPose(index, active);
      assert.ok(pose.z <= 0); assert.ok(pose.layer <= center.layer);
      assert.equal(Math.abs(pose.x), index === active ? 0 : 200);
    }
  }
  assert.equal(coverPose(2, 0).x, -200);
  assert.equal(coverPose(1, 0).x, 200);
  const initial = coverPose(0, 0); coverPose(0, 2);
  assert.deepEqual(coverPose(0, 0), initial);
});
test('future placeholders cannot acquire a reading URL', () => {
  assert.equal(shelfBooks.filter(item => item.href).length, 1);
  for (const mode of ['home', 'focus']) {
    const markup = shelfMarkup(mode);
    assert.ok(markup.includes('非真实书籍'));
    assert.ok(!markup.includes('href="null"'));
    assert.ok(!markup.includes('#/book/future'));
  }
});
