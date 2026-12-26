// Ten thousand years on one wall: a stone is 25 years, a row is a thousand.
import { works, photo } from './data.js';
import { T, $, $$, pic, rnd } from './core.js';

const FROM = -8000, YEARS = 25, ROW = 40;
const NOW = Math.floor((new Date().getFullYear() - FROM) / YEARS), ALL = Math.ceil((NOW + 1) / ROW) * ROW;
export const span = ([a, b]) => { const i = Math.floor((a - FROM) / YEARS); return [i, Math.min(NOW, Math.max(i, Math.ceil((b - FROM) / YEARS) - 1))]; };
const spans = works.map(w => span(w.y));
const on = Array.from({ length: ALL }, (_, i) => spans.flatMap(([a, b], n) => i >= a && i <= b ? [n + 1] : []));   // works made during each stone
let now = 8;

export const time = () => {
  const r = rnd(5);
  let rows = '';
  for (let i = 0; i < ALL; i++) {
    if (i % ROW === 0) rows += `<b>${T.ui.time.year(FROM + i * YEARS)}</b>`;
    const list = on[i], part = 100 / list.length;
    const paint = list.map((n, k) => `${works[n - 1].pal[1 + Math.floor(r() * 4)]} ${k * part}% ${(k + 1) * part}%`);
    rows += `<i data-i="${i}" class="${i > NOW ? 'later' : list.length ? 'lit' : ''}" style="--t:${(r() * 7 - 3.5).toFixed(1)}deg${list.length ? `;background:linear-gradient(90deg,${paint})` : ''}"></i>`;
  }
  return `<section id="time" class="time">
    <div class="head"><h2>${T.ui.time.h}</h2><p>${T.ui.time.p} ${T.ui.time.now}</p></div>
    <div class="years" aria-hidden="true">${rows}<span class="tip" hidden></span></div>
    <div class="then">
      <div class="turn"><button data-by="-1">${T.ui.time.prev}</button><button data-by="1">${T.ui.time.next}</button></div>
      <div class="made" aria-live="polite"></div>
    </div></section>`;
};

export function startTime() {
  const box = $('.years'), tip = $('.tip', box), cells = $$('i', box);
  function show(n) {
    now = n;
    const w = works[n - 1], t = T.works[n - 1], [a, b] = spans[n - 1];
    cells.forEach((c, i) => c.classList.toggle('on', i >= a && i <= b));
    $('.made').innerHTML = `<a class="stone" href="#${n}" tabindex="-1" aria-hidden="true">${pic(w, '9rem')}</a>
      <div><h3><a href="#${n}">${t.t}</a></h3><p>${t.d}</p></div>
      <div class="mean"><h4>${T.ui.time.mean}</h4><p>${t.m}</p></div>`;
  }
  /** The lit stone closest to the pointer, so that small stones are easy to reach; and its shortest-lived work first. */
  function near(e) {
    let best, gap = 40 ** 2;
    for (const c of cells) {
      if (!on[c.dataset.i].length) continue;
      const r = c.getBoundingClientRect(), dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right), dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom), d = dx * dx + dy * dy;
      if (d < gap) { gap = d; best = c; }
    }
    if (!best) return null;
    const list = [...on[best.dataset.i]].sort((p, q) => spans[p - 1][1] - spans[p - 1][0] - spans[q - 1][1] + spans[q - 1][0]);
    return { cell: best, list };
  }
  box.onpointermove = e => {
    const hit = e.pointerType === 'mouse' && near(e);
    tip.hidden = !hit; if (!hit) return;
    tip.textContent = hit.list.map(n => T.works[n - 1].t).join(', ');
    const r = box.getBoundingClientRect(), c = hit.cell.getBoundingClientRect(), half = tip.offsetWidth / 2;
    tip.style.left = Math.min(r.width - half, Math.max(half, c.left - r.left + c.width / 2)) + 'px'; tip.style.top = c.top - r.top + 'px';
  };
  box.onpointerleave = () => { tip.hidden = true; };
  box.onclick = e => { const hit = near(e); if (hit) show(hit.list[(hit.list.indexOf(now) + 1) % hit.list.length]); };
  $('.turn').onclick = e => { const by = +e.target.dataset.by; if (by) show((now - 1 + by + works.length) % works.length + 1); };
  show(now);
}
