import { photo, srcset, hue } from './data.js';

const KEY = 'turath';
let saved = null;
try { saved = JSON.parse(localStorage.getItem(KEY)); } catch { /* no storage, or damaged: start fresh */ }

/** What Turath remembers. It never leaves this browser. */
export const state = { lang: '', room: '', seen: [], place: {}, quiz: {}, streak: 0, last: 0, kept: [], ...saved };
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private window: nothing is kept */ } };

export const SITE = 'https://brinis-aya.github.io/turath/';
export const LANGS = { ar: 'العربية', fr: 'Français', en: 'English' };
export let lang, T;      // the current language and its texts, seen live by every module
export async function setLang(l) {
  T = (await import(`../text/${l}.js`)).default;
  lang = state.lang = l; save();
  Object.assign(document.documentElement, { lang: l, dir: l === 'ar' ? 'rtl' : 'ltr' });
}

export const $ = (q, from = document) => from.querySelector(q);
export const $$ = (q, from = document) => [...from.querySelectorAll(q)];
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
export const colon = () => lang === 'fr' ? '\u00a0: ' : ': ';      // French puts a space first
export const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** Random numbers that are the same for the same seed: every visitor sees the same cut stones and the same daily quiz. */
export const rnd = a => () => {
  a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};

/** Outline of a stone cut by hand: four corners, never quite square. */
export const cut = (seed, much = 4) => {
  const r = rnd(seed * 7919), v = () => (r() * much).toFixed(1), w = () => (100 - r() * much).toFixed(1);
  return `clip-path:polygon(${v()}% ${v()}%,${w()}% ${v()}%,${w()}% ${w()}%,${v()}% ${w()}%)`;
};

export const pic = (w, sizes, alt = '', style = '') =>
  `<img src="${photo(w, 500)}" srcset="${srcset(w)}" sizes="${sizes}" width="${w.w}" height="${w.h}" alt="${esc(alt)}" loading="lazy" decoding="async" crossorigin="anonymous" style="background: ${hue(w)}; ${style}">`;

/** Shares with the phone's own menu, or copies the link. Resolves to true when it was copied. */
export async function share(text, url) {
  if (navigator.share) { try { await navigator.share({ text, url }); } catch { /* the visitor closed the menu */ } return false; }
  try { await navigator.clipboard.writeText(`${text} ${url}`); return true; }
  catch { prompt(text, url); return false; }      // copying refused: the visitor can still copy it by hand
}

/** Changes the page inside a short cross-fade, when the browser can and the visitor accepts motion. */
export function change(fn) {
  if (!document.startViewTransition || calm.matches || document.hidden) { fn(); return Promise.resolve(); }
  const t = document.startViewTransition(fn), quiet = () => { /* cut short by the next change: the page itself is right */ };
  t.ready.catch(quiet);
  return t.finished.catch(quiet);
}
