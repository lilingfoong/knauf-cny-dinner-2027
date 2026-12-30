import { CONFIG } from './config.js';
import { post, get, sync, serverNow, bots, DEMO, FIREBASE, dbId, dbName, testDb, connect } from './api.js';
import { rank, TARGET, MAX_MS, REVEAL_MS } from './game.js';
import { background } from './bg.js';
import { FX } from './fx.js';
import { Sound } from './sound.js';
import { Crackers, lanterns, clouds } from './deco.js';
import { Mascot, benchmark } from './sheep3d.js';
import { qrSvg } from './qr.js';
import { happyGoat, cheerGoat, crown3d, crown, stars, jelly, defs, gold3d, moonGate, plate, ribbon, gatesHtml, Gates, seal, esc, secs, offBy } from './art.js';

const $ = (s, r = document) => r.querySelector(s), KEY = 'ten-seconds-host', wait = (ms) => new Promise((r) => setTimeout(r, ms));
const T = `<span>${gold3d('Nearest')}</span><span class="ten">${gold3d('10 seconds')}</span><span>${gold3d('Challenge')}</span>`;
$('#app').innerHTML = `${defs}${clouds()}<header class="top"><span class="brand">${esc(CONFIG.brand)}</span><span class="event">${esc(CONFIG.event)}</span><span class="sp"></span><button class="quiet glass" id="new" hidden>New game</button><button class="quiet glass" id="mute" aria-pressed="false">Sound on</button><button class="quiet glass" id="full">Full screen</button></header>
<section class="scene on" id="open">${lanterns([[33, 6.5, '福', 5], [45, 4.6, '春', 4.2], [57, 4.6, '吉', 4.6], [68, 6.5, '羊', 5.4]])}<div class="poster">${moonGate()}<div class="star" id="m-open"></div><h1 class="sign">${plate}<span class="s1">${gold3d('Nearest 10 seconds')}</span><span class="s2">${gold3d('Challenge')}</span></h1>${ribbon(CONFIG.event)}<div class="row"><button class="btn" id="create">Open the waiting room</button><button class="quiet glass" id="resume" hidden></button><button class="quiet glass" id="redb" hidden>Change Firebase link</button></div><form class="dbform" id="dbform" hidden novalidate><input id="db" aria-label="Firebase Realtime Database link" placeholder="Paste your Firebase Realtime Database link" autocomplete="off" spellcheck="false"><button class="btn">Connect</button></form><p class="err" id="oerr" role="status"></p></div></section>
<section class="scene" id="lobby">${lanterns([[42, 5, '新', 4.4], [50.5, 7.5, '福', 5.4], [59, 5, '春', 4.8]])}<div class="grid"><div class="left"><h1 class="title">${T}</h1><div class="wait glass"><h2><b class="gold" id="num">0</b><span id="numt">in the waiting room</span></h2><div class="plaques" id="plaques"></div></div></div>
<div class="join glass"><div class="star" id="m-join"></div><div class="qr" id="qr"></div><p class="how">Scan to join, game code<b class="gold" id="code"></b><span id="link"></span></p><label class="sw"><input type="checkbox" id="hide" checked>Hide the clock after 3 seconds</label><button class="btn" id="start" disabled>Start the game</button></div></div></section>
<section class="scene" id="play">${lanterns([[35, 4, '福', 4.4], [68, 4, '春', 4.9]])}<div class="clock"><div class="digits puff" id="digits"></div><div class="count" id="count"><div class="star" id="m-count"></div><div><b class="puff">${jelly('Keep counting')}</b><span class="k" id="lockn"></span></div></div></div><div class="tiles" id="tiles"></div><div class="foot"><button class="quiet glass" id="endnow" hidden>End round now</button></div></section>
<section class="scene" id="podium"><div class="lights"><i></i><i></i><i></i><i></i></div><div class="sun" id="sun"></div><h2 class="puff">${jelly('Closest to 10 seconds')}</h2><div class="star dl" id="m-dl"></div><div class="star dr" id="m-dr"></div><div class="stage" id="stage"></div><div class="foot" id="pfoot"><button class="quiet glass" id="replay">Replay the reveal</button><button class="quiet glass" id="toboard">Full ranking</button><button class="btn again">Play another round</button></div></section>
<section class="scene" id="board">${lanterns([[35, 4.6, '福', 4.6], [66, 4.6, '羊', 5]])}<h2 class="puff">${jelly('Full ranking')}</h2><div class="axis on" id="axis2"></div><div class="tiles" id="tiles2"></div><div class="foot"><button class="quiet glass" id="topodium">Back to top 3</button><button class="btn again">Play another round</button></div></section>${gatesHtml}<div class="boom" id="boom" aria-live="assertive"></div>`;

