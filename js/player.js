import { CONFIG } from './config.js';
import { post, get, sync, serverNow, bots, DEMO, FIREBASE, dbName } from './api.js';
import { rank, TARGET, MAX_MS } from './game.js';
import { background } from './bg.js';
import { FX } from './fx.js';
import { Sound } from './sound.js';
import { Crackers, lanterns, clouds } from './deco.js';
import { goat, sadGoat, cheerGoat, stars, friends, jelly, defs, gold3d, gatesHtml, Gates, seal, esc, secs, offBy } from './art.js';

const $ = (s, r = document) => r.querySelector(s), wait = (ms) => new Promise((r) => setTimeout(r, ms)), KEY = 'ten-seconds-player';
const buzz = (p) => { try { navigator.vibrate?.(p); } catch {} };
const params = new URLSearchParams(location.search); let room = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
$('#app').innerHTML = `${defs}${clouds()}<section class="s on" id="join">${lanterns([[15, 7, '福', 4.6], [85, 7, '春', 5.2]])}${friends([['orange', 13, 35, 11, 9], ['packet', 87, 35, 12, 10]])}<div><p class="brand">${esc(CONFIG.brand)}</p><p class="event">${esc(CONFIG.event)}</p></div><h1 class="title"><span>${gold3d('Nearest')}</span><span class="ten">${gold3d('10 seconds')}</span><span>${gold3d('Challenge')}</span></h1>
<div class="card glass">${goat()}<form id="form" novalidate><label class="f" id="codef">Game code<input id="code" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="On the big screen"></label><label class="f">Your name<input id="name" maxlength="20" autocomplete="given-name" enterkeyhint="next"></label><label class="f">Company name<input id="company" maxlength="24" autocomplete="organization" enterkeyhint="go"></label><button class="btn" id="go">Join the game</button><p class="err" id="err" role="alert"></p></form></div></section>
<section class="s" id="wait">${lanterns([[22, 7, '福', 4.6], [50, 5, '羊', 4], [78, 7, '春', 5.2]])}<div class="tag glass" id="tag"></div><h1 class="puff"><span class="gold" id="wh">You're in!</span></h1><button class="drum" id="toy" aria-label="Practice bubble">${goat()}</button><p id="wp"></p></section>
<section class="s" id="play"><div class="digits puff" id="digits"></div><button class="drum" id="drum" aria-label="Stop the clock">${goat()}</button><p class="hint" id="hint"></p></section>
<section class="s" id="lock"><h1 class="big puff"><span class="gold" id="lh">Your time</span></h1><div class="shot glass" id="shot"></div><div class="star" id="m-lock"></div><p class="say" id="say"></p></section>
<section class="s" id="rank"></section>${gatesHtml}<div class="boom" id="boom"></div>`;
const boom = (w, k = '') => { $('#boom').innerHTML = w ? `<b class="puff ${k}"><span class="gold">${w}</span></b>` : ''; };
const bg = background($('#bg'), 0.75), fx = new FX($('#fx'), { dpr: 2, density: 0.42, embers: 12, max: 1200 }), sound = new Sound(), gates = new Gates($('.flood'), { sound, fx });
const back = new FX($('#back'), { dpr: 1, density: 0.3, embers: 0, max: 420 }), crackers = new Crackers(fx, sound, { size: 0.95, len: 0.5 }); back.extra = (x, n) => crackers.draw(x, n);
$('#m-lock').innerHTML = cheerGoat();
let me, S, scene = 'join', busy = false, R = {};
const set = (id) => { scene = id; document.querySelectorAll('.s').forEach((s) => s.classList.toggle('on', s.id === id)); };
async function go(id, prep) { busy = true; await gates.through(async () => { await prep?.(); set(id); }, 150); busy = false; }
const store = (v) => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch {} };
let old; try { old = JSON.parse(localStorage.getItem(KEY)); } catch {}

