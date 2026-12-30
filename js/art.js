// Cute artwork drawn in code: the little goat, its friends, and the liquid transition.
const rg = (id, x, y, r, st) => `<radialGradient id="${id}" cx="${x}" cy="${y}" r="${r}">${st.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</radialGradient>`;
/** Shared soft-3D shading. Goes on the page once. */
export const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${rg('gCoat', 0.42, 0.12, 1, [[0, '#ff6a5c'], [0.4, '#ee1d30'], [1, '#a3061b']])}<linearGradient id="gGold" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff6c4"/><stop offset=".35" stop-color="#ffd24a"/><stop offset=".75" stop-color="#e8941a"/><stop offset="1" stop-color="#ffcf52"/></linearGradient></defs></svg>`;
const img = (n, cls) => `<img class="${cls}" src="${window.__IMG?.[n] || `img/${n}.webp`}" alt="" draggable="false">`;
/** Renders of the 3D sheep in 3d/sheep3d.js */
export const goat = () => img('head', 'goat');
export const happyGoat = () => img('happy', 'goat');
export const sadGoat = () => img('sad', 'goat sad');
export const cheerGoat = (k = 0) => img('cheer' + k, 'cheer');
export const crown3d = (k) => img('crown' + k, 'crown');

const METAL = { 1: ['#fff3b8', '#ffc62e', '#e08a12', '#f2415a'], 2: ['#ffffff', '#d3deea', '#8fa3ba', '#45b4e6'], 3: ['#ffe0c4', '#f39a5c', '#b9592a', '#5cc48d'] };
/** Gold, silver or bronze crown with a glint that sweeps across it. */
const crownInner = (k, num = '') => { const [lt, md, dk, gem] = METAL[k]; const d = 'M18 78L9 34C8 27 14 25 19 29L38 45L55 15C58 10 66 10 69 15L86 45L105 29C110 25 116 27 115 34L106 78Z'; return `<path d="${d}" fill="${dk}" stroke="${dk}" stroke-width="10" stroke-linejoin="round" transform="translate(0 5)"/><path d="${d}" fill="${md}" stroke="${md}" stroke-width="8" stroke-linejoin="round"/><path d="M24 40l16 14 20-34" fill="none" stroke="${lt}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10" cy="26" r="8" fill="${gem}"/><circle cx="62" cy="8" r="10" fill="${gem}"/><circle cx="114" cy="26" r="8" fill="${gem}"/><circle cx="59" cy="5" r="3" fill="#fff"/><circle cx="8" cy="23.500" r="2.4" fill="#fff"/><circle cx="112" cy="23.500" r="2.4" fill="#fff"/><rect x="13" y="70" width="98" height="17" rx="8.500" fill="${lt}"/><rect x="13" y="78" width="98" height="9" rx="4.500" fill="${dk}" opacity=".45"/>${num ? `<text x="62" y="68" text-anchor="middle" font-size="46" font-family="Display" fill="#7a1b2b">${num}</text>` : `<circle cx="62" cy="58" r="8.500" fill="${gem}"/><circle cx="59.500" cy="55" r="2.800" fill="#fff"/><circle cx="35" cy="79" r="4" fill="${gem}"/><circle cx="62" cy="79" r="4" fill="#fff"/><circle cx="89" cy="79" r="4" fill="${gem}"/>`}<clipPath id="cr"><path d="${d}"/></clipPath><g clip-path="url(#cr)"><rect class="glint" x="-40" y="-10" width="20" height="120" fill="#fff" opacity=".75"/></g>`; };
export const crown = (k, num = '') => `<svg class="crown k${k}" viewBox="-2 -4 128 100" aria-hidden="true">${crownInner(k, num)}</svg>`;
export const stars = (n = 9) => `<div class="stars" aria-hidden="true">${Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.2832 + 0.4; return `<i style="left:${f1(50 + Math.cos(a) * (50 + (i % 3) * 9))}%;top:${f1(50 + Math.sin(a) * (46 + (i % 2) * 12))}%;--s:${0.7 + (i % 3) * 0.35};--d:${f1(-i * 0.37)}s"></i>`; }).join('')}</div>`;
const f1 = (x) => x.toFixed(1);

