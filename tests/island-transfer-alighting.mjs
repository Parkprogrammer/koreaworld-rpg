import assert from 'node:assert/strict';
import { alightingGuide, alightingGuides } from '../public/journey/islands/transfer-guide.js';

assert.equal(alightingGuide({ from: 'jeju', to: 'seong' }), null);
assert.deepEqual(alightingGuide({ from: 'jeju', to: 'seong', land: true }), { kind: 'bus', stop: 'seong' });
assert.deepEqual(alightingGuides([
  { from: 'jeju', to: 'seong' },
  { from: 'seong', to: 'udo', land: true },
  { from: 'udo', to: 'udo2', land: true },
]), [
  { kind: 'bus', stop: 'udo' },
  { kind: 'bus', stop: 'udo2' },
]);
assert.deepEqual(alightingGuides(null), []);
console.log('Island transfer alighting guides passed');
