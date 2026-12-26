// The audio guide uses the voices of the visitor's own browser: no recordings to download.
let turn = 0;

const HOME = { ar: 'ar-dz', fr: 'fr-fr', en: 'en-gb' };      // an Algerian voice for Arabic, when there is one
const code = v => v.lang.toLowerCase().replace('_', '-');
const rank = (v, l) => 2 * /natural|google|premium|enhanced|siri/i.test(v.name) + (code(v) === HOME[l]);
const best = l => speechSynthesis.getVoices().filter(v => code(v).startsWith(l) && (v.localService || navigator.onLine)).sort((a, b) => rank(b, l) - rank(a, l))[0];

/** Some browsers list their voices a moment after the first question. */
const voice = l => best(l) || new Promise(done => {
  speechSynthesis.addEventListener('voiceschanged', () => done(best(l)), { once: true });
  setTimeout(() => done(best(l)), 1200);
});

export function hush() {
  turn++;
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}

/** Reads the elements one after the other and marks the one being read. False when the device cannot speak the language. */
export async function read(parts, l) {
  hush();
  const mine = turn, since = performance.now(), v = 'speechSynthesis' in window && await voice(l);
  if (!v) return false;
  for (const part of parts) {
    if (mine !== turn) break;
    part.classList.add('now');
    // One sentence at a time: long texts are cut off after 15 seconds in some browsers.
    const wrong = await new Promise(done => {
      const u = new SpeechSynthesisUtterance(part.textContent);
      Object.assign(u, { voice: v, lang: v.lang, rate: .95, onend: () => done(), onerror: e => done(e.error) });
      speechSynthesis.speak(u);
    });
    part.classList.remove('now');
    if (wrong && mine === turn) return false;
  }
  return mine !== turn || performance.now() - since > 1000 + 1200;      // a whole text "read" in no time: some browsers list voices but do not speak
}

export const sentences = (text, l) => [...new Intl.Segmenter(l, { granularity: 'sentence' }).segment(text)].map(s => s.segment.trim()).filter(Boolean);
