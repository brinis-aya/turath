import { works, visits, photo, hue, page } from './data.js';
import { T, lang, SITE, $, $$, esc, state, save, share, pic, colon } from './core.js';
import { viewer } from './viewer.js';
import { read, hush, sentences } from './voice.js';
import { rosette } from './mosaic.js';
import { directions, canGo } from './map.js';

let view, tour = 0;      // tour: the slow look under way
export function leave() { hush(); tour++; view?.end(); view = null; }

const spoken = text => sentences(text, lang).map(s => `<span>${s}</span>`).join(' ');
const site = u => { const h = new URL(u).hostname.replace(/^www\./, ''); return { 'en.wikipedia.org': 'Wikipedia (English)', 'fr.wikipedia.org': 'Wikipédia (français)', 'whc.unesco.org': 'UNESCO' }[h] || h; };

/** The page of one work. With a visit, it also knows the way to the next stop. */
export function showWork(box, n, visit, step) {
  leave();
  const w = works[n - 1], t = T.works[n - 1], U = T.ui.work, fresh = !state.seen.includes(n);
  if (fresh) state.seen.push(n);
  if (visit && !visit.own) { if (step < visit.stops.length) state.place[visit.id] = step; else delete state.place[visit.id]; }      // a visit made of chosen works starts again from its link
  save();

  const to = i => visit ? `#visit/${visit.id}/${i}` : `#${i}`, last = visit ? visit.stops.length : works.length, i = visit ? step : n;
  const name = k => T.works[(visit ? visit.stops[k - 1] : k) - 1].t, thumb = k => pic(works[(visit ? visit.stops[k - 1] : k) - 1], '6rem');
  const way = (k, word, rel) => `<a rel="${rel}" href="${to(k)}"><span class="stone">${thumb(k)}</span><span><small>${word}</small>${name(k)}</span></a>`;

  const named = visit && (visit.own ? (visit.stops.every(k => state.kept.includes(k)) ? T.ui.mine.h : T.ui.mine.shared) : T.ui.visits[visit.id][0]);
  box.innerHTML = `
  <div class="view" role="group" aria-label="${t.t}">
    <div class="glass"><div class="pic" style="--r:${w.w / w.h}; background: url('${photo(w, 330)}') center / cover, ${hue(w)}">
      <img src="${photo(w, 960)}" srcset="${[960, 1280, 1920].filter(p => p < w.w).map(p => `${photo(w, p)} ${p}w`).concat(w.w <= 1920 ? `${photo(w, w.w)} ${w.w}w` : []).join(', ')}" sizes="(min-width: 62rem) 58vw, 100vw" alt="${esc(t.t)}. ${esc(t.l.join(' '))}" crossorigin="anonymous" draggable="false">
      ${w.look.map(([x, y], k) => `<button class="spot" data-look="${k}" style="left:${x}%;top:${y}%" aria-label="${esc(t.l[k])}">${k + 1}</button>`).join('')}
    </div></div>
    <div class="zoom"><button data-zoom="1.7" aria-label="${U.plus}">+</button><button data-zoom=".588" aria-label="${U.minus}">−</button><button data-whole>${U.whole}</button></div>
  </div>
  <div class="text">
    ${visit ? `<nav class="steps" aria-label="${esc(named)}"><p>${named}</p><p class="small">${U.step(step, last)}</p><ol>${visit.stops.map((_, k) => `<li><a href="${to(k + 1)}" class="${k + 1 < step ? 'past' : ''}" ${k + 1 === step ? 'aria-current="step"' : ''} aria-label="${esc(name(k + 1))}"></a></li>`).join('')}</ol></nav>` : ''}
    <h1 tabindex="-1">${t.t}</h1>
    <dl><div><dt>${U.where}</dt><dd>${t.w}</dd></div><div><dt>${U.when}</dt><dd>${t.d}</dd></div><div><dt>${U.what}</dt><dd>${t.k}</dd></div><div><dt>${U.label}</dt><dd>${n}</dd></div></dl>
    <p class="hear"><button class="btn" id="hear">${U.listen}</button> <button class="btn quiet" id="slow">${U.slow}</button> <span role="status"></span></p>
    <p class="story">${spoken(t.x)}</p>
    <h2>${U.closer}</h2>
    <ol class="closer">${t.l.map((s, k) => `<li><button data-look="${k}" aria-pressed="false"><b>${k + 1}</b><span>${s}</span></button></li>`).join('')}</ol>
    <div class="mean"><h2>${U.mean}</h2><p>${t.m}</p></div>
    <a class="mine" href="#mosaic">${rosette(state.seen, fresh ? n : 0, esc(T.ui.mosaic.alt(state.seen.length)))}<span>${U.laid(state.seen.length)}</span></a>
    <p class="tools"><button class="btn quiet" id="pick">${state.kept.includes(n) ? U.unpick : U.pick}</button> <a class="btn quiet" href="#ask/${n}">${U.ask}</a> <button class="btn quiet" id="share">${U.share}</button>${canGo(n) ? ` <a class="btn quiet" href="${directions(w.at)}" target="_blank" rel="noopener">${U.go}</a>` : ''}${visit && 'caches' in window ? ` <button class="btn quiet" id="keep">${U.keep}</button>` : ''} <span role="status" id="told"></span></p>
    <nav class="ways">${i > 1 ? way(i - 1, U.prev, 'prev') : ''}${i < last ? way(i + 1, U.next, 'next') : visit ? `<a href="#mosaic"><span>${U.finish}</span></a><a href="#visits"><span>${U.other}</span></a>` : ''}</nav>
    <div class="from small"><p>${U.photo}${colon()}<a href="${page(w)}">${esc(w.by)}</a>, ${w.licurl ? `<a href="${w.licurl}">${esc(w.lic)}</a>` : esc(w.lic)}</p><p>${U.src}${colon()}${w.src.map(u => `<a href="${u}">${site(u)}</a>`).join(', ')}</p></div>
  </div>`;

  const frame = $('.glass', box), looks = $$('.closer button', box), whole = $('[data-whole]', box), minus = $('[data-zoom=".588"]', box);
  const mark = k => { looks.forEach((b, j) => b.setAttribute('aria-pressed', j === k)); frame.dataset.look = k ?? ''; };
  const moved = z => { whole.disabled = minus.disabled = z <= 1; };
  view = viewer(frame, w, moved); moved(1);
  const slow = $('#slow', box), still = () => { tour++; hush(); delete slow.dataset.on; slow.textContent = U.slow; };
  const toPicture = () => { if (frame.getBoundingClientRect().bottom < innerHeight * .4) frame.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
  // a drag, a pinch or a zoom on the picture itself: the visitor takes the lead
  for (const type of ['pointerdown', 'dblclick', 'wheel']) frame.addEventListener(type, e => { if (slow.dataset.on && !e.target.closest('button') && (type !== 'wheel' || e.ctrlKey)) still(); }, { passive: true });
  box.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (slow.dataset.on && (b.dataset.look || b.dataset.zoom || 'whole' in b.dataset)) still();      // the visitor takes the lead
    if (b.dataset.look) {
      const k = +b.dataset.look, again = looks[k].getAttribute('aria-pressed') === 'true';
      if (again) { view.whole(); mark(); } else { view.look(w.look[k]); mark(k); }
      // on a phone the picture is above the text: bring it back under the visitor's eyes
      if (!again) toPicture();
    }
    if (b.dataset.zoom) { view.zoom(+b.dataset.zoom); mark(); }
    if ('whole' in b.dataset) { view.whole(); mark(); }
  };

  const hear = $('#hear', box), say = $('.hear [role=status]', box);
  hear.onclick = async () => {
    if (hear.dataset.on) { hush(); return; }
    if (slow.dataset.on) { still(); view.whole(); mark(); }
    hear.dataset.on = 1; hear.textContent = U.hush; say.textContent = '';
    if (!await read([$('h1', box), ...$$('.story span', box), ...$$('.closer span', box), $('.mean p', box)], lang)) say.textContent = U.novoice;
    delete hear.dataset.on; hear.textContent = U.listen;
  };
  // Slow looking: the guide zooms on each detail in turn and reads it, then shows the whole work again.
  slow.onclick = async () => {
    if (slow.dataset.on) { still(); view.whole(); mark(); return; }
    const mine = ++tour, pause = ms => new Promise(go => setTimeout(go, ms));
    slow.dataset.on = 1; slow.textContent = U.hush; toPicture();
    for (let k = 0; k < w.look.length && mine === tour; k++) {
      view.look(w.look[k]); mark(k);
      const since = performance.now();
      await read([looks[k].querySelector('span')], lang);
      if (mine === tour) await pause(Math.max(1800, 6000 - (performance.now() - since)));      // at least six seconds on each detail, voice or not
    }
    if (mine !== tour) return;
    view.whole(); mark(); delete slow.dataset.on; slow.textContent = U.slow;
  };
  const pick = $('#pick', box);
  pick.onclick = () => {
    const had = state.kept.includes(n);
    state.kept = had ? state.kept.filter(k => k !== n) : [...state.kept, n]; save();
    pick.textContent = had ? U.pick : U.unpick; $('#told', box).textContent = T.ui.mine.n(state.kept.length);
  };
  $('#share', box).onclick = async () => { if (await share(t.t, `${SITE}?lang=${lang}#${n}`)) $('#told', box).textContent = U.copied; };
  const keep = $('#keep', box);
  if (keep) keep.onclick = async () => {
    const told = $('#told', box); keep.disabled = true; told.textContent = U.keeping;
    try {
      const c = await caches.open('turath-photos');
      await Promise.all(visit.stops.map(async s => {
        const r = await fetch(photo(works[s - 1], 1280)); if (!r.ok) throw r.status;
        await c.put(new Request('photos/' + works[s - 1].img), r);
      }));
      told.textContent = U.kept;
    } catch { told.textContent = U.nokeep; keep.disabled = false; }
  };
}