/* ---------- join ---------- */
if (FIREBASE && !dbName()) $('#err').textContent = 'Please scan the QR code on the big screen to join.';
if (room || DEMO) { $('#codef').hidden = true; } if (old) { $('#name').value = old.name || ''; $('#company').value = old.company || ''; }
$('#form').onsubmit = async (e) => {
  e.preventDefault(); const b = $('#go'), name = $('#name').value.trim(), company = $('#company').value.trim(), err = (m, f) => { $('#err').textContent = m; f?.focus(); buzz(60); };
  const code = room || $('#code').value.toUpperCase().trim();
  if (!room && !DEMO && code.length !== 4) return err('Enter the 4-letter code from the big screen.', $('#code')); if (!name) return err('Please enter your name.', $('#name')); if (!company) return err('Please enter your company name.', $('#company'));
  sound.unlock(); b.disabled = true; b.textContent = 'Joining…'; $('#err').textContent = '';
  try {
    if (DEMO && !demoRoom) await demo();
    me = await post('join', { room: DEMO ? demoRoom : code, name, company }); room = me.room; if (!DEMO) store(me); document.activeElement?.blur(); buzz([20, 40, 60]);
    sync(5); S = await get('state', { room, lite: 1 }); await go('wait', waiting); fx.burst(fx.W / 2, fx.H * 0.3, { n: 120, power: 1.6 }); sound.join(); poll(); nudge();
  } catch (x) { err(x.message); if (x.status === 404 && params.get('room')) { room = ''; $('#codef').hidden = false; } }
  b.disabled = false; b.textContent = 'Join the game';
};
async function resume() { // back after a refresh or a locked phone
  if (DEMO || !old?.key || (room && old.room !== room)) return; try { S = await get('state', { room: old.room, lite: 1 }); if (S.kicked.includes(old.id)) return; me = old; room = me.room; await sync(4); waiting(); set('wait'); poll(); nudge(); } catch {}
}
function waiting() {
  $('#tag').innerHTML = `${seal(me)}<span><b>${esc(me.name)}</b><small>${esc(me.company)}</small></span>`; const late = S.phase !== 'lobby' && me.at >= S.startAt;
  $('#wh').textContent = late ? 'Round in play' : S.round > 1 ? `Round ${S.round}` : "You're in!"; $('#wp').textContent = late ? 'You are in for the next round. Play with the bubble until then.' : `Waiting for the host to start. ${S.count > 1 ? `${S.count} players are here.` : ''}`; bg.energy = 0.2; bg.dark = 0;
}
function hit(el, x, y) { el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 90); const r = document.createElement('i'); r.className = 'rip'; el.append(r); setTimeout(() => r.remove(), 700); sound.boing(); buzz(18); fx.drops(x, y, 14, 0.9); bg.poke(x, y); }
$('#toy').addEventListener('pointerdown', (e) => { sound.unlock(); hit(e.currentTarget, e.clientX, e.clientY); });

/* ---------- follow the host ---------- */
async function poll() {
  for (;;) { await wait(S.phase === 'lobby' ? 1100 : 1500); if (!me) return; if (document.hidden) continue; try { const n = await get('state', { room, lite: 1 }); if (n.v >= S.v) { S = n; await nudge(); } } catch (x) { if (x.status === 404) return leave('That game has ended.'); } }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && me) get('state', { room, lite: 1 }).then((n) => { if (n.v >= S.v) { S = n; nudge(); } }).catch(() => {}); });
function leave(m) { me = null; store(null); $('#err').textContent = m; set('join'); }
async function nudge() {
  if (!me || busy) return; if (S.kicked.includes(me.id)) return leave('The host removed you from this game. You can join again.');
  const inRound = S.startAt && me.at < S.startAt;
  if (S.phase === 'lobby') { if (scene !== 'wait' && scene !== 'join') { fx.clear(); await go('wait', waiting); } else if (scene === 'wait') waiting(); }
  else if (S.phase === 'play' && inRound && R.n !== S.round) begin();
  else if (S.phase === 'podium' && inRound && R.shown !== S.round) { R.shown = S.round; result(); }
  else if (scene === 'wait') waiting();
}