const tiny = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="-12" rx="4" ry="5.5" fill="#4a1526"/><ellipse cx="12" rx="4" ry="5.5" fill="#4a1526"/><circle cx="-13.4" cy="-2" r="1.6" fill="#fff"/><circle cx="10.6" cy="-2" r="1.6" fill="#fff"/><path d="M-5 5c2 5 8 5 10 0" fill="none" stroke="#4a1526" stroke-width="2.8" stroke-linecap="round"/><ellipse cx="-20" cy="7" rx="4.5" ry="3" fill="#ff5f6d" opacity=".55"/><ellipse cx="20" cy="7" rx="4.5" ry="3" fill="#ff5f6d" opacity=".55"/></g>`;
var ART = {
  orange: `<circle cx="50" cy="56" r="37" fill="#ff8a1f"/><circle cx="50" cy="54" r="35" fill="#ffa63d"/><path d="M50 22c2-12 16-18 27-13-2 12-15 18-27 13z" fill="#5cc48d"/><path d="M50 24c0-6 0-9-3-13" stroke="#3a8f63" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M24 44c4-9 11-14 19-15" stroke="#ffe2b0" stroke-width="6" stroke-linecap="round" fill="none"/>${tiny(50, 60)}`,
  packet: `<rect x="17" y="6" width="66" height="88" rx="14" fill="#c81e3e"/><rect x="17" y="4" width="66" height="87" rx="14" fill="#f2415a"/><path d="M17 18C17 8 24 4 31 4h38c7 0 14 4 14 14v8c-18 16-48 16-66 0z" fill="#ff6f7d"/><circle cx="50" cy="36" r="12" fill="#ffc53f" stroke="#d98518" stroke-width="2.5"/>${tiny(50, 64)}<path d="M25 14c2-3 4-4 8-4" stroke="#ffd0d2" stroke-width="4" stroke-linecap="round"/>`,
  ingot: `<ellipse cx="50" cy="44" rx="25" ry="22" fill="#ffd96b"/><path d="M4 38c8-6 20 8 46 8s38-14 46-8c4 22-14 42-46 42S0 60 4 38z" fill="#e89a1c"/><path d="M4 36c8-6 20 8 46 8s38-14 46-8c4 20-14 38-46 38S0 56 4 36z" fill="#ffc53f"/><path d="M36 32c3-5 8-7 14-7" stroke="#fff5cf" stroke-width="5" stroke-linecap="round" fill="none"/>${tiny(50, 57, .9)}`,
  bloom: `${[0, 72, 144, 216, 288].map((a) => `<circle cx="50" cy="26" r="20" fill="#ff9fb0" transform="rotate(${a} 50 50)"/><circle cx="50" cy="24" r="14" fill="#ffc4cd" transform="rotate(${a} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="24" fill="#fff3dc"/>${tiny(50, 48, .8)}`,
};
export const friends = (list) => `<div class="friends" aria-hidden="true">${list.map(([k, x, y, w, t], i) => `<i style="left:${x}%;top:${y}%;--w:${w};--t:${t}s;--d:${-i * 1.7}s"><svg viewBox="-4 -4 108 108">${ART[k]}</svg></i>`).join('')}</div>`;
const letters = (t) => [...t].map((x, i) => `<i style="--i:${i}">${x === ' ' ? '&nbsp;' : x}</i>`).join('');
/** Chunky 3D gold lettering: gold rim, deep red wall, gold face. */
export const gold3d = (t) => `<span class="tri" role="text" aria-label="${t}"><span class="jl z1" aria-hidden="true">${letters(t)}</span><span class="jl z2" aria-hidden="true">${letters(t)}</span><span class="jl z3" aria-hidden="true">${letters(t)}</span></span>`;
export const coin = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#b9650f"/><circle cx="50" cy="50" r="45" fill="url(#gGold)"/><circle cx="50" cy="50" r="35" fill="none" stroke="#c9761a" stroke-width="4"/><path d="M37 37h26v26H37z" fill="#b0101f" stroke="#fff3b0" stroke-width="4" stroke-linejoin="round"/><path d="M18 40a34 34 0 0 1 20-20" stroke="#fffbe0" stroke-width="6" stroke-linecap="round" fill="none"/></svg>';
const goldCloud = '<svg viewBox="0 0 260 120"><path d="M20 92C2 90 2 62 24 60 22 30 62 20 76 42 92 12 142 18 142 52 164 40 186 56 178 76 206 74 232 80 254 96 220 92 200 98 176 98H28c-4 0-8-2-8-6z" fill="#ffe7a8" stroke="#e8941a" stroke-width="5" stroke-linejoin="round"/><path d="M52 78c-16-2-14-24 2-22 12 2 10 16 0 14M112 80c-22-2-22-34 2-32 18 2 16 24 0 20M160 82c-10-2-8-14 2-12" fill="none" stroke="#e8941a" stroke-width="5" stroke-linecap="round"/></svg>';
/** Golden moon gate with chasing bulbs, coins, packets and clouds circling around it. */
export const moonGate = () => `<div class="gate" aria-hidden="true"><b class="rays"></b><b class="ring"></b>${Array.from({ length: 30 }, (_, i) => `<s style="--a:${i * 12}deg;--d:${(i % 6) * -0.2}s"></s>`).join('')}</div><div class="orbit" aria-hidden="true">${[['c', -25, 8, 5, 3.1], ['c', 25, 5, 6, 3.8], ['p', 31, 17, 6.5, 5], ['c', -33, 22, 4, 2.7], ['p', -30, -1, 6, 5.6], ['i', 36, 28, 8, 5.2], ['i', -40, 31, 8.5, 4.7], ['c', 39, 12, 3.6, 3.3], ['c', -17, -1, 3.4, 2.9]].map(([k, x, y, w, t], i) => `<i class="${k}" style="--x:${x};--y:${y};--w:${w};--t:${t}s;--k:${i}"><b>${k === 'c' ? coin : ART[k === 'p' ? 'packet' : 'ingot'].replace(/^/, '<svg viewBox="-4 -4 108 108">') + '</svg>'}</b></i>`).join('')}<u class="l">${goldCloud}</u><u class="r">${goldCloud}</u></div>`;
export const plate = `<svg class="plate" viewBox="0 0 760 190" aria-hidden="true"><defs><pattern id="sea" width="60" height="30" patternUnits="userSpaceOnUse"><g fill="none" stroke="#ff8a5c" stroke-width="2" opacity=".5"><circle cx="30" cy="34" r="28"/><circle cx="30" cy="34" r="18"/><circle cx="30" cy="34" r="8"/><circle cx="0" cy="19" r="8"/><circle cx="60" cy="19" r="8"/></g></pattern><path id="pl" d="M96 22C120 4 160 6 182 18H578c22-12 62-14 86 4 44-6 82 28 74 64 16 32-6 70-46 74-24 20-66 20-88 6H156c-22 14-64 14-88-6-40-4-62-42-46-74C14 50 52 16 96 22z"/></defs><use href="#pl" fill="#7a0212" stroke="#7a0212" stroke-width="16" transform="translate(0 9)" opacity=".55"/><use href="#pl" fill="url(#gCoat)" stroke="url(#gGold)" stroke-width="13"/><use href="#pl" fill="url(#sea)" stroke="#8a0516" stroke-width="2"/></svg>`;
export const ribbon = (t) => `<div class="ribbon"><svg viewBox="0 0 640 100" preserveAspectRatio="none" aria-hidden="true"><path d="M70 30H4l26 32L4 96h96zM570 30h66l-26 32 26 34h-96z" fill="#e0a040" stroke="#b9650f" stroke-width="3" stroke-linejoin="round"/><path d="M70 74l30 22V74zM570 74l-30 22V74z" fill="#a85a0a"/><path d="M62 8c90 14 170-8 258 0s170 14 258 0v66c-88 14-170 8-258 0S152 88 62 74z" fill="#ffedbd" stroke="#e8941a" stroke-width="4" stroke-linejoin="round"/><path d="M74 18c84 10 160-8 246-1s164 12 246 2" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".9"/></svg><span>${esc(t)}</span></div>`;
export const jelly = (s) => `<span class="jl" aria-label="${s}">${[...s].map((x, i) => `<i aria-hidden="true" style="--i:${i}">${x === ' ' ? '&nbsp;' : x}</i>`).join('')}</span>`;

