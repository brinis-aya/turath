import { works, visits, colours, photo, trail } from './data.js';
import { search } from './find.js';
import { T, lang, SITE, $, $$, esc, state, save, share, pic, cut, change, calm, colon } from './core.js';
import { startWall, SHOW } from './wall.js';
import { rosette, draw } from './mosaic.js';
import { time, startTime } from './time.js';
import { map, startMap } from './map.js';
import { quiz, startQuiz } from './quiz.js';

const hero = () => `<section class="hero">
  <div class="say"><h1>${T.ui.h1}</h1><p>${T.ui.lead}</p>
    <p><a class="btn" href="#visits">${T.ui.start}</a></p>
    <form class="num" novalidate><label for="no">${T.ui.numhint}</label><input id="no" inputmode="numeric" maxlength="2" autocomplete="off" aria-describedby="nonum"><button class="btn quiet">${T.ui.open}</button><span id="nonum" role="status"></span></form></div>
  <p class="shown"><span>${T.ui.shown}${colon()}<a></a></span> <button>${T.ui.another}</button></p></section>`;

/** The visit made of the works the visitor added, last of the list. */
const mine = () => {
  const k = state.kept, M = T.ui.mine, go = `#visit/${trail(k)}/`;
  if (!k.length) return `<li class="hint"><p class="small">${M.empty}</p></li>`;
  return `<li><div><h3><a href="${go}1">${M.h}</a></h3><p>${M.p}</p><p class="small">${M.n(k.length)}</p>
    <p class="tools"><a class="btn" href="${go}1">${M.start}</a> <button class="btn quiet" id="sharemine">${M.share}</button> <span role="status"></span></p></div>
    <div class="strip">${k.map((n, i) => `<a class="stone" href="${go}${i + 1}" style="--r:${Math.min(1.5, Math.max(.72, works[n - 1].w / works[n - 1].h))}">${pic(works[n - 1], '(min-width: 62rem) 16rem, 40vw', T.works[n - 1].t, cut(n * 31 + i, 3.4))}</a>`).join('')}</div></li>`;
};

const visitList = () => `<section id="visits"><div class="head"><h2>${T.ui.visits.h}</h2><p>${T.ui.visits.p}</p></div>
  <ul class="visits">${visits.map(v => {
    const [h, p] = T.ui.visits[v.id], at = state.place[v.id];
    return `<li><div><h3><a href="#visit/${v.id}/1">${h}</a></h3><p>${p}</p><p class="small">${T.ui.visits.size(v.stops.length)}</p>${at > 1 ? `<p><a class="btn quiet" href="#visit/${v.id}/${at}">${T.ui.visits.resume(at)}</a></p>` : ''}</div>
      <div class="strip">${v.stops.map((n, i) => `<a class="stone" href="#visit/${v.id}/${i + 1}" style="--r:${Math.min(1.5, Math.max(.72, works[n - 1].w / works[n - 1].h))}">${pic(works[n - 1], '(min-width: 62rem) 16rem, 40vw', T.works[n - 1].t, cut(n * 31 + i, 3.4))}</a>`).join('')}</div></li>`;
  }).join('')}${mine()}</ul></section>`;

const collection = () => `<section id="works"><div class="head"><h2>${T.ui.works.h}</h2></div>
  <p class="seek"><label for="seek">${T.ui.works.search}</label><input id="seek" type="search" autocomplete="off" enterkeyhint="search"><span role="status" id="seeksay"></span></p>
  <div class="filters" role="group" aria-label="${T.ui.works.h}"><button data-f="" aria-pressed="true">${T.ui.works.all}</button>${T.ui.works.eras.map((e, i) => `<button data-f="${i}" aria-pressed="false">${e}</button>`).join('')}
    <span class="hues"><span>${T.ui.works.colour}</span>${colours.map((c, i) => `<button data-f="${c.id}" aria-pressed="false" aria-label="${T.ui.works[c.id]}" title="${T.ui.works[c.id]}"><i style="background:${c.hex};${cut(i + 3, 14)}"></i></button>`).join('')}</span><output></output></div>
  <ul class="all">${works.map((w, i) => `<li style="--r:${(w.w / w.h).toFixed(3)};--name:w${i + 1}"><a href="#${i + 1}">${pic(w, '(min-width: 62rem) 30vw, 46vw')}<span class="cap"><b>${i + 1}</b><span>${T.works[i].t}<small>${T.works[i].d}</small></span></span></a></li>`).join('')}</ul></section>`;

const mosaic = () => `<section id="mosaic" class="own"><div class="floor">${rosette(state.seen, 0, esc(T.ui.mosaic.alt(state.seen.length)))}</div>
  <div class="head"><h2>${T.ui.mosaic.h}</h2><p>${T.ui.mosaic.p}</p><p class="count">${state.seen.length ? T.ui.mosaic.n(state.seen.length) : T.ui.mosaic.none}${state.seen.length === 24 ? ` ${T.ui.mosaic.done}` : ''}</p>
  ${state.seen.length ? `<p><button class="btn" id="png">${T.ui.mosaic.save}</button> <button class="btn quiet" id="again">${T.ui.mosaic.clear}</button></p>` : ''}</div></section>`;