/* ---------- play ---------- */
async function begin() {
  const known = R.shown; R = { n: S.round, shown: known, hide: S.hide, startAt: S.startAt }; sync(3).then(() => { if (R.t0 === undefined || performance.now() < R.t0 - 700) R.t0 = undefined; });
  if (serverNow() - S.startAt > MAX_MS) { set('wait'); $('#wh').textContent = 'Round in play'; $('#wp').textContent = 'You missed this one. Look up at the big screen.'; return; }
  try { const d = JSON.parse(sessionStorage.getItem('stopped')); if (d?.room === room && d.round === R.n && !DEMO) { R.ms = d.ms; send(); return locked(); } } catch {}
  await go('play', () => { $('#digits').className = 'digits'; $('#digits').style.opacity = 0; $('#digits').innerHTML = [...'00.000'].map((c, i) => `<i class="gold ${c === '.' ? 'dot' : ''}" style="--i:${i}">${c}</i>`).join(''); R.dig = [...$('#digits').children]; $('#hint').textContent = 'Pop the bubble when you think 10 seconds have passed.'; $('#play').classList.remove('go'); $('#drum').classList.remove('pop'); bg.energy = 0.5; bg.dark = 0.3; });
}
// The phone times itself from the shared GO moment, so a slow network cannot change anyone's score.
function zero() { if (R.t0 === undefined) R.t0 = performance.now() + (R.startAt - serverNow()); return R.t0; }
$('#drum').addEventListener('pointerdown', (e) => {
  const stamp = e.timeStamp > 0 && Math.abs(performance.now() - e.timeStamp) < 1000 ? e.timeStamp : performance.now(); if (scene !== 'play' || busy || R.ms) return;
  const ms = Math.round(stamp - zero()); if (ms < 700) { if (ms < 0) hit(e.currentTarget, e.clientX, e.clientY); return; } if (ms > MAX_MS) return;
  R.ms = ms; try { sessionStorage.setItem('stopped', JSON.stringify({ room, round: R.n, ms })); } catch {}
  e.currentTarget.classList.add('pop'); sound.pop(); sound.drum(0.5); buzz([40, 30, 90]); fx.drops(e.clientX, e.clientY, 60, 2.6); fx.ring(fx.W / 2, fx.H / 2, { to: 120, w: 3 }); fx.burst(e.clientX, e.clientY, { n: 160, power: 2.2 }); document.body.classList.remove('shake'); void document.body.offsetWidth; document.body.classList.add('shake'); send(); const n = R.n; setTimeout(() => R.n === n && locked(), 330);
});
$('#drum').addEventListener('contextmenu', (e) => e.preventDefault());
async function send() { const { ms, n } = R; for (let i = 0; i < 9; i++) { try { await post('stop', { room, id: me.id, key: me.key, round: n, ms }); return; } catch (x) { if (x.status && x.status < 500) { if (R.n === n) $('#say').textContent = x.message; return; } await wait(500 + i * 250); } } if (R.n === n) $('#say').textContent = 'We could not send your time. Check your connection.'; }
const WORDS = (o) => (o === 0 ? 'Exactly ten. Unbelievable!' : o < 30 ? 'A hair away. Incredible!' : o < 100 ? 'So close. That could win it!' : o < 300 ? 'Very sharp timing!' : o < 700 ? 'Good instinct!' : o < 1500 ? 'Not bad at all!' : 'Brave guess!');
function locked() { // the clicked time, straight away
  const off = R.ms - TARGET, o = Math.abs(off); $('#lh').textContent = 'Your time'; $('#say').textContent = WORDS(o) + ' Eyes on the big screen.';
  $('#shot').innerHTML = `${stars(9)}<span class="puff ms">${jelly(secs(R.ms))}</span><span class="of">${off ? offBy(off) + ' s from ten' : 'Perfect 10'}</span>`; set('lock');
  sound.place(); const { W, H } = fx; fx.ring(W / 2, H * 0.45, { to: 100, w: 2 }); fx.burst(W / 2, H * 0.45, { n: 150, power: 1.8 }); crackers.light(80); if (o < 300) { fx.goldRain(120); for (let i = 0; i < 4; i++) fx.after(i * 350, () => fx.firework()); }
}

/* ---------- result ---------- */
async function result() {
  const round = S.round, t = performance.now(); let full; for (let i = 0; i < 6 && !full; i++) try { full = await get('state', { room }); } catch { await wait(700); } if (!full) return;
  const all = rank(full.players.filter((p) => p.at < full.startAt), full.scores), mine = all.find((r) => r.id === me.id);
  if (mine) await wait(Math.max(0, 16500 - (performance.now() - t))); // let the big screen reveal the winner first
  if (S.round !== round || S.phase !== 'podium') return; const top = mine && mine.rank <= 3, nth = (n) => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  await go('rank', () => { bg.energy = top ? 1 : 0.2; bg.dark = top ? 0.1 : 0.22; $('#rank').className = `s${top ? ' win w' + mine.rank : ' lose'}`; $('#rank').innerHTML = top
    ? `<div class="sun"></div><h1 class="big puff">${jelly(['Champion!', 'Second place!', 'Third place!'][mine.rank - 1])}</h1><div class="hero">${stars(11)}<div class="star">${cheerGoat(mine.rank)}</div></div><p class="pos puff"><span class="gold">${nth(mine.rank)}</span></p><p class="res glass">${secs(mine.ms)}<small>${mine.off ? offBy(mine.off) + ' s from ten' : 'Perfect 10'}</small></p><p class="say">Out of ${all.length} players. Show everyone at your table!</p>`
    : `${sadGoat()}<h1 class="big puff">${jelly('Try again')}<br>${jelly('next time!')}</h1>${mine ? `<p class="res glass">${secs(mine.ms)}<small>You came ${nth(mine.rank)} out of ${all.length}</small></p>` : ''}<p class="say">${mine ? (Math.abs(mine.off) < 300 ? 'That was so close. ' : 'Thanks for playing. ') : 'You did not stop the clock this time. '}Stay here for the next round.</p>`; });
  if (top) {
    crackers.light(90); buzz([60, 60, 60, 60, 200]); sound.fanfare(); const { W, H } = fx, on = () => scene === 'rank' && S.round === round; fx.cannon(0, H, -1.1, 130); fx.cannon(W, H, -2.04, 130); fx.goldRain(180);
    fx.after(1050, () => { const c = $('#rank .star')?.getBoundingClientRect(); if (!c || !on()) return; sound.crown(1); buzz([30, 40, 90]); fx.burst(c.left + c.width / 2, c.top + c.height * 0.15, { n: 180, power: 1.8 }); fx.ring(c.left + c.width / 2, c.top + c.height * 0.15, { to: 90, w: 2 }); });
    let n = 0; const show = () => { if (!on()) return; fx.firework(); if (n % 9 === 8) crackers.light(90); if (n % 8 === 7) { fx.goldRain(120); fx.drops(W / 2, H * 0.4, 20, 2); } n++; fx.after(n < 16 ? 520 : 1300, show); }; show();
  } else { sound.sad(); fx.drops(fx.W / 2, fx.H * 0.35, 16, 1.2); }
}