/** A wave of glossy syrup fills the screen, the goat pops up, and it pours away over the new scene. */
export const gatesHtml = `<div class="flood" aria-hidden="true"><canvas></canvas><div class="peek">${happyGoat()}</div></div>`;
export class Gates {
  constructor(el, { sound, fx }) { Object.assign(this, { el, sound, fx, cv: el.querySelector('canvas'), busy: Promise.resolve() }); this.x = this.cv.getContext('2d'); }
  wait(ms) { return new Promise((r) => setTimeout(r, ms)); }
  run(ms, leaving) {
    const { cv, x } = this, W = cv.width = innerWidth, H = cv.height = innerHeight, t0 = performance.now(), L = leaving ? [['#ffd98a', '#ffab3d', 0], ['#ff9a8a', '#ff2f3d', 0.12]] : [['#ffd98a', '#ffab3d', 0], ['#ffb3a6', '#ff5a45', 0.11], ['#ff7f80', '#f0182c', 0.22]];
    return new Promise((done) => {
      const f = (now) => {
        const q = Math.min(1, (now - t0) / ms); x.clearRect(0, 0, W, H);
        for (const [a, b, dl] of leaving ? [...L].reverse() : L) {
          const k = Math.max(0, Math.min(1, (q - (leaving ? 0.12 - dl : dl)) / 0.78)), e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2, amp = Math.sin(k * Math.PI) * H * 0.075 + 2, edge = leaving ? -H * 0.14 + (1 - e) * H * 1.28 : (1 - e) * H * 1.28 - H * 0.14, tt = now / 300 + dl * 20;
          const y = (px) => edge + Math.sin(px / W * 5.2 + tt) * amp + Math.sin(px / W * 9.1 - tt * 1.3) * amp * 0.45;
          const g = x.createLinearGradient(0, leaving ? 0 : edge, 0, leaving ? edge : H); g.addColorStop(leaving ? 1 : 0, a); g.addColorStop(leaving ? 0.6 : 0.4, b); g.addColorStop(leaving ? 0 : 1, b); x.fillStyle = g;
          x.beginPath(); x.moveTo(0, y(0)); for (let i = 1; i <= 48; i++) x.lineTo((W * i) / 48, y((W * i) / 48)); x.lineTo(W, leaving ? -5 : H + 5); x.lineTo(0, leaving ? -5 : H + 5); x.closePath(); x.fill();
          x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = Math.max(3, H * 0.006); x.lineCap = 'round'; x.beginPath(); const o = (leaving ? -1 : 1) * H * 0.016; x.moveTo(0, y(0) + o); for (let i = 1; i <= 48; i++) x.lineTo((W * i) / 48, y((W * i) / 48) + o); x.stroke();
        }
        q < 1 ? requestAnimationFrame(f) : done();
      }; requestAnimationFrame(f);
    });
  }
  through(change, hold = 350) {
    return (this.busy = this.busy.then(async () => {
      this.el.classList.add('on'); this.sound?.pour(); await this.run(880); this.el.classList.add('hi'); this.sound?.boing();
      await change(); await this.wait(hold + 160); this.el.classList.remove('hi'); this.sound?.pour(1); await this.run(900, true); this.el.classList.remove('on');
    }));
  }
}
const HUES = ['#ff6f7d', '#ff9a4d', '#ffbf3c', '#5cc48d', '#45b4e6', '#8f86f0', '#e87bc4', '#e8505b'];
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const seal = (p) => { let h = 0; for (const c of p.id + p.name) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `<i class="seal" style="--h:${HUES[h % HUES.length]}">${esc((Array.from(p.name)[0] || '?').toUpperCase())}</i>`; };
export const secs = (ms) => (ms / 1000).toFixed(3);
export const offBy = (off) => (off === 0 ? 'Perfect' : `${off > 0 ? '+' : '\u2212'}${(Math.abs(off) / 1000).toFixed(3)}`);

