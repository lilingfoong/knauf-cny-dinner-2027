// Game rules and API, shared by the Netlify function, the local server and demo mode.
//
// Storage is append-only and everything lives in the KEY, so one list() call returns
// the whole room and no two phones ever overwrite each other:
//   ROOM/r/<seq>/<room json>      written by the host only, highest seq wins
//   ROOM/p/<player>/<json>        one per player
//   ROOM/s/<round>/<player>/<ms>/<received at>
//   ROOM/k/<player>               removed by the host

export const TARGET = 10000;      // aim for 10.000 s
export const MAX_MS = 20000;      // the clock gives up here
export const LEAD_MS = 8000;      // host presses start -> GO
export const REVEAL_MS = 11500;   // stopped times stay sealed until here

const enc = (o) => {
  const b = new TextEncoder().encode(JSON.stringify(o));
  let s = ''; for (const c of b) s += String.fromCharCode(c);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const dec = (t) => {
  const s = atob(t.replace(/-/g, '+').replace(/_/g, '/'));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(s, (c) => c.charCodeAt(0))));
};
export const rand = (n, set = 'abcdefghijkmnpqrstuvwxyz23456789') => {
  const a = crypto.getRandomValues(new Uint32Array(n));
  return Array.from(a, (x) => set[x % set.length]).join('');
};
export const clean = (v, max) =>
  Array.from(String(v ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e]/g, ' ').replace(/\s+/g, ' ').trim())
    .slice(0, max).join('');

export class Oops extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }

/** Closest to 10 s first. An exact tie goes to whoever joined first. */
export function rank(players, scores) {
  const by = new Map(players.map((p) => [p.id, p]));
  return scores.filter((s) => by.has(s.id))
    .map((s) => ({ ...by.get(s.id), ms: s.ms, off: s.ms - TARGET }))
    .sort((a, b) => Math.abs(a.off) - Math.abs(b.off) || a.at - b.at)
    .map((s, i) => ({ ...s, rank: i + 1 }));
}