const about = () => `<section id="about" class="about"><h2>${T.ui.about.h}</h2><div>${T.ui.about.p.map(p => `<p>${p}</p>`).join('')}<p><a href="https://github.com/brinis-aya/turath">${T.ui.about.code}</a></p></div>
  <div class="print"><p>${T.ui.about.labels}</p><p><a class="btn quiet" href="#labels">${T.ui.about.print}</a></p></div></section>`;

// The drawing surface survives a change of language: only the words around it are written again.
const canvas = Object.assign(document.createElement('canvas'), { id: 'wall' });
canvas.setAttribute('aria-hidden', 'true');
const narrow = matchMedia('(max-width: 62rem)');
let wall, shown = SHOW[0][0];
const face = () => wall?.face(narrow.matches ? 0 : lang === 'ar' ? -1 : 1);
const caption = n => { shown = n; const a = $('.shown a'); if (a) { a.href = `#${n}`; a.textContent = T.works[n - 1].t; } };
narrow.addEventListener('change', face);

function startHero() {
  const box = $('.hero');
  box.prepend(canvas);
  if (wall === undefined) {
    wall = startWall(canvas, caption, () => 1 - ($('.say').offsetTop - 34) / canvas.clientHeight);
    face(); wall?.next().catch(() => setTimeout(() => wall.next().catch(() => { /* photo out of reach: the title stands on bare mortar */ }), 12000));
  } else face();
  if (!wall) {      // no WebGL 2: the photo itself, without the stones
    canvas.replaceWith(Object.assign(new Image(), { src: photo(works[shown - 1], 1280), alt: '', className: 'flat' }));
    $('.shown button').hidden = true;
  }
  caption(shown);
  $('.shown button').onclick = () => wall.next().catch(() => {});
  box.onpointermove = e => { if (wall && !calm.matches) { const r = canvas.getBoundingClientRect(); wall.shine((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); } };
  $('.num').onsubmit = e => {
    e.preventDefault();
    const n = +$('#no').value.replace(/[٠-٩۰-۹]/g, d => d.charCodeAt(0) & 15);      // Arabic and Persian keyboards too
    if (works[n - 1]) location.hash = n; else { $('#nonum').textContent = T.ui.nonum; $('#no').focus(); }
  };
}

function startFilters() {
  const box = $('.filters'), out = $('output', box), items = $$('.all > li'), seek = $('#seek'), say = $('#seeksay');
  const pass = f => (_, i) => f === '' || (f in works ? works[i].e === +f : colours.find(c => c.id === f).works.includes(i + 1));
  out.textContent = T.ui.works.n(works.length);
  box.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    const ok = pass(b.dataset.f), list = $('.all');
    seek.value = say.textContent = '';
    list.classList.add('moving');
    await change(() => {
      $$('button', box).forEach(x => x.setAttribute('aria-pressed', x === b));
      items.forEach((li, i) => { li.hidden = !ok(li, i); });
      out.textContent = T.ui.works.n(items.filter((_, i) => ok(_, i)).length);
    });
    list.classList.remove('moving');
  };

  // Words find works in every field of their texts, accents and Arabic vowels aside.
  seek.oninput = () => {
    const q = seek.value.trim(), hits = (q.length > 2 || /^[\d٠-٩]+$/.test(q)) && new Set(search(q, T, lang).map(r => r.n));      // a label number, or at least three letters
    $$('button', box).forEach(x => x.setAttribute('aria-pressed', !hits && x.dataset.f === ''));
    items.forEach((li, i) => { li.hidden = hits ? !hits.has(i + 1) : false; });
    out.textContent = T.ui.works.n(hits ? hits.size : works.length);
    say.textContent = hits && !hits.size ? T.ui.works.none : '';
  };
}

function startVisits() {
  const b = $('#sharemine');
  if (b) b.onclick = async () => { if (await share(T.ui.mine.text, `${SITE}?lang=${lang}#visit/${trail(state.kept)}/1`)) b.nextElementSibling.textContent = T.ui.work.copied; };
}

export function startMosaic() {
  $('#mosaic').outerHTML = mosaic();
  const png = $('#png'), again = $('#again');
  if (!png) return;
  png.onclick = async () => {
    const file = new File([await draw(state.seen, lang === 'ar' ? 'تراث' : 'Turath', SITE.slice(8, -1))], 'turath.png', { type: 'image/png' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: file.name });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  again.onclick = () => { if (confirm(T.ui.mosaic.sure)) { state.seen = []; save(); startMosaic(); } };
}
/** What may have changed while the visitor was looking at works. */
export function refresh() { $('#visits').outerHTML = visitList(); startVisits(); startMosaic(); }

export function home(box) {
  box.innerHTML = hero() + visitList() + collection() + time() + map() + quiz() + mosaic() + about();
  startHero(); startVisits(); startFilters(); startTime(); startMap(); startQuiz(); startMosaic();
}
export const wakeWall = () => wall?.wake();