/* ---------- every frame ---------- */
let nextFire = 1200;
function ambient(now) {
  if (document.body.classList.contains('lite')) return;
  if (Math.random() < 0.028) back.petal(); const calm = scene === 'play';
  if (now > nextFire) { nextFire = now + (calm ? 4000 : 1700) + Math.random() * 1500; back.firework(undefined, (0.06 + Math.random() * 0.4) * back.H, 0.75); }
}
function frame(now) {
  requestAnimationFrame(frame); bg.frame(now); ambient(now); back.frame(now); fx.frame(now);
  if (scene !== 'play' || busy) return; const el = now - zero(), D = $('#digits');
  if (el < 0) { const n = Math.ceil(-el / 1000), w = n > 3 ? 'Ready' : String(n); if (R.said !== w) { R.said = w; boom(w, n > 3 ? 'w' : ''); if (n <= 3) { sound.count(n); buzz(35); setTimeout(() => { fx.burst(fx.W / 2, fx.H * 0.6, { n: 60, power: 1.6 }); fx.drops(fx.W / 2, fx.H * 0.6, 14, 1.6); }, 130); } } return; }
  if (R.said !== 'go') { R.said = 'go'; if (el < 1200) { boom('Go!', 'g'); crackers.light(75); setTimeout(() => boom(''), 1100); fx.drops(fx.W / 2, fx.H / 2, 30, 2.4); sound.go(); buzz(120); fx.ring(fx.W / 2, fx.H * 0.42, { to: 140, w: 4 }); } else boom(''); $('#play').classList.add('go'); }
  if (R.ms) return;
  if (el > MAX_MS) { R.ms = 0; if (scene === 'play') { set('wait'); $('#wh').textContent = "Time's up"; $('#wp').textContent = 'You did not stop the clock. Look up at the big screen.'; } return; }
  if (R.hide && el > 3000) { if (!D.classList.contains('veil')) { D.style.opacity = 1; D.classList.add('veil'); $('#hint').textContent = 'Keep counting in your head. Pop it at ten.'; sound.pop(); const b = D.getBoundingClientRect(); for (let i = 0; i < 5; i++) fx.drops(b.left + (b.width * (i + 0.5)) / 5, b.top + b.height / 2, 7, 0.8); } return; }
  D.style.opacity = 1; const s = secs(el).padStart(6, '0'); for (let i = 0; i < 6; i++) if (R.dig[i].textContent !== s[i]) R.dig[i].textContent = s[i];
}
let demoRoom; async function demo() { const r = await post('create'); demoRoom = r.state.code; const host = r.host; bots(demoRoom, 18, { every: 120 }); setTimeout(async () => { for (;;) { await post('start', { room: demoRoom, host }); await wait(8000 + MAX_MS + 1500); await post('podium', { room: demoRoom, host }); await wait(32000); await post('next', { room: demoRoom, host }); await wait(5000); } }, 6500); }
document.fonts.load('900 40px Display', '0123').finally(() => requestAnimationFrame(frame)); document.fonts.load('900 40px Han', '福'); resume();
const lockScreen = () => navigator.wakeLock?.request('screen').catch(() => {}); document.addEventListener('pointerdown', lockScreen, { once: true }); document.addEventListener('visibilitychange', () => { if (!document.hidden) lockScreen(); });
