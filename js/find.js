// Finding works from a few words, in the visitor's language. Pure functions: the texts are passed in, so the tests run in Node.
import { places } from './data.js';

/** Lowercase, without accents or Arabic short vowels, one form per Arabic letter: "Séfar" finds "sefar", "الأمير" finds "الامير". */
export const fold = s => String(s).normalize('NFD').toLowerCase()
  .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '')
  .replace(/ٱ/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
  .replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x6f0);

/** The words of a text, without the Arabic article and its little prefixes: "بالجزائر" gives "جزاير". */
export const words = s => fold(s).split(/[^\p{L}\p{N}]+/u)
  .map(w => w.replace(/^(?:[وفبك]?ال|لل)(?=\p{L}{2})/u, ''))
  .filter(w => w.length > 1 || /\d/.test(w));

/** True when one letter is added, removed or changed: "Tipasa" and "Tipaza". */
const oneOff = (a, b) => {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length >= b.length) i++;
    if (b.length >= a.length) j++;
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
};

// The title counts most, then the place and the kind of work, then the long text.
const FIELDS = { t: 3, w: 2, k: 2, d: 1, x: 1, l: 1, m: .5 };
const built = new WeakMap();
function index(T, lang) {
  if (built.has(T)) return built.get(T);
  const docs = T.works.map((t, i) => {
    const tf = new Map(), add = (text, weight) => { for (const w of words(text)) tf.set(w, (tf.get(w) || 0) + weight); };
    for (const [f, weight] of Object.entries(FIELDS)) add([t[f]].flat().join(' '), weight);
    for (const p of places) if (p.works.includes(i + 1)) add(p[lang], 2);
    return { tf, len: [...tf.values()].reduce((a, b) => a + b, 0) };
  });
  const df = new Map();
  for (const d of docs) for (const w of d.tf.keys()) df.set(w, (df.get(w) || 0) + 1);
  const ix = { docs, df, avg: docs.reduce((a, d) => a + d.len, 0) / docs.length };
  built.set(T, ix);
  return ix;
}

/** The works that answer a few words, best first: [{ n, s }]. A label number on its own ("9", "٩") opens that work. */
export function search(query, T, lang) {
  const { docs, df, avg } = index(T, lang), N = docs.length, score = docs.map(() => 0), asked = new Set(words(query));
  for (const q of asked) {
    for (const [v, f0] of df) {
      const like = v === q ? 1
        : (q.length > 2 && v.startsWith(q)) || (v.length > 3 && q.startsWith(v)) ? .8      // "mos" while typing "mosaic", "mosaics" for "mosaic"
        : q.length > 4 && v.length > 4 && oneOff(q, v) ? .6 : 0;
      if (!like) continue;
      const idf = Math.log(1 + (N - f0 + .5) / (f0 + .5));
      docs.forEach((d, i) => { const f = d.tf.get(v); if (f) score[i] += like * idf * f * 2.2 / (f + 1.2 * (.5 + .5 * d.len / avg)); });
    }
  }
  for (const q of asked) if (/^\d{1,2}$/.test(q) && docs[q - 1]) score[q - 1] += 50;
  return score.map((s, i) => ({ n: i + 1, s })).filter(r => r.s > .1).sort((a, b) => b.s - a.s);
}

/** The sentence of a work's texts that shares the most words with the question. */
export function snippet(n, query, T, lang) {
  const t = T.works[n - 1], asked = new Set(words(query));
  const all = [t.x, ...t.l, t.m].flatMap(s => [...new Intl.Segmenter(lang, { granularity: 'sentence' }).segment(s)].map(x => x.segment.trim()));
  let best = all[0], most = 0;
  for (const s of all) { const k = words(s).filter(w => asked.has(w)).length; if (k > most) { most = k; best = s; } }
  return best;
}

// Windows-1252 letters for the bytes 0x80 to 0x9f, as they look when UTF-8 is read the wrong way.
const CP = '€\x81‚ƒ„…†‡ˆ‰Š‹Œ\x8dŽ\x8f\x90‘’“”•–—˜™š›œ\x9džŸ';
/** Gemini now and then sends French read the wrong way ("scolaritÃ©"): this puts the letters back. Other text comes back as it was. */
export function unmangle(s) {
  if (!/[ÂÃÅâØÙ][\u0080-\u00bf€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/.test(s)) return s;
  const bytes = [];
  for (const c of s) {
    const k = c.charCodeAt(0), j = CP.indexOf(c);
    if (k < 0x80 || (k > 0x9f && k < 0x100)) bytes.push(k); else if (j >= 0) bytes.push(0x80 + j); else return s;
  }
  try { return new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes)); } catch { return s; }
}
