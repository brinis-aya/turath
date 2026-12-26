// QR code, version 3 (29 squares wide), medium error correction, up to 42 bytes: enough for every address on this site.
const EXP = [], LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = x * 2 ^ (x > 127 ? 285 : 0); }
const mul = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;

export function correction(data, n) {
  let g = [1];
  for (let i = 0; i < n; i++) g = [...g, 0].map((v, k) => v ^ mul(g[k - 1] || 0, EXP[i]));
  const r = [...data, ...Array(n).fill(0)];
  for (let i = 0; i < data.length; i++) { const f = r[i]; g.forEach((v, k) => { r[i + k] ^= mul(v, f); }); }
  return r.slice(data.length);
}

const MASKS = [(y, x) => (y + x) % 2, y => y % 2, (y, x) => x % 3, (y, x) => (y + x) % 3, (y, x) => ((y >> 1) + (x / 3 | 0)) % 2,
  (y, x) => y * x % 2 + y * x % 3, (y, x) => (y * x % 2 + y * x % 3) % 2, (y, x) => ((y + x) % 2 + y * x % 3) % 2];

/** Rows of 0 and 1. `mask` is only for tests; without it the easiest one to read is chosen. */
export function qr(text, mask) {
  const N = 29, bytes = [...new TextEncoder().encode(text)];
  if (bytes.length > 42) throw new RangeError('Too long for this QR code: ' + text);
  const bits = [0, 1, 0, 0, ...bin(bytes.length, 8), ...bytes.flatMap(b => bin(b, 8)), 0, 0, 0, 0].slice(0, 352);
  while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let p = 236; data.length < 44; p ^= 236 ^ 17) data.push(p);
  const stream = [...data, ...correction(data, 26)].flatMap(b => bin(b, 8));

  const base = Array.from({ length: N }, () => Array(N).fill(null));
  const square = (y, x, r, on) => { for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (base[y + i]?.[x + j] !== undefined) base[y + i][x + j] = +on(Math.max(Math.abs(i), Math.abs(j))); };
  for (const [y, x] of [[3, 3], [3, N - 4], [N - 4, 3]]) square(y, x, 4, d => d !== 2 && d !== 4);
  square(22, 22, 2, d => d !== 1);
  for (let i = 8; i < N - 8; i++) base[6][i] = base[i][6] = +(i % 2 === 0);
  const formats = (m, v) => { for (let i = 0; i < 15; i++) {
    const b = v === undefined ? 0 : v >> i & 1;
    m[i < 6 ? i : i < 8 ? i + 1 : N - 15 + i][8] = b; m[8][i < 8 ? N - 1 - i : i < 9 ? 7 : 14 - i] = b; } m[N - 8][8] = 1; };
  formats(base);

  const lay = k => {
    const m = base.map(r => [...r]); let n = 0;
    for (let x = N - 1, up = true; x > 0; x -= 2, up = !up) { if (x === 6) x--;
      for (let i = 0; i < N; i++) for (const c of [x, x - 1]) { const y = up ? N - 1 - i : i; if (base[y][c] === null) m[y][c] = (stream[n++] ?? 0) ^ +(MASKS[k](y, c) === 0); } }
    let r = k << 10; for (let i = 14; i > 9; i--) if (r >> i & 1) r ^= 1335 << i - 10;      // medium level is 00, so the format is just the mask
    formats(m, (k << 10 | r) ^ 21522);
    return m;
  };
  if (mask !== undefined) return lay(mask);
  return MASKS.map((_, k) => lay(k)).map(m => [penalty(m), m]).sort((a, b) => a[0] - b[0])[0][1];
}

const bin = (v, n) => Array.from({ length: n }, (_, i) => v >> n - 1 - i & 1);

function penalty(m) {
  const N = m.length, turned = m.map((_, i) => m.map(r => r[i])); let p = 0;
  for (const g of [m, turned]) for (const r of g) {
    const s = r.join('');
    for (const [run] of s.matchAll(/0{5,}|1{5,}/g)) p += run.length - 2;
    for (let i = 0; i <= N - 11; i++) if (['10111010000', '00001011101'].includes(s.slice(i, i + 11))) p += 40;
  }
  for (let y = 1; y < N; y++) for (let x = 1; x < N; x++) if (new Set([m[y][x], m[y - 1][x], m[y][x - 1], m[y - 1][x - 1]]).size === 1) p += 3;
  const dark = m.flat().reduce((a, b) => a + b) / N / N * 100;
  return p + Math.floor(Math.abs(dark - 50) / 5) * 10;
}

/** The code as one SVG path, one unit per square. */
export const qrPath = text => qr(text).map((r, y) => r.map((v, x) => v ? `M${x} ${y}h1v1h-1z` : '').join('')).join('');
