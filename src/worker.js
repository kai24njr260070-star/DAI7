// 第7審査局 〜七日間の審査〜 Cloudflare Workers + Durable Objects
// 1つの GameHub Durable Object が全部屋・ロビー・WebSocket をまとめて管理する。
import { DAYS, TOTAL_CASES } from './cases.js';

const ROOM_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const COLORS = ['#e2685a', '#4f9dde', '#e2a53a', '#7bc47f', '#b07fe0', '#e07fb0'];
const MAX_PLAYERS = 8;
const SPAWN = [[0, 0], [-16, 10], [16, 10], [-16, -8], [16, -8], [0, 16], [-24, 2], [24, 2]];
const EMPTY_ROOM_TTL = 120000;
const SOLO_EMPTY_TTL = 60000;
function makeToken() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}
const HAIRS = ['short', 'bob', 'twin', 'long', 'spiky', 'pony', 'bun'];
const ACCS = ['none', 'glasses', 'headphone', 'cat', 'cap', 'mask'];
const FITS = ['jacket', 'hoodie', 'coat'];
const FLAT = DAYS.flatMap((d) => d.cases);
const DAY_OFFSET = [];
{
  let n = 0;
  for (const d of DAYS) { DAY_OFFSET.push(n); n += d.cases.length; }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/ws') {
      const stub = env.HUB.get(env.HUB.idFromName('global'));
      return stub.fetch(req);
    }
    return env.ASSETS.fetch(req);
  },
};

function cleanName(v, fallback) {
  const s = String(v == null ? '' : v).trim().slice(0, 10);
  return s || fallback;
}
function clampInt(v, min, max, fallback) {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}
function cleanLook(l) {
  const o = l && typeof l === 'object' ? l : {};
  return {
    hair: HAIRS.includes(o.hair) ? o.hair : 'short',
    hairColor: clampInt(o.hairColor, 0, 7, 0),
    eye: clampInt(o.eye, 0, 5, 0),
    cloth: clampInt(o.cloth, 0, 5, 0),
    acc: ACCS.includes(o.acc) ? o.acc : 'none',
    skin: clampInt(o.skin, 0, 3, 0),
    fit: FITS.includes(o.fit) ? o.fit : 'jacket',
  };
}

function computeEnding(score) {
  let rank, title, text;
  if (score >= 12) {
    rank = 'S';
    title = '伝説の審査官';
    text = '最終日の夜、街の灯りがいつもよりきれいに見えた。あなたの判定に、迷いはなかった。';
  } else if (score >= 8) {
    rank = 'A';
    title = '有能な審査官';
    text = 'あなたは審査官として認められた。街には今日も、人間とAIが混ざり合って暮らしている。';
  } else if (score >= 4) {
    rank = 'B';
    title = '一人前の審査官';
    text = '少し間違えた日もあった。それでも、あなたは審査官として街を支えた。';
  } else {
    rank = 'C';
    title = '見習い審査官';
    text = '局長は苦笑いして言った。「人間らしさを測るのは、難しいだろう？」\nまた明日から、研修のやり直しだ。';
  }
  return { score, total: TOTAL_CASES, rank, title, text };
}

export class GameHub {
  constructor(state) {
    this.rooms = new Map(); // code -> room
    this.metas = new Map(); // ws -> { id, room }
    this.seq = 0;
    this.roomSeq = 0;
  }

  async fetch(req) {
    if ((req.headers.get('Upgrade') || '').toLowerCase() !== 'websocket') {
      return new Response('WebSocket only', { status: 400 });
    }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();
    this.metas.set(server, { id: null, room: null });
    server.addEventListener('message', (ev) => {
      try {
        this.onMessage(server, String(ev.data));
      } catch (e) {
        console.error('message error', e);
      }
    });
    const bye = () => this.onClose(server);
    server.addEventListener('close', bye);
    server.addEventListener('error', bye);
    this.send(server, { type: 'rooms', rooms: this.roomList() });
    return new Response(null, { status: 101, webSocket: client });
  }

