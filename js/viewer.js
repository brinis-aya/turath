import { works, photo, heavy } from './data.js';

/** A picture to enlarge with two fingers, a double click, the buttons, or one of its three details. */
export function viewer(box, w, onMove) {
  const pic = box.querySelector('.pic'), img = pic.querySelector('img');
  let z = 1, x = 0, y = 0, sharp = 1280;

  function put() {
    const free = (size, room) => Math.max(0, (size * z - room) / 2), keep = (v, m) => Math.min(m, Math.max(-m, v));
    x = keep(x, free(pic.offsetWidth, box.clientWidth)); y = keep(y, free(pic.offsetHeight, box.clientHeight));
    pic.style.transform = `translate(${x}px, ${y}px) scale(${z})`;
    pic.style.setProperty('--z', z);
    box.classList.toggle('zoomed', z > 1);
    // sharper pictures arrive only when the visitor zooms, and never more than 1920 pixels on a small screen
    const need = pic.offsetWidth * z * Math.min(2, devicePixelRatio);
    const size = need > 2600 && innerWidth > 992 && !heavy.includes(works.indexOf(w) + 1) ? 3840 : need > 1400 ? 1920 : 0;
    if (size > sharp && !navigator.connection?.saveData) {
      sharp = size;
      const big = new Image(); big.crossOrigin = 'anonymous'; big.src = photo(w, size);
      big.decode().then(() => { img.removeAttribute('srcset'); img.src = big.src; }, () => { /* keep the lighter picture */ });
    }
  }
  // (px, py) is the point that must not move, counted from the middle of the box
  function zoom(to, px = 0, py = 0) {
    to = Math.min(7, Math.max(1, to));
    x = px - (px - x) * to / z; y = py - (py - y) * to / z; z = to;
    put(); onMove(z);
  }
  const from = e => { const r = box.getBoundingClientRect(); return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2]; };

  const fingers = new Map();
  box.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    fingers.set(e.pointerId, e); box.setPointerCapture(e.pointerId); box.classList.add('held');
  });
  box.addEventListener('pointermove', e => {
    const was = fingers.get(e.pointerId); if (!was) return;
    if (fingers.size === 1 && z > 1) { x += e.clientX - was.clientX; y += e.clientY - was.clientY; put(); }
    if (fingers.size === 2) {
      const other = [...fingers].find(([id]) => id !== e.pointerId)[1], gap = p => Math.hypot(p.clientX - other.clientX, p.clientY - other.clientY);
      zoom(z * gap(e) / (gap(was) || 1), ...from({ clientX: (e.clientX + other.clientX) / 2, clientY: (e.clientY + other.clientY) / 2 }));
    }
    fingers.set(e.pointerId, e);
  });
  for (const end of ['pointerup', 'pointercancel']) box.addEventListener(end, e => { fingers.delete(e.pointerId); if (!fingers.size) box.classList.remove('held'); });
  box.addEventListener('dblclick', e => { if (!e.target.closest('button')) zoom(z > 1 ? 1 : 2.6, ...from(e)); });
  box.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); zoom(z * Math.exp(-e.deltaY / 120), ...from(e)); } }, { passive: false });
  const watch = new ResizeObserver(put); watch.observe(box);

  return {
    zoom: by => zoom(z * by),
    whole() { zoom(1); },
    look([lx, ly]) { z = 3.2; x = (.5 - lx / 100) * pic.offsetWidth * z; y = (.5 - ly / 100) * pic.offsetHeight * z; put(); onMove(z); },
    end() { watch.disconnect(); },
  };
}
