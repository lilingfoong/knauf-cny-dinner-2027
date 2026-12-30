// Runs the game on a Firebase Realtime Database, straight from the browser (plain REST, no SDK).
// Everything lives under /tenseconds, so it never touches other data in the project.
// Phones poll instead of holding a connection open, which keeps clear of the free plan's connection limit.
import { rand, clean, Oops, LEAD_MS, MAX_MS } from './game.js';

/** "https://my-app-default-rtdb.asia-southeast1.firebasedatabase.app/" -> "my-app-default-rtdb.asia-southeast1" */
export function dbId(text) {
  const t = String(text || '').trim().toLowerCase().replace(/^https?:\/\//, '').split(/[/?#]/)[0], a = t.match(/^([a-z0-9-]+)\.firebaseio\.com$/), b = t.match(/^([a-z0-9-]+\.[a-z0-9-]+)\.firebasedatabase\.app$/);
  if (a) return a[1]; if (b) return b[1]; return /^[a-z0-9-]{4,}(\.[a-z]+-[a-z]+[0-9]+)?$/.test(t) ? t : '';
}
const NOW = { '.sv': 'timestamp' }, seqKey = (n) => 's' + String(n).padStart(4, '0');

export function firebaseGame(id) {
  const base = `https://${id}${id.includes('.') ? '.firebasedatabase.app' : '.firebaseio.com'}/tenseconds`; let offset = 0;
  const now = () => Date.now() + offset;
  async function req(path, method = 'GET', body, query = '') {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 8000); let r;
    try { r = await fetch(`${base}${path}.json${query}`, { method, cache: 'no-store', signal: ctl.signal, body: body === undefined ? undefined : JSON.stringify(body) }); } catch { throw new Error('No connection. Trying again…'); } finally { clearTimeout(to); }
    if (r.status === 401 || r.status === 403) throw new Oops('Firebase did not allow this. Check that the rules are published.', 403);
    if (r.status === 404) throw new Oops('That Firebase database was not found. Check the link.', 404);
    if (!r.ok) throw new Error('Firebase is busy. Trying again…'); return r.json();
  }
  const write = (o) => req('', 'PATCH', o, '?print=silent').catch((e) => { if (e instanceof SyntaxError) return null; throw e; });
  const code = (c) => { c = String(c || '').toUpperCase(); if (!/^[A-Z0-9]{4}$/.test(c)) throw new Oops('That game code is not valid.', 404); return c; };
  const latest = (r) => { const k = Object.keys(r || {}).sort().pop(); if (!k) throw new Oops('We could not find that game. Check the code on the big screen.', 404); return { v: +k.slice(1), ...r[k] }; };
  function full(c, g) {
    const room = latest(g.r), gone = g.k || {}, S = (g.s || {})['r' + room.round] || {};
    return { code: c, now: now(), ...room, players: Object.entries(g.p || {}).filter(([i]) => !gone[i]).map(([i, p]) => ({ id: i, ...p })).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)), scores: Object.entries(S).filter(([i]) => !gone[i]).map(([i, s]) => ({ id: i, ms: s.ms, at: s.at })) };
  }
  const load = async (c) => { const g = await req(`/games/${code(c)}`); if (!g) latest(null); return full(code(c), g); };
  async function change(b, patch) { const s = await load(b.room), n = s.v + 1, room = { phase: s.phase, round: s.round, startAt: s.startAt, hide: s.hide, ...patch }; await write({ [`games/${s.code}/r/${seqKey(n)}`]: room, [`proof/${s.code}/${seqKey(n)}`]: b.host }); return { ...s, ...room, v: n, scores: room.round === s.round ? s.scores : [] }; }
  let extra = { at: 0, count: 0, kicked: [] };
  const act = {
    async state(b) {
      const c = code(b.room); if (!b.lite) return load(c);
      const room = latest(await req(`/games/${c}/r`, 'GET', undefined, '?orderBy="$key"&limitToLast=1'));
      if (Date.now() - extra.at > 6000) { extra.at = Date.now(); const [p, k] = await Promise.all([req(`/games/${c}/p`, 'GET', undefined, '?shallow=true'), req(`/games/${c}/k`, 'GET', undefined, '?shallow=true')]).catch(() => [null, null]); if (p) { const kicked = Object.keys(k || {}); extra = { at: Date.now(), kicked, count: Object.keys(p).filter((i) => !kicked.includes(i)).length }; } }
      return { code: c, now: now(), ...room, count: extra.count, kicked: extra.kicked };
    },
    async create() {
      for (let i = 0; i < 6; i++) { const c = rand(4, 'ACDEFGHJKLMNPQRTUVWXY34679'); if (await req(`/games/${c}/r`, 'GET', undefined, '?shallow=true')) continue; const host = rand(24), room = { phase: 'lobby', round: 1, startAt: 0, hide: true }; await write({ [`hosts/${c}`]: host, [`games/${c}/r/${seqKey(0)}`]: room, [`proof/${c}/${seqKey(0)}`]: host }); return { host, state: { code: c, v: 0, now: now(), ...room, players: [], scores: [] } }; }
      throw new Oops('Could not open a room. Please try again.', 503);
    },
    async join(b) {
      const name = clean(b.name, 20), company = clean(b.company, 24); if (!name) throw new Oops('Please enter your name.'); if (!company) throw new Oops('Please enter your company name.');
      const s = await load(b.room), low = (x) => x.toLowerCase(); if (s.players.length >= 900) throw new Oops('This game is full.'); if (s.players.some((p) => low(p.name) === low(name) && low(p.company) === low(company))) throw new Oops('That name is already in the game. Add an initial so we can tell you apart.');
      const pid = rand(8), key = rand(16); await write({ [`games/${s.code}/p/${pid}`]: { name, company, at: NOW }, [`keys/${s.code}/${pid}`]: key }); const p = await req(`/games/${s.code}/p/${pid}`); return { id: pid, key, name, company, at: p.at, room: s.code };
    },
    async stop(b) {
      const c = code(b.room), ms = Math.round(+b.ms), at = `games/${c}/s/r${+b.round}/${b.id}`; if (!(ms > 0 && ms <= MAX_MS)) throw new Oops('That time is not valid.');
      const room = latest(await req(`/games/${c}/r`, 'GET', undefined, '?orderBy="$key"&limitToLast=1')), rs = b.round === room.round && room.startAt ? room : null; if (!rs) throw new Oops('That round is over.', 409);
      const had = await req(`/${at}`); if (had) return { ms: had.ms };
      const all = await req(`/games/${c}/r`), q = Object.keys(all).sort().find((k) => all[k].round === +b.round && all[k].startAt);
      try { await write({ [at]: { ms, at: NOW, q }, [`proof2/${c}/r${+b.round}/${b.id}`]: b.key }); } catch (e) { if (e.status !== 403) throw e; const got = await req(`/${at}`); if (got) return { ms: got.ms }; throw new Oops('That time could not be accepted.', 409); } return { ms };
    },
    async start(b) { const s = await load(b.room); return s.phase !== 'lobby' ? s : change(b, { phase: 'play', startAt: Math.round(now() + LEAD_MS), hide: b.hide !== false }); },
    async podium(b) { const s = await load(b.room); return s.phase === 'podium' ? s : change(b, { phase: 'podium' }); },
    async next(b) { const s = await load(b.room); return change(b, { phase: 'lobby', round: s.round + 1, startAt: 0 }); },
    async kick(b) { const c = code(b.room); await write({ [`games/${c}/k/${b.id}`]: true, [`proof/${c}/k${b.id}`]: b.host }); return load(c); },
  };
  return {
    id, call: (a, b = {}) => act[a](b),
    /** Firebase stamps the time itself; the best of a few tries tells us how far off this device's clock is. */
    async sync(n = 3) { const me = '/clock/' + rand(10); let best = Infinity, last; for (let i = 0; i < n; i++) try { const a = performance.now(), w = Date.now(); await req(me, 'PUT', NOW); const rtt = performance.now() - a, t = await req(me); if (rtt < best) { best = rtt; offset = t - (w + rtt / 2); } } catch (e) { last = e; } if (best === Infinity) throw last; return offset; },
  };
}
