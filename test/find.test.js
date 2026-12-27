import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fold, words, search, snippet, unmangle } from '../js/find.js';

const T = Object.fromEntries(await Promise.all(['ar', 'fr', 'en'].map(async l => [l, (await import(`../text/${l}.js`)).default])));
const top = (q, l, k = 3) => search(q, T[l], l).slice(0, k).map(r => r.n);

test('folding forgets accents, Arabic vowels and letter variants', () => {
  assert.equal(fold('Séfar Ghardaïa'), 'sefar ghardaia');
  assert.equal(fold('الأميرُ عبدُ القادر'), 'الامير عبد القادر');
  assert.equal(fold('مَدرسة'), 'مدرسه');
  assert.equal(fold('٢٤'), '24');
  assert.deepEqual(words('بالجزائر والمدرسة'), ['جزاير', 'مدرسه']);
  assert.deepEqual(words('l’arc de Trajan'), ['arc', 'de', 'trajan']);
});

test('a few words find the right work, in each language', () => {
  assert.equal(top('crying cow', 'en', 1)[0], 2);
  assert.equal(top('la vache qui pleure', 'fr', 1)[0], 2);
  assert.equal(top('البقرة الباكية', 'ar', 1)[0], 2);
  assert.equal(top('emir Abdelkader', 'en', 1)[0], 21);
  assert.equal(top('الأمير عبد القادر', 'ar', 1)[0], 21);
  assert.equal(top('Tin Hinan', 'fr', 1)[0], 13);
  assert.equal(top('تين هينان', 'ar', 1)[0], 13);
});

test('spelling slips and plurals still find the work', () => {
  assert.ok(top('Tipasa mosaic', 'en').includes(9));
  assert.ok(top('mosaiques des captifs', 'fr').includes(9));
  assert.equal(top('Medracene', 'fr', 1)[0], 4);
});

test('a label number opens that work, and nonsense finds nothing', () => {
  assert.equal(top('9', 'en', 1)[0], 9);
  assert.equal(top('٩', 'ar', 1)[0], 9);
  assert.equal(top('1830', 'en', 1)[0] === 18, false);
  assert.deepEqual(search('zzqx', T.en, 'en'), []);
});

test('the snippet is a sentence that shares the question’s words', () => {
  const s = snippet(2, 'tear', T.en, 'en');
  assert.match(s, /tear/i);
});

test('French read the wrong way is put back, other text is left alone', () => {
  assert.equal(unmangle('scolaritÃ© et Ã©tudes'), 'scolarité et études');
  assert.equal(unmangle('lâ€™Å“uvre'), 'l’œuvre');
  assert.equal(unmangle('l’œuvre déjà vue'), 'l’œuvre déjà vue');
  assert.equal(unmangle('البقرة الباكية'), 'البقرة الباكية');
});
