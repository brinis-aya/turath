// The wall behind the title: a real work laid as a mosaic, stone by stone, on the visitor's graphics card.
// Stones get finer near the light, and turn into the photo itself where the visitor looks.
import { works, photo } from './data.js';

// Work number, the point of the photo to keep in view (0 to 1), and how much to enlarge it.
export const SHOW = [[18, .5, .34, 1.38], [20, .4, .5, 1], [9, .5, .4, 1.12], [10, .5, .42, 1], [3, .64, .5, 1], [12, .42, .45, 1.1]];

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0, 1); }`;
const FRAG = `#version 300 es
precision highp float;
uniform vec2 R, M, O, Go, Gs, sa, sb, fa, fb;   // canvas, light, where laying starts, picture box, crops and focus of both pictures
uniform float S, P, D, E, K;                    // stone size, progress, side of the bare mortar, "there is no first picture", where the mortar ends
uniform vec3 mortar; uniform sampler2D A, B; out vec4 o;
float h1(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); }
vec2 h2(vec2 p){ return vec2(h1(p), h1(p + 71.7)); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x), mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x), f.y); }
vec3 img(sampler2D t, vec2 s, vec2 f, vec2 px, float lod){ vec2 u = ((px - Go) / Gs - .5) * s + f; return textureLod(t, vec2(u.x, 1. - u.y), lod).rgb; }
void main(){
  vec2 p = gl_FragCoord.xy;
  float U = min(R.x, R.y);
  vec2 warp = (vec2(vn(p/U*2.6), vn(p/U*2.6 + 9.)) - .5) * S * 4.5;      // rows bend like hand-laid ones
  vec2 q = p + warp;
  float s = S; vec2 k = floor(q/s), c = (k + .5)*s;
  for (int i = 0; i < 3; i++) {
    float r = U * (i == 0 ? .42 : i == 1 ? .27 : .15);
    if (distance(c - warp, M) < r * (.78 + .44 * h1(k + float(i)*17.))) { s *= .5; k = floor(q/s); c = (k + .5)*s; } else break;
  }
  vec2 at = c - warp, j = h2(k), l = (q - c) / s;                         // l runs from -.5 to .5 inside the stone
  float a = (j.x - .5) * .34; l = mat2(cos(a), sin(a), -sin(a), cos(a)) * l;
  l.x += l.y * (j.y - .5) * .22; l.y += l.x * (j.x - .5) * .22;
  vec2 hs = vec2(.44) + (h2(k + 5.) - .5) * .07;
  float edge = length(max(abs(l) - hs + .07, 0.)) - .07;
  float px = 1.2 / s, stone = 1. - smoothstep(-px, px, edge);
  // where stones are lost the mortar shows, as in a real fragment: that is where the title sits
  float x = D > .5 ? at.x/R.x : D < -.5 ? 1. - at.x/R.x : at.y/R.y;
  float along = D == 0. ? at.x : at.y;
  float bank = K + (D == 0. ? .5 : 1.) * (.12*(vn(vec2(along/U*3.1, 2.)) - .5) + .05*(vn(at/U*9.) - .5));
  float there = smoothstep(bank - .045, bank + .05, x) > h1(floor(q/S) + 3.) ? 1. : 0.;
  float lod = log2(max(s, 1.) * sa.x * 1280. / Gs.x);
  float w = clamp((P * 1.6 - distance(at, O) / length(R) - h1(k + 8.) * .35) / .18, 0., 1.);
  vec3 col = mix(img(A, sa, fa, at, lod), img(B, sb, fb, at, lod), step(.5, w));
  float shrink = 1. - .9 * sin(w * 3.14159);
  if (E > .5) shrink = w;
  if (shrink < .99) stone = 1. - smoothstep(-px, px, max(abs(l.x), abs(l.y)) - .45 * shrink);
  if (E > .5 && w < .02) stone = 0.;
  vec3 n = normalize(vec3((h2(k + 11.) - .5) * .75 + l * smoothstep(-.16, 0., edge) * 1.7, 1.));   // every stone is set at its own angle
  vec3 L = normalize(vec3((M - p) / U, .42)); float near = exp(-pow(distance(p, M) / U / .55, 2.));
  float diff = dot(n, L) / L.z * .42, spec = pow(max(dot(n, normalize(L + vec3(0, 0, 1))), 0.), 60.) * step(.72, h1(k + 21.));
  col = col * (.80 + .34 * near * diff + .12 * (h1(k + 2.) - .5)) + spec * near * .28 + (vn(p * .9) - .5) * .035;
  vec3 real = P > .5 ? img(B, sb, fb, p, 0.) : img(A, sa, fa, p, 0.);
  float look = smoothstep(U * .115, U * .06, distance(p, M)) * step(E, w);
  vec3 bed = mortar * (.985 + .03 * vn(p * .55));
  bed *= 1. - .055 * (1. - smoothstep(-px*2., px*2., edge)) * (1. - there) * smoothstep(bank - .3, bank, x);   // print left by a lost stone
  vec3 f = mix(bed * (1. - .34 * there * (1. - stone)), col, stone * there);
  o = vec4(mix(f, real, look * there), 1.);
}`;

/** `edge` tells how much of the height stays bare on a phone, where the title is under the picture. */
export function startWall(canvas, onShow, edge) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram();
  gl.attachShader(pr, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, shader(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr);
  canvas.style.visibility = 'hidden';      // black until the first picture is there
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const at = {}, u = n => at[n] ??= gl.getUniformLocation(pr, n);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const texture = src => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const s of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, s, gl.CLAMP_TO_EDGE);
    return t;
  };
  const load = async i => {
    const [n, x, y, zoom] = SHOW[i], im = new Image();
    im.crossOrigin = 'anonymous'; im.src = photo(works[n - 1], 1280); await im.decode();
    return { t: texture(im), ratio: im.width / im.height, x, y, zoom };
  };

  let a = null, b = null, turn = -1, P = 1, dir = 1, scale = Math.min(devicePixelRatio || 1, 1.5), frame = 0, busy = false;
  const light = { x: .7, y: .55, tx: .7, ty: .55 };

  function paint() {
    if (!b) return;
    const W = canvas.width = Math.round(canvas.clientWidth * scale), H = canvas.height = Math.round(canvas.clientHeight * scale);
    if (!W || !H) return;
    const bare = dir ? .43 : edge();
    const box = dir ? { x: dir > 0 ? W * .3 : 0, y: 0, w: W * .7, h: H } : { x: 0, y: H * (bare - .04), w: W, h: H * (1.04 - bare) };
    const fit = t => {                                                       // fill the box and keep the focus inside
      const r = box.w / box.h, s = (r > t.ratio ? [1, t.ratio / r] : [r / t.ratio, 1]).map(v => v / t.zoom), keep = (v, z) => Math.min(1 - z / 2, Math.max(z / 2, v));
      return [s, [keep(t.x, s[0]), keep(1 - t.y, s[1])]];
    };
    gl.viewport(0, 0, W, H);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, (a || b).t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b.t);
    const [sa, fa] = fit(a || b), [sb, fb] = fit(b), m = getComputedStyle(canvas).backgroundColor.match(/[\d.]+/g);
    gl.uniform1i(u('A'), 0); gl.uniform1i(u('B'), 1);
    gl.uniform2f(u('R'), W, H); gl.uniform2f(u('M'), light.x * W, light.y * H); gl.uniform2f(u('O'), dir < 0 ? 0 : W, H * .9);
    gl.uniform2f(u('Go'), box.x, box.y); gl.uniform2f(u('Gs'), box.w, box.h);
    gl.uniform2f(u('sa'), ...sa); gl.uniform2f(u('sb'), ...sb); gl.uniform2f(u('fa'), ...fa); gl.uniform2f(u('fb'), ...fb);
    gl.uniform1f(u('S'), (dir ? 20 : 15) * scale); gl.uniform1f(u('P'), P); gl.uniform1f(u('D'), dir); gl.uniform1f(u('E'), a ? 0 : 1); gl.uniform1f(u('K'), bare);
    gl.uniform3f(u('mortar'), m[0] / 255, m[1] / 255, m[2] / 255);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    canvas.style.visibility = '';
  }

  // Draws only while something moves, so an idle page costs nothing.
  function tick() {
    frame = 0;
    const dx = light.tx - light.x, dy = light.ty - light.y, moving = Math.hypot(dx, dy) > .001;
    if (moving) { const e = calm.matches ? 1 : .16; light.x += dx * e; light.y += dy * e; }
    paint();
    if (moving) wake();
  }
  const wake = () => { frame ||= requestAnimationFrame(tick); };

  async function next() {
    if (busy) return;
    busy = true;
    try {
      const i = (turn + 1) % SHOW.length, t = await load(i);
      if (a) gl.deleteTexture(a.t);
      a = b; b = t; turn = i; onShow(SHOW[i][0]);
      if (calm.matches) { P = 1; paint(); return; }
      const from = performance.now(), time = a ? 2400 : 2000; let slow = 0, last = from;
      await new Promise(done => (function lay(now) {
        P = Math.min(1, Math.max(0, now - from) / time);
        if (now - last > 45 && ++slow === 8 && scale > .75) { scale = Math.max(.75, scale * .7); }     // weak graphics card: fewer pixels
        last = now; paint(); P < 1 ? requestAnimationFrame(lay) : done();
      })(from));
    } finally { busy = false; }
  }

  new ResizeObserver(wake).observe(canvas);
  return {
    next, wake,
    face(d) { dir = d; Object.assign(light, d ? { tx: d > 0 ? .7 : .3, ty: .55 } : { tx: .5, ty: .74 }); wake(); },
    shine(x, y) { light.tx = x; light.ty = 1 - y; wake(); },
  };
}
