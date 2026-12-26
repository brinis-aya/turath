// Ten true or false questions a day, the same ten for everyone.
import { works } from './data.js';
import { T, SITE, $, state, save, share, pic, rnd } from './core.js';

const today = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); };   // days, by the visitor's own calendar

/** Ten works drawn without repeats, and one of the two questions of each. */
export function draw(day) {
  const r = rnd(day), left = works.map((_, i) => i);
  return Array.from({ length: 10 }, () => [left.splice(Math.floor(r() * left.length), 1)[0], r() < .5 ? 0 : 1]);
}

export const quiz = () => `<section id="quiz" class="quiz"><div class="head"><h2>${T.ui.quiz.h}</h2><p>${T.ui.quiz.p}</p></div><div class="game" aria-live="polite"></div></section>`;

export function startQuiz() {
  const box = $('.game'), U = T.ui.quiz, day = today(), ask = draw(day);
  if (state.quiz.day !== day) state.quiz = { day, got: [] };
  const got = state.quiz.got;
  const track = () => `<div class="track" aria-hidden="true">${ask.map((_, i) => `<i class="${i < got.length ? got[i] ? 'ok' : 'ko' : ''}"></i>`).join('')}</div>`;

  function question() {
    const [n, k] = ask[got.length], [say, why] = T.works[n].q[k];
    box.innerHTML = `<div class="clue stone">${pic(works[n], '(min-width: 62rem) 26rem, 90vw')}</div><div class="card">${track()}<p class="small">${U.of(got.length + 1)}</p><p class="say">${say}</p>
      <div class="two"><button class="btn" data-a="1">${U.yes}</button><button class="btn" data-a="0">${U.no}</button></div></div>`;
    $('.two', box).onclick = e => {
      const a = e.target.dataset.a; if (a === undefined) return;
      const ok = +a === works[n].a[k];
      got.push(ok ? 1 : 0);
      if (got.length === 10) { state.streak = state.last === day - 1 ? state.streak + 1 : 1; state.last = day; }
      save();
      $('.track', box).outerHTML = track();
      $('.two', box).outerHTML = `<div class="why ${ok ? 'ok' : 'ko'}"><p><b>${ok ? U.ok : U.ko}</b> ${why}</p><p><button class="btn">${got.length < 10 ? U.next : U.end}</button> <a href="#${n + 1}">${U.see}</a></p></div>`;
      $('.why button', box).onclick = () => got.length < 10 ? question() : end();
      $('.why button', box).focus({ preventScroll: true });
    };
  }
  function end() {
    const n = got.reduce((a, b) => a + b, 0);
    box.innerHTML = `<div class="card done">${track()}<p class="say">${U.score(n)}</p><p>${U.say(n)}</p><p>${U.streak(state.streak)} ${U.again}</p><p><button class="btn">${U.share}</button> <span role="status"></span></p></div>`;
    $('button', box).onclick = async () => { if (await share(U.text(n), SITE + '#quiz')) $('[role=status]', box).textContent = T.ui.work.copied; };
  }
  if (got.length === 10) end();
  else if (got.length) question();
  else {
    const [n] = ask[0];
    box.innerHTML = `<div class="clue stone">${pic(works[n], '(min-width: 62rem) 26rem, 90vw')}</div><div class="card">${track()}<p><button class="btn">${U.go}</button></p></div>`;
    $('button', box).onclick = question;
  }
}
