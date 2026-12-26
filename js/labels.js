// Labels to print and put on a wall. Phones read the code with their own camera.
import { works } from './data.js';
import { T, SITE } from './core.js';
import { qrPath } from './qr.js';

export async function labels() {
  const all = await Promise.all(['ar', 'fr', 'en'].map(l => import(`../text/${l}.js`)));
  return `<div class="head"><h1 tabindex="-1">${T.ui.labels.h}</h1><p>${T.ui.labels.p}</p><p><button class="btn" id="print">${T.ui.labels.print}</button></p></div>
  <ol class="labels">${works.map((_, i) => `<li><svg viewBox="-2 -2 33 33" role="img" aria-label="${SITE}#${i + 1}"><rect x="-2" y="-2" width="33" height="33" fill="#fff"/><path d="${qrPath(SITE + '#' + (i + 1))}"/></svg>
    <div><b>${i + 1}</b>${all.map((m, k) => `<p lang="${['ar', 'fr', 'en'][k]}" dir="${k ? 'ltr' : 'rtl'}">${m.default.works[i].t}</p>`).join('')}<small>${T.ui.labels.scan}</small></div></li>`).join('')}</ol>`;
}
