// The map is a floor too: small stones in the colours of the land, and one bright stone for each place.
import { works, places, border, nowhere } from './data.js';
import { T, lang, $, $$, pic, rnd } from './core.js';

const K = Math.cos(28 * Math.PI / 180), X0 = -8.9, Y0 = 37.5, CELL = .43;
const x = lon => (lon - X0) * K, y = lat => Y0 - lat;
const TELL = ['#5f7f5a', '#6f8d63', '#84a074', '#789468'], STEPPE = ['#a3a06c', '#b3ab79', '#98925f', '#bdb486'], SAND = ['#d3b078', '#dfc08d', '#cba568', '#d9b984'], ROCK = ['#a4644a', '#b47656', '#8e563f', '#bf8763'];

const inside = (lon, lat) => {
  let odd = false;
  for (let i = 0, j = border.length - 2; i < border.length; j = i, i += 2) {
    const [ax, ay, bx, by] = [border[i], border[i + 1], border[j], border[j + 1]];
    if (ay > lat !== by > lat && lon < (bx - ax) * (lat - ay) / (by - ay) + ax) odd = !odd;
  }
  return odd;
};

const land = (() => {
  const r = rnd(62); let out = '';
  for (let la = 37.6, row = 0; la > 18.6; la -= CELL, row++) for (let lo = -9 + (row % 2) * CELL / 2; lo < 12.4; lo += CELL / K) {
    if (!inside(lo, la) && !inside(lo, la - .2)) continue;      // half a stone more on the coast
    const drift = la + r() * 1.1 - .55, south = lo > 2 && drift < 26.3 && Math.hypot(lo - 7, (la - 23.8) * 1.3) < 5 + r();
    const tint = drift > 35.7 ? TELL : drift > 33.9 ? STEPPE : south ? ROCK : SAND, h = CELL / 2 * .88, j = () => (r() - .5) * .1;
    out += `<path fill="${tint[Math.floor(r() * 4)]}" d="M${[[-h, -h], [h, -h], [h, h], [-h, h]].map(([a, b]) => `${(x(lo) + a + j()).toFixed(2)} ${(y(la) + b + j()).toFixed(2)}`).join('L')}Z"/>`;
  }
  return out;
})();

const km = ([a, b], [c, d]) => {
  const R = Math.PI / 180, s = Math.sin((c - a) * R / 2) ** 2 + Math.cos(a * R) * Math.cos(c * R) * Math.sin((d - b) * R / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(s));
};
export const directions = ([a, b]) => `https://www.google.com/maps/dir/?api=1&destination=${a},${b}`;

let here = null, open = 0;
export const map = () => `<section id="map" class="map">
  <div class="land"><svg viewBox="-.3 -1 19 20.1" aria-hidden="true">${land}${places.map((p, i) => `<g class="place" data-p="${i}" transform="translate(${x(p.at[1]).toFixed(2)} ${y(p.at[0]).toFixed(2)})"><rect x="-.27" y="-.27" width=".54" height=".54" transform="rotate(${(i * 37) % 24 - 12})"/></g>`).join('')}</svg><span class="sign" aria-hidden="true"></span></div>
  <div class="where"><div class="head"><h2>${T.ui.map.h}</h2><p>${T.ui.map.p}</p></div>
    <p><button class="btn quiet" id="near">${T.ui.map.near}</button></p><p class="small" id="nearsay" role="status">${T.ui.map.priv}</p>
    <ul class="places"></ul></div></section>`;

export function startMap() {
  const box = $('.land'), sign = $('.sign'), list = $('.places'), marks = $$('.place', box);
  function put() {
    const order = places.map((p, i) => ({ p, i, d: here && km(here, p.at) }));
    if (here) order.sort((a, b) => a.d - b.d);
    list.innerHTML = order.map(({ p, i, d }) => `<li><button aria-expanded="${i === open}" data-p="${i}"><b>${p[lang]}</b>${here ? `<span>${T.ui.map.km(Math.round(d))}</span>` : `<span>${T.ui.works.n(p.works.length)}</span>`}</button>
      <div ${i === open ? '' : 'hidden'}><div class="strip">${p.works.map(n => `<a class="stone" href="#${n}">${pic(works[n - 1], '8rem', T.works[n - 1].t)}</a>`).join('')}</div>
      <p class="small">${p.works.includes(21) ? T.ui.map.abroad : `<a href="${directions(p.at)}" target="_blank" rel="noopener">${T.ui.map.go}</a>`}</p></div></li>`).join('');
    marks.forEach((m, i) => m.classList.toggle('on', i === open));
    point(open);
  }
  function point(i) {
    const p = places[i];
    sign.textContent = p[lang];
    const W = box.clientWidth, half = sign.offsetWidth / 2;
    sign.style.left = Math.min(W - half, Math.max(half, (x(p.at[1]) + .3) / 19 * W)) + 'px'; sign.style.top = `${(y(p.at[0]) + 1) / 20.1 * 100}%`;
  }
  const choose = i => { open = i; put(); };
  const near = e => {
    const r = box.querySelector('svg').getBoundingClientRect(), s = 19 / r.width, px = (e.clientX - r.left) * s - .3, py = (e.clientY - r.top) * s - 1;
    const g = places.map((p, i) => [Math.hypot(x(p.at[1]) - px, y(p.at[0]) - py), i]).sort((a, b) => a[0] - b[0])[0];
    return g[0] < 2.2 ? g[1] : -1;
  };
  box.onclick = e => { const i = near(e); if (i >= 0) choose(i); };
  box.onpointermove = e => { if (e.pointerType === 'mouse') { const i = near(e); point(i < 0 ? open : i); box.classList.toggle('hot', i >= 0); } };
  box.onpointerleave = () => point(open);
  list.onclick = e => { const b = e.target.closest('button'); if (b) { choose(+b.dataset.p); $(`[data-p="${open}"]`, list).focus({ preventScroll: true }); } };
  $('#near').onclick = () => {
    const say = $('#nearsay'); say.textContent = T.ui.map.wait;
    const no = () => { say.textContent = T.ui.map.no; };
    if (!navigator.geolocation) return no();
    navigator.geolocation.getCurrentPosition(p => {
      here = [p.coords.latitude, p.coords.longitude];
      open = places.map((q, i) => [km(here, q.at), i]).sort((a, b) => a[0] - b[0])[0][1];
      say.textContent = T.ui.map.priv; put();
    }, no, { timeout: 12000, maximumAge: 600000 });
  };
  put();
  new ResizeObserver(() => point(open)).observe(box);
}
export const canGo = n => !nowhere.includes(n);
