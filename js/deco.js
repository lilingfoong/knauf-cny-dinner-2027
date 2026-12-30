// Chinese New Year stage dressing: firecracker strings, drifting clouds, lanterns.
const PI2 = 6.2832;
/** Strings of firecrackers on both edges. light() burns them from the bottom up, then new ones drop in. */
export class Crackers {
  constructor(fx, sound, { inset = 1.45, size = 1, len = 0.62 } = {}) { Object.assign(this, { fx, sound, inset, size, len, s: [-1, 1].map((side) => ({ side, gone: 0, born: performance.now() + 500, ph: side })) }); }
  light(speed = 70) { let any = false; for (const s of this.s) if (!s.lit && performance.now() > s.born) { s.lit = performance.now(); s.speed = speed; any = true; } if (any) this.sound.fuse?.(); }
  draw(x, now) {
    const { fx } = this, W = fx.W, H = fx.H, tall = H > W, u = tall ? W / 52 : Math.min(W / 100, H / 56.25), z = u * this.size, gap = z * 2.1, N = Math.max(4, Math.floor((H * this.len) / gap));
    for (const s of this.s) {
      if (s.lit) { const n = Math.min(N, Math.floor((now - s.lit) / s.speed)); while (s.gone < n) { const j = N - 1 - s.gone++, [px, py] = this.at(s, j, now, W, z, gap, N); fx.burst(px, py, { n: 16, power: 0.9, life: 26 }); fx.paper(px, py, 5); if (s.side < 0) this.sound.crack(1); } if (s.gone >= N) { s.lit = 0; s.gone = 0; s.born = now + 2600; } }
      const age = now - s.born; if (age < 0) continue; const e = Math.min(1, age / 1300), drop = (1 - (1 + 2.7 * (e - 1) ** 3 + 1.7 * (e - 1) ** 2)) * -(N * gap + 40);
      x.save(); x.translate(0, drop); x.strokeStyle = '#ffd45e'; x.lineWidth = z * 0.2; x.beginPath(); const [sx] = this.at(s, 0, now, W, z, gap, N); x.moveTo(sx, -40); const left = N - s.gone; for (let j = 0; j < left; j++) { const [px, py] = this.at(s, j, now, W, z, gap, N); x.lineTo(px, py + gap * 0.4); } x.stroke();
      for (let j = 0; j < left; j++) { const [px, py] = this.at(s, j, now, W, z, gap, N); for (const d of [-1, 1]) { x.save(); x.translate(px, py); x.rotate(d * (0.62 + 0.09 * Math.sin(now / 300 + j + s.ph))); const w = z * 0.95, h = z * 1.9; x.fillStyle = '#c3071c'; rr(x, d < 0 ? -w * 0.1 : -w * 0.9, 0, w, h, w * 0.34); x.fillStyle = '#ff3b3f'; rr(x, d < 0 ? -w * 0.1 : -w * 0.9, 0, w * 0.72, h, w * 0.3); x.fillStyle = '#ffd45e'; const o = d < 0 ? -w * 0.1 : -w * 0.9; x.fillRect(o, h * 0.13, w, h * 0.13); x.fillRect(o, h * 0.76, w, h * 0.13); x.fillStyle = 'rgba(255,255,255,.7)'; rr(x, o + w * 0.16, h * 0.32, w * 0.14, h * 0.36, w * 0.07); x.restore(); } }
      if (s.lit && left) { const [px, py] = this.at(s, left - 1, now, W, z, gap, N); fx.spark(px, py + gap, (Math.random() - 0.5) * 5, Math.random() * 3, 16, u, '255,240,190'); }
      x.restore();
    }
  }
  at(s, j, now, W, z, gap, N) { const e = W > this.fx.H ? this.inset : 1.7, u = W > this.fx.H ? Math.min(W / 100, this.fx.H / 56.25) : W / 52; return [(s.side < 0 ? e * u : W - e * u) + Math.sin(now / 850 + s.ph + j * 0.16) * z * 0.75 * (j / N), j * gap - z * 0.4]; }
}
function rr(x, a, b, w, h, r) { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); x.fill(); }

const lamp = (ch) => `<svg viewBox="0 0 120 214" aria-hidden="true"><defs><radialGradient id="lampg" cx=".5" cy=".56" r=".62"><stop offset="0" stop-color="#fff2a8"/><stop offset=".38" stop-color="#ffb03a"/><stop offset=".78" stop-color="#ff4a33"/><stop offset="1" stop-color="#e01a2c"/></radialGradient></defs><path d="M60 0v30" stroke="#ffd45e" stroke-width="3"/><rect x="38" y="26" width="44" height="12" rx="6" fill="#ffc62e"/><ellipse cx="60" cy="78" rx="54" ry="44" fill="url(#lampg)"/><g fill="none" stroke="#fff0b5" stroke-opacity=".55" stroke-width="2.500"><ellipse cx="60" cy="78" rx="35" ry="44"/><ellipse cx="60" cy="78" rx="14" ry="44"/></g><ellipse cx="38" cy="54" rx="15" ry="8" fill="#fff" opacity=".8" transform="rotate(-28 38 54)"/><rect x="38" y="118" width="44" height="12" rx="6" fill="#ffc62e"/><text x="60" y="94" text-anchor="middle" font-family="Han,serif" font-weight="900" font-size="44" fill="#c3071c">${ch}</text><g class="tassel"><path d="M60 130v16" stroke="#ffd45e" stroke-width="3"/><circle cx="60" cy="148" r="8" fill="#ffc62e"/><path d="M50 154h20l5 50-7-6-4 9-4-9-4 9-4-9-7 6z" fill="#ff5a3c" stroke="#ff5a3c" stroke-width="2" stroke-linejoin="round"/></g></svg>`;
/** [left %, width, character, swing seconds] */
export const lanterns = (l) => `<div class="lamps" aria-hidden="true">${l.map(([x, w, ch, t], i) => `<i style="left:${x}%;--w:${w};--t:${t}s;--k:${i}"><b>${lamp(ch)}</b></i>`).join('')}</div>`;

const puff = (f, l) => { const P = [[200, 126, 62], [20, 118, 46], [104, 104, 56], [292, 104, 54], [372, 120, 44], [156, 134, 42], [246, 136, 40], [60, 140, 40], [334, 140, 42]]; let g = ''; for (const o of [-400, 0, 400]) for (const [x, y, r] of P) g += `<circle cx="${x + o}" cy="${y}" r="${r}" fill="${f}"/><path d="M${x + o - r * 0.5} ${y - r * 0.02}a${r * 0.5} ${r * 0.5} 0 1 1 ${r * 0.62} ${r * 0.42}a${r * 0.27} ${r * 0.27} 0 1 1 ${-r * 0.1} ${-r * 0.5}" fill="none"/>`; return `url('data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 130" stroke="${l}" stroke-width="4" stroke-linecap="round">${g}</svg>`).replace(/'/g, '%27')}')`; };
export const clouds = () => `<div class="clouds" aria-hidden="true"><i style="background-image:${puff('#ff8a6b', '#ffc08f')}"></i><i style="background-image:${puff('#ff5a4d', '#ffd08a')}"></i><i style="background-image:${puff('#f5283a', '#ffd45e')}"></i></div>`;