  // ---------- helpers ----------
  send(ws, obj) {
    try { ws.send(JSON.stringify(obj)); } catch {}
  }
  currentCase(room) {
    return DAYS[room.state.day - 1].cases[room.state.caseIdx];
  }
  roomList() {
    return [...this.rooms.values()]
      .filter((r) => !r.solo)
      .map((r) => ({
        code: r.code,
        name: r.name,
        count: r.players.size,
        day: r.state.day,
        phase: r.state.phase,
        created: r.created,
      }))
      .sort((a, b) => b.created - a.created);
  }
  broadcastRooms() {
    const msg = { type: 'rooms', rooms: this.roomList() };
    for (const [ws, meta] of this.metas) {
      if (!meta.room) this.send(ws, msg);
    }
  }
  sendAll(room, msg) {
    const s = JSON.stringify(msg);
    for (const p of room.players.values()) {
      try { p.ws.send(s); } catch {}
    }
  }
  publicState(room) {
    const s = room.state;
    const day = DAYS[s.day - 1];
    let caseData = null;
    let queue = [];
    let entrantNo = 0;
    if (s.phase !== 'ending' && s.phase !== 'create' && s.phase !== 'movie') {
      const c = this.currentCase(room);
      caseData = { name: c.name, age: c.age, job: c.job, id: c.id, form: c.form, interview: c.interview };
      const idx = DAY_OFFSET[s.day - 1] + s.caseIdx;
      entrantNo = idx + 1;
      queue = [1, 2, 3].map((k) => FLAT[(idx + k) % FLAT.length].name);
    }
    return {
      queue,
      entrantNo,
      day: s.day,
      dayCount: DAYS.length,
      dayTitle: day.title,
      dayStory: day.story,
      caseIdx: s.caseIdx,
      caseCount: day.cases.length,
      totalCases: TOTAL_CASES,
      phase: s.phase,
      score: s.score,
      teamBonus: s.teamBonus,
      inspected: s.inspected,
      votes: Object.entries(s.votes || {}),
      caseData,
      lastResult: s.phase === 'result' ? s.lastResult : null,
      ending: s.phase === 'ending' ? computeEnding(s.score) : null,
      room: { code: room.code, name: room.name, solo: room.solo, max: MAX_PLAYERS },
      players: [...room.players.values()].map((p) => ({
        id: p.id, name: p.name, color: p.color, look: p.look, ready: p.ready, movieDone: p.movieDone,
      })),
    };
  }
  broadcastState(room) {
    this.sendAll(room, { type: 'state', state: this.publicState(room) });
  }
  broadcastPos(room) {
    this.sendAll(room, { type: 'pos', players: [...room.players.values()].map((p) => [p.id, p.x, p.y]) });
  }

