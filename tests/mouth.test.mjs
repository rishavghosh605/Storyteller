import test from 'node:test';
import assert from 'node:assert/strict';
import { mouthShape, isRound, syllables, envelope } from '../docs/new/js/mouth.js';

test('she is shut in silence, open in sound, round on o and u', () => {
  assert.equal(mouthShape(0.02, 'open1', false), '');
  assert.equal(mouthShape(0.3, '', false), 'open1');
  assert.equal(mouthShape(0.9, 'open1', false), 'open2');
  assert.equal(mouthShape(0.5, '', true), 'o');
  assert.ok(isRound('Schuhe') && !isRound('Kamm'));
  assert.equal(syllables('wunderschön'), 3);
});
test('a quiet clip still fills the whole range', () => {
  const quiet = Float32Array.from({ length: 4000 }, (_, i) => (i < 2000 ? 0 : 0.05));
  const e = envelope(quiet, 10000);
  assert.equal(e[0], 0); assert.equal(e.at(-1), 1);
});
