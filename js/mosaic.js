// "My mosaic": a round floor of small triangles, like the shields around Medusa heads in Roman houses.
// Each of the 24 works owns one curved arm and lays it in its own colours.
import { works } from './data.js';
import { rnd } from './core.js';

const ARMS = 24, PER = 2, RINGS = 13, N = ARMS * PER, STEP = 2 * Math.PI / N, GROW = 1.113, R0 = 43;
const WAVE = [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 2, 1, 0];
const INK = '#1d2a33', PALE = '#efece2', YELLOW = '#e0a52e';

const at = (r, a) => [r * Math.sin(a), -r * Math.cos(a)];
/** Pulls the corners towards the middle, so that mortar shows between the stones. */
const shrink = (pts, by, r) => {
  const c = [0, 1].map(i => pts.reduce((s, p) => s + p[i], 0) / pts.length);
  return pts.map(p => { const d = Math.hypot(p[0] - c[0], p[1] - c[1]), k = 1 - by * (.8 + r() * .5) / d; return [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]; });
};

/** All the stones: { arm: 0 to 23, or -1 for the parts laid from the start; ring; fill; pts }. */
export const stones = (() => {
  const out = [], r = rnd(24);
  for (let ring = 0; ring < RINGS; ring++) {
    const r1 = R0 * GROW ** ring, r2 = r1 * GROW;
    for (let k = 0; k < N; k++) {
      const a = k * STEP + ring * STEP / 2, arm = Math.floor(k / PER), pal = works[arm].pal;
      out.push({ arm, ring, fill: pal[WAVE[ring]], pts: shrink([at(r1, a), at(r2, a + STEP / 2), at(r2, a - STEP / 2)], .75, r) });
      out.push({ arm, ring, fill: ring % 6 === 3 ? pal[0] : pal[4], pts: shrink([at(r2, a + STEP / 2), at(r1, a), at(r1, a + STEP)], .75, r) });
    }
  }
  const edge = R0 * GROW ** RINGS + 2.5;
  for (let k = 0; k < 96; k++) for (const [i, d] of [[0, 0], [1, 7]]) {
    const a = k * STEP / 2, h = STEP / 4;
    out.push({ arm: -1, ring: RINGS + i, fill: (k + i) % 2 ? PALE : INK, pts: shrink([at(edge + d, a - h), at(edge + d, a + h), at(edge + d + 7, a + h), at(edge + d + 7, a - h)], .6, r) });
  }
  // the medallion: a star with eight points
  for (let k = 0; k < 16; k++) {
    const a = k * Math.PI / 8, b = a + Math.PI / 8, tip = k % 2 ? 17 : 33, tip2 = k % 2 ? 33 : 17;
    out.push({ arm: -1, ring: 0, fill: k % 2 ? YELLOW : '#c98a1c', pts: shrink([[0, 0], at(tip, a), at(tip2, b)], .7, r) });
    out.push({ arm: -1, ring: 0, fill: INK, pts: shrink([at(tip, a), at(tip2, b), at(40, b), at(40, a)], .7, r) });
  }
  return out;
})();
export const SIZE = R0 * GROW ** RINGS + 19;

const d = pts => 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z';

/** The floor as SVG. `seen` are work numbers; `fresh` is the one being laid now, stone after stone. */
export function rosette(seen, fresh, label) {
  const g = Array.from({ length: ARMS }, (_, arm) => {
    const mine = stones.filter(s => s.arm === arm);
    if (!seen.includes(arm + 1)) return `<path class="bare" d="${mine.map(s => d(s.pts)).join('')}"/>`;
    if (fresh === arm + 1) return mine.map(s => `<path class="lay" style="--i:${s.ring}" fill="${s.fill}" d="${d(s.pts)}"/>`).join('');
    const by = Map.groupBy ? Map.groupBy(mine, s => s.fill) : mine.reduce((m, s) => m.set(s.fill, [...(m.get(s.fill) || []), s]), new Map());
    return [...by].map(([fill, list]) => `<path fill="${fill}" d="${list.map(s => d(s.pts)).join('')}"/>`).join('');
  }).join('');
  const rest = stones.filter(s => s.arm < 0).map(s => `<path fill="${s.fill}" d="${d(s.pts)}"/>`).join('');
  return `<svg class="rosette" viewBox="${-SIZE} ${-SIZE} ${2 * SIZE} ${2 * SIZE}" role="img" aria-label="${label}">${rest}${g}</svg>`;
}

/** The same floor as a picture to keep or post. */
export function draw(seen, title, line, px = 1600) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), k = px * .4 / SIZE;
  c.width = px; c.height = px * 1.18;
  g.fillStyle = '#e6e9e5'; g.fillRect(0, 0, c.width, c.height);
  g.setTransform(k, 0, 0, k, px / 2, px * .47);
  for (const s of stones) {
    g.fillStyle = s.arm < 0 || seen.includes(s.arm + 1) ? s.fill : '#dadfdb';
    g.beginPath(); s.pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.fill();
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = INK; g.textAlign = 'center';
  g.font = `700 ${px * .062}px "El Messiri"`; g.fillText(title, px / 2, px * 1.02);
  g.font = `400 ${px * .024}px "Readex Pro"`; g.fillText(line, px / 2, px * 1.09);
  return new Promise(done => c.toBlob(done, 'image/png'));
}