  newRoom(name, pass, solo) {
    let code;
    do {
      code = '';
      for (let i = 0; i < 4; i++) code += ROOM_CHARS[Math.floor(Math.random() * ROOM_CHARS.length)];
    } while (this.rooms.has(code));
    const room = {
      code,
      name,
      pass,
      solo: !!solo,
      players: new Map(),
      seq: 0,
      created: ++this.roomSeq,
      timer: null,
      resume: new Map(),
      state: {
        day: 1, caseIdx: 0, phase: 'create', score: 0, teamBonus: 0,
        inspected: [], lastResult: null, votes: {},
      },
    };
    this.rooms.set(code, room);
    return room;
  }
  joinRoom(ws, room, name) {
    if (room.timer) { clearTimeout(room.timer); room.timer = null; }
    const phase = room.state.phase;
    const later = phase !== 'create' && phase !== 'movie';
    const id = 'p' + (++this.seq);
    const sp = SPAWN[room.seq % SPAWN.length];
    const color = COLORS[room.seq % COLORS.length];
    room.seq++;
    const p = {
      id, name, color, x: 240 + sp[0], y: 152 + sp[1], ws, token: makeToken(),
      look: cleanLook(null), ready: later, movieDone: later,
    };
    room.players.set(id, p);
    const meta = this.metas.get(ws);
    if (meta) { meta.id = id; meta.room = room.code; }
    this.send(ws, { type: 'joined', id, color, code: room.code, token: p.token });
    this.broadcastState(room);
    this.broadcastPos(room);
  }
  scheduleDelete(room) {
    if (room.timer) clearTimeout(room.timer);
    const ttl = room.solo ? SOLO_EMPTY_TTL : EMPTY_ROOM_TTL;
    room.timer = setTimeout(() => {
      if (room.players.size === 0) {
        this.rooms.delete(room.code);
        this.broadcastRooms();
      }
    }, ttl);
  }
  resolveVote(room) {
    const s = room.state;
    if (s.phase !== 'play') return false;
    const ids = [...room.players.keys()];
    if (ids.length === 0) return false;
    if (!ids.every((id) => s.votes[id])) return false;
    const vals = [...new Set(ids.map((id) => s.votes[id]))];
    if (vals.length !== 1) return false;
    const verdict = vals[0];
    const c = this.currentCase(room);
    const correct = verdict === c.verdict;
    if (correct) s.score++;
    const teamwork = ids.length >= 2 && s.inspected.length >= 3;
    if (teamwork) s.teamBonus++;
    const by = ids.map((id) => room.players.get(id).name).join('・');
    s.lastResult = { verdict, correct, answer: c.verdict, explanation: c.explanation, by, teamwork };
    s.votes = {};
    s.phase = 'result';
    return true;
  }
  checkReady(room) {
    const s = room.state;
    const ps = [...room.players.values()];
    if (ps.length === 0) return false;
    if (s.phase === 'create' && ps.every((p) => p.ready)) { s.phase = 'movie'; return true; }
    if (s.phase === 'movie' && ps.every((p) => p.movieDone)) { s.phase = 'intro'; return true; }
    return false;
  }
  leaveRoom(ws, keepResume) {
    const meta = this.metas.get(ws);
    if (!meta || !meta.room) return;
    const room = this.rooms.get(meta.room);
    const id = meta.id;
    meta.room = null;
    meta.id = null;
    if (!room) return;
    const p = room.players.get(id);
    if (p) {
      if (keepResume && p.token && room.state.phase !== 'ending') {
        // sudden disconnect: keep a snapshot so the player can quietly come back
        room.resume.set(p.token, { ...p, ws: null });
      } else if (p.token) {
        room.resume.delete(p.token);
      }
      room.players.delete(id);
      if (room.state.votes) delete room.state.votes[id];
      if (room.players.size === 0) {
        this.scheduleDelete(room);
      } else {
        if (room.state.phase === 'play') this.resolveVote(room);
        this.checkReady(room);
        this.broadcastState(room);
      }
    }
    this.broadcastRooms();
  }
  onClose(ws) {
    const meta = this.metas.get(ws);
    if (!meta) return;
    this.leaveRoom(ws, true);
    this.metas.delete(ws);
  }

