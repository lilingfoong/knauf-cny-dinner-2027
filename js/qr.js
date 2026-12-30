// Small QR encoder: byte mode, error level M, versions 1-10 (up to 213 characters).
const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BLK = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
const EXP = [], LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 285; }
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
const rawBits = (v) => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; };

export function qr(text) {
  const data = new TextEncoder().encode(text);
  let v = 1, cap;
  for (; v <= 10; v++) { cap = Math.floor(rawBits(v) / 8) - ECC[v] * BLK[v]; if (data.length + (v > 9 ? 3 : 2) <= cap) break; }
  if (v > 10) throw new Error('Link is too long for the QR code');
  const bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >> i) & 1); };
  put(4, 4); put(data.length, v > 9 ? 16 : 8); data.forEach((b) => put(b, 8));
  put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const words = []; for (let i = 0; i < bits.length; i += 8) words.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let p = 236; words.length < cap; p ^= 236 ^ 17) words.push(p);
  // error correction
  const deg = ECC[v], gen = Array(deg).fill(0); gen[deg - 1] = 1;
  for (let i = 0, r = 1; i < deg; i++) { for (let j = 0; j < deg; j++) { gen[j] = mul(gen[j], r); if (j + 1 < deg) gen[j] ^= gen[j + 1]; } r = mul(r, 2); }
  const total = Math.floor(rawBits(v) / 8), nb = BLK[v], short = nb - (total % nb), len = Math.floor(total / nb), D = [], E = [];
  for (let i = 0, k = 0; i < nb; i++) {
    const d = words.slice(k, k + len - deg + (i < short ? 0 : 1)); k += d.length;
    const e = Array(deg).fill(0);
    for (const b of d) { const f = b ^ e.shift(); e.push(0); gen.forEach((g, j) => { e[j] ^= mul(g, f); }); }
    D.push(d); E.push(e);
  }
  const all = [];
  for (let i = 0; i <= len - deg; i++) D.forEach((d) => { if (i < d.length) all.push(d[i]); });
  for (let i = 0; i < deg; i++) E.forEach((e) => all.push(e[i]));
  // matrix
  const n = v * 4 + 17, M = Array.from({ length: n }, () => Array(n).fill(0)), F = Array.from({ length: n }, () => Array(n).fill(0));
  const set = (x, y, d) => { M[y][x] = d ? 1 : 0; F[y][x] = 1; };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy; if (x >= 0 && x < n && y >= 0 && y < n) set(x, y, d !== 2 && d !== 4); } };
  finder(3, 3); finder(n - 4, 3); finder(3, n - 4);
  const al = []; if (v > 1) { const c = Math.floor(v / 7) + 2, st = Math.ceil((n - 13) / (c * 2 - 2)) * 2; al.push(6); for (let p = n - 7, i = 0; i < c - 1; i++, p -= st) al.splice(1, 0, p); }
  al.forEach((a, i) => al.forEach((b, j) => { if ((i === 0 && j === 0) || (i === 0 && j === al.length - 1) || (i === al.length - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
  const format = (mask) => {
    let r = mask; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 1335);
    const b = ((mask << 10) | r) ^ 21522, g = (i) => (b >> i) & 1; // level M = 00
    for (let i = 0; i <= 5; i++) set(8, i, g(i)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, g(i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, g(i)); set(8, n - 8, 1);
  };
  format(0);
  if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >> 11) * 7973); const b = (v << 12) | r; for (let i = 0; i < 18; i++) { const x = n - 11 + (i % 3), y = Math.floor(i / 3); set(x, y, (b >> i) & 1); set(y, x, (b >> i) & 1); } }
  let k = 0;
  for (let right = n - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let t = 0; t < n; t++) for (let j = 0; j < 2; j++) { const x = right - j, y = ((right + 1) & 2) === 0 ? n - 1 - t : t; if (!F[y][x] && k < all.length * 8) { M[y][x] = (all[k >> 3] >> (7 - (k & 7))) & 1; k++; } } }
  const R = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => ((x * y) % 2) + ((x * y) % 3), (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2];
  const flip = (m) => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!F[y][x] && R[m](x, y) === 0) M[y][x] ^= 1; };
  const score = () => {
    let s = 0, dark = 0;
    for (const T of [(a, b) => M[a][b], (a, b) => M[b][a]]) for (let a = 0; a < n; a++) { let run = 0, last = -1, line = ''; for (let b = 0; b < n; b++) { const c = T(a, b); line += c; if (c === last) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else { run = 1; last = c; } } s += 40 * (line.split('00001011101').length - 1 + line.split('10111010000').length - 1); }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { dark += M[y][x]; if (x && y && M[y][x] === M[y - 1][x] && M[y][x] === M[y][x - 1] && M[y][x] === M[y - 1][x - 1]) s += 3; }
    return s + Math.floor(Math.abs((dark * 20) / (n * n) - 10)) * 10;
  };
  let best = 0, low = Infinity;
  for (let m = 0; m < 8; m++) { flip(m); format(m); const s = score(); if (s < low) { low = s; best = m; } flip(m); }
  flip(best); format(best);
  return M;
}
export function qrSvg(text) {
  const M = qr(text), n = M.length; let d = '';
  M.forEach((r, y) => r.forEach((c, x) => { if (c) d += `M${x} ${y}h1v1h-1z`; }));
  return `<svg viewBox="-3 -3 ${n + 6} ${n + 6}" shape-rendering="crispEdges" role="img" aria-label="QR code to join the game"><rect x="-3" y="-3" width="${n + 6}" height="${n + 6}" fill="#fff"/><path d="${d}" fill="#2a030a"/></svg>`;
}