export function createGame(store, clock = () => Date.now()) {
  async function load(code) {
    code = String(code || '').toUpperCase();
    if (!/^[A-Z0-9]{4}$/.test(code)) throw new Oops('That game code is not valid.', 404);
    let room = null, seq = -1;
    const players = new Map(), scores = [], kicked = new Set();
    for (const key of await store.list(code + '/')) {
      const [, kind, a, b, c, d] = key.split('/');
      if (kind === 'r' && +a > seq) { seq = +a; room = dec(b); }
      else if (kind === 'p') players.set(a, { id: a, ...dec(b) });
      else if (kind === 's') scores.push({ round: +a, id: b, ms: +c, at: +d });
      else if (kind === 'k') kicked.add(a);
    }
    if (!room) throw new Oops('We could not find that game. Check the code on the big screen.', 404);
    return { code, seq, room, players, scores, kicked };
  }
  const saveRoom = (code, seq, room) => store.put(`${code}/r/${String(seq).padStart(6, '0')}/${enc(room)}`);

  function full(g) {
    const { host, ...room } = g.room;
    const first = new Map();
    for (const s of g.scores) {
      if (s.round !== room.round) continue;
      const o = first.get(s.id);
      if (!o || s.at < o.at) first.set(s.id, s);
    }
    return {
      code: g.code, v: g.seq, now: clock(), ...room,
      players: [...g.players.values()].filter((p) => !g.kicked.has(p.id))
        .map(({ key, ...p }) => p).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)),
      scores: [...first.values()].filter((s) => !g.kicked.has(s.id)).map(({ id, ms, at }) => ({ id, ms, at })),
    };
  }
  // Phones poll this one, so it stays tiny however many people join.
  function lite(g) {
    const { host, ...room } = g.room;
    let count = 0; for (const id of g.players.keys()) if (!g.kicked.has(id)) count++;
    return { code: g.code, v: g.seq, now: clock(), ...room, count, kicked: [...g.kicked] };
  }
  async function asHost(body) {
    const g = await load(body.room);
    if (!body.host || body.host !== g.room.host) throw new Oops('Only the host screen can do that.', 403);
    return g;
  }
  async function change(g, patch) {
    g.room = { ...g.room, ...patch }; g.seq += 1;
    await saveRoom(g.code, g.seq, g.room);
    return full(g);
  }

  const actions = {
    async create() {
      for (let i = 0; i < 6; i++) {
        const code = rand(4, 'ACDEFGHJKLMNPQRTUVWXY34679');
        if ((await store.list(code + '/')).length) continue;
        const host = rand(24);
        const g = { code, seq: 0, room: { host, phase: 'lobby', round: 1, startAt: 0, hide: true }, players: new Map(), scores: [], kicked: new Set() };
        await saveRoom(code, 0, g.room);
        return { host, state: full(g) };
      }
      throw new Oops('Could not open a room. Please try again.', 503);
    },
    async join(b) {
      const name = clean(b.name, 20), company = clean(b.company, 24);
      if (!name) throw new Oops('Please enter your name.');
      if (!company) throw new Oops('Please enter your company name.');
      const g = await load(b.room);
      if (g.players.size >= 900) throw new Oops('This game is full.');
      const same = [...g.players.values()].some((p) => !g.kicked.has(p.id) &&
        p.name.toLowerCase() === name.toLowerCase() && p.company.toLowerCase() === company.toLowerCase());
      if (same) throw new Oops('That name is already in the game. Add an initial so we can tell you apart.');
      const id = rand(8), key = rand(16), at = clock();
      await store.put(`${g.code}/p/${id}/${enc({ name, company, at, key })}`);
      return { id, key, name, company, at, room: g.code };
    },
    async stop(b) {
      const g = await load(b.room), p = g.players.get(String(b.id));
      if (!p || p.key !== b.key || g.kicked.has(p.id)) throw new Oops('You are not in this game any more.', 403);
      if (+b.round !== g.room.round || !g.room.startAt) throw new Oops('That round is over.', 409);
      const had = g.scores.filter((s) => s.id === p.id && s.round === g.room.round).sort((x, y) => x.at - y.at)[0];
      if (had) return { ms: had.ms };
      const ms = Math.round(+b.ms), at = clock(), real = at - g.room.startAt;
      if (!(ms > 0 && ms <= MAX_MS)) throw new Oops('That time is not valid.');
      // The phone measures its own tap, so slow wifi never costs anyone. The server only checks it is plausible.
      if (ms > real + 1000 || real - ms > 12000 || p.at >= g.room.startAt) throw new Oops('That time could not be accepted.', 409);
      await store.put(`${g.code}/s/${g.room.round}/${p.id}/${ms}/${at}`);
      return { ms };
    },
    async start(b) {
      const g = await asHost(b);
      if (g.room.phase !== 'lobby') return full(g);
      return change(g, { phase: 'play', startAt: clock() + LEAD_MS, hide: b.hide !== false });
    },
    async podium(b) {
      const g = await asHost(b);
      return g.room.phase === 'podium' ? full(g) : change(g, { phase: 'podium' });
    },
    async next(b) {
      const g = await asHost(b);
      return change(g, { phase: 'lobby', round: g.room.round + 1, startAt: 0 });
    },
    async kick(b) {
      const g = await asHost(b);
      if (g.players.has(b.id)) { await store.put(`${g.code}/k/${b.id}`); g.kicked.add(b.id); }
      return full(g);
    },
  };

  return {
    async call(action, body = {}) {
      if (action === 'time') return { now: clock() };
      if (action === 'state') { const g = await load(body.room); return body.lite ? lite(g) : full(g); }
      if (!Object.hasOwn(actions, action)) throw new Oops('Not found', 404);
      return actions[action](body);
    },
    /** Web-standard Request -> Response */
    async handle(req) {
      const url = new URL(req.url), action = url.pathname.split('/').pop();
      const headers = { 'content-type': 'application/json', 'cache-control': 'no-store' };
      try {
        const read = action === 'state' || action === 'time';
        if (read !== (req.method === 'GET')) throw new Oops('Method not allowed', 405);
        let body;
        if (read) body = Object.fromEntries(url.searchParams);
        else { try { body = await req.json(); } catch { throw new Oops('Bad request'); } }
        const out = await this.call(action, body || {});
        // One shared copy per second at the CDN: 300 phones cost about the same as one.
        if (action === 'state') headers['netlify-cdn-cache-control'] = 'public, s-maxage=1';
        return new Response(JSON.stringify(out), { headers });
      } catch (e) {
        const known = e instanceof Oops;
        if (!known) console.error(e);
        return new Response(JSON.stringify({ error: known ? e.message : 'Something went wrong. Please try again.' }), { status: known ? e.status : 500, headers });
      }
    },
  };
}

export function memoryStore() {
  const keys = new Set();
  return {
    async list(prefix) { const o = []; for (const k of keys) if (k.startsWith(prefix)) o.push(k); return o; },
    async put(k) { keys.add(k); },
  };
}