  // ---------- messages ----------
  onMessage(ws, raw) {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    const meta = this.metas.get(ws);
    if (!meta || !m || typeof m !== 'object') return;

    if (m.type === 'rooms') {
      this.send(ws, { type: 'rooms', rooms: this.roomList() });
      return;
    }
    if (m.type === 'ping') {
      this.send(ws, { type: 'pong', t: Date.now() });
      return;
    }
    if (m.type === 'resume') {
      const code = String(m.code || '').toUpperCase().slice(0, 8);
      const token = String(m.token || '');
      const room = this.rooms.get(code);
      if (!room || !token) { this.send(ws, { type: 'resumeFail' }); return; }
      let p = null;
      for (const pl of room.players.values()) if (pl.token === token) { p = pl; break; }
      if (!p) {
        const snap = room.resume.get(token);
        if (snap) {
          room.resume.delete(token);
          p = { ...snap, ws };
          room.players.set(p.id, p);
        }
      }
      if (!p) { this.send(ws, { type: 'resumeFail' }); return; }
      if (p.ws && p.ws !== ws) {
        const oldMeta = this.metas.get(p.ws);
        if (oldMeta) { oldMeta.room = null; oldMeta.id = null; }
        try { p.ws.close(); } catch {}
      }
      p.ws = ws;
      if (room.timer) { clearTimeout(room.timer); room.timer = null; }
      meta.id = p.id;
      meta.room = room.code;
      this.send(ws, { type: 'resumed', id: p.id, color: p.color, code: room.code, token });
      this.broadcastState(room);
      this.broadcastPos(room);
      this.broadcastRooms();
      return;
    }
    if (m.type === 'solo') {
      this.leaveRoom(ws);
      const pn = cleanName(m.playerName, '審査官');
      const room = this.newRoom('ソロ審査', '', true);
      this.joinRoom(ws, room, pn);
      return;
    }
    if (m.type === 'createRoom') {
      this.leaveRoom(ws);
      const pn = cleanName(m.playerName, '審査官');
      const pass = String(m.pass == null ? '' : m.pass).trim().slice(0, 20);
      const rn = String(m.name == null ? '' : m.name).trim().slice(0, 12) || `${pn}の部屋`;
      if (!pass) { this.send(ws, { type: 'error', message: 'パスワードを決めてください' }); return; }
      const room = this.newRoom(rn, pass, false);
      this.joinRoom(ws, room, pn);
      this.broadcastRooms();
      return;
    }
    if (m.type === 'joinRoom') {
      const code = String(m.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
      const room = this.rooms.get(code);
      const pass = String(m.pass == null ? '' : m.pass).trim();
      if (!room || room.solo) { this.send(ws, { type: 'error', message: 'その部屋は見つかりません' }); return; }
      if (room.pass !== pass) { this.send(ws, { type: 'error', message: 'パスワードが違います' }); return; }
      if (room.players.size >= MAX_PLAYERS) { this.send(ws, { type: 'error', message: 'この部屋は満員です' }); return; }
      this.leaveRoom(ws);
      this.joinRoom(ws, room, cleanName(m.playerName, '審査官'));
      this.broadcastRooms();
      return;
    }
    if (m.type === 'leave') {
      this.leaveRoom(ws);
      this.send(ws, { type: 'rooms', rooms: this.roomList() });
      return;
    }

    // ---- in-room actions ----
    if (!meta.room) return;
    const room = this.rooms.get(meta.room);
    if (!room) return;
    const p = room.players.get(meta.id);
    if (!p) return;
    const s = room.state;

    if (m.type === 'appearance') {
      p.look = cleanLook(m.look);
      this.broadcastState(room);
    } else if (m.type === 'ready') {
      if (s.phase === 'create') {
        p.ready = true;
        this.checkReady(room);
        this.broadcastState(room);
        this.broadcastRooms();
      }
    } else if (m.type === 'movieDone') {
      if (s.phase === 'movie') {
        p.movieDone = true;
        this.checkReady(room);
        this.broadcastState(room);
        this.broadcastRooms();
      }
    } else if (m.type === 'move') {
      const x = Number(m.x), y = Number(m.y);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        p.x = Math.max(10, Math.min(470, x));
        p.y = Math.max(30, Math.min(294, y));
        this.broadcastPos(room);
      }
    } else if (m.type === 'inspect') {
      const key = String(m.key || '');
      const allowed = ['id', 'form', 'interview'];
      if ((s.phase === 'play' || s.phase === 'intro') && allowed.includes(key) && !s.inspected.includes(key)) {
        s.inspected.push(key);
        this.broadcastState(room);
      }
    } else if (m.type === 'vote') {
      if (s.phase !== 'play') return;
      s.votes[p.id] = m.verdict === 'ai' ? 'ai' : 'human';
      this.resolveVote(room);
      this.broadcastState(room);
      if (s.phase === 'result') this.broadcastRooms();
    } else if (m.type === 'next') {
      if (s.phase === 'intro') {
        s.phase = 'play';
      } else if (s.phase === 'result') {
        const day = DAYS[s.day - 1];
        if (s.caseIdx + 1 < day.cases.length) {
          s.caseIdx++;
          s.inspected = [];
          s.lastResult = null;
          s.votes = {};
          s.phase = 'play';
        } else if (s.day < DAYS.length) {
          s.day++;
          s.caseIdx = 0;
          s.inspected = [];
          s.lastResult = null;
          s.votes = {};
          s.phase = 'intro';
        } else {
          s.phase = 'ending';
          s.inspected = [];
          s.lastResult = null;
          s.votes = {};
        }
      } else if (s.phase === 'ending') {
        s.day = 1;
        s.caseIdx = 0;
        s.score = 0;
        s.teamBonus = 0;
        s.inspected = [];
        s.lastResult = null;
        s.votes = {};
        s.phase = 'intro';
      }
      this.broadcastState(room);
      this.broadcastRooms();
    }
  }
}
