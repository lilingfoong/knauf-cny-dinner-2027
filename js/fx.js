// Particle stage: fireworks, sparks, glass bubbles, ripples and petals.
const GOLD = ['255,214,110', '255,244,214', '255,186,92', '255,150,150'];
const SETS = [GOLD, ['255,80,60', '255,190,90', '255,236,200'], ['255,214,110', '255,255,240', '255,196,80'], ['90,200,255', '230,248,255', '255,214,110'], ['255,120,170', '255,220,200', '255,214,110']];
const cache = {};
const glow = (c) => cache[c] || (cache[c] = (() => {
  const k = document.createElement('canvas'); k.width = k.height = 48; const x = k.getContext('2d'), g = x.createRadialGradient(24, 24, 0, 24, 24, 24);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, `rgba(${c},.95)`); g.addColorStop(0.45, `rgba(${c},.28)`); g.addColorStop(1, `rgba(${c},0)`);
  x.fillStyle = g; x.fillRect(0, 0, 48, 48); return k;
})());
const bubble = (() => { let k; return () => { if (k) return k; k = document.createElement('canvas'); k.width = k.height = 96; const x = k.getContext('2d'); let g = x.createRadialGradient(48, 48, 20, 48, 48, 46); g.addColorStop(0, 'rgba(255,255,255,.04)'); g.addColorStop(0.72, 'rgba(255,225,215,.12)'); g.addColorStop(0.93, 'rgba(255,255,255,.62)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(48, 48, 47, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.ellipse(32, 29, 10, 5.5, -0.7, 0, 7); x.fill(); x.beginPath(); x.arc(66, 70, 3.2, 0, 7); x.fill(); return k; }; })();
const CANDY = ['#ffd45e', '#fff3dc', '#ff9fb0', '#ffb36b', '#ff6f7d', '#8fdcff'];
const R = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.random() * a.length | 0];

export class FX {
  constructor(canvas, { dpr = 1.5, max = 3200, density = 1, embers = 26 } = {}) {
    Object.assign(this, { c: canvas, x: canvas.getContext('2d'), cap: dpr, max, density, embers, p: [], rings: [], later: [], last: 0 });
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; if (this.calm) this.density *= 0.3;
    const size = () => { this.k = Math.min(devicePixelRatio || 1, this.cap); this.W = canvas.clientWidth || innerWidth; this.H = canvas.clientHeight || innerHeight; canvas.width = this.W * this.k; canvas.height = this.H * this.k; };
    addEventListener('resize', size); size();
  }
  get u() { return Math.min(this.W, this.H) / 100; }
  add(o) { if (this.p.length < this.max) this.p.push(o); }
  after(ms, fn) { this.later.push({ at: performance.now() + ms, fn }); }
  clear() { this.later = []; }
  spark(x, y, vx, vy, life, size, c, drag = 0.985, grav = 0.06) { this.add({ k: 0, x, y, px: x, py: y, vx, vy, life, max: life, size, c: glow(c), rgb: c, drag, grav: grav * this.u * 0.12 }); }
  burst(x, y, { n = 60, power = 1, set = GOLD, life = 60 } = {}) {
    n = n * this.density | 0;
    for (let i = 0; i < n; i++) { const a = R(0, 6.283), v = R(0.1, 1.25) * power * this.u; this.spark(x, y, Math.cos(a) * v, Math.sin(a) * v, R(0.5, 1.2) * life, R(0.5, 1.6) * this.u * 0.9, pick(set), 0.95); }
  }
  paper(x, y, n = 6) { for (let i = 0; i < Math.max(2, n * this.density); i++) this.add({ k: 1, x, y, vx: R(-0.9, 0.9) * this.u * 0.6, vy: R(-0.9, 0.2) * this.u * 0.6, g: 0.02 * this.u, dr: 0.975, w: R(0.5, 1.1) * this.u, h: R(0.4, 0.8) * this.u, a: R(0, 6), va: R(-0.2, 0.2), f: R(0, 6), vf: R(0.1, 0.3), life: 130, max: 130, col: pick(['#ff3b3f', '#e8152b', '#ffd45e', '#ff7a5c']) }); }
  petal() { this.add({ k: 1, x: R(-0.1, 1) * this.W, y: -20, vx: R(0.1, 0.5), vy: R(0.1, 0.22) * this.u, w: R(1, 1.9) * this.u, h: R(0.8, 1.5) * this.u, a: R(0, 6), va: R(-0.03, 0.03), f: R(0, 6), vf: R(0.015, 0.045), life: 900, max: 900, col: pick(['#ffc4cd', '#ff9fb0', '#fff0f2', '#ffb0a0']), pet: true }); }
  drops(x, y, n = 16, power = 1) { n = Math.ceil(n * Math.max(0.6, this.density)); for (let i = 0; i < n; i++) { const a = R(0, 6.283), v = R(0.2, 1.3) * power * this.u; this.add({ k: 4, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.2 * this.u, r: R(0.6, 2.3) * this.u, life: R(45, 95), max: 95, f: R(0, 6) }); } }
  ring(x, y, { to = 60, life = 45, w = 1.2, c = '255,214,110' } = {}) { this.rings.push({ x, y, to: to * this.u, life, max: life, w: w * this.u, c }); }
  firework(x = R(0.12, 0.88) * this.W, y = R(0.1, 0.45) * this.H, big = 1) {
    const set = pick(SETS), x0 = x + R(-0.08, 0.08) * this.W, y0 = this.H + 10, T = R(38, 52);
    this.add({ k: 2, x: x0, y: y0, px: x0, py: y0, sx: x0, sy: y0, tx: x, ty: y, life: T, max: T, size: this.u * 2, c: glow(set[0]), rgb: set[0], boom: () => {
      const n = (big * R(90, 140)) * this.density | 0, kind = Math.random(), P = big * R(0.75, 1.05) * this.u; this.onboom?.();
      this.ring(x, y, { to: 22 * big, life: 26, w: 0.5, c: set[0] });
      for (let i = 0; i < n; i++) { const a = kind < 0.3 ? (i / n) * 6.283 : R(0, 6.283), v = kind < 0.3 ? P * (i % 2 ? 1 : 0.62) : P * Math.sqrt(Math.random()); this.spark(x, y, Math.cos(a) * v, Math.sin(a) * v, R(55, 105), R(0.8, 1.7) * this.u, kind < 0.3 ? set[i % 2] : pick(set), kind > 0.7 ? 0.955 : 0.965, kind > 0.7 ? 0.35 : 0.18); }
    } });
  }
  goldRain(n = 90) {
    n = n * this.density | 0;
    for (let i = 0; i < n; i++) this.add({ k: 1, x: R(0, this.W), y: R(-0.5, -0.02) * this.H, vx: R(-0.6, 0.6), vy: R(0.25, 0.6) * this.u * 0.6, w: R(0.7, 1.7) * this.u, h: R(0.5, 1) * this.u, a: R(0, 6), va: R(-0.12, 0.12), f: R(0, 6), vf: R(0.05, 0.2), life: 420, max: 420, col: pick(CANDY), pet: Math.random() < 0.55 });
  }
  cannon(x, y, dir, n = 70) {
    n = n * this.density | 0;
    for (let i = 0; i < n; i++) { const a = dir + R(-0.42, 0.42), v = R(0.7, 2.6) * this.u; this.add({ k: 1, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0.028 * this.u, dr: 0.975, w: R(0.8, 1.9) * this.u, h: R(0.5, 1.1) * this.u, a: R(0, 6), va: R(-0.2, 0.2), f: R(0, 6), vf: R(0.1, 0.3), life: 260, max: 260, col: pick(CANDY), pet: Math.random() < 0.55 }); }
  }
  frame(now) {
    const f = Math.min(3, (now - (this.last || now)) / 16.67) || 1; this.last = now;
    const { x, W, H, u } = this; x.setTransform(this.k, 0, 0, this.k, 0, 0); x.clearRect(0, 0, W, H);
    if (this.later.length) { const due = this.later.filter((l) => l.at <= now); if (due.length) { this.later = this.later.filter((l) => l.at > now); due.forEach((l) => l.fn()); } }
    let em = 0; const keep = [], bubbles = [];
    x.globalCompositeOperation = 'lighter';
    for (const p of this.p) {
      p.life -= f;
      if (p.life <= 0) { p.boom?.(); continue; }
      if (p.k === 1) { keep.push(p); continue; }
      if (p.k === 4) { if (p.up) { p.y -= p.vy * f; p.x += Math.sin(now / 1100 + p.f) * 0.35 * f; em++; if (p.y < -40) continue; } else { p.vx *= 0.955 ** f; p.vy = p.vy * 0.955 ** f - 0.012 * u * f; p.x += p.vx * f; p.y += p.vy * f; } const q = p.life / p.max, s = p.r * (1 + 0.07 * Math.sin(now / 170 + p.f)) * Math.min(1, (1 - q) * 9 + 0.25) * (q < 0.08 ? 1.25 : 1), z = p.r * (2 - s / p.r); bubbles.push([p.x - s, p.y - z, s * 2, z * 2, Math.min(1, q * 12)]); keep.push(p); continue; }
      p.px = p.x; p.py = p.y;
      if (p.k === 2) { const q = 1 - p.life / p.max, e = 1 - (1 - q) ** 2.2; p.x = p.sx + (p.tx - p.sx) * e; p.y = p.sy + (p.ty - p.sy) * e; if (Math.random() < 0.7) this.spark(p.x, p.y, R(-0.3, 0.3), R(0, 0.6), 18, u * 0.7, GOLD[2]); }
      else { const dr = p.drag ** f; p.vx *= dr; p.vy = p.vy * dr + p.grav * f; p.x += p.vx * f; p.y += p.vy * f; }
      const q = p.life / p.max; let al = Math.min(1, q * 1.8);
      if (q < 0.4 && p.k === 0) al *= 0.55 + 0.45 * Math.random();
      { x.globalAlpha = al * 0.7; x.strokeStyle = `rgb(${p.rgb})`; x.lineWidth = p.size * 0.22; x.beginPath(); x.moveTo(p.px - (p.x - p.px) * 1.4, p.py - (p.y - p.py) * 1.4); x.lineTo(p.x, p.y); x.stroke(); }
      x.globalAlpha = al; const s = p.size * (0.6 + q * 0.8); x.drawImage(p.c, p.x - s, p.y - s, s * 2, s * 2); keep.push(p);
    }
    this.p = keep;
    if (em < this.embers && Math.random() < 0.09 * f) this.add({ k: 4, up: 1, x: R(0, W), y: H + 30, vy: R(0.05, 0.16) * u, r: R(0.35, 1.5) * u, life: R(500, 1100), max: 1100, f: R(0, 6) });
    this.rings = this.rings.filter((r) => (r.life -= f) > 0);
    for (const r of this.rings) { const q = 1 - r.life / r.max, e = 1 - (1 - q) ** 3; x.globalAlpha = (1 - q) * 0.9; x.strokeStyle = `rgb(${r.c})`; x.lineWidth = r.w * (1 - q) + 0.5; x.beginPath(); x.arc(r.x, r.y, r.to * e, 0, 6.284); x.stroke(); }
    x.globalCompositeOperation = 'source-over';
    for (const p of keep) if (p.k === 1) {
      if (p.g) { p.vx *= p.dr ** f; p.vy = p.vy * p.dr ** f + p.g * f; } p.x += (p.vx + Math.sin(p.f) * 0.8) * f; p.y += p.vy * f; p.a += p.va * f; p.f += p.vf * f; if (p.y > H + 30) { p.life = 0; continue; }
      x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.scale(1, Math.cos(p.f)); x.globalAlpha = Math.min(1, p.life / 40); x.fillStyle = p.col; x.beginPath(); p.pet ? x.ellipse(0, 0, p.w * 0.62, p.h * 0.5, 0, 0, 7) : x.roundRect ? x.roundRect(-p.w / 2, -p.h / 2, p.w, p.h, p.h * 0.35) : x.rect(-p.w / 2, -p.h / 2, p.w, p.h); x.fill(); x.restore();
    }
    for (const [bx, by, bw, bh, al] of bubbles) { x.globalAlpha = al * 0.9; x.drawImage(bubble(), bx, by, bw, bh); }
    x.globalAlpha = 1; this.extra?.(x, now);
  }
}