const boom = (w, k = '') => { $('#boom').innerHTML = w ? `<b class="puff ${k}"><span class="gold">${w}</span></b>` : ''; };
const bg = background($('#bg')), fx = new FX($('#fx')), sound = new Sound(), gates = new Gates($('.flood'), { sound, fx });
const back = new FX($('#back'), { dpr: 1, density: 0.5, embers: 0, max: 900 }), crackers = new Crackers(fx, sound); back.extra = (x, n) => crackers.draw(x, n);
// Live 3D sheep when the graphics card can take it, otherwise the recorded one. Add ?sheep=3d or ?sheep=video to choose.
const want = new URLSearchParams(location.search).get('sheep'); let live = want !== 'video'; if (live) try { const ms = benchmark(); live = want === '3d' || ms < 34; console.info(`Sheep: ${ms.toFixed(1)} ms per frame, ${live ? 'live 3D' : 'recorded'}`); } catch (e) { live = false; console.info('Sheep: recorded,', e.message); }
if (!live) for (const k of ['open', 'join', 'count', 'dl', 'dr']) $('#m-' + k).innerHTML = cheerGoat();
const cast = !live ? [] : [['open', ['wave', 'idle', 'cheer', 'look', 'dance'], 0.3], ['join', ['wave', 'idle', 'look', 'wave', 'dance']], ['count', ['look', 'idle', 'look', 'dance']], ['dl', ['cheer', 'dance']], ['dr', ['dance', 'cheer']]].map(([k, acts, hop]) => { const el = $('#m-' + k); try { return new Mascot(el, { acts, hop }); } catch { return null; } }).filter(Boolean);
let quiet = false; fx.onboom = () => quiet || sound.boom();
let host, S, scene = 'open', moving = false, lastRound = 0, round = {}, scale = () => Math.min(innerWidth, innerHeight * 1.7778) / 100;

const setScene = (id) => { scene = id; document.querySelectorAll('.scene').forEach((s) => s.classList.toggle('on', s.id === id)); $('#new').hidden = id === 'open'; $('.event').hidden = id === 'open'; fx.embers = id === 'podium' ? 34 : 24; };
async function go(id, prep, hold) { moving = true; await gates.through(async () => { await prep?.(); setScene(id); }, hold); moving = false; }
let tt; const toast = (m) => { $('.toast')?.remove(); clearTimeout(tt); const d = document.createElement('div'); d.className = 'toast'; d.role = 'status'; d.textContent = m; document.body.append(d); tt = setTimeout(() => d.remove(), 4000); };

