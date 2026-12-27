import { works, visits, own } from './data.js';
import { LANGS, setLang, lang, T, $, $$, state, save, change } from './core.js';
import { home, refresh, wakeWall } from './home.js';
import { showWork, leave } from './work.js';
import { labels } from './labels.js';
import { showAsk, quiet } from './guide.js';

const main = $('main'), house = $('#home'), room = $('#work'), sheet = $('#labels'), asking = $('#ask');
let scroll = 0, from = null;       // where the visitor was on the home page

/** "#9", "#visit/time/3", "#visit/mine_3_9_12/1", "#ask", "#ask/9", "#labels", or the name of a part of the home page. */
function where() {
  const h = location.hash.slice(1), [, id, step] = h.match(/^visit\/(\w+)\/(\d+)$/) || [];
  const visit = visits.find(v => v.id === id) || own(id);
  if (visit?.stops[step - 1]) return { n: visit.stops[step - 1], visit, step: +step };
  if (/^\d+$/.test(h) && works[h - 1]) return { n: +h };
  const [ask, about] = h.match(/^ask(?:\/(\d{1,2}))?$/) || [];
  if (ask) return { ask: true, about: works[about - 1] ? +about : 0 };
  return h === 'labels' ? { labels: true } : { part: h };
}

const title = to => { const name = lang === 'ar' ? 'تراث' : 'Turath'; document.title = to.n ? `${T.works[to.n - 1].t} | ${name}` : to.ask ? `${T.ui.ask.h} | ${name}` : T.ui.title; };

async function go() {
  const to = where(), wasHome = !house.hidden;
  if (to.part !== undefined && wasHome) return;       // the browser already scrolls to parts of the page
  if (wasHome) { scroll = scrollY; from = document.activeElement; }
  if (to.labels) sheet.innerHTML = await labels();
  const thumb = to.n && wasHome && from?.closest?.('a')?.querySelector('img');
  if (thumb) thumb.style.viewTransitionName = 'photo';
  change(() => {
    leave(); quiet();
    house.hidden = to.part === undefined; room.hidden = !to.n; sheet.hidden = !to.labels; asking.hidden = !to.ask;
    title(to);
    if (to.n) { showWork(room, to.n, to.visit, to.step); scrollTo({ top: 0, behavior: 'instant' }); $('h1', room).focus({ preventScroll: true }); }
    else if (to.labels) { scrollTo({ top: 0, behavior: 'instant' }); $('#print').onclick = () => print(); }
    else if (to.ask) { showAsk(asking, to.about); scrollTo({ top: 0, behavior: 'instant' }); $('h1', asking).focus({ preventScroll: true }); }
    else {
      room.innerHTML = ''; refresh(); wakeWall();
      const part = to.part && document.getElementById(to.part);
      if (part) part.scrollIntoView({ behavior: 'instant' });
      else { scrollTo({ top: scroll, behavior: 'instant' }); if (from?.isConnected) from.focus({ preventScroll: true }); }
    }
    if (thumb) thumb.style.viewTransitionName = '';
  });
}

function frame() {
  const U = T.ui, links = Object.entries(U.nav).map(([id, name]) => `<a href="#${id}">${name}</a>`).join('');
  title(where());
  $('.skip').textContent = U.skip;
  $('nav.main').innerHTML = links; $('nav.main').setAttribute('aria-label', U.menu);
  $('#pages').innerHTML = links; $('[popovertarget]').textContent = U.menu;
  $('.langs').setAttribute('aria-label', U.langs);
  $('.langs').innerHTML = Object.entries(LANGS).map(([l, name]) => `<button lang="${l}" data-l="${l}" aria-pressed="${l === lang}" title="${name}" aria-label="${name}">${{ ar: 'ع', fr: 'Fr', en: 'En' }[l]}</button>`).join('');
  $('footer').innerHTML = `<p class="big" aria-hidden="true">${$('.brand').innerHTML}</p><nav aria-label="${U.menu}">${links}<a href="#about">${U.about.h}</a></nav>`;
  light();
}
const dark = matchMedia('(prefers-color-scheme: dark)');
function light() {
  const dim = state.room ? state.room === 'dim' : dark.matches;
  document.documentElement.dataset.room = dim ? 'dim' : 'lit';
  $('#dim').title = dim ? T.ui.lit : T.ui.dim; $('#dim').setAttribute('aria-label', $('#dim').title);
  $('meta[name=theme-color]').content = getComputedStyle(document.body).backgroundColor;
  wakeWall();
}
dark.addEventListener('change', light);
$('#dim').onclick = () => { state.room = document.documentElement.dataset.room === 'dim' ? 'lit' : 'dim'; save(); light(); };

$('.langs').onclick = async e => {
  const l = e.target.dataset.l; if (!l || l === lang) return;
  await setLang(l);
  const u = new URL(location); if (u.searchParams.has('lang')) { u.searchParams.set('lang', l); history.replaceState(null, '', u); }
  const y = scrollY, to = where();
  frame(); home(house);
  if (to.n) showWork(room, to.n, to.visit, to.step);
  if (to.labels) { sheet.innerHTML = await labels(); $('#print').onclick = () => print(); }
  if (to.ask) showAsk(asking, to.about, true);
  scrollTo({ top: y, behavior: 'instant' });
  $(`[data-l="${l}"]`).focus();
};
$('#pages').onclick = () => $('#pages').hidePopover();
$('.skip').onclick = e => { e.preventDefault(); main.focus(); };      // "#main" would be read as a part of the home page
addEventListener('hashchange', go);

// Wikimedia refuses photos for a few seconds when too many are asked at once: ask again a little later, three times at most.
// shortcut: photos are served by Wikimedia, host resized copies here if the site gets many visitors at once.
addEventListener('error', e => {
  const im = e.target;
  if (im.tagName !== 'IMG' || (im.dataset.tries = 1 + +(im.dataset.tries || 0)) > 3) return;
  setTimeout(() => { im.src = im.src; }, 4000 * im.dataset.tries * (1 + Math.random()));      // not all at the same moment again
}, true);

const asked = [new URLSearchParams(location.search).get('lang'), state.lang, ...navigator.languages.map(l => l.slice(0, 2))].find(l => Object.hasOwn(LANGS, l));
await setLang(asked || 'fr');
house.hidden = where().part === undefined;       // arriving on a work: the photos of the home page can wait
frame(); home(house);
if (house.hidden) await go();
else if (where().part) document.getElementById(where().part)?.scrollIntoView();
main.removeAttribute('aria-busy');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* private window: the site works, only not offline */ });
