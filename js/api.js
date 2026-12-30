// Talks to the server. In demo mode the same rules run inside the browser with pretend players.
import { createGame, memoryStore, TARGET } from './game.js';
export const DEMO = !!window.__DEMO__ || new URLSearchParams(location.search).has('demo');
import { CONFIG } from './config.js';
import { dbId, firebaseGame } from './firebase.js';
const DBKEY = 'ten-seconds-db';
export const FIREBASE = !DEMO && CONFIG.server === 'firebase'; export { dbId };
let local, fire; if (DEMO) local = createGame(memoryStore());

async function http(action, body, get) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch(`/api/${action}` + (get ? '?' + new URLSearchParams(body) : ''), get ? { signal: ctl.signal } : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal });
    let j; try { j = await r.json(); } catch { throw new Error('Cannot reach the game server.'); }
    if (!r.ok) throw Object.assign(new Error(j.error || 'Something went wrong.'), { status: r.status });
    return j;
  } catch (e) { if (e.status || e.message.startsWith('Cannot')) throw e; throw new Error('No connection. Trying again…'); } finally { clearTimeout(to); }
}
const direct = () => { if (local) return local; if (!FIREBASE) return null; if (!fire) throw Object.assign(new Error('Please scan the QR code on the big screen to join.'), { status: 400 }); return fire; };
export const post = async (a, b = {}) => direct()?.call(a, b) ?? http(a, b);
export const get = async (a, b = {}) => direct()?.call(a, b) ?? http(a, b, true);
export const dbName = () => fire?.id || '';
export function connect(id) { fire = id ? firebaseGame(id) : null; try { id ? localStorage.setItem(DBKEY, id) : localStorage.removeItem(DBKEY); } catch {} }
export const testDb = async (id) => { await firebaseGame(id).sync(1); connect(id); };
if (FIREBASE) { const q = new URLSearchParams(location.search).get('db'); let keep; try { keep = localStorage.getItem(DBKEY); } catch {} const id = q === 'reset' ? '' : dbId(q) || dbId(CONFIG.firebase) || dbId(keep); connect(id); }

let offset = 0;
export const serverNow = () => Date.now() + offset;
export async function sync(n = 4) {
  if (local) return; if (FIREBASE) { if (fire) offset = await fire.sync(n).catch(() => offset); return; } let best = Infinity;
  for (let i = 0; i < n; i++) try { const a = performance.now(), { now } = await get('time'), rtt = performance.now() - a; if (rtt < best) { best = rtt; offset = now + rtt / 2 - Date.now(); } } catch {}
}

const NAMES = ['Wei Ling', 'Marcus Tan', 'Aisha', 'Jun Hao', 'Priya', 'Benjamin', 'Hui Min', 'Farid', 'Chloe Lim', 'Darren', 'Siti', 'Raj', 'Xin Yi', 'Kelvin', 'Nurul', 'Jasper', '美玲', 'Desmond', 'Grace Ong', 'Hafiz', 'Li Ting', 'Vikram', 'Amanda', 'Zhi Hao', 'Sophie', 'Iskandar', 'Mei Fen', 'Terence', 'Kavitha', 'Bryan', '志明', 'Rachel'];
const FIRMS = ['Sunrise Build', 'Harbour Works', 'Orchid Interiors', 'Lion Contracts', 'Jade & Co', 'Eastlink'];
export function bots(room, count = 28, { every = 260 } = {}) {
  const mine = []; let i = 0, done = 0;
  const j = setInterval(async () => { if (i >= count) return clearInterval(j); const n = i++; try { mine.push(await post('join', { room, name: NAMES[n % 32] + (n >= 32 ? ' ' + (1 + (n / 32 | 0)) : ''), company: FIRMS[n % 6] })); } catch {} }, every);
  setInterval(async () => {
    const s = await get('state', { room, lite: 1 }); if (s.phase !== 'play' || done === s.round) return; done = s.round;
    mine.filter((m) => m.at < s.startAt).forEach((m) => { const g = (Math.random() + Math.random() + Math.random() - 1.5) * 1.5, ms = Math.round(TARGET + g * 1000 + (Math.random() < 0.1 ? 1800 : 0)); if (Math.random() < 0.02) return; setTimeout(() => post('stop', { room, id: m.id, key: m.key, round: s.round, ms }).catch(() => {}), s.startAt - Date.now() + ms + 60); });
  }, 400);
}
