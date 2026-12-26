import { test } from 'node:test';
import assert from 'node:assert/strict';
import { works, visits, places, colours } from '../js/data.js';

const texts = await Promise.all(['ar', 'fr', 'en'].map(async l => [l, (await import(`../text/${l}.js`)).default]));
const shape = o => typeof o !== 'object' || !o ? typeof o : Array.isArray(o) ? o.map(shape) : Object.fromEntries(Object.keys(o).sort().map(k => [k, shape(o[k])]));

test('the three languages say the same things in the same places', () => {
  for (const [l, t] of texts) {
    assert.equal(t.works.length, works.length, l);
    assert.deepEqual(shape(t.ui), shape(texts[2][1].ui), l);
    t.works.forEach((w, i) => {
      for (const k of ['t', 'w', 'd', 'k', 'x', 'm']) assert.ok(w[k], `${l} ${i + 1} ${k}`);
      assert.equal(w.l.length, works[i].look.length, `${l} ${i + 1}: details`);
      assert.equal(w.q.length, works[i].a.length, `${l} ${i + 1}: questions`);
    });
  }
});

test('every work has a credit, a source, and one place on the map', () => {
  works.forEach((w, i) => assert.ok(w.by && w.lic && w.src.length, `work ${i + 1}`));
  assert.deepEqual(places.flatMap(p => p.works).sort((a, b) => a - b), works.map((_, i) => i + 1));
  for (const n of [...visits.flatMap(v => v.stops), ...colours.flatMap(c => c.works)]) assert.ok(works[n - 1], `number ${n}`);
});