/* ---------- opening ---------- */
async function enter(state, token) {
  host = token; S = state;
  try { localStorage.setItem(KEY, JSON.stringify({ host, room: S.code })); } catch {}
  let origin = location.origin;
  if (DEMO) origin = location.protocol.startsWith('http') ? origin : 'https://example.com';
  else if (/^(localhost|127\.)/.test(location.hostname)) { try { origin = (await (await fetch('/api/lan')).json()).origin || origin; } catch {} }
  const url = `${origin}/?room=${S.code}${FIREBASE ? '&db=' + dbName() : ''}`;
  $('#qr').innerHTML = qrSvg(url); $('#code').textContent = S.code; $('#link').textContent = origin.replace(/^https?:\/\//, '');
  await go(S.phase === 'podium' ? 'board' : 'lobby', () => { if (S.phase === 'podium') showBoard(); else lobby(); });
  if (S.phase === 'lobby') sound.music(true);
  if (S.phase === 'play') beginPlay();
  poll();
}
$('#create').onclick = async (e) => {
  sound.unlock(); crackers.light(45); e.target.disabled = true;
  try { await sync(); const r = await post('create'); await enter(r.state, r.host); if (DEMO) bots(r.state.code); } catch (x) { $('#oerr').textContent = x.message; }
  e.target.disabled = false;
};
let saved; try { saved = JSON.parse(localStorage.getItem(KEY)); } catch {}
if (saved && !DEMO) { const b = $('#resume'); b.hidden = false; b.textContent = `Return to game ${saved.room}`; b.onclick = async () => { sound.unlock(); b.disabled = true; try { await sync(); await enter(await get('state', { room: saved.room }), saved.host); } catch (x) { $('#oerr').textContent = x.message; } b.disabled = false; }; }
if (DEMO) { $('#create').textContent = 'Play the demo'; $('.ribbon span').textContent = 'Demo with 28 pretend players'; }

/* ---------- Firebase link, asked for once ---------- */
if (FIREBASE) {
  const show = (ask) => { $('#dbform').hidden = !ask; $('#open .row').hidden = ask; $('#redb').hidden = ask; if (ask) $('#db').focus(); }; show(!dbName());
  $('#redb').onclick = () => { connect(''); $('#oerr').textContent = ''; show(true); };
  $('#dbform').onsubmit = async (e) => { e.preventDefault(); const raw = $('#db').value, id = /firebaseio\.com|firebasedatabase\.app/i.test(raw) && dbId(raw), b = $('#dbform .btn'); if (!id) { $('#oerr').textContent = 'That is not a database link. It should end in firebaseio.com or firebasedatabase.app.'; return; } b.disabled = true; $('#oerr').textContent = 'Checking…'; try { await testDb(id); $('#oerr').textContent = 'Firebase is connected.'; show(false); } catch (x) { $('#oerr').textContent = x.message.startsWith('No connection') ? 'Could not reach that database. Check the link.' : x.message; } b.disabled = false; };
}

/* ---------- polling ---------- */
let misses = 0;
async function poll() {
  for (;;) {
    await wait(scene === 'play' ? 600 : 900); if (!host) return;
    if (moving || document.hidden && S.phase === 'podium') continue;
    try { const h = host, n = await get('state', { room: S.code }); if (h !== host) return; misses = 0; if (n.v >= S.v && n.round >= S.round) { S = n; if (scene === 'lobby') lobby(); else if (scene === 'play') scores(); } }
    catch { if (++misses === 4) toast('Connection is slow. Still trying…'); }
  }
}
async function act(name, body = {}) { S = await post(name, { room: S.code, host, ...body }); return S; }

/* ---------- lobby ---------- */
const seen = new Map(); let fit = false;
function lobby() {
  const n = S.players.length, box = $('#plaques'); fit = (n > 0 && n !== lobby.n);
  const live = new Set(S.players.map((p) => p.id)); for (const [id, el] of seen) if (!live.has(id)) { el.remove(); seen.delete(id); }
  let fresh = 0; const gap = Math.min(70, 1400 / Math.max(1, S.players.length - seen.size));
  for (const p of S.players) if (!seen.has(p.id)) {
    const b = document.createElement('button'); b.className = 'plaque'; b.title = 'Click twice to remove'; const body = `${seal(p)}<span><b>${esc(p.name)}</b><small>${esc(p.company)}</small></span>`; b.innerHTML = body; b.style.animationDelay = `${fresh * gap}ms`; const k = fresh++;
    b.onclick = async () => { if (b.classList.contains('sure')) { try { await act('kick', { id: p.id }); lobby(); } catch (x) { toast(x.message); } return; } b.classList.add('sure'); $('small', b).textContent = 'Click again to remove'; setTimeout(() => { b.classList.remove('sure'); b.innerHTML = body; }, 2500); };
    box.querySelector('.none')?.remove(); box.prepend(b); seen.set(p.id, b);
    if (scene === 'lobby' && !moving && k < 6) setTimeout(() => { const r = b.getBoundingClientRect(); fx.drops(r.left + r.width / 2, r.top + r.height / 2, 9, 0.7); sound.join(); }, 330 + k * gap);
  }
  if (!n && !box.querySelector('.none')) box.innerHTML = '<p class="none">Point your phone camera at the code, then enter your name and company. You will show up here.</p>';
  if (fit) { lobby.n = n; for (let fs = innerWidth < innerHeight ? 2 : 1.6; ; fs -= 0.08) { box.style.setProperty('--fs', fs); if (fs <= 0.86 || box.scrollHeight <= box.clientHeight + 2) break; } }
  const num = $('#num'); if (num.textContent !== String(n)) { num.textContent = n; num.classList.remove('bump'); void num.offsetWidth; num.classList.add('bump'); }
  $('#numt').textContent = (n === 1 ? 'player' : 'players') + ' in the waiting room' + (S.round > 1 ? `, round ${S.round}` : ''); $('#start').disabled = !n;
}
$('#start').onclick = async (e) => {
  if (moving || scene !== 'lobby') return; e.target.disabled = true; moving = true; sound.unlock();
  try { await sync(3); await act('start', { hide: $('#hide').checked }); sound.music(false); beginPlay(); } catch (x) { toast(x.message); moving = false; e.target.disabled = false; }
};

/* ---------- play ---------- */
const clockHtml = (ms) => { const s = secs(ms).padStart(6, '0'); return s; };
function beginPlay() {
  round = { n: S.round, start: S.startAt, hide: S.hide, said: null, tiles: new Map(), ended: false, locks: new Set() };
  bg.energy = 0.5; bg.dark = 0.12;
  go('play', () => {
    $('#digits').className = 'digits'; $('#digits').innerHTML = [...'00.000'].map((c, i) => `<i class="gold ${c === '.' ? 'dot' : ''}" style="--i:${i}">${c}</i>`).join('');
    $('#digits').style.opacity = 0; $('#count').classList.remove('on'); $('#endnow').hidden = true;
    $('#tiles').innerHTML = ''; $('#tiles').scrollTop = 0; $('#tiles').style.opacity = 0.12; active().forEach((p) => makeTile($('#tiles'), round.tiles, p)); layout($('#tiles'), round.tiles, active().map((p) => p.id));
  }, 250);
}
const active = () => S.players.filter((p) => p.at < round.start);
function makeTile(box, map, p) { const d = document.createElement('div'); d.className = 'tile'; d.innerHTML = `<div class="card"><span class="r" hidden></span>${seal(p)}<span class="n"><b>${esc(p.name)}</b><small>${esc(p.company)}</small></span><span class="v"><span class="still"><i></i><i></i><i></i></span></span></div>`; d.style.setProperty('--e', Math.min(900, map.size * 28) + 'ms'); box.append(d); map.set(p.id, d); }
function layout(box, map, order) {
  const W = box.clientWidth, H = box.clientHeight, u = innerWidth < innerHeight ? Math.min(innerWidth * 0.019, innerHeight * 0.0105) : scale(), n = order.length, tall = innerWidth < innerHeight; let cols = tall ? 1 : 2, h = 0; const maxC = tall ? 2 : 6, min = tall ? 4.6 : 2.7;
  for (;; cols++) { h = H / Math.ceil(n / cols); if (h >= min * u * (cols < 4 ? 1.35 : 1) || cols >= maxC) break; }
  h = Math.max(min * u, Math.min(h, 6.4 * u)); const rows = Math.ceil(n / cols), w = W / cols; box.classList.toggle('short', h < 4.3 * u); box.style.setProperty('--f', `${Math.min(h * 0.37, w * 0.062)}px`);
  const over = rows * h > H + 4; // too many to fit: read left to right while it scrolls
  order.forEach((id, i) => { const t = map.get(id); if (!t) return; const c = over ? i % cols : Math.floor(i / rows), r = over ? Math.floor(i / cols) : i % rows; t.style.width = w + 'px'; t.style.height = h + 'px'; t.style.transform = `translate(${c * w}px,${r * h}px)`; });
}
function show(t, r, delay = 0) { t.classList.remove('locked', 'r1', 'r2', 'r3'); if (!t.classList.contains('shown')) { t.style.setProperty('--d', delay + 'ms'); t.classList.add('shown'); setTimeout(() => sound.flip(r.rank), delay); $('.v', t).innerHTML = `${secs(r.ms)}<small>${offBy(r.off)}</small>`; } if (r.rank < 4) t.classList.add('r' + r.rank); const k = $('.r', t); k.hidden = false; if (r.rank < 4) k.innerHTML = crown(r.rank, r.rank); else k.textContent = r.rank; }
function axis(el, ranked, used, animate = true) {
  if (!el.innerHTML) el.innerHTML = '<div class="line glass"></div><div class="bull"><b>10.000</b></div>' + [-2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2].map((s) => `<span class="t" style="left:${50 + s * 23}%">${s > 0 ? '+' : '\u2212'}${Math.abs(s)} s</span>`).join('');
  const bins = el._b || (el._b = {}); if (!used.size) el._b = {};
  ranked.forEach((r, i) => { if (used.has(r.id)) return; used.add(r.id); const x = 50 + Math.max(-2.12, Math.min(2.12, r.off / 1000)) * 23, b = Math.round(x / 1.1), n = Math.min(7, (el._b[b] = (el._b[b] || 0) + 1) - 1); const d = document.createElement('i'); d.className = 'dot'; d.dataset.id = r.id; d.style.cssText = `left:${x}%;--n:${n};animation-delay:${animate ? i * Math.min(40, 2200 / ranked.length) : 0}ms`; el.append(d); });
  el.querySelectorAll('.dot').forEach((d) => d.classList.toggle('best', d.dataset.id === ranked[0]?.id));
}
function scores() {
  if (!round.tiles || S.round !== round.n) return; const mine = active(), el = serverNow() - round.start;
  const ids = new Set(mine.map((p) => p.id)), got = S.scores.filter((s) => ids.has(s.id)); $('#lockn').textContent = `${got.length} of ${mine.length} are done`;
  const all = mine.length > 0 && got.length >= mine.length; $('#endnow').hidden = el < REVEAL_MS || round.ended;
  // Only who has stopped is shown here. Times and places stay secret until the top 3.
  for (const s of got) if (!round.locks.has(s.id)) { round.locks.add(s.id); const t = round.tiles.get(s.id); if (!t) continue; t.classList.add('locked'); $('.v', t).innerHTML = '<span class="stamp">Done</span>'; sound.lock(); const b = t.getBoundingClientRect(); if (b.top < innerHeight) fx.drops(b.right - b.height, b.top + b.height / 2, 7, 0.6); }
  if (!round.ended && (all ? el > 1500 : el > MAX_MS + 2500)) finish();
}
async function finish() {
  if (round.ended) return; round.ended = true; $('#endnow').hidden = true; const me = round.n;
  await wait(900); if (scene !== 'play' || S.round !== me) return;
  $('#count').classList.remove('on'); $('#digits').style.opacity = 0; boom("Time's up!", 'w'); crackers.light(60); setTimeout(() => boom(''), 2900); sound.gong(1); sound.crack(14); fx.ring(fx.W / 2, fx.H / 2, { to: 130, w: 3 }); fx.burst(fx.W / 2, fx.H / 2, { n: 130, power: 2.2 }); fx.drops(fx.W / 2, fx.H / 2, 40, 2.4);
  await wait(2700); try { await act('podium'); } catch { toast('Connection is slow. Showing results from this screen.'); }
  await podium();
}
$('#endnow').onclick = () => finish();

/* ---------- podium ---------- */
let showId = 0;
async function podium() {
  const id = ++showId, R = S.scores ? rank(S.players.filter((p) => p.at < S.startAt), S.scores) : [], stage = $('#stage'), hs = innerWidth < innerHeight ? { 1: 27, 2: 21, 3: 17 } : { 1: 23.5, 2: 19, 3: 15.5 };
  bg.energy = 0.25; bg.dark = 0.75; $('#pfoot').classList.remove('on'); $('#sun').classList.remove('on'); $('#stage').classList.remove('party'); $('#podium h2').style.opacity = 1;
  await go('podium', () => { stage.innerHTML = R.length ? [2, 1, 3].map((k) => { const r = R[k - 1], w = '<svg viewBox="0 0 200 20" preserveAspectRatio="none"><path d="M0 10C17 0 33 0 50 10S83 20 100 10 133 0 150 10 183 20 200 10V21H0Z"/></svg>'; return `<div class="col c${k}">${r ? `<div class="who"><div class="head">${k === 1 ? stars() + happyGoat() : seal(r)}${crown3d(k)}</div><b>${esc(r.name)}</b><small>${esc(r.company)}</small></div><div class="bar glass" style="--h:${hs[k]};animation-delay:${1.1 + (3 - k) * 0.14}s"><div class="liq">${w}${w}${Array.from({ length: 9 }, (_, i) => `<i style="left:${8 + ((i * 37) % 84)}%;width:calc(var(--u)*${0.5 + (i % 4) * 0.28});aspect-ratio:1;--t:${1.8 + (i % 5) * 0.4}s;--d:${-i * 0.37}s"></i>`).join('')}</div><div class="lab"><span class="num">${k}</span><span class="time">0.000</span><span class="off">${r.off ? offBy(r.off) + ' s' : 'Perfect 10'}</span></div></div>` : ''}</div>`; }).join('') : '<p class="err" style="font-size:calc(var(--u)*3)">Nobody stopped the clock this time.</p>'; }, 700);
  if (id !== showId) return;
  for (const k of [3, 2, 1]) {
    const r = R[k - 1], col = $('.c' + k, stage); if (!r) continue; const bar = $('.bar', col), liq = $('.liq', col), rise = k === 1 ? 3200 : 2000;
    if (k === 1) { $('#podium h2').style.opacity = 0; bg.dark = 0.95; await wait(900); } sound.roll(rise / 1000);
    const t0 = performance.now(), out = $('.time', col); await new Promise((res) => { const f = (n) => { if (id !== showId) return res(); const q = Math.min(1, (n - t0) / rise); const e = 1 - (1 - q) ** 2.4; out.textContent = secs(r.ms * e); liq.style.height = `${e * (k === 1 ? 88 : 84) + Math.sin(q * 14) * (1 - q) * 5}%`; if (Math.random() < 0.12) { const b = bar.getBoundingClientRect(); fx.drops(b.left + Math.random() * b.width, b.top, 1, 0.5); } q < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });
    if (id !== showId) return; await wait(k === 1 ? 650 : 250);
    $('.who', col).classList.add('on'); await wait(260); $('.off', col).classList.add('on'); const b = bar.getBoundingClientRect(), cx = b.left + b.width / 2;
    document.body.classList.remove('shake'); void document.body.offsetWidth; document.body.classList.add('shake'); fx.ring(cx, b.top, { to: k === 1 ? 110 : 45, w: 2 }); fx.burst(cx, b.top, { n: k === 1 ? 200 : 70, power: k === 1 ? 2.4 : 1.4, life: 70 }); fx.drops(cx, b.top, k === 1 ? 46 : 22, 1.6);
    fx.after(k === 1 ? 1150 : 620, () => { const c = $('.crown', col)?.getBoundingClientRect(); if (!c || id !== showId) return; sound.crown(k); fx.burst(c.left + c.width / 2, c.top + c.height / 2, { n: k === 1 ? 110 : 36, power: k === 1 ? 1.7 : 0.9 }); fx.ring(c.left + c.width / 2, c.top + c.height / 2, { to: k === 1 ? 60 : 24, w: 1.4 }); });
    if (k > 1) { sound.place(); await wait(1700); } else {
      sound.fanfare(); bg.energy = 1; bg.dark = 0; $('#sun').classList.add('on'); const { W, H } = fx; fx.cannon(0, H, -1, 110); fx.cannon(W, H, -2.14, 110); fx.goldRain(150);
      stage.classList.add('party'); crackers.light(80); quiet = false; let n = 0; const on = () => scene === 'podium' && id === showId;
      const show = () => { if (!on()) return; quiet = n > 26; fx.firework(undefined, undefined, 1.15); if (n % 11 === 10) crackers.light(85); if (n % 14 === 13) { fx.goldRain(110); fx.cannon(0, H, -1, 60); fx.cannon(W, H, -2.14, 60); } n++; fx.after(n < 26 ? 420 : 1000, show); }; show(); // keeps going, quietly, until the host moves on fx.after(3200, () => { if (scene === 'podium') { fx.cannon(0, H, -1); fx.cannon(W, H, -2.14); fx.goldRain(140); } }); fx.after(7000, () => scene === 'podium' && fx.goldRain(140));
    }
  }
  await wait(R.length ? 3500 : 300); if (id === showId) $('#pfoot').classList.add('on');
}
$('#replay').onclick = () => { if (!moving) { fx.clear(); podium(); } };
$('#toboard').onclick = () => { if (!moving) { showId++; fx.clear(); go('board', showBoard); } };
$('#topodium').onclick = () => { if (!moving) podium(); };

/* ---------- full ranking ---------- */
function showBoard() {
  bg.energy = 0.3; bg.dark = 0.15; const P = S.players.filter((p) => p.at < S.startAt), R = rank(P, S.scores), map = new Map(), box = $('#tiles2'), done = new Set(R.map((r) => r.id)); box.innerHTML = ''; box.scrollTop = 0; $('#axis2').innerHTML = ''; $('#axis2')._b = {};
  P.forEach((p) => { makeTile(box, map, p); if (!done.has(p.id)) { map.get(p.id).classList.add('miss'); $('.v', map.get(p.id)).innerHTML = '<small>Did not stop</small>'; } });
  setTimeout(() => { layout(box, map, [...R.map((r) => r.id), ...P.filter((p) => !done.has(p.id)).map((p) => p.id)]); }); R.forEach((r, i) => show(map.get(r.id), r, 500 + i * Math.min(40, 2400 / R.length))); axis($('#axis2'), R, new Set());
}
document.querySelectorAll('.again').forEach((b) => (b.onclick = async () => { if (moving) return; b.disabled = true; try { await act('next'); showId++; fx.clear(); bg.energy = 0; bg.dark = 0; await go('lobby', lobby); sound.music(true); } catch (x) { toast(x.message); } b.disabled = false; }));

/* ---------- controls ---------- */
let sure; $('#new').onclick = (e) => { const b = e.target; if (!sure) { b.textContent = 'Close this room?'; sure = setTimeout(() => { sure = 0; b.textContent = 'New game'; }, 3000); return; } try { localStorage.removeItem(KEY); } catch {} location.reload(); };
const mute = () => { sound.mute(!sound.muted); $('#mute').textContent = sound.muted ? 'Sound off' : 'Sound on'; $('#mute').setAttribute('aria-pressed', sound.muted); }; $('#mute').onclick = mute;
const full = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()?.catch(() => {})); $('#full').onclick = full; if (!document.documentElement.requestFullscreen) $('#full').hidden = true;
addEventListener('keydown', (e) => { if (e.repeat || e.metaKey || e.ctrlKey) return; if (e.key === 'f') full(); else if (e.key === 'm') mute(); else if (e.key === ' ' && document.activeElement?.tagName !== 'BUTTON' && document.activeElement?.tagName !== 'INPUT') { e.preventDefault(); ({ open: $('#create'), lobby: $('#start') })[scene]?.click(); } });
addEventListener('resize', () => { if (scene === 'play' && round.tiles?.size) layout($('#tiles'), round.tiles, [...round.tiles.keys()]); });

/* ---------- every frame ---------- */
let scrollDir = 1, nextFire = 1500;
function ambient(now) { // fireworks and petals behind everything
  if (document.body.classList.contains('lite')) return;
  if (Math.random() < 0.045) back.petal();
  if (now > nextFire) { nextFire = now + (scene === 'play' ? 3200 : 1300) + Math.random() * 1200; back.firework(undefined, (0.08 + Math.random() * 0.45) * back.H, 0.8); }
}
function frame(now) {
  requestAnimationFrame(frame); bg.frame(now); ambient(now); back.frame(now); fx.frame(now); for (const m of cast) if (m.scene ??= m.el.closest('.scene'), m.scene.classList.contains('on') && !m.dead) { try { m.frame(now); } catch (e) { m.dead = true; m.el.innerHTML = cheerGoat(); console.warn('3D is not available here, using the recorded sheep', e); } }
  for (const b of [$('#tiles'), $('#tiles2'), $('#plaques')]) if (b.offsetParent !== null || b.clientHeight) { if (b.scrollHeight > b.clientHeight + 4 && b.closest('.on')) { b._y = (b._y ?? 0) + scrollDir * fx.u * 0.06; if (b._y < -60 || b._y > b.scrollHeight - b.clientHeight + 60) scrollDir = b._y < 0 ? 1 : -1; b.scrollTop = b._y; } else b._y = 0; }
  if (scene !== 'play' || !round.start) return;
  const el = serverNow() - round.start;
  if (el < 0) {
    if (moving) return; const n = Math.ceil(-el / 1000), w = n > 3 ? 'Ready' : String(n);
    if (round.said !== w) { round.said = w; boom(w, n > 3 ? 'w' : ''); if (n <= 3) { sound.count(n); fx.ring(fx.W / 2, fx.H / 2, { to: 95, w: 2.4 }); setTimeout(() => { fx.burst(fx.W / 2, fx.H * 0.62, { n: 60, power: 1.9 }); fx.drops(fx.W / 2, fx.H * 0.62, 26, 2); }, 130); bg.energy = 0.5 + (3 - n) * 0.2; } else sound.boing(); }
    return;
  }
  const D = $('#digits');
  if (round.said !== 'go') { round.said = 'go'; $('#tiles').style.opacity = 1; if (el < 1500) { boom('Go!', 'g'); crackers.light(60); setTimeout(() => boom(''), 1100); fx.drops(fx.W / 2, fx.H / 2, 60, 3); fx.burst(fx.W / 2, fx.H / 2, { n: 150, power: 2.8 }); sound.go(); fx.ring(fx.W / 2, fx.H / 2, { to: 140, w: 4 }); for (let i = 0; i < 5; i++) fx.after(i * 130, () => fx.firework(undefined, undefined, 0.9)); } round.dig = [...D.children]; bg.energy = 0.45; }
  if (round.ended) return;
  if (round.hide && el > 3000) { if (!D.classList.contains('veil')) { D.style.opacity = 1; D.classList.add('veil'); $('#count').classList.add('on'); sound.pop(); const b = D.getBoundingClientRect(); for (let i = 0; i < 6; i++) fx.drops(b.left + (b.width * (i + 0.5)) / 6, b.top + b.height / 2, 9, 1); } return; }
  D.style.opacity = Math.min(1, el / 500); const s = clockHtml(Math.min(el, MAX_MS)); for (let i = 0; i < 6; i++) if (round.dig[i].textContent !== s[i]) round.dig[i].textContent = s[i];
}
document.fonts.load('900 40px Display', '0123').finally(() => requestAnimationFrame(frame)); $('.event').hidden = true; document.fonts.load('900 40px Han', '福');
navigator.wakeLock?.request('screen').catch(() => {}); document.addEventListener('visibilitychange', () => { if (!document.hidden) navigator.wakeLock?.request('screen').catch(() => {}); });
