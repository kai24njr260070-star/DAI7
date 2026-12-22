// 第7審査局 〜七日間の審査〜 クライアント (ドット絵・キャラクリ・ムービー・ロビー)
const W = 480, H = 300;
const FONT = '"DotGothic16","MS Gothic",monospace';

const canvas = document.getElementById('cv');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const BOUNDS = { minX: 22, maxX: 458, minY: 50, maxY: 286 };
const SPEED = 125;
const RAD = 7;
const SOLIDS = [
  { x: 27, y: 50, w: 26, h: 26 },     // plant
  { x: 418, y: 56, w: 46, h: 46 },    // cabinet
  { x: 164, y: 50, w: 152, h: 36 },   // counter window
  { x: 40, y: 140, w: 148, h: 72 },   // document desk
  { x: 294, y: 148, w: 148, h: 62 },  // stamp table
];
const SPOTS = [
  { id: 'interview', kind: 'interview', x: 240, y: 42, stand: { x: 240, y: 122 }, r: 86, label: '申請者と話す' },
  { id: 'doc-id', kind: 'doc', doc: 'id', x: 80, y: 167, stand: { x: 80, y: 228 }, r: 86, label: '本人確認書類を見る' },
  { id: 'doc-form', kind: 'doc', doc: 'form', x: 140, y: 167, stand: { x: 140, y: 228 }, r: 86, label: '申請書を見る' },
  { id: 'stamp-human', kind: 'stamp', verdict: 'human', x: 336, y: 176, stand: { x: 336, y: 234 }, r: 86, label: '「人間」の判子を押す' },
  { id: 'stamp-ai', kind: 'stamp', verdict: 'ai', x: 398, y: 176, stand: { x: 398, y: 234 }, r: 86, label: '「AI」の判子を押す' },
];
const PUFFS = [];
let lastPuff = 0;
const CHIPS = [['id', '本人確認'], ['form', '申請書'], ['interview', '面接']];

// ---------- avatar data ----------
const HAIRS = [
  { id: 'short', label: 'ショート' },
  { id: 'bob', label: 'ボブ' },
  { id: 'twin', label: 'ツイン' },
  { id: 'long', label: 'ロング' },
  { id: 'spiky', label: 'ツンツン' },
  { id: 'pony', label: 'ポニーテール' },
  { id: 'bun', label: 'おだんご' },
];
const HAIR_COLORS = [
  ['#33313d', '#4c4a5a'],
  ['#6b4226', '#8f5c38'],
  ['#e8c16a', '#f7de9a'],
  ['#ef8fb0', '#ffb7cf'],
  ['#5f9fe0', '#9cc8f5'],
  ['#c9cedb', '#ffffff'],
  ['#e8803a', '#f7a565'],
  ['#8a5fc0', '#b08ae0'],
];
const EYE_COLORS = [
  ['#5a3a24', '#8a5a38'],
  ['#2f6fb0', '#6aa7e0'],
  ['#c0392b', '#e86a58'],
  ['#2f8a5c', '#5cc188'],
  ['#b8862b', '#e2b24a'],
  ['#7a4fa8', '#a982d6'],
];
const SKIN_TONES = ['#f6cfae', '#eab68f', '#c98d63', '#8f5f42'];
const CLOTH_COLORS = [
  ['#2f4166', '#23304d'],
  ['#b8473f', '#8f342e'],
  ['#3d8a5a', '#2c6843'],
  ['#7a529e', '#5a3b78'],
  ['#d19a35', '#a4761f'],
  ['#3f8fb0', '#2f6c87'],
];
const ACCS = [
  { id: 'none', label: 'なし' },
  { id: 'glasses', label: 'めがね' },
  { id: 'headphone', label: 'ヘッドホン' },
  { id: 'cat', label: 'ねこみみ' },
  { id: 'cap', label: 'キャップ' },
  { id: 'mask', label: 'マスク' },
];
const FITS = [
  { id: 'jacket', label: 'ジャケット' },
  { id: 'hoodie', label: 'パーカー' },
  { id: 'coat', label: 'ロングコート' },
];
const PRESETS = [
  { label: 'かわいい', look: { hair: 'twin', hairColor: 3, eye: 1, cloth: 5, acc: 'cat', skin: 0, fit: 'hoodie' } },
  { label: 'クール', look: { hair: 'spiky', hairColor: 0, eye: 2, cloth: 0, acc: 'none', skin: 1, fit: 'jacket' } },
  { label: 'おちゃめ', look: { hair: 'bob', hairColor: 6, eye: 3, cloth: 4, acc: 'headphone', skin: 0, fit: 'hoodie' } },
  { label: 'しずか', look: { hair: 'long', hairColor: 1, eye: 0, cloth: 2, acc: 'glasses', skin: 2, fit: 'coat' } },
];
const DEFAULT_LOOK = { hair: 'short', hairColor: 0, eye: 0, cloth: 0, acc: 'none', skin: 0, fit: 'jacket' };
function randLook() {
  const pick = (n) => Math.floor(Math.random() * n);
  return {
    hair: HAIRS[pick(HAIRS.length)].id,
    hairColor: pick(HAIR_COLORS.length),
    eye: pick(EYE_COLORS.length),
    cloth: pick(CLOTH_COLORS.length),
    acc: ACCS[pick(ACCS.length)].id,
    skin: pick(SKIN_TONES.length),
    fit: FITS[pick(FITS.length)].id,
  };
}
function visitorLook(c) {
  const n = c.name.length;
  const fs = ['jacket', 'hoodie', 'coat'];
  return { hair: HAIRS[n % HAIRS.length].id, hairColor: (n * 3 + 1) % 8, eye: n % 6, cloth: (n * 2 + 3) % 6, acc: 'none', skin: n % 4, fit: fs[n % 3] };
}

// ---------- pixel avatar ----------
function drawAvatar(c, cx, feetY, look, o) {
  o = o || {};
  look = look || DEFAULT_LOOK;
  const s = o.scale || 1;
  const moving = !!o.walk;
  const step = moving ? (Math.floor(time / 120) % 2) : 0;
  const yoff = moving && step === 1 ? -1 : 0;
  const ox = Math.round(cx - 8 * s);
  const oy0 = Math.round(feetY - 24 * s);
  const oy = oy0 + yoff * s;
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(ox + x * s, oy + y * s, w * s, h * s); };
  const hair = HAIR_COLORS[look.hairColor] || HAIR_COLORS[0];
  const eye = EYE_COLORS[look.eye] || EYE_COLORS[0];
  const cloth = CLOTH_COLORS[look.cloth] || CLOTH_COLORS[0];
  const skin = SKIN_TONES[look.skin || 0] || SKIN_TONES[0];
  const fit = look.fit || 'jacket';
  const blink = o.blink !== undefined ? o.blink : ((Math.floor(time / 3200) % 4 === 0) && (time % 3200 < 140));

  if (o.shadow) { c.fillStyle = moving ? 'rgba(0,0,0,0.16)' : 'rgba(0,0,0,0.22)'; c.fillRect(ox + 2 * s, oy0 + 22 * s, 12 * s, 2 * s); }

  // back hair
  if (look.hair === 'long') R(1, 4, 14, 14, hair[0]);
  if (look.hair === 'bob') R(1, 8, 14, 6, hair[0]);
  if (look.hair === 'twin') {
    R(0, 5, 3, 9, hair[0]); R(13, 5, 3, 9, hair[0]);
    R(1, 13, 2, 2, hair[0]); R(13, 13, 2, 2, hair[0]);
  }
  if (look.hair === 'pony') {
    R(11, 4, 4, 10, hair[0]); R(12, 12, 3, 4, hair[0]); R(13, 14, 2, 2, hair[0]);
    R(12, 6, 1, 5, hair[1]);
  }
  if (look.hair === 'bun') {
    R(5, 0, 6, 2, hair[0]); R(6, 0, 2, 1, hair[1]); R(4, 1, 8, 1, hair[0]);
  }
  if (fit === 'hoodie') R(3, 12, 10, 2, cloth[1]);

  // legs + shoes (contact / passing walk with 1px bob)
  if (!moving) {
    R(4, 19, 3, 3, '#2f3347'); R(9, 19, 3, 3, '#2f3347');
    R(3, 22, 5, 2, '#211d1d'); R(8, 22, 5, 2, '#211d1d');
    R(4, 22, 2, 1, '#3d3838'); R(9, 22, 2, 1, '#3d3838');
  } else if (step === 0) {
    R(4, 19, 3, 4, '#2f3347'); R(9, 18, 3, 3, '#2f3347');
    R(3, 23, 5, 1, '#211d1d'); R(8, 21, 5, 2, '#211d1d');
    R(4, 23, 2, 1, '#3d3838'); R(9, 21, 2, 1, '#3d3838');
  } else {
    R(5, 19, 3, 3, '#2f3347'); R(8, 19, 3, 3, '#2f3347');
    R(4, 22, 4, 2, '#211d1d'); R(8, 22, 4, 2, '#211d1d');
    R(5, 22, 2, 1, '#3d3838'); R(9, 22, 2, 1, '#3d3838');
  }

  // body
  if (fit === 'coat') {
    R(2, 14, 12, 6, cloth[0]);
    R(2, 20, 12, 1, cloth[1]);
    R(1, 15, 2, 4, cloth[1]); R(13, 15, 2, 4, cloth[1]);
    R(1, 19, 2, 1, skin); R(13, 19, 2, 1, skin);
    R(5, 14, 2, 1, '#f3efe4'); R(9, 14, 2, 1, '#f3efe4');
    R(7, 15, 1, 1, '#e8c16a'); R(7, 17, 1, 1, '#e8c16a'); R(7, 19, 1, 1, '#e8c16a');
  } else if (fit === 'hoodie') {
    R(3, 14, 10, 5, cloth[0]);
    R(12, 14, 1, 5, cloth[1]);
    R(1, 15, 2, 4, cloth[1]); R(13, 15, 2, 4, cloth[1]);
    R(1, 19, 2, 1, skin); R(13, 19, 2, 1, skin);
    R(5, 14, 6, 1, cloth[1]);
    R(6, 15, 1, 3, '#f3efe4'); R(9, 15, 1, 3, '#f3efe4');
    R(5, 18, 6, 1, cloth[1]);
  } else {
    R(3, 14, 10, 5, cloth[0]);
    R(12, 14, 1, 5, cloth[1]);
    R(1, 15, 2, 4, cloth[1]); R(13, 15, 2, 4, cloth[1]);
    R(1, 19, 2, 1, skin); R(13, 19, 2, 1, skin);
    R(6, 14, 4, 1, '#f3efe4');
    R(8, 16, 1, 1, '#f3efe4');
    R(6, 15, 1, 3, cloth[1]); R(9, 15, 1, 3, cloth[1]);
  }

  // head
  R(5, 4, 6, 1, skin); R(4, 5, 8, 1, skin);
  R(3, 6, 10, 6, skin);
  R(4, 12, 8, 1, skin); R(5, 13, 6, 1, skin);

  // hair top (common)
  R(5, 1, 6, 1, hair[0]); R(4, 2, 8, 1, hair[0]); R(3, 3, 10, 1, hair[0]); R(3, 4, 10, 1, hair[0]);
  R(6, 2, 3, 1, hair[1]); R(4, 3, 2, 1, hair[1]);

  // hair style details
  if (look.hair === 'short') {
    R(3, 5, 10, 1, hair[0]);
    R(4, 6, 2, 1, hair[0]); R(10, 6, 2, 1, hair[0]);
    R(3, 6, 1, 3, hair[0]); R(12, 6, 1, 3, hair[0]);
  } else if (look.hair === 'bob') {
    R(3, 5, 10, 1, hair[0]);
    R(3, 6, 3, 1, hair[0]); R(7, 6, 2, 1, hair[0]); R(10, 6, 3, 1, hair[0]);
    R(2, 6, 1, 7, hair[0]); R(13, 6, 1, 7, hair[0]);
    R(2, 12, 2, 1, hair[0]); R(12, 12, 2, 1, hair[0]);
  } else if (look.hair === 'twin') {
    R(3, 5, 10, 1, hair[0]);
    R(4, 6, 2, 1, hair[0]); R(10, 6, 2, 1, hair[0]);
    R(3, 6, 1, 3, hair[0]); R(12, 6, 1, 3, hair[0]);
    R(1, 6, 1, 2, '#ff8fb0'); R(14, 6, 1, 2, '#ff8fb0');
  } else if (look.hair === 'long') {
    R(3, 5, 10, 1, hair[0]);
    R(4, 6, 2, 1, hair[0]); R(10, 6, 2, 1, hair[0]);
    R(2, 5, 2, 8, hair[0]); R(12, 5, 2, 8, hair[0]);
    R(2, 13, 2, 1, hair[1]); R(12, 13, 2, 1, hair[1]);
  } else if (look.hair === 'spiky') {
    R(4, 0, 2, 1, hair[0]); R(7, 0, 2, 1, hair[0]); R(11, 0, 2, 1, hair[0]);
    R(3, 1, 10, 1, hair[0]); R(2, 2, 12, 1, hair[0]);
    R(3, 3, 10, 1, hair[0]); R(3, 4, 10, 1, hair[0]);
    R(6, 2, 3, 1, hair[1]); R(4, 3, 2, 1, hair[1]);
    R(3, 5, 3, 1, hair[0]); R(7, 5, 2, 1, hair[0]); R(10, 5, 3, 1, hair[0]);
    R(5, 6, 2, 1, hair[0]); R(9, 6, 2, 1, hair[0]);
    R(3, 6, 1, 2, hair[0]); R(12, 6, 1, 2, hair[0]);
  } else if (look.hair === 'pony') {
    R(3, 5, 10, 1, hair[0]);
    R(4, 6, 2, 1, hair[0]); R(10, 6, 2, 1, hair[0]);
    R(3, 6, 1, 2, hair[0]); R(12, 6, 1, 2, hair[0]);
    R(11, 5, 3, 1, '#ff8fb0');
  } else if (look.hair === 'bun') {
    R(3, 5, 10, 1, hair[0]);
    R(4, 6, 2, 1, hair[0]); R(10, 6, 2, 1, hair[0]);
    R(3, 6, 1, 3, hair[0]); R(12, 6, 1, 3, hair[0]);
  }

  // face
  if (blink) {
    R(4, 8, 2, 1, '#3a2f2a'); R(10, 8, 2, 1, '#3a2f2a');
  } else {
    R(4, 7, 2, 2, eye[0]); R(10, 7, 2, 2, eye[0]);
    R(4, 7, 1, 1, '#ffffff'); R(10, 7, 1, 1, '#ffffff');
    R(5, 8, 1, 1, eye[1]); R(11, 8, 1, 1, eye[1]);
  }
  R(3, 10, 2, 1, '#f4b1a6'); R(11, 10, 2, 1, '#f4b1a6');
  R(7, 11, 2, 1, '#b0605a');

  // accessories
  if (look.acc === 'glasses') {
    const fr = '#2b2b33';
    R(3, 6, 4, 1, fr); R(3, 9, 4, 1, fr); R(3, 7, 1, 2, fr); R(6, 7, 1, 2, fr);
    R(9, 6, 4, 1, fr); R(9, 9, 4, 1, fr); R(9, 7, 1, 2, fr); R(12, 7, 1, 2, fr);
    R(7, 7, 2, 1, fr); R(2, 7, 1, 1, fr); R(13, 7, 1, 1, fr);
  } else if (look.acc === 'headphone') {
    const hb = '#2f2f38';
    R(5, 0, 6, 1, hb); R(4, 1, 2, 1, hb); R(10, 1, 2, 1, hb);
    R(3, 2, 1, 4, hb); R(12, 2, 1, 4, hb);
    R(0, 6, 3, 5, hb); R(1, 7, 1, 3, '#ff7fa8');
    R(13, 6, 3, 5, hb); R(14, 7, 1, 3, '#ff7fa8');
  } else if (look.acc === 'cat') {
    R(4, 0, 2, 1, hair[0]); R(3, 1, 3, 1, hair[0]); R(3, 2, 4, 1, hair[0]);
    R(10, 0, 2, 1, hair[0]); R(10, 1, 3, 1, hair[0]); R(9, 2, 4, 1, hair[0]);
    R(4, 1, 1, 1, '#ffb3c1'); R(11, 1, 1, 1, '#ffb3c1');
  } else if (look.acc === 'cap') {
    R(4, 0, 8, 1, cloth[0]); R(3, 1, 10, 3, cloth[0]);
    R(5, 1, 4, 1, cloth[1]);
    R(2, 4, 12, 1, cloth[1]);
  } else if (look.acc === 'mask') {
    R(4, 10, 8, 3, '#f6f3ec'); R(5, 11, 6, 1, '#e3ded2');
    R(3, 11, 1, 1, '#e3ded2'); R(12, 11, 1, 1, '#e3ded2');
  }
}

// ---------- state ----------
let ws = null;
let myId = null;
let myName = '';
let myColor = '#e2685a';
let server = null;
let roomsList = [];
const players = new Map();
const me = { x: 240, y: 152, face: 0, path: null, pending: null, moving: false, stuck: 0, sx: -1, sy: -1 };
const keys = new Set();
let time = 0;
let posSendAt = 0;
const ui = {
  joined: false, tutorial: false, tutStep: 0, doc: null, confirm: null,
  look: Object.assign({}, DEFAULT_LOOK),
  movie: null, movieSent: false, bye: false, tutChecked: false, talk: null,
  desk: { wins: [], z: 20, seq: 0, startOpen: false },
  form: { pname: '', room: '', pass: '', joinPass: '' },
  crTab: 'hair', crWalk: false, session: null,
};
try {
  const sv = JSON.parse(localStorage.getItem('shinsa_look') || 'null');
  if (sv && typeof sv === 'object') ui.look = Object.assign({}, DEFAULT_LOOK, sv);
  ui.form.pname = localStorage.getItem('shinsa_name') || '';
} catch {}
const boot = { done: false, start: performance.now() };

// ---------- DOM ----------
const $ = (id) => document.getElementById(id);
const hudDay = $('hudDay'), hudCase = $('hudCase'), hudScore = $('hudScore'), hudChips = $('hudChips'), hudRoom = $('hudRoom');
const voteBar = $('voteBar');
const talkPanel = $('talkPanel');
const appEl = $('app'), titleScreen = $('titleScreen'), deskIcons = $('deskIcons'), deskWindows = $('deskWindows');
const taskApps = $('taskApps'), startBtn = $('startBtn'), startMenu = $('startMenu'), trayClock = $('trayClock'), bootCv = $('bootCv');
const creatorOv = $('creatorOv'), movieOv = $('movieOv'), waitOv = $('waitOv'), tutOv = $('tutOv');
const introOv = $('introOv'), docOv = $('docOv'), confirmOv = $('confirmOv'), resultOv = $('resultOv'), endingOv = $('endingOv'), byeOv = $('byeOv');
const ALL_OV = [creatorOv, movieOv, waitOv, tutOv, introOv, docOv, confirmOv, resultOv, endingOv, byeOv];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let toastTimer = null;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}

// ---------- network ----------
// On static hosts (Cloudflare Pages) there is no /ws route, so use the Worker instead.
const WORKER_WS = 'wss://dai7-shinsa-kyoku.kai-24njr260070.workers.dev/ws';
function wsEndpoint() {
  const qp = new URLSearchParams(location.search).get('ws');
  if (qp) return qp;
  if (/\.pages\.dev$/i.test(location.hostname)) return WORKER_WS;
  return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';
}
let resumeTries = 0;
let lastServerMsg = performance.now();
function send(obj) {
  if (ws && ws.readyState === 1) { ws.send(JSON.stringify(obj)); return true; }
  toast('接続中です。少し待ってね');
  return false;
}
function connect() {
  if (ws && (ws.readyState === 0 || ws.readyState === 1)) return;
  let sock;
  try {
    sock = new WebSocket(wsEndpoint());
  } catch {
    setTimeout(connect, 1200);
    return;
  }
  ws = sock;
  sock.onopen = () => {
    lastServerMsg = performance.now();
    if (ui.joined && ui.session && ui.session.token) {
      // quiet rejoin after a dropped connection
      try { sock.send(JSON.stringify({ type: 'resume', code: ui.session.code, token: ui.session.token })); } catch {}
      return;
    }
    if (!ui.joined && boot.done) renderDesk();
  };
  sock.onmessage = (ev) => {
    if (sock !== ws) return;
    lastServerMsg = performance.now();
    let m;
    try { m = JSON.parse(ev.data); } catch { return; }
    handleServer(m);
  };
  sock.onerror = () => {};
  sock.onclose = () => {
    if (sock !== ws) return;
    ws = null;
    if (ui.joined) {
      if (ui.session && ui.session.token && resumeTries < 8) {
        resumeTries++;
        setTimeout(connect, 350 + resumeTries * 300);
      } else {
        failResume();
      }
      return;
    }
    setTimeout(connect, 1200);
  };
}
function failResume() {
  resumeTries = 0;
  const hadSession = !!ui.session;
  resetToLobby();
  updateHud();
  renderUI();
  if (hadSession) toast('接続が切れました。タイトルから入りなおしてね');
  setTimeout(connect, 1200);
}
function resetToLobby() {
  stopTalkTimer();
  ui.talk = null;
  ui.joined = false;
  ui.session = null;
  resumeTries = 0;
  ui.doc = null;
  ui.confirm = null;
  ui.movie = null;
  ui.movieSent = false;
  ui.bye = false;
  ui.tutChecked = false;
  server = null;
  myId = null;
  players.clear();
  me.path = null;
  me.pending = null;
  me.sx = -1; me.sy = -1;
  ui.desk.wins = [];
  ui.desk.startOpen = false;
  ui.desk.seq = 0;
  ui.form.room = ''; ui.form.pass = ''; ui.form.joinPass = '';
}
function handleServer(m) {
  if (m.type === 'rooms') {
    roomsList = m.rooms || [];
    if (!ui.joined && boot.done && ui.desk.wins.some((w) => w.kind === 'rooms' || w.kind === 'join')) renderDesk();
  } else if (m.type === 'pong') {
    // heartbeat reply
  } else if (m.type === 'resumed') {
    resumeTries = 0;
  } else if (m.type === 'resumeFail') {
    failResume();
  } else if (m.type === 'joined') {
    myId = m.id;
    myColor = m.color;
    resumeTries = 0;
    if (m.code && m.token) ui.session = { code: m.code, token: m.token };
    me.x = 240; me.y = 152;
    me.path = null; me.pending = null; me.sx = -1; me.sy = -1;
    ui.movie = null;
    ui.movieSent = false;
    send({ type: 'appearance', look: ui.look });
    sendPos(true);
  } else if (m.type === 'state') {
    server = m.state;
    if (!ui.joined) {
      ui.joined = true;
    }
    if (server.phase !== 'play') { ui.doc = null; ui.confirm = null; if (ui.talk) { stopTalkTimer(); ui.talk = null; } }
    if (server.phase !== 'movie') { ui.movie = null; ui.movieSent = false; }
    if (server.phase === 'play' && !ui.tutChecked) {
      ui.tutChecked = true;
      try {
        if (!localStorage.getItem('shinsa_tut')) { ui.tutorial = true; ui.tutStep = 0; }
      } catch { ui.tutorial = true; ui.tutStep = 0; }
    }
    syncPlayers();
    updateHud();
    renderVotes();
    renderUI();
  } else if (m.type === 'pos') {
    for (const [id, x, y] of m.players) {
      if (id === myId) continue;
      let p = players.get(id);
      if (!p) { p = { x, y, tx: x, ty: y, face: 1, walk: false, look: DEFAULT_LOOK }; players.set(id, p); }
      p.tx = x; p.ty = y;
    }
  } else if (m.type === 'error') {
    const errEl = $('lobbyErr');
    if (errEl) errEl.textContent = m.message || '';
    toast(m.message || 'エラーが起きました');
  }
}
function syncPlayers() {
  if (!server) return;
  const seen = new Set();
  for (const sp of server.players) {
    seen.add(sp.id);
    if (sp.id === myId) continue;
    let p = players.get(sp.id);
    if (!p) { p = { x: 480 / 2, y: 152, tx: 240, ty: 152, face: 1, walk: false, look: DEFAULT_LOOK }; players.set(sp.id, p); }
    p.name = sp.name;
    p.color = sp.color;
    p.look = sp.look || DEFAULT_LOOK;
  }
  for (const id of [...players.keys()]) if (!seen.has(id)) players.delete(id);
}
function sendPos(force) {
  if (!ws || ws.readyState !== 1 || !myId) return;
  const now = performance.now();
  if (!force && now - posSendAt < 50) return;
  if (!force && me.x === me.sx && me.y === me.sy) return;
  me.sx = me.x; me.sy = me.y; posSendAt = now;
  send({ type: 'move', x: Math.round(me.x), y: Math.round(me.y) });
}

// ---------- HUD / votes ----------
function updateHud() {
  if (!server) {
    hudRoom.textContent = 'タイトル';
    voteBar.classList.remove('show');
    voteBar.innerHTML = '';
    return;
  }
  hudDay.textContent = `DAY ${server.day}/${server.dayCount}`;
  hudCase.textContent = `審査 ${server.caseIdx + 1}/${server.caseCount}`;
  hudScore.textContent = `正解 ${server.score}`;
  hudRoom.textContent = server.room.solo ? 'ソロプレイ' : server.room.name;
  hudChips.innerHTML = CHIPS.map(([k, l]) => `<span class="chip ${server.inspected.includes(k) ? 'done' : ''}">${l}</span>`).join('');
}
function renderVotes() {
  if (!server || server.room.solo || server.phase !== 'play' || ui.talk) {
    voteBar.classList.remove('show');
    voteBar.innerHTML = '';
    return;
  }
  const vmap = new Map((server.votes || []).map(([id, v]) => [id, v]));
  const voted = server.players.filter((p) => vmap.has(p.id));
  const conflict = voted.length === server.players.length && new Set(voted.map((p) => vmap.get(p.id))).size > 1;
  voteBar.innerHTML =
    `<div class="vote-chips">` +
    server.players.map((p) => {
      const v = vmap.get(p.id);
      return `<span class="vchip ${v ? 'v-' + v : ''}">${esc(p.name)}: ${v ? (v === 'ai' ? 'AI' : '人間') : '…'}</span>`;
    }).join('') +
    `</div>` +
    (conflict ? `<div class="vote-warn">判定が分かれています！話し合って押し直そう</div>` : '');
  voteBar.classList.add('show');
}

// ---------- title screen: retro OS desktop ----------
function getPlayerName() {
  const v = (ui.form.pname || '').trim().slice(0, 10);
  const name = v || '審査官';
  myName = name;
  ui.form.pname = name;
  try { localStorage.setItem('shinsa_name', name); } catch {}
  return name;
}
function saveLook() { try { localStorage.setItem('shinsa_look', JSON.stringify(ui.look)); } catch {} }
function doSolo() {
  const playerName = getPlayerName();
  send({ type: 'solo', playerName });
}
function doCreate() {
  const playerName = getPlayerName();
  const name = (ui.form.room || '').trim().slice(0, 12);
  const pass = (ui.form.pass || '').trim().slice(0, 20);
  if (!pass) { setDeskErr('パスワードを決めてください'); return; }
  send({ type: 'createRoom', name, pass, playerName });
}
function doJoin(code) {
  const playerName = getPlayerName();
  const pass = (ui.form.joinPass || '').trim();
  if (!pass) { setDeskErr('パスワードを入力してください'); return; }
  send({ type: 'joinRoom', code, pass, playerName });
}
function setDeskErr(msg) {
  const el = document.querySelector('#deskWindows .xp-err');
  if (el) el.textContent = msg;
  else toast(msg);
}
function doLeave() {
  send({ type: 'leave' });
  resetToLobby();
  updateHud();
  renderUI();
}
function phaseLabel(p) {
  if (p === 'create' || p === 'movie') return '準備中';
  if (p === 'intro' || p === 'play' || p === 'result') return '審査中';
  return '終了';
}
const ICON_SVG = {
  pc: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="1" y="2" width="10" height="8" fill="#d8d8e0" stroke="#4f5560"/><rect x="2" y="3" width="8" height="5" fill="#3b8fd8"/><rect x="3" y="4" width="3" height="1" fill="#9fd0ff"/><rect x="3" y="11" width="6" height="2" fill="#b8b8c4"/><rect x="4" y="13" width="5" height="1" fill="#c8c8d4"/><rect x="12" y="6" width="3" height="7" fill="#a8a8b8" stroke="#4f5560"/><rect x="12" y="7" width="1" height="1" fill="#4f9dde"/><rect x="13" y="7" width="1" height="1" fill="#81e06a"/></svg>',
  game: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="2" y="6" width="3" height="4" fill="#e06a4a"/><rect x="4" y="3" width="9" height="9" fill="#f0c34a" stroke="#6b3a1f"/><rect x="6" y="5" width="5" height="1" fill="#fff3c4"/><rect x="6" y="8" width="1" height="2" fill="#6b3a1f"/><rect x="9" y="8" width="1" height="1" fill="#c8503f"/><rect x="11" y="11" width="4" height="3" fill="#d8d8e0" stroke="#4f5560"/></svg>',
  create: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="1" y="4" width="13" height="10" fill="#f0c34a" stroke="#8a6a2a"/><rect x="1" y="5" width="13" height="2" fill="#f7da7a"/><rect x="3" y="9" width="7" height="1" fill="#a8842e"/><rect x="3" y="11" width="5" height="1" fill="#a8842e"/><rect x="9" y="1" width="5" height="5" fill="#fff" stroke="#2f8a3c"/><rect x="11" y="2" width="1" height="3" fill="#2f8a3c"/><rect x="10" y="3" width="3" height="1" fill="#2f8a3c"/></svg>',
  rooms: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="1" y="4" width="13" height="9" fill="#7fb0e0" stroke="#2f5c96"/><rect x="1" y="2" width="6" height="3" fill="#5f95cc" stroke="#2f5c96"/><rect x="3" y="7" width="3" height="3" fill="#cfe6ff"/><rect x="8" y="8" width="4" height="2" fill="#3f6fae"/></svg>',
  help: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="3" y="1" width="10" height="13" fill="#e9dcc0" stroke="#8a6a3a"/><rect x="3" y="1" width="2" height="13" fill="#b89a68"/><rect x="7" y="4" width="4" height="4" fill="#4f9dde"/><rect x="8" y="9" width="2" height="1" fill="#5a4023"/><rect x="8" y="11" width="2" height="1" fill="#5a4023"/></svg>',
  trash: '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><rect x="2" y="3" width="12" height="2" fill="#9aa0a8" stroke="#4f555c"/><rect x="4" y="5" width="8" height="9" fill="#c8ced6" stroke="#4f555c"/><rect x="6" y="6" width="1" height="7" fill="#8a9098"/><rect x="9" y="6" width="1" height="7" fill="#8a9098"/><rect x="6" y="1" width="4" height="2" fill="#9aa0a8" stroke="#4f555c"/></svg>',
};
const DESK_ICONS = [
  { kind: 'about', label: 'マイ審査局', icon: 'pc' },
  { kind: 'solo', label: 'ソロで遊ぶ', icon: 'game' },
  { kind: 'create', label: '部屋を作る', icon: 'create' },
  { kind: 'rooms', label: '部屋一覧', icon: 'rooms' },
  { kind: 'help', label: 'あそびかた', icon: 'help' },
  { kind: 'trash', label: 'ごみ箱', icon: 'trash' },
];
const WIN_META = {
  about: { title: 'マイ審査局', icon: 'pc', w: 320 },
  solo: { title: 'ソロで遊ぶ', icon: 'game', w: 290 },
  create: { title: '部屋を作る', icon: 'create', w: 320 },
  rooms: { title: '部屋一覧', icon: 'rooms', w: 330 },
  join: { title: '部屋に入る', icon: 'rooms', w: 300 },
  help: { title: 'あそびかた', icon: 'help', w: 330 },
  trash: { title: 'ごみ箱', icon: 'trash', w: 270 },
};
function activeWinId() {
  let best = null;
  for (const w of ui.desk.wins) if (!best || w.z > best.z) best = w;
  return best ? best.id : null;
}
function renderDeskIcons() {
  deskIcons.innerHTML = DESK_ICONS.map((d) =>
    `<button class="dicon" data-icon="${d.kind}"><span style="display:flex;width:40px;height:40px">${ICON_SVG[d.icon]}</span><span class="dlabel">${d.label}</span></button>`).join('');
  deskIcons.querySelectorAll('[data-icon]').forEach((b) => { b.onclick = () => openWin(b.dataset.icon); });
}
function openWin(kind, data) {
  let w = kind === 'join' ? ui.desk.wins.find((x) => x.kind === 'join') : ui.desk.wins.find((x) => x.kind === kind);
  if (!w) {
    const n = ui.desk.wins.length;
    w = { id: 'w' + (++ui.desk.seq), kind, data: data || {}, x: 128 + (n % 4) * 26, y: 26 + (n % 5) * 22, z: ++ui.desk.z };
    ui.desk.wins.push(w);
  } else {
    if (data && data.code) w.data = data;
    w.z = ++ui.desk.z;
  }
  ui.desk.startOpen = false;
  renderDesk();
}
function focusWin(id) {
  const w = ui.desk.wins.find((x) => x.id === id);
  if (!w || w.z === ui.desk.z) return;
  w.z = ++ui.desk.z;
  renderDesk();
}
function closeWin(id) {
  ui.desk.wins = ui.desk.wins.filter((w) => w.id !== id);
  renderDesk();
}
function winBodyHtml(w) {
  const f = ui.form;
  const inp = (key, label, opts) => `<div class="xp-field"><label>${label}</label><input class="xp-input" data-f="${key}" ${opts && opts.password ? 'type="password"' : ''} maxlength="${(opts && opts.max) || 20}" value="${esc(f[key] || '')}" placeholder="${(opts && opts.ph) || ''}" autocomplete="off"></div>`;
  if (w.kind === 'about') {
    return `<div class="wb-title">第7審査局 〜七日間の審査〜</div>
      <p>ようこそ、審査官室のPCへ。<br>ここは、街に暮らしたい人たちが「人間」か「AI」かを見分ける審査局の端末です。</p>
      <p>あなたは半年前に「AI」と判定され街を去った大切な人〈ミライ〉のため、審査官になりました。</p>
      <p>7日間、書類とことばをたよりに、本当のことを見つけてください。</p>
      <div class="xp-row"><button class="xp-btn blue" data-open="solo">ソロで遊ぶ</button><button class="xp-btn" data-open="rooms">部屋一覧を見る</button></div>`;
  }
  if (w.kind === 'solo') {
    return `<div class="wb-title">ソロで遊ぶ</div><p>ひとりで7日間を審査します。判定はあなたひとりの判子で決まります。</p>
      ${inp('pname', '審査官の名前', { max: 10, ph: '例: ユキ' })}
      <div class="xp-err"></div>
      <div class="xp-row"><button class="xp-btn blue" data-go="solo">はじめる ▶</button></div>`;
  }
  if (w.kind === 'create') {
    return `<div class="wb-title">部屋を作る</div><p>友達と同じ部屋で遊べます。パスワードを伝えて入ってもらいましょう。</p>
      ${inp('pname', '審査官の名前', { max: 10, ph: '例: ユキ' })}
      ${inp('room', '部屋の名前', { max: 12, ph: '例: 夜の審査室' })}
      ${inp('pass', 'パスワード (必須)', { max: 20, ph: '友達に伝える合言葉', password: true })}
      <div class="xp-err"></div>
      <div class="xp-row"><button class="xp-btn blue" data-go="create">作成して入る ▶</button></div>`;
  }
  if (w.kind === 'rooms') {
    const list = roomsList.length
      ? roomsList.map((r) => `<div class="xp-room"><div><div class="rn">${esc(r.name)}</div><div class="rm">コード ${esc(r.code)} ・ ${r.count}/8人 ・ ${phaseLabel(r.phase)}${r.phase === 'create' || r.phase === 'movie' ? '' : ` DAY ${r.day}`}</div></div><button class="xp-btn" data-join="${esc(r.code)}">入る</button></div>`).join('')
      : '<div class="xp-empty">いま開いている部屋はありません。\n「部屋を作る」から作ってみよう。</div>';
    return `<div class="wb-title">部屋一覧</div><p>入りたい部屋の「入る」を押して、合言葉を入れよう。</p><div class="xp-rooms">${list}</div>
      <div class="xp-row"><button class="xp-btn" data-open="create">部屋を作る</button></div>`;
  }
  if (w.kind === 'join') {
    const code = w.data.code;
    const r = roomsList.find((x) => x.code === code);
    return `<div class="wb-title">部屋に入る</div><p>${r ? `「${esc(r.name)}」 (コード ${esc(code)} ・ ${r.count}人)` : `コード ${esc(code)}`}</p>
      ${inp('pname', '審査官の名前', { max: 10, ph: '例: ユキ' })}
      ${inp('joinPass', 'パスワード', { max: 20, ph: 'パスワードを入力', password: true })}
      <div class="xp-err"></div>
      <div class="xp-row"><button class="xp-btn blue" data-go="join">入室する ▶</button></div>`;
  }
  if (w.kind === 'help') {
    return `<div class="wb-title">あそびかた</div>
      <p>・床をタップ/クリックした場所へ歩きます (PCは WASD / 矢印キー)。</p>
      <p>・机の書類をタップで内容を見る。申請者をタップすると会話モードになり、質問して書類と合っているか確かめられます。</p>
      <p>・判定台の「人間」「AI」の判子で判定。部屋では全員の判子がそろうと確定します。</p>
      <p>・全員で書類を全部調べてから判定するとチームワークボーナス！ 7日間がんばろう。</p>`;
  }
  return `<div class="wb-title">ごみ箱</div><p>からっぽです。<br>判定ミスはここには入りません。しっかり取り返しましょう。</p>`;
}
function renderDesk() {
  if (ui.joined) return;
  titleScreen.style.display = boot.done ? 'block' : 'none';
  if (!boot.done) return;
  const act = document.activeElement;
  const fkey = act && act.dataset && act.dataset.f ? act.dataset.f : null;
  const caret = fkey && typeof act.selectionStart === 'number' ? act.selectionStart : null;
  renderDeskIcons();
  const wins = [...ui.desk.wins].sort((a, b) => a.z - b.z);
  const topId = activeWinId();
  deskWindows.innerHTML = wins.map((w) => {
    const meta = WIN_META[w.kind];
    const focus = w.id === topId;
    return `<div class="win" data-win="${w.id}" style="left:${Math.round(w.x)}px;top:${Math.round(w.y)}px;width:${meta.w}px;max-width:94vw;z-index:${w.z}">
      <div class="win-title" data-drag="${w.id}" style="${focus ? '' : 'background:linear-gradient(to bottom,#7f9fe0,#6b8bd0);'}">
        <span class="wt-ico">${ICON_SVG[meta.icon]}</span><span class="wt-txt">${meta.title}</span>
        <span class="win-btns"><span>_</span><span>□</span><span class="x" data-close="${w.id}">✕</span></span>
      </div>
      <div class="win-body">${winBodyHtml(w)}</div>
    </div>`;
  }).join('');
  deskWindows.querySelectorAll('.win').forEach((el) => {
    el.addEventListener('pointerdown', () => focusWin(el.dataset.win));
  });
  deskWindows.querySelectorAll('[data-close]').forEach((b) => {
    b.onclick = (e) => { e.stopPropagation(); closeWin(b.dataset.close); };
  });
  deskWindows.querySelectorAll('[data-drag]').forEach((t) => bindDrag(t));
  deskWindows.querySelectorAll('[data-f]').forEach((inpEl) => {
    inpEl.addEventListener('input', () => { ui.form[inpEl.dataset.f] = inpEl.value; });
    inpEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const win = inpEl.closest('.win');
        const b = win && win.querySelector('[data-go]');
        if (b) b.click();
      }
    });
  });
  deskWindows.querySelectorAll('[data-open]').forEach((b) => { b.onclick = () => openWin(b.dataset.open); });
  deskWindows.querySelectorAll('[data-go]').forEach((b) => {
    b.onclick = () => {
      const g = b.dataset.go;
      if (g === 'solo') doSolo();
      else if (g === 'create') doCreate();
      else if (g === 'join') {
        const win = b.closest('.win');
        const w = win && ui.desk.wins.find((x) => x.id === win.dataset.win);
        if (w) doJoin(w.data.code);
      }
    };
  });
  deskWindows.querySelectorAll('[data-join]').forEach((b) => { b.onclick = () => openWin('join', { code: b.dataset.join }); });
  renderStartMenu();
  renderTaskbar();
  if (fkey) {
    const el = deskWindows.querySelector(`[data-f="${fkey}"]`);
    if (el) { el.focus(); if (caret !== null) { try { el.setSelectionRange(caret, caret); } catch {} } }
  }
}
function bindDrag(handle) {
  handle.addEventListener('pointerdown', (e) => {
    if (e.target.closest('[data-close]')) return;
    const id = handle.dataset.drag;
    const w = ui.desk.wins.find((x) => x.id === id);
    if (!w) return;
    const winEl = handle.closest('.win');
    const rect = winEl.getBoundingClientRect();
    const offX = e.clientX - rect.left, offY = e.clientY - rect.top;
    let moved = false;
    const move = (ev) => {
      const nx = Math.max(60 - rect.width, Math.min(window.innerWidth - 60, ev.clientX - offX));
      const ny = Math.max(0, Math.min(window.innerHeight - 60, ev.clientY - offY));
      w.x = nx; w.y = ny;
      winEl.style.left = nx + 'px'; winEl.style.top = ny + 'px';
      if (!moved) { moved = true; w.z = ++ui.desk.z; winEl.style.zIndex = w.z; }
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  });
}
function renderStartMenu() {
  startMenu.classList.toggle('show', ui.desk.startOpen);
  if (!ui.desk.startOpen) return;
  startMenu.innerHTML = `<div class="sm-head"><span class="sm-ava">審</span><span>${esc(ui.form.pname || '審査官')}</span></div>
    <div class="sm-items"><div class="sm-left">
      ${[['solo', 'ソロで遊ぶ', 'game'], ['create', '部屋を作る', 'create'], ['rooms', '部屋一覧', 'rooms'], ['help', 'あそびかた', 'help'], ['about', 'マイ審査局', 'pc']].map(([k, l, i]) => `<button class="sm-item" data-sm="${k}"><span>${ICON_SVG[i]}</span>${l}</button>`).join('')}
    </div><div class="sm-right"></div></div>
    <div class="sm-foot">第7審査局 OS</div>`;
  startMenu.querySelectorAll('[data-sm]').forEach((b) => { b.onclick = () => openWin(b.dataset.sm); });
}
function renderTaskbar() {
  const topId = activeWinId();
  taskApps.innerHTML = [...ui.desk.wins].sort((a, b) => a.z - b.z).map((w) => {
    const meta = WIN_META[w.kind];
    return `<button class="task-btn ${w.id === topId ? 'active' : ''}" data-task="${w.id}"><span>${ICON_SVG[meta.icon]}</span>${meta.title}</button>`;
  }).join('');
  taskApps.querySelectorAll('[data-task]').forEach((b) => { b.onclick = () => focusWin(b.dataset.task); });
  updateClock();
}
function updateClock() {
  const d = new Date();
  trayClock.textContent = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

// ---------- boot cutscene: sit at the PC and turn it on ----------
const BOOT_LEN = 8600;
function finishBoot() {
  if (boot.done) return;
  boot.done = true;
  bootCv.style.opacity = '0';
  bootCv.style.pointerEvents = 'none';
  renderDesk();
  renderUI();
  setTimeout(() => { bootCv.style.display = 'none'; }, 480);
}
function skipBoot() {
  if (!boot.done && performance.now() - boot.start > 350) finishBoot();
}
function updateBoot(now) {
  if (!boot.done && now - boot.start >= BOOT_LEN) finishBoot();
}
const BOOT_STATUS = ['起動しています', 'メモリを確認しています', '審査記録を読み込んでいます', 'ようこそ'];
function drawBoot(now) {
  const c = bootCv.getContext('2d');
  c.imageSmoothingEnabled = false;
  const F = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const T = (str, x, y, size, col, align, alpha) => {
    c.save();
    if (alpha !== undefined) c.globalAlpha = Math.max(0, Math.min(1, alpha));
    c.font = `${size}px ${FONT}`; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillStyle = col;
    c.fillText(str, Math.round(x), Math.round(y));
    c.restore();
  };
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const eo = (k) => 1 - Math.pow(1 - clamp01(k), 3);
  const eio = (k) => { k = clamp01(k); return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; };
  const el = Math.max(0, now - boot.start);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  F(0, 0, 480, 300, '#050408');
  const ROOM_END = 4350;
  if (el < ROOM_END) {
    // ===== room cutscene: walk in, sit, press power, CRT turns on =====
    const appear = clamp01(el / 500);
    c.globalAlpha = appear;
    F(0, 0, 480, 176, '#221e33');
    for (let i = 0; i < 24; i += 2) F(i * 20, 0, 1, 168, '#1d1a2d');
    F(0, 168, 480, 8, '#2e2740'); F(0, 166, 480, 2, '#3a3150');
    F(0, 176, 480, 124, '#3a2f2b');
    for (let i = 0; i < 8; i++) {
      F(0, 176 + i * 16, 480, 1, '#2f2622');
      const off = i % 2 ? 40 : 0;
      for (let x = off; x < 480; x += 80) F(x, 176 + i * 16, 1, 16, '#2f2622');
    }
    F(0, 176, 480, 3, '#241d1a');
    F(150, 208, 150, 62, '#5a3a4a'); F(156, 214, 138, 50, '#4a2f3e'); F(162, 220, 126, 38, '#5a3a4a');
    // window with night sky
    F(300, 16, 142, 108, '#4a3d2e'); F(304, 20, 134, 100, '#0b1230');
    F(304, 20, 134, 22, '#0e1838'); F(304, 42, 134, 30, '#132048'); F(304, 72, 134, 26, '#192a56'); F(304, 98, 134, 22, '#213362');
    for (let i = 0; i < 26; i++) {
      const sx = 308 + (i * 37 + 11) % 126, sy = 23 + (i * 23 + 5) % 70;
      const tw = Math.floor(now / 380 + i * 3) % 4;
      if (tw !== 0) F(sx, sy, 1, 1, tw === 1 ? '#ffffff' : '#9fb0e8');
    }
    const moonGlow = c.createRadialGradient(414, 42, 4, 414, 42, 34);
    moonGlow.addColorStop(0, 'rgba(243,231,176,0.32)'); moonGlow.addColorStop(1, 'rgba(243,231,176,0)');
    c.fillStyle = moonGlow; c.fillRect(378, 6, 72, 72);
    F(408, 32, 16, 20, '#f3e7b0'); F(404, 36, 18, 12, '#f3e7b0'); F(424, 38, 8, 8, '#0e1838');
    const sky = [[304, 96, 16, 24], [322, 90, 12, 30], [336, 100, 18, 20], [356, 86, 10, 34], [368, 96, 14, 24], [384, 92, 12, 28], [398, 102, 16, 18], [416, 94, 10, 26], [428, 102, 10, 18]];
    for (const [bx, by, bw, bh] of sky) {
      F(bx, by, bw, bh, '#0a1228');
      for (let wy = by + 4; wy < by + bh - 3; wy += 6) for (let wx = bx + 3; wx < bx + bw - 3; wx += 5) {
        if ((wx * 7 + wy * 5) % 3 === 0 && Math.floor(now / 1300 + wx) % 7 !== 0) F(wx, wy, 2, 3, '#ffd98a');
      }
    }
    F(369, 20, 3, 100, '#4a3d2e'); F(304, 68, 134, 3, '#4a3d2e');
    F(296, 124, 150, 5, '#5a4a38'); F(300, 129, 142, 2, '#33291e');
    F(304, 20, 10, 100, '#3f3348'); F(314, 20, 4, 100, '#4a3d56'); F(318, 20, 2, 100, '#2e2436');
    c.strokeStyle = 'rgba(255,255,255,0.08)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(352, 112); c.lineTo(382, 34); c.stroke();
    c.beginPath(); c.moveTo(365, 112); c.lineTo(392, 46); c.stroke();
    // moonbeam + dust motes
    c.fillStyle = 'rgba(170,190,255,0.06)';
    c.beginPath(); c.moveTo(318, 130); c.lineTo(430, 130); c.lineTo(360, 288); c.lineTo(206, 288); c.closePath(); c.fill();
    for (let i = 0; i < 14; i++) {
      const ph = (now / 5200 + i * 0.37) % 1;
      const mx = 250 + ((i * 41) % 120) + Math.sin(ph * 6.28 + i) * 8;
      const my = 160 + ((i * 29) % 110) - ph * 26;
      const a = (0.22 + 0.22 * Math.sin(now / 700 + i * 1.7)) * (1 - Math.abs(ph - 0.5) * 1.2);
      if (a > 0.03) { c.globalAlpha = appear * Math.max(0, a); F(mx, my, 1, 1, '#c9d6ff'); }
    }
    c.globalAlpha = appear;
    // wall clock + poster
    F(46, 44, 20, 20, '#2e2620'); F(48, 46, 16, 16, '#e7dcc4');
    F(55, 49, 2, 6, '#2e2620'); F(57, 54, 6, 2, '#2e2620'); F(56, 54, 3, 2, '#a03a2a');
    F(84, 40, 62, 50, '#e9dcc0'); F(84, 40, 62, 2, '#c9b68f'); F(146, 40, 2, 50, '#c9b68f');
    F(88, 44, 54, 8, '#c8503f'); T('審査心得', 115, 48, 6, '#fff7e6');
    F(88, 58, 42, 1, '#8a7159'); F(88, 64, 48, 1, '#8a7159'); F(88, 70, 36, 1, '#8a7159'); F(88, 76, 44, 1, '#8a7159');
    F(126, 74, 12, 12, '#c8503f'); F(128, 76, 8, 8, '#e9dcc0'); F(130, 78, 4, 4, '#c8503f');
    // floor lamp
    F(58, 138, 44, 12, '#ffe08a'); F(64, 134, 32, 4, '#f2c96a'); F(52, 150, 56, 3, '#ffe9a8');
    const lampGlow = c.createRadialGradient(80, 152, 6, 80, 152, 96);
    lampGlow.addColorStop(0, 'rgba(255,224,138,0.22)'); lampGlow.addColorStop(1, 'rgba(255,224,138,0)');
    c.fillStyle = lampGlow; c.fillRect(0, 80, 190, 170);
    F(78, 138, 4, 62, '#3a3632'); F(64, 200, 32, 4, '#2e2a26');
    // desk
    F(140, 152, 262, 22, '#6b4a30'); F(140, 152, 262, 2, '#82603f');
    F(144, 174, 254, 26, '#533725'); F(144, 174, 254, 2, '#432c1d'); F(144, 198, 254, 2, '#3c281a');
    F(160, 178, 70, 18, '#5e3f2b'); F(162, 180, 66, 14, '#553724'); F(190, 185, 10, 3, '#c9a86a');
    F(150, 200, 8, 24, '#402b1c'); F(384, 200, 8, 24, '#402b1c');
    // papers + mug + keyboard + mouse
    F(186, 154, 30, 20, '#e9dcc0'); F(190, 158, 22, 1, '#b9ad94'); F(190, 162, 18, 1, '#b9ad94'); F(190, 166, 20, 1, '#b9ad94'); F(206, 168, 4, 4, '#c8503f');
    F(190, 150, 30, 20, '#f2e8d0'); F(194, 154, 20, 1, '#c3b598'); F(194, 158, 22, 1, '#c3b598'); F(194, 162, 16, 1, '#c3b598');
    F(226, 160, 12, 12, '#d8d2c4'); F(238, 163, 3, 6, '#d8d2c4'); F(228, 162, 8, 8, '#4a3524');
    // monitor
    F(272, 78, 90, 72, '#39352f'); F(274, 80, 86, 68, '#494540');
    F(280, 86, 74, 56, '#131c1a');
    F(298, 150, 38, 5, '#2b2824'); F(288, 155, 58, 3, '#23201d'); F(276, 82, 82, 1, '#57524c');
    // keyboard + mouse
    F(244, 168, 62, 9, '#a89a86'); F(244, 168, 62, 2, '#bcae98');
    for (let r = 0; r < 2; r++) for (let k = 0; k < 9; k++) F(247 + k * 6, 171 + r * 3, 4, 2, '#8a7c6a');
    F(314, 170, 10, 7, '#a89a86'); F(318, 170, 1, 3, '#6b5f4e');
    // tower
    F(372, 114, 40, 62, '#4a4640'); F(372, 114, 40, 2, '#635e56'); F(410, 116, 2, 60, '#322f2a');
    F(376, 120, 30, 8, '#3a3630'); F(378, 123, 26, 2, '#5a554d');
    F(376, 132, 30, 8, '#3a3630'); F(378, 135, 26, 2, '#5a554d');
    for (let v = 0; v < 5; v++) F(377, 146 + v * 4, 12, 1, '#2b2824');
    F(374, 168, 4, 4, '#2b2824'); F(406, 168, 4, 4, '#2b2824');
    const PRESS = 2460;
    F(394, 144, 12, 10, el > PRESS ? '#1d1a18' : '#2b2824');
    F(396, 146, 8, 6, el > PRESS ? '#3a352e' : '#4a443c');
    const led = el < PRESS ? '#31402f' : (el < PRESS + 160 ? (Math.floor(el / 70) % 2 ? '#ffd35e' : '#5a4a22') : '#7fe06a');
    F(396, 158, 5, 3, led);
    if (el > 2650) F(404, 157, 2, 2, Math.floor(el / 90) % 2 ? '#ffb14a' : '#4a3a22');
    if (el > 2600 && el < 3300) {
      for (let i = 0; i < 4; i++) {
        const p = ((el - 2600) / 700 + i * 0.25) % 1;
        c.globalAlpha = appear * (1 - p) * 0.5;
        F(412 + p * 16, 128 + i * 8 - p * 10, 8, 1, '#8fa0b8');
      }
      c.globalAlpha = appear;
    }
    // plant silhouette
    F(22, 232, 14, 18, '#4a3028'); F(20, 228, 18, 4, '#5a3c30');
    F(24, 210, 10, 18, '#234032'); F(18, 216, 8, 10, '#234032'); F(32, 212, 8, 12, '#234032'); F(26, 202, 6, 10, '#2e5240');
    // avatar
    const WALK_END = 1550, REACH_START = 1950;
    if (el >= WALK_END) {
      F(192, 182, 36, 52, '#7a3a3a'); F(195, 182, 30, 5, '#944a4a'); F(192, 182, 3, 52, '#5e2c2c'); F(225, 182, 3, 52, '#5e2c2c');
      F(198, 190, 24, 2, '#6b3232'); F(198, 204, 24, 2, '#6b3232');
      const sitK = eo((el - WALK_END) / 240);
      const feetY = 232 + (1 - sitK) * 10;
      drawAvatar(c, 210, feetY, ui.look, { scale: 2, shadow: false, blink: false });
      F(190, 222, 40, 11, '#7a3a3a'); F(190, 222, 40, 2, '#944a4a'); F(188, 228, 44, 5, '#5e2c2c');
      F(196, 233, 5, 16, '#3a2e2a'); F(219, 233, 5, 16, '#3a2e2a');
      F(184, 249, 52, 4, '#2e2622'); F(188, 253, 6, 3, '#1d1816'); F(226, 253, 6, 3, '#1d1816');
      if (el > REACH_START && el < 2900) {
        const rk = eio((el - REACH_START) / (PRESS - REACH_START));
        const backK = el > PRESS + 280 ? eo((el - PRESS - 280) / 260) : 0;
        const k = rk * (1 - backK);
        const sx = 224, sy = 214;
        const hx = sx + (396 - sx) * k, hy = sy + (150 - sy) * k;
        c.strokeStyle = '#3c7fa8'; c.lineWidth = 8; c.lineCap = 'butt';
        c.beginPath(); c.moveTo(sx, sy); c.lineTo(hx - 4 * k, hy + 6 * k); c.stroke();
        F(hx, hy - 2, 12, 9, '#f6cfae'); F(hx + 2, hy - 1, 8, 3, '#eab68f');
        if (el >= PRESS && el < PRESS + 260) {
          const fk = (el - PRESS) / 260;
          c.save(); c.globalAlpha = appear * (1 - fk); c.strokeStyle = '#ffe9a8'; c.lineWidth = 2;
          c.beginPath(); c.arc(398, 148, 6 + fk * 16, 0, Math.PI * 2); c.stroke(); c.restore();
          T('カチッ', 398, 122 - fk * 10, 8, '#ffe9a8', 'center', appear * (1 - fk));
        }
      }
    } else {
      const wk = clamp01((el - 300) / (WALK_END - 300));
      const ax = 62 + wk * 144;
      drawAvatar(c, ax, 246, ui.look, { scale: 2, shadow: true, walk: wk > 0 && wk < 1, blink: false });
      if (el > 320) {
        for (let i = 0; i < 3; i++) {
          const age = (el - i * 200) % 600;
          if (age < 380) {
            const px = ax - 14 - age * 0.05 - i * 3;
            c.globalAlpha = appear * Math.max(0, 0.45 * (1 - age / 380));
            F(px, 246 - age * 0.03, 2, 1, '#b9a58a');
            c.globalAlpha = appear;
          }
        }
      }
    }
    // monitor turns on (CRT dot -> line -> blue screen)
    if (el > 2700) {
      const sk = clamp01((el - 2700) / 420);
      if (sk < 1) {
        const lineW = 2 + eo(sk) * 70, lineH = 1 + eo(sk) * 2;
        F(317 - lineW / 2 - 2, 114 - lineH / 2 - 1, lineW + 4, lineH + 2, 'rgba(140,200,255,0.45)');
        F(317 - lineW / 2, 114 - lineH / 2, lineW, lineH, '#eaf6ff');
      } else {
        F(280, 86, 74, 56, '#2a5cc0');
        F(280, 86, 74, 2, '#9cc6ff'); F(280, 140, 74, 2, '#1c3f8a');
        for (let sy = 89; sy < 140; sy += 3) F(280, sy, 74, 1, 'rgba(20,40,90,0.35)');
        F(304, 100, 9, 9, '#f35325'); F(314, 100, 9, 9, '#81bc06'); F(304, 110, 9, 9, '#05a6f0'); F(314, 110, 9, 9, '#ffba08');
        T('審査OS', 317, 128, 9, '#f4f4f4');
      }
      const gk = clamp01((el - 2750) / 500);
      c.save();
      c.globalCompositeOperation = 'lighter';
      const glow = c.createRadialGradient(317, 114, 10, 317, 114, 250);
      glow.addColorStop(0, `rgba(80,140,235,${0.5 * gk})`);
      glow.addColorStop(0.45, `rgba(60,110,210,${0.22 * gk})`);
      glow.addColorStop(1, 'rgba(40,80,180,0)');
      c.fillStyle = glow; c.fillRect(0, 0, 480, 300);
      c.restore();
    }
    if (el > ROOM_END - 260) {
      const fk = clamp01((el - (ROOM_END - 260)) / 260);
      c.fillStyle = `rgba(220,236,255,${fk})`;
      c.fillRect(0, 0, 480, 300);
    }
    c.globalAlpha = 1;
  } else {
    // ===== full-screen CRT boot =====
    const b = el - ROOM_END;
    F(0, 0, 480, 300, '#000000');
    const tiles = [[216, 58, '#f35325', 0], [240, 58, '#81bc06', 130], [216, 82, '#05a6f0', 260], [240, 82, '#ffba08', 390]];
    for (const [tx, ty, col, d] of tiles) {
      const k = clamp01((b - 120 - d) / 320);
      if (k <= 0) continue;
      const e = eo(k);
      const yy = ty - (1 - e) * 18;
      c.globalAlpha = e;
      if (k < 1) F(tx - 2, yy - 2, 24, 24, 'rgba(255,255,255,0.35)');
      F(tx, yy, 20, 20, col);
      c.globalAlpha = 1;
    }
    const titleA = clamp01((b - 780) / 420);
    if (titleA > 0) {
      T('審査OS', 242, 146, 28, 'rgba(40,90,200,0.85)', 'center', titleA);
      T('審査OS', 240, 144, 28, '#f4f4f4', 'center', titleA);
    }
    T('ShinsaOS XP', 240, 168, 10, '#8fa0c0', 'center', clamp01((b - 980) / 350));
    T('第7審査局 公式端末', 240, 183, 8, '#5f6f92', 'center', clamp01((b - 1080) / 350));
    const progT = clamp01((b - 700) / 3500);
    const prog = eio(progT);
    const bw = 212, bx = 134, by = 206;
    F(bx - 2, by - 2, bw + 4, 18, '#555b66'); F(bx - 1, by - 1, bw + 2, 16, '#9aa4b4'); F(bx, by, bw, 14, '#0c0e14');
    if (prog > 0) {
      const fw = Math.round((bw - 4) * prog);
      F(bx + 2, by + 2, fw, 10, '#1f3f8a'); F(bx + 2, by + 2, fw, 2, '#3a66c8');
    }
    const span = bw + 48;
    const p = (b * 0.085) % span - 48;
    for (let i = 0; i < 3; i++) {
      const x0 = Math.max(bx + 2, bx + p + i * 15), x1 = Math.min(bx + bw - 2, bx + p + i * 15 + 11);
      if (x1 > x0) { F(x0, by + 2, x1 - x0, 10, '#3f7fd8'); F(x0, by + 2, x1 - x0, 2, '#8fc0ff'); }
    }
    const sw = (b * 0.28) % (bw + 80) - 40;
    c.save(); c.beginPath(); c.rect(bx, by, bw, 14); c.clip();
    F(bx + sw, by, 26, 14, 'rgba(255,255,255,0.10)');
    c.restore();
    T(`${Math.round(prog * 100)}%`, 354, by + 7, 9, '#c9d6f0', 'left', clamp01((b - 700) / 300));
    const stIdx = Math.min(BOOT_STATUS.length - 1, Math.floor((b - 300) / 950));
    const dots = prog >= 1 ? '' : '.'.repeat(1 + Math.floor(b / 320) % 3);
    T(BOOT_STATUS[stIdx] + dots, 240, 236, 8, '#9aa8c8', 'center', clamp01((b - 300) / 300));
    if (prog >= 1) T('ようこそ', 240, 254, 10, '#e08a2e', 'center', Math.floor(b / 220) % 2 ? 1 : 0.55);
    T('Copyright © 第7審査局', 14, 284, 8, '#6a7690', 'left');
    T('Build 7.07', 466, 284, 8, '#6a7690', 'right');
    for (let sy = 0; sy < 300; sy += 3) F(0, sy, 480, 1, 'rgba(0,0,0,0.16)');
    const vg = c.createRadialGradient(240, 150, 120, 240, 150, 300);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
    c.fillStyle = vg; c.fillRect(0, 0, 480, 300);
    if (Math.floor(b / 1800) !== Math.floor((b - 40) / 1800)) F(0, 0, 480, 300, 'rgba(180,210,255,0.05)');
    const endK = clamp01((b - (BOOT_LEN - ROOM_END - 320)) / 320);
    if (endK > 0) { c.fillStyle = `rgba(235,244,255,${endK})`; c.fillRect(0, 0, 480, 300); }
  }
  if (el > 500) {
    c.globalAlpha = 0.55 + 0.35 * Math.sin(now / 420);
    F(336, 262, 132, 17, 'rgba(10,10,14,0.6)');
    F(336, 262, 132, 1, 'rgba(216,201,168,0.5)');
    T('クリック / タップでスキップ ▶', 402, 271, 8, '#d8c9a8');
    c.globalAlpha = 1;
  }
}
function drawBootOld(now) {
  const c = bootCv.getContext('2d');
  c.imageSmoothingEnabled = false;
  const F = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x | 0, y | 0, w | 0, h | 0); };
  const T = (str, x, y, size, col, align) => { c.font = `${size}px ${FONT}`; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(str, x, y); };
  const el = Math.max(0, now - boot.start);
  F(0, 0, 480, 300, '#070605');
  if (el < 2800) {
    c.globalAlpha = Math.min(1, el / 450);
    // night room
    F(0, 0, 480, 176, '#2a2438');
    F(0, 176, 480, 124, '#3a2e2a');
    for (let y = 176; y < 300; y += 24) F(0, y, 480, 1, '#322722');
    // window
    F(318, 24, 118, 92, '#3f3428'); F(324, 30, 106, 80, '#101a38');
    F(396, 38, 14, 14, '#f3e7b0'); F(392, 42, 14, 10, '#f3e7b0');
    F(324, 84, 106, 26, '#1a2444');
    F(330, 74, 10, 10, '#1a2444'); F(344, 68, 12, 16, '#1a2444'); F(360, 76, 9, 8, '#1a2444'); F(374, 70, 12, 14, '#1a2444'); F(392, 78, 10, 8, '#1a2444'); F(406, 72, 12, 14, '#1a2444');
    for (let i = 0; i < 10; i++) F(330 + (i * 19) % 94, 36 + (i * 13) % 28, 1, 1, '#9aa8de');
    F(376, 30, 2, 80, '#3f3428'); F(324, 68, 106, 2, '#3f3428');
    // poster
    F(60, 40, 58, 44, '#e9dcc0'); F(63, 43, 52, 6, '#c8503f'); F(63, 54, 40, 1, '#8a7159'); F(63, 60, 44, 1, '#8a7159'); F(63, 66, 30, 1, '#8a7159');
    // desk
    F(140, 154, 260, 22, '#6b4a30'); F(140, 154, 260, 2, '#7f5a3c');
    F(144, 176, 252, 26, '#533725'); F(144, 200, 252, 2, '#3c281a');
    F(150, 202, 8, 22, '#402b1c'); F(382, 202, 8, 22, '#402b1c');
    // monitor (off)
    F(272, 82, 86, 66, '#39352f'); F(276, 86, 78, 58, '#455250');
    F(296, 148, 38, 6, '#2b2824'); F(288, 152, 54, 2, '#2b2824');
    // keyboard + papers
    F(250, 168, 52, 8, '#a89a86'); F(252, 170, 48, 4, '#8a7c6a');
    F(190, 160, 26, 14, '#e9dcc0'); F(194, 163, 18, 1, '#b9ad94'); F(194, 167, 14, 1, '#b9ad94');
    // tower
    F(372, 118, 38, 40, '#4a4640'); F(372, 118, 38, 2, '#635e56');
    F(406, 126, 2, 12, '#2f2c28');
    const ledOn = el > 1750;
    F(392, 150, 8, 3, ledOn ? '#7fe06a' : '#3a4a36');
    F(376, 148, 10, 8, '#2b2824');
    // lamp
    F(60, 150, 4, 44, '#3a3632'); F(44, 132, 40, 12, '#ffe08a'); F(38, 144, 52, 3, '#ffe9a8');
    c.globalAlpha = 1;
    // avatar: walks in, sits, turns the PC on
    const walkT1 = 1150;
    let ax = 70, seated = false, walking = false;
    if (el < walkT1) {
      const k = Math.min(1, Math.max(0, (el - 250) / 900));
      ax = 76 + k * 134; walking = k > 0 && k < 1;
    } else { ax = 210; seated = true; }
    if (seated) {
      F(198, 184, 26, 46, '#7a3a3a'); F(200, 184, 22, 4, '#8f4646');
      F(196, 228, 4, 14, '#5a2a2a'); F(224, 228, 4, 14, '#5a2a2a');
      drawAvatar(c, 210, 232, ui.look, { scale: 2, shadow: false });
      F(196, 222, 28, 10, '#7a3a3a'); F(196, 222, 28, 2, '#8f4646');
      if (el > 1450 && el < 2080) {
        const k = Math.min(1, (el - 1450) / 300);
        const hx = 222 + k * 154, hy = 212 - k * 52;
        F(hx, hy, 12, 8, '#f6cfae'); F(hx + 2, hy - 2, 8, 4, '#3f8fb0');
        if (el > 1750 && el < 1960) T('カチッ', 392, 104, 8, '#ffe9a8');
      }
      if (el > 2150) {
        const flick = (el < 2350 && Math.floor(el / 60) % 2 === 0) ? '#e8f4ff' : '#3f7fd8';
        F(276, 86, 78, 58, flick);
        F(286, 96, 58, 6, '#9fc8ff');
        F(286, 110, 40, 4, '#2f5fb8');
      }
    } else {
      drawAvatar(c, ax, 246, ui.look, { scale: 2, shadow: true, walk: walking, blink: false });
    }
  } else {
    const b = el - 2800;
    c.globalAlpha = Math.min(1, b / 350);
    F(0, 0, 480, 300, '#000000');
    // logo flag
    const lx = 216, ly = 60;
    F(lx, ly, 16, 16, '#f35325'); F(lx + 20, ly, 16, 16, '#81bc06');
    F(lx, ly + 20, 16, 16, '#05a6f0'); F(lx + 20, ly + 20, 16, 16, '#ffba08');
    T('審査OS', 240, 126, 26, '#f4f4f4');
    T('ShinsaOS XP', 240, 148, 9, '#8fa0c0');
    T('第7審査局 公式端末', 240, 162, 8, '#6f7f9f');
    const bw = 210, bx = 240 - bw / 2, by = 196;
    F(bx - 2, by - 2, bw + 4, 18, '#6a6a6a'); F(bx, by, bw, 14, '#1a1a1a');
    const span = bw + 44;
    const p = (b * 0.11) % span - 44;
    for (let i = 0; i < 3; i++) {
      const x0 = Math.max(bx, bx + p + i * 14), x1 = Math.min(bx + bw, bx + p + i * 14 + 10);
      if (x1 > x0) F(x0, by + 2, x1 - x0, 10, '#3f7fd8');
    }
    T('起動しています' + '...'.slice(0, 1 + Math.floor(b / 400) % 3), 240, 226, 8, '#9aa8c8');
    T('Copyright © 第7審査局', 14, 284, 8, '#6a7690', 'left');
    c.globalAlpha = 1;
  }
  if (Math.floor(el / 500) % 2 === 0) T('クリック / タップでスキップ ▶', 468, 284, 8, '#c9b48a', 'right');
  if (el > BOOT_LEN - 400) { c.fillStyle = `rgba(0,0,0,${Math.min(1, (el - (BOOT_LEN - 400)) / 400)})`; c.fillRect(0, 0, 480, 300); }
}

// ---------- character creator ----------
function applyLookChange() {
  saveLook();
  send({ type: 'appearance', look: ui.look });
}
function renderCreator() {
  const look = ui.look;
  const tab = ui.crTab || 'hair';
  const others = server ? server.players.filter((p) => p.id !== myId) : [];
  const tabs = [['hair', 'かみがた'], ['body', 'からだ・かお'], ['cloth', 'ふく'], ['acc', 'アクセサリー']];
  const optBtns = (group, items, cur) => `<div class="opt-row">${items.map((o) => `<button class="opt ${cur === o.id ? 'on' : ''}" data-group="${group}" data-val="${o.id}">${o.label}</button>`).join('')}</div>`;
  const swatches = (group, cols, cur) => `<div class="opt-row">${cols.map((c, i) => `<button class="swatch ${cur === i ? 'on' : ''}" data-group="${group}" data-val="${i}" style="background:${c[0] || c}"></button>`).join('')}</div>`;
  let panel = '';
  if (tab === 'hair') {
    panel = `<div class="opt-lbl">ヘアスタイル</div>${optBtns('hair', HAIRS, look.hair)}
      <div class="opt-lbl">髪の色</div>${swatches('hairColor', HAIR_COLORS, look.hairColor)}`;
  } else if (tab === 'body') {
    panel = `<div class="opt-lbl">肌の色</div><div class="opt-row">${SKIN_TONES.map((c, i) => `<button class="swatch ${(look.skin || 0) === i ? 'on' : ''}" data-group="skin" data-val="${i}" style="background:${c}"></button>`).join('')}</div>
      <div class="opt-lbl">瞳の色</div>${swatches('eye', EYE_COLORS, look.eye)}
      <div class="opt-lbl">プリセット</div><div class="preset-row">${PRESETS.map((p, i) => `<button class="opt small" data-preset="${i}">${p.label}</button>`).join('')}</div>`;
  } else if (tab === 'cloth') {
    panel = `<div class="opt-lbl">ふくの形</div>${optBtns('fit', FITS, look.fit || 'jacket')}
      <div class="opt-lbl">服の色</div>${swatches('cloth', CLOTH_COLORS, look.cloth)}`;
  } else {
    panel = `<div class="opt-lbl">アクセサリー</div>${optBtns('acc', ACCS, look.acc)}`;
  }
  creatorOv.innerHTML = `<div class="card creator-card">
    <div class="creator-grid">
      <div class="creator-prev">
        <canvas id="creatorCv" width="160" height="176"></canvas>
        <div class="prev-name">${esc(ui.form.pname || '審査官')}</div>
        <div class="prev-ctrl">
          <button class="btn ghost small" id="crWalk">${ui.crWalk ? 'とまる' : 'あるく'}</button>
          <button class="btn ghost small" id="crRand">ランダム</button>
        </div>
        ${others.length ? `<div class="prev-others"><div class="po-lbl">いっしょに遊ぶ人</div><canvas id="creatorOthers" width="150" height="52"></canvas></div>` : ''}
      </div>
      <div class="creator-opts">
        <div class="field-title">キャラクリエイト</div>
        <p class="creator-sub">キミだけの審査官をつくろう。選んだ見た目は相棒にもすぐ見えるよ。</p>
        <div class="cr-tabs">${tabs.map(([id, label]) => `<button class="cr-tab ${tab === id ? 'on' : ''}" data-tab="${id}">${label}</button>`).join('')}</div>
        <div class="cr-panel">${panel}</div>
      </div>
    </div>
    <div class="row-btns"><button class="btn primary" id="crOk">準備OK！</button></div>
  </div>`;
  creatorOv.querySelectorAll('[data-tab]').forEach((b) => {
    b.onclick = () => { ui.crTab = b.dataset.tab; renderCreator(); };
  });
  creatorOv.querySelectorAll('[data-group]').forEach((b) => {
    b.onclick = () => {
      const g = b.dataset.group, v = b.dataset.val;
      if (['hairColor', 'eye', 'cloth', 'skin'].includes(g)) ui.look[g] = Number(v);
      else ui.look[g] = v;
      applyLookChange();
      renderCreator();
    };
  });
  creatorOv.querySelectorAll('[data-preset]').forEach((b) => {
    b.onclick = () => {
      ui.look = Object.assign({}, DEFAULT_LOOK, PRESETS[Number(b.dataset.preset)].look);
      applyLookChange();
      renderCreator();
    };
  });
  $('crWalk').onclick = () => { ui.crWalk = !ui.crWalk; renderCreator(); };
  $('crRand').onclick = () => { ui.look = randLook(); applyLookChange(); renderCreator(); };
  $('crOk').onclick = () => { applyLookChange(); send({ type: 'ready' }); };
}
function drawCreatorPreview() {
  const c2 = $('creatorCv');
  if (!c2 || !creatorOv.classList.contains('show')) return;
  const x2 = c2.getContext('2d');
  x2.imageSmoothingEnabled = false;
  x2.fillStyle = '#e9d9b8';
  x2.fillRect(0, 0, 160, 176);
  // window hint on the wall
  x2.fillStyle = '#c9b68f'; x2.fillRect(14, 10, 40, 28);
  x2.fillStyle = '#8fb8d8'; x2.fillRect(17, 13, 34, 22);
  x2.fillStyle = '#c9b68f'; x2.fillRect(33, 13, 2, 22); x2.fillRect(17, 23, 34, 2);
  // desk hint
  x2.fillStyle = '#a06a42'; x2.fillRect(104, 40, 44, 8);
  x2.fillStyle = '#7c4f2f'; x2.fillRect(104, 48, 44, 3);
  x2.fillStyle = '#f8f3e2'; x2.fillRect(114, 36, 12, 8);
  // floor
  x2.fillStyle = '#d2b98d'; x2.fillRect(0, 140, 160, 36);
  x2.fillStyle = '#b89e73'; x2.fillRect(0, 140, 160, 2);
  for (let i = 0; i < 4; i++) x2.fillRect(20 + i * 40, 140, 1, 36);
  // avatar (scale 5 = 80x120)
  let px = 78;
  if (ui.crWalk) px = 78 + Math.sin(time / 420) * 22;
  drawAvatar(x2, px, 170, ui.look, { scale: 5, shadow: true, walk: ui.crWalk });
  // other players in the room
  const o2 = $('creatorOthers');
  if (o2 && server) {
    const y2 = o2.getContext('2d');
    y2.imageSmoothingEnabled = false;
    y2.fillStyle = '#e9d9b8'; y2.fillRect(0, 0, 150, 52);
    y2.fillStyle = '#d2b98d'; y2.fillRect(0, 40, 150, 12);
    const others = server.players.filter((p) => p.id !== myId).slice(0, 3);
    others.forEach((p, i) => drawAvatar(y2, 27 + i * 48, 50, p.look || DEFAULT_LOOK, { scale: 2, shadow: true }));
  }
}
function renderWaiting(title, sub) {
  waitOv.innerHTML = `<div class="card wait-card">
    <div class="tut-mark">待</div>
    <h2>${esc(title)}</h2>
    <p class="wait-sub">${esc(sub)}</p>
  </div>`;
}

// ---------- intro movie ----------
const MOVIE_TEXTS = [
  'アカリ町。人間とAIが、となり同士で暮らす、ちょっと不思議な街。\nあんまり平和で、ちょっと退屈。……のはずだった。',
  '半年前、あなたの大切な人「ミライ」がAIと判定され、街を去った。\n部屋には、まだ2人の写真が飾ってある。',
  '「AI」と判定された者は、二度とこの街には住めない。\n本当にミライはAIだったのか？——あなたには、確かめたいことがある。',
  'ある日、ポストに一通の手紙が届いた。\n「第7審査局 審査官 募集」\n——あの判定を下した場所に、自分が立つ。',
  '第7審査局。人の「らしさ」を、書類とことばで確かめる窓口。\n初日、局長のあいさつは短かった。\n「書類と、ことば。それだけを信じなさい」',
  '相棒と過ごす7日間。そして7日目のあと、この審査局は閉鎖される。\nさあ、7日間のはじまりだ。',
];
function updateMovieChrome() {
  const m = ui.movie;
  if (!m) return;
  const step = $('movieStep'), dots = $('movieDots'), file = $('movieFile');
  if (step) step.textContent = `${m.scene + 1} / ${MOVIE_TEXTS.length}`;
  if (file) file.textContent = `FILE No.${m.scene + 1}`;
  if (dots) dots.innerHTML = MOVIE_TEXTS.map((_, i) => `<i class="${i === m.scene ? 'on' : ''}"></i>`).join('');
}
function startMovie() {
  ui.movie = { active: true, scene: 0, t0: time, shownLen: -1, doneTyping: false };
  movieOv.innerHTML = `<div class="movie-wrap">
    <div class="movie-head"><span class="movie-file" id="movieFile">FILE No.1</span><span>第7審査局 〜七日間の審査〜</span></div>
    <div class="movie-panel"><canvas id="movieCv" width="240" height="135"></canvas></div>
    <div class="movie-narr"><div class="narr-who">語り</div><div class="movie-text" id="movieText"></div></div>
    <div class="movie-ctrl">
      <span class="movie-dots" id="movieDots"></span>
      <span class="movie-step" id="movieStep">1 / ${MOVIE_TEXTS.length}</span>
      <button class="btn ghost small" id="movieSkip">スキップ</button>
      <button class="btn primary small" id="movieNext">つぎへ ▶</button>
    </div>
  </div>`;
  $('movieNext').onclick = movieAdvance;
  $('movieSkip').onclick = finishMovie;
  $('movieCv').onclick = movieAdvance;
  updateMovieChrome();
}
function movieAdvance() {
  const m = ui.movie;
  if (!m || !m.active) return;
  const txt = MOVIE_TEXTS[m.scene];
  if (!m.doneTyping) {
    m.t0 = time - txt.length * 32 - 100;
    return;
  }
  if (m.scene >= MOVIE_TEXTS.length - 1) { finishMovie(); return; }
  m.scene++;
  m.t0 = time;
  m.shownLen = -1;
  m.doneTyping = false;
  updateMovieChrome();
  const el = $('movieText');
  if (el) el.textContent = '';
}
function finishMovie() {
  ui.movie = null;
  ui.movieSent = true;
  send({ type: 'movieDone' });
  renderUI();
}
function updateMovie(now) {
  const m = ui.movie;
  if (!m || !m.active) return;
  const txt = MOVIE_TEXTS[m.scene];
  const elapsed = now - m.t0;
  const n = Math.min(txt.length, Math.floor(elapsed / 32));
  if (n !== m.shownLen) {
    m.shownLen = n;
    const el = $('movieText');
    if (el) el.textContent = txt.slice(0, n);
    if (n >= txt.length) {
      m.doneTyping = true;
      const nb = $('movieNext');
      if (nb) nb.textContent = m.scene >= MOVIE_TEXTS.length - 1 ? '研修をはじめる ▶' : 'つぎへ ▶';
    }
  }
  drawMovieFrame(now);
}
function drawMovieFrame(now) {
  const cv = $('movieCv');
  if (!cv) return;
  const c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  const F = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x | 0, y | 0, w | 0, h | 0); };
  const T = (str, x, y, size, col) => {
    c.font = `${size}px ${FONT}`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = col; c.fillText(str, x, y);
  };
  const m = ui.movie;
  const mine = ui.look;
  const others = server ? server.players.filter((p) => p.id !== myId) : [];
  const hasPartner = others.length > 0;
  const partner = hasPartner ? (others[0].look || DEFAULT_LOOK) : DEFAULT_LOOK;
  const t = now;
  const sc = m.scene;

  if (sc === 0) {
    // rainy night town
    const sky = ['#141a33', '#1b2344', '#232c55', '#2c3766'];
    for (let i = 0; i < 4; i++) F(0, i * 22, 240, 22, sky[i]);
    F(196, 16, 14, 14, '#f3e7b0'); F(200, 14, 10, 14, '#f3e7b0');
    const bs = [[0, 70, 34, 65, '#10162a'], [36, 52, 30, 83, '#151d36'], [70, 78, 26, 57, '#0f1526'], [100, 44, 38, 91, '#131a30'], [142, 66, 30, 69, '#11182c'], [176, 56, 30, 79, '#151c34'], [210, 74, 30, 61, '#10162a']];
    for (const [x, y, w, h, col] of bs) F(x, y, w, h, col);
    for (let bi = 0; bi < bs.length; bi++) {
      const [x, y, w, h] = bs[bi];
      for (let wy = y + 6; wy < y + h - 6; wy += 10) {
        for (let wx = x + 4; wx < x + w - 5; wx += 8) {
          const lit = ((wx * 7 + wy * 3 + bi) % 5) !== 0;
          const flick = ((Math.floor(t / 800) + wx + bi) % 9) === 0;
          if (lit && !flick) F(wx, wy, 4, 5, '#ffd98a');
          else if (lit) F(wx, wy, 4, 5, '#8a7a4e');
        }
      }
    }
    F(0, 120, 240, 15, '#0d1224');
    F(60, 60, 2, 62, '#3b4463'); F(54, 56, 14, 5, '#3b4463'); F(56, 61, 10, 4, '#ffe9a8');
    for (let i = 0; i < 70; i++) {
      const rx = (i * 37 + (t * 0.09 * (i % 3 + 2))) % 252 - 8;
      const ry = (i * 53 + t * 0.35 * (i % 3 + 2)) % 140;
      F(rx, ry, 1, 4, '#8fa4cc');
    }
  } else if (sc === 1) {
    // letter arrives
    F(0, 0, 240, 90, '#caa06c');
    F(0, 84, 240, 6, '#6b4429');
    F(0, 90, 240, 45, '#8a5a3a');
    F(148, 14, 64, 50, '#3a2a1a'); F(152, 18, 56, 42, '#1b2344');
    F(180, 18, 2, 42, '#3a2a1a'); F(152, 38, 56, 2, '#3a2a1a');
    F(192, 22, 8, 8, '#f3e7b0');
    F(30, 40, 4, 46, '#4a3826'); F(20, 30, 24, 12, '#ffe08a'); F(14, 42, 36, 3, '#ffe9a8');
    // framed photo of someone dear
    F(92, 12, 40, 32, '#4a3826'); F(95, 15, 34, 26, '#2a3355');
    F(104, 30, 16, 9, '#ef8fb0'); F(106, 27, 12, 3, '#ef8fb0');
    F(108, 20, 8, 8, '#f6cfae'); F(106, 20, 12, 4, '#5a3a2a');
    F(110, 24, 1, 1, '#3a2f2a'); F(113, 24, 1, 1, '#3a2f2a');
    const glow = Math.floor(t / 500) % 2 === 0;
    const ex = 104, ey = 62;
    F(ex - 4, ey - 4, 52, 38, glow ? '#ffe08a' : '#f7d27a');
    F(ex, ey, 44, 30, '#fbf6e8');
    F(ex, ey, 44, 2, '#e5d9bd');
    for (let i = 0; i < 10; i++) { F(ex + 2 + i, ey + 2 + i, 1, 1, '#d8cbb0'); F(ex + 41 - i, ey + 2 + i, 1, 1, '#d8cbb0'); }
    F(ex + 19, ey + 14, 6, 6, '#c8503f');
  } else if (sc === 2) {
    // Mirai walks away through the town gate at dusk
    const sky2 = ['#3a3350', '#54436a', '#8a5a6a', '#c9805e'];
    for (let i = 0; i < 4; i++) F(0, i * 16, 240, 16, sky2[i]);
    F(0, 64, 240, 71, '#5a4a4c');
    F(0, 64, 240, 2, '#3f3436');
    // town wall with open gate
    F(64, 22, 112, 44, '#6b5f66');
    F(64, 22, 112, 4, '#8a7c80');
    F(64, 22, 4, 44, '#544a52'); F(172, 22, 4, 44, '#544a52');
    for (let i = 1; i < 7; i++) F(64 + i * 16, 26, 1, 40, '#5e5358');
    for (let i = 0; i < 8; i++) F(68 + i * 13, 18, 6, 3, '#8a7c80');
    F(110, 44, 20, 20, '#3b3236');
    // road
    F(106, 64, 28, 71, '#463c3e');
    // distant town silhouettes
    F(0, 54, 64, 12, '#4a3f4a'); F(176, 56, 64, 10, '#463b46');
    // gate sign
    F(92, 6, 56, 13, '#e9dcc0'); F(94, 8, 52, 9, '#e9dcc0');
    T('街の外へ', 120, 12, 7, '#5a3a22');
    // Mirai (far away, walking off, back turned)
    const step2 = Math.floor(t / 240) % 2;
    drawAvatar(c, 120, 62 + step2, { hair: 'twin', hairColor: 3, eye: 0, cloth: 4, acc: 'none', skin: 0, fit: 'coat' }, { scale: 1, shadow: false });
    // you, in the foreground watching
    drawAvatar(c, 74, 130, mine, { scale: 2, shadow: true, blink: false });
  } else if (sc === 3) {
    // the bureau building
    F(0, 0, 240, 92, '#a8d8f0');
    F(0, 92, 240, 43, '#8fbf6e');
    F(0, 118, 240, 17, '#c4bba8');
    for (let i = 0; i < 3; i++) F(((t * 0.012 + i * 90) % 300) - 40, 12 + i * 12, 34, 7, '#ffffff');
    // building (x 34..158)
    F(34, 30, 124, 88, '#e3d5b5');
    F(30, 24, 132, 8, '#8a5a3a');
    F(34, 30, 124, 2, '#c9b68f');
    for (const wy of [58, 80]) for (const wx of [44, 72, 100]) { F(wx, wy, 18, 14, '#7fb4d8'); F(wx, wy, 18, 2, '#5b8fb0'); F(wx + 8, wy, 2, 14, '#5b8fb0'); }
    F(86, 92, 20, 26, '#6b4429'); F(94, 96, 4, 22, '#4a2d1a');
    F(50, 36, 92, 16, '#f6ecd4'); F(50, 36, 92, 2, '#2a1f14'); F(50, 50, 92, 2, '#2a1f14');
    T('第7審査局', 96, 45, 11, '#33210f');
    if (hasPartner) {
      drawAvatar(c, 186, 128, mine, { scale: 2, shadow: true });
      drawAvatar(c, 220, 128, partner, { scale: 2, shadow: true });
    } else {
      drawAvatar(c, 200, 128, mine, { scale: 2, shadow: true });
    }
  } else if (sc === 4) {
    // counter interior
    F(0, 0, 240, 135, '#d8c198');
    for (let y = 16; y < 135; y += 16) F(0, y, 240, 1, '#b89e73');
    drawAvatar(c, 120, 78, { hair: 'bob', hairColor: 1, eye: 0, cloth: 0, acc: 'glasses' }, { scale: 2, shadow: false, blink: false });
    F(58, 56, 124, 30, '#8a5a3a');
    F(54, 50, 132, 7, '#b98355');
    F(58, 84, 124, 2, '#6b4429');
    F(92, 62, 56, 14, '#f5e8cd'); F(92, 62, 56, 1, '#b89f74'); F(92, 75, 56, 1, '#b89f74');
    T('受付', 120, 69, 8, '#4a3018');
    // speech dots
    F(150, 30, 44, 18, '#ffffff'); F(150, 30, 44, 2, '#2a1f14'); F(150, 46, 44, 2, '#2a1f14');
    F(150, 30, 2, 18, '#2a1f14'); F(192, 30, 2, 18, '#2a1f14');
    for (let i = 0; i < 3; i++) if (Math.floor(t / 350) % 4 >= i) F(160 + i * 9, 38, 4, 4, '#5a4023');
    if (hasPartner) {
      drawAvatar(c, 86, 132, mine, { scale: 2, shadow: true });
      drawAvatar(c, 158, 132, partner, { scale: 2, shadow: true });
    } else {
      drawAvatar(c, 120, 132, mine, { scale: 2, shadow: true });
    }
  } else {
    // final: starry sky with characters
    const sky = ['#0d1130', '#131a3d', '#1a234c', '#232d5e'];
    for (let i = 0; i < 4; i++) F(0, i * 30, 240, 30, sky[i]);
    for (let i = 0; i < 46; i++) {
      const sx = (i * 67 + 13) % 240, sy = (i * 29 + 7) % 100;
      const tw = (Math.floor(t / 350) + i) % 3;
      if (tw !== 0) F(sx, sy, 1, 1, tw === 1 ? '#ffffff' : '#9aa8de');
    }
    F(198, 14, 16, 16, '#f3e7b0'); F(194, 18, 16, 10, '#f3e7b0');
    F(0, 116, 240, 19, '#0a0e22');
    if (hasPartner) {
      drawAvatar(c, 100, 130, mine, { scale: 3, shadow: false });
      drawAvatar(c, 142, 130, partner, { scale: 3, shadow: false });
    } else {
      drawAvatar(c, 120, 130, mine, { scale: 3, shadow: false });
    }
    T('第7審査局', 120, 16, 12, '#f3e7b0');
  }
}

// ---------- other overlays ----------
const TUT = [
  { mark: '審', title: 'ようこそ、第7審査局へ', text: 'あなたは審査官です。窓口に来る申請者が「人間」か「AI」かを見分けましょう。\n書類と会話に矛盾があれば「AI」、なければ「人間」です。' },
  { mark: '歩', title: '1. 歩く', text: '床をタップした場所へ歩きます。\nPCでは WASD か矢印キーでも歩けます。' },
  { mark: '調', title: '2. 調べる・聞く', text: '机の書類をタップすると内容を見られます。\n申請者をタップすると会話モードになり、書類を手に持ったまま質問して、答えが書類と合っているか確かめられます。\nPCでは近くで E キーでも操作できます。' },
  { mark: '判', title: '3. 判定する', text: '右の判定台にある「人間」「AI」の判子をタップ。\nみんなの判子がそろうと確定します。ソロならひとりで決められます。' },
  { mark: '話', title: '4. 相談する', text: '部屋では通話しながら相談して決めましょう。\nみんなで書類を全部調べてから判定するとチームワークボーナス！\n調べた書類は上のチェックに表示されます。7日間、がんばって！' },
];

function renderOverlaysUI() {
  for (const ov of ALL_OV) ov.classList.remove('show');
  if (!ui.joined) {
    // title screen (retro desktop) and the game are independent screens
    appEl.style.display = 'none';
    if (!boot.done) { bootCv.style.display = 'block'; titleScreen.style.display = 'none'; }
    else renderDesk();
    return;
  }
  appEl.style.display = '';
  titleScreen.style.display = 'none';
  bootCv.style.display = 'none';
  if (ui.bye) { renderBye(); byeOv.classList.add('show'); return; }
  if (!server) return;

  if (server.phase === 'create') {
    const meP = server.players.find((p) => p.id === myId);
    if (meP && meP.ready) {
      renderWaiting('相棒の準備を待っています…', '準備OK！ 相棒が準備を終えると、ムービーが始まります。');
      waitOv.classList.add('show');
    } else {
      renderCreator();
      creatorOv.classList.add('show');
    }
    return;
  }
  if (server.phase === 'movie') {
    if (ui.movie && ui.movie.active) { movieOv.classList.add('show'); return; }
    const meP = server.players.find((p) => p.id === myId);
    if ((meP && meP.movieDone) || ui.movieSent) {
      renderWaiting('相棒もムービーを見ています…', 'ムービーが終わると、研修が始まります。');
      waitOv.classList.add('show');
    } else {
      startMovie();
      movieOv.classList.add('show');
    }
    return;
  }

  if (ui.tutorial) { renderTutorial(); tutOv.classList.add('show'); return; }
  if (ui.confirm) { renderConfirm(); confirmOv.classList.add('show'); return; }
  if (ui.doc) { renderDoc(); docOv.classList.add('show'); return; }
  if (server.phase === 'intro') { renderIntro(); introOv.classList.add('show'); }
  else if (server.phase === 'result') { renderResult(); resultOv.classList.add('show'); }
  else if (server.phase === 'ending') { renderEnding(); endingOv.classList.add('show'); }
}

function renderUI() {
  renderOverlaysUI();
  const vis = !!(ui.talk && ui.joined && server && server.phase === 'play' && !ui.bye && !ui.tutorial && !ui.doc && !ui.confirm);
  talkPanel.classList.toggle('show', vis);
  if (vis) { const el = $('talkLog'); if (el) el.scrollTop = el.scrollHeight; }
}

function renderBye() {
  byeOv.innerHTML = `<div class="card wait-card">
    <div class="tut-mark">結</div>
    <h2>おつかれさまでした！</h2>
    <p class="wait-sub">7日間の審査は終わりです。ページを閉じてOKです。<br>また遊ぶときは、もう一度ページを開いてね。</p>
    <div class="row-btns"><button class="btn primary big" id="byeBack">タイトルへもどる</button></div>
  </div>`;
  $('byeBack').onclick = () => { ui.bye = false; doLeave(); };
}

function renderTutorial() {
  const s = TUT[ui.tutStep];
  const last = ui.tutStep === TUT.length - 1;
  tutOv.innerHTML = `<div class="card tut-card">
    <div class="tut-mark">${s.mark}</div>
    <div class="tut-step">${ui.tutStep + 1} / ${TUT.length}</div>
    <h2 class="tut-title">${esc(s.title)}</h2>
    <p class="tut-text">${esc(s.text)}</p>
    <div class="row-btns">
      ${ui.tutStep > 0 ? '<button class="btn ghost" id="tutBack">もどる</button>' : ''}
      <button class="btn ghost" id="tutSkip">スキップ</button>
      <button class="btn primary" id="tutNext">${last ? 'はじめる' : 'つぎへ'}</button>
    </div>
  </div>`;
  const back = $('tutBack');
  if (back) back.onclick = () => { ui.tutStep--; renderUI(); };
  $('tutSkip').onclick = closeTutorial;
  $('tutNext').onclick = () => {
    if (last) closeTutorial();
    else { ui.tutStep++; renderUI(); }
  };
}
function closeTutorial() {
  ui.tutorial = false;
  try { localStorage.setItem('shinsa_tut', '1'); } catch {}
  renderUI();
}

function renderIntro() {
  introOv.innerHTML = `<div class="card">
    <div class="day-tag">DAY ${server.day} / ${server.dayCount}</div>
    <h2>${esc(server.dayTitle)}</h2>
    <p class="story">${esc(server.dayStory)}</p>
    <button class="btn primary big" id="introBtn">審査をはじめる</button>
    <p class="center-note">${server.room.solo ? '' : '相棒が押しても始まります'}</p>
  </div>`;
  $('introBtn').onclick = () => send({ type: 'next' });
}

function rowsHtml(rows) {
  return '<dl class="rows">' + rows.map(([k, v]) => `<div class="row"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('') + '</dl>';
}
function renderDoc() {
  const c = server.caseData;
  if (!c) { ui.doc = null; return; }
  const key = ui.doc.key;
  let title, body;
  if (key === 'id') { title = '本人確認書類'; body = rowsHtml(c.id); }
  else if (key === 'form') { title = '申請書'; body = rowsHtml(c.form); }
  else {
    title = '申請者への聞き取り';
    body = c.interview.map(([q, a]) => `<div class="qa"><div class="q">${esc(q)}</div><div class="a">${esc(a)}</div></div>`).join('');
  }
  docOv.innerHTML = `<div class="card paper">
    <div class="paper-head"><span class="paper-tag">第7審査局</span><h2>${title}</h2></div>
    <div class="paper-body">${body}</div>
    <div class="row-btns"><button class="btn primary" id="docClose">とじる</button></div>
  </div>`;
  $('docClose').onclick = () => { ui.doc = null; renderUI(); };
}

function renderConfirm() {
  const v = ui.confirm.verdict;
  const isAi = v === 'ai';
  const multi = !server.room.solo && server.players.length > 1;
  confirmOv.innerHTML = `<div class="card">
    <div class="day-tag">判定</div>
    <p class="result-line">申請者「${esc(server.caseData.name)}」を</p>
    <div class="confirm-verdict ${isAi ? 'ai' : 'human'}">「${isAi ? 'AI' : '人間'}」と判定しますか？</div>
    <p class="result-line">${multi ? 'みんなの判子がそろうと確定します。あとから押し直せます。' : 'この判定は確定し、あとから変更できません。'}</p>
    <div class="row-btns">
      <button class="btn ghost" id="cfNo">やめる</button>
      <button class="btn ${isAi ? 'danger' : 'green'}" id="cfYes">判子を押す</button>
    </div>
  </div>`;
  $('cfNo').onclick = () => { ui.confirm = null; renderUI(); };
  $('cfYes').onclick = () => {
    const verdict = ui.confirm.verdict;
    ui.confirm = null;
    send({ type: 'vote', verdict });
    renderUI();
  };
}

function verdictLabel(v) { return v === 'ai' ? 'AI' : '人間'; }
function renderResult() {
  const r = server.lastResult;
  const isLast = server.day === server.dayCount && server.caseIdx + 1 === server.caseCount;
  resultOv.innerHTML = `<div class="card">
    <div class="result-big ${r.correct ? 'true' : 'false'}">${r.correct ? '正解！' : '不正解…'}</div>
    <p class="result-line">正解は <span class="stamp ${r.answer}">${verdictLabel(r.answer)}</span> でした。${r.correct ? '' : `みんなの判定は <span class="stamp ${r.verdict}">${verdictLabel(r.verdict)}</span>。`}</p>
    <div class="explain">${esc(r.explanation)}</div>
    ${r.teamwork ? '<p class="team-note">チームワークボーナス！ 全員で書類を全部調べた</p>' : ''}
    <p class="by">判定者: ${esc(r.by)}</p>
    <div class="row-btns"><button class="btn primary big" id="resNext">${isLast ? '最終結果を見る' : 'つぎへ'}</button></div>
  </div>`;
  $('resNext').onclick = () => send({ type: 'next' });
}

function renderEnding() {
  const e = server.ending;
  const multi = !server.room.solo;
  endingOv.innerHTML = `<div class="card">
    <div class="day-tag" style="text-align:center">7日間の審査 完了</div>
    <div class="rank">${esc(e.rank)}</div>
    <h2 class="ending-title">${esc(e.title)}</h2>
    <p class="ending-score">${e.total}件中 ${e.score}件 正解${multi ? ` ・ チームワーク ${server.teamBonus}回` : ''}</p>
    <p class="ending-text">${esc(e.text)}</p>
    <div class="row-btns">
      <button class="btn primary" id="endAgain">もういちど遊ぶ</button>
      <button class="btn" id="endTitle">${multi ? '部屋を作り直す' : 'タイトルへ'}</button>
    </div>
    <div class="row-btns"><button class="btn ghost" id="endClose">とじる</button></div>
    ${multi ? '<p class="center-note">同じ部屋のみんなも最初から遊べます</p>' : ''}
  </div>`;
  $('endAgain').onclick = () => send({ type: 'next' });
  $('endTitle').onclick = () => doLeave();
  $('endClose').onclick = () => {
    try { window.close(); } catch {}
    setTimeout(() => { ui.bye = true; renderUI(); }, 150);
  };
}

// ---------- interaction ----------
function modalOpen() { return ui.tutorial || !!ui.doc || !!ui.confirm || !!ui.talk; }
function canAct() { return ui.joined && server && server.phase === 'play' && !modalOpen() && !ui.bye; }

function nearestSpot() {
  let best = null, bd = Infinity;
  for (const s of SPOTS) {
    const d = Math.hypot(me.x - s.x, me.y - s.y);
    if (d < s.r && d < bd) { bd = d; best = s; }
  }
  return best;
}
function triggerSpot(spot) {
  if (!canAct()) return;
  if (spot.kind === 'doc') {
    ui.doc = { key: spot.doc };
    send({ type: 'inspect', key: spot.doc });
    renderUI();
  } else if (spot.kind === 'interview') {
    startTalk();
  } else if (spot.kind === 'stamp') {
    ui.confirm = { verdict: spot.verdict };
    renderUI();
  }
}

// ---------- talk mode (zoom + real conversation) ----------
function stopTalkTimer() {
  if (ui.talk && ui.talk.timer) { clearTimeout(ui.talk.timer); ui.talk.timer = null; }
}
function startTalk() {
  if (!canAct()) return;
  ui.talk = { asked: [], log: [], typing: false, timer: null };
  send({ type: 'inspect', key: 'interview' });
  renderTalk();
  renderVotes();
  renderUI();
}
function endTalk() {
  stopTalkTimer();
  ui.talk = null;
  renderVotes();
  renderUI();
}
function askQuestion(i) {
  const t = ui.talk;
  if (!t || t.typing || t.asked.includes(i)) return;
  const c = server && server.caseData;
  if (!c) return;
  const qa = c.interview[i];
  if (!qa) return;
  t.asked.push(i);
  t.log.push({ who: 'me', text: qa[0] });
  t.typing = true;
  renderTalk();
  t.timer = setTimeout(() => {
    if (!ui.talk) return;
    ui.talk.typing = false;
    ui.talk.timer = null;
    ui.talk.log.push({ who: 'them', text: qa[1] });
    renderTalk();
  }, 480);
}
function renderTalk() {
  const t = ui.talk;
  const c = server && server.caseData;
  if (!t || !c) return;
  const log = t.log.length
    ? t.log.map((m) => m.who === 'me'
      ? `<div class="tmsg me"><div class="tbubble me">${esc(m.text)}</div></div>`
      : `<div class="tmsg them"><div class="twho">${esc(c.name)}</div><div class="tbubble them">${esc(m.text)}</div></div>`).join('')
      + (t.typing ? '<div class="tmsg them"><div class="tbubble them typing">…</div></div>' : '')
    : '<div class="talk-empty">質問を選んで話しかけてみよう。\n返ってきた言葉が、書類と合っているか確かめよう。</div>';
  const qs = c.interview.map((qa, i) => t.asked.includes(i) ? '' : `<button class="btn qbtn" data-q="${i}">${esc(qa[0])}</button>`).join('');
  talkPanel.innerHTML = `<div class="talk-head">
      <span class="talk-title">申請者：${esc(c.name)} さん</span>
      <span class="talk-hint">書類を手に持って、話を聞こう</span>
    </div>
    <div class="talk-log" id="talkLog">${log}</div>
    <div class="talk-qs" id="talkQs">${qs || '<div class="talk-done">聞けることは全部聞いた。判定台で判子を押そう。</div>'}</div>
    <div class="talk-ctrl">
      <button class="btn ghost small" id="talkDocId">本人確認を見る</button>
      <button class="btn ghost small" id="talkDocForm">申請書を見る</button>
      <button class="btn primary small" id="talkEnd">会話を終える</button>
    </div>`;
  talkPanel.querySelectorAll('[data-q]').forEach((b) => { b.onclick = () => askQuestion(Number(b.dataset.q)); });
  const di = $('talkDocId'), df = $('talkDocForm'), te = $('talkEnd');
  if (di) di.onclick = () => { ui.doc = { key: 'id' }; renderUI(); };
  if (df) df.onclick = () => { ui.doc = { key: 'form' }; renderUI(); };
  if (te) te.onclick = endTalk;
  const el = $('talkLog');
  if (el) el.scrollTop = el.scrollHeight;
}

// ---------- collision & path ----------
function blocked(x, y) {
  const R = RAD;
  if (x < BOUNDS.minX + R || x > BOUNDS.maxX - R || y < BOUNDS.minY + R || y > BOUNDS.maxY - R) return true;
  for (const s of SOLIDS) {
    if (x > s.x - R && x < s.x + s.w + R && y > s.y - R && y < s.y + s.h + R) return true;
  }
  return false;
}
function stepMove(dx, dy) {
  const nx = me.x + dx;
  if (!blocked(nx, me.y)) me.x = nx;
  const ny = me.y + dy;
  if (!blocked(me.x, ny)) me.y = ny;
}
function segHitsRect(x1, y1, x2, y2, r, pad) {
  const minX = r.x - pad, maxX = r.x + r.w + pad, minY = r.y - pad, maxY = r.y + r.h + pad;
  let t0 = 0, t1 = 1;
  const dx = x2 - x1, dy = y2 - y1;
  const p = [-dx, dx, -dy, dy];
  const q = [x1 - minX, maxX - x1, y1 - minY, maxY - y1];
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) {
      if (q[i] < 0) return false;
    } else {
      const t = q[i] / p[i];
      if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
      else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
  }
  return t0 <= t1;
}
function planPath(sx, sy, tx, ty) {
  const pts = [];
  let cx = sx, cy = sy;
  for (const s of SOLIDS) {
    if (segHitsRect(cx, cy, tx, ty, s, 9)) {
      const pad = 14;
      const cs = [
        { x: s.x - pad, y: s.y - pad }, { x: s.x + s.w + pad, y: s.y - pad },
        { x: s.x - pad, y: s.y + s.h + pad }, { x: s.x + s.w + pad, y: s.y + s.h + pad },
      ].filter((c) => !blocked(c.x, c.y));
      let best = null, bd = Infinity;
      for (const c of cs) {
        if (segHitsRect(cx, cy, c.x, c.y, s, 8) || segHitsRect(c.x, c.y, tx, ty, s, 8)) continue;
        const d = Math.hypot(cx - c.x, cy - c.y) + Math.hypot(tx - c.x, ty - c.y);
        if (d < bd) { bd = d; best = c; }
      }
      if (best) { pts.push(best); cx = best.x; cy = best.y; }
    }
  }
  pts.push({ x: tx, y: ty });
  return pts;
}
function resolveWalkable(x, y) {
  x = Math.max(BOUNDS.minX + 10, Math.min(BOUNDS.maxX - 10, x));
  y = Math.max(BOUNDS.minY + 10, Math.min(BOUNDS.maxY - 10, y));
  const R = 9;
  for (const s of SOLIDS) {
    if (x > s.x - R && x < s.x + s.w + R && y > s.y - R && y < s.y + s.h + R) {
      const dl = x - (s.x - R), dr = (s.x + s.w + R) - x, dt = y - (s.y - R), db = (s.y + s.h + R) - y;
      const m = Math.min(dl, dr, dt, db);
      if (m === dl) x = s.x - R - 1;
      else if (m === dr) x = s.x + s.w + R + 1;
      else if (m === dt) y = s.y - R - 1;
      else y = s.y + s.h + R + 1;
    }
  }
  return { x, y };
}

// ---------- input ----------
canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (!canAct()) return;
  const rect = canvas.getBoundingClientRect();
  const wx = (e.clientX - rect.left) / rect.width * W;
  const wy = (e.clientY - rect.top) / rect.height * H;
  let spot = null, bd = Infinity;
  for (const s of SPOTS) {
    const d = Math.hypot(wx - s.x, wy - s.y);
    if (d < 32 && d < bd) { bd = d; spot = s; }
  }
  if (spot) {
    me.pending = spot;
    me.path = planPath(me.x, me.y, spot.stand.x, spot.stand.y);
    me.stuck = 0;
  } else {
    const t = resolveWalkable(wx, wy);
    me.pending = null;
    me.path = planPath(me.x, me.y, t.x, t.y);
    me.stuck = 0;
  }
});

window.addEventListener('keydown', (e) => {
  const tag = e.target && e.target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  const k = e.key;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(k)) e.preventDefault();
  if (k === 'Enter' || k === ' ') {
    if (ui.movie && ui.movie.active && movieOv.classList.contains('show')) { movieAdvance(); return; }
  }
  if (k === 'Escape') {
    if (ui.doc) { ui.doc = null; renderUI(); }
    else if (ui.confirm) { ui.confirm = null; renderUI(); }
    return;
  }
  if (!canAct()) return;
  if (k === 'e' || k === 'E' || k === 'Enter' || k === ' ') {
    const s = nearestSpot();
    if (s) triggerSpot(s);
    return;
  }
  keys.add(k);
});
window.addEventListener('keyup', (e) => keys.delete(e.key));
window.addEventListener('blur', () => keys.clear());
document.addEventListener('visibilitychange', () => { if (document.hidden) keys.clear(); });

// ---------- movement ----------
function updateMovement(dt) {
  me.moving = false;
  if (!canAct()) { keys.clear(); return; }
  let vx = 0, vy = 0;
  if (keys.has('ArrowLeft') || keys.has('a') || keys.has('A')) vx -= 1;
  if (keys.has('ArrowRight') || keys.has('d') || keys.has('D')) vx += 1;
  if (keys.has('ArrowUp') || keys.has('w') || keys.has('W')) vy -= 1;
  if (keys.has('ArrowDown') || keys.has('s') || keys.has('S')) vy += 1;

  if (vx || vy) {
    const len = Math.hypot(vx, vy);
    vx /= len; vy /= len;
    me.path = null; me.pending = null;
    if (vx) me.face = vx > 0 ? 1 : -1;
    stepMove(vx * SPEED * dt, vy * SPEED * dt);
    me.moving = true;
  } else if (me.path && me.path.length) {
    const wp = me.path[0];
    const dx = wp.x - me.x, dy = wp.y - me.y;
    const d = Math.hypot(dx, dy);
    if (d < 3) {
      me.path.shift();
      if (me.path.length === 0 && me.pending) {
        const sp = me.pending;
        me.pending = null;
        triggerSpot(sp);
        return;
      }
    } else {
      const st = Math.min(d, SPEED * dt);
      if (Math.abs(dx) > 1) me.face = dx > 0 ? 1 : -1;
      const ox = me.x, oy = me.y;
      stepMove(dx / d * st, dy / d * st);
      me.moving = true;
      if (Math.hypot(me.x - ox, me.y - oy) < 0.15) {
        me.stuck += dt;
        if (me.stuck > 0.6) {
          if (me.pending) {
            const sp = me.pending;
            if (Math.hypot(me.x - sp.x, me.y - sp.y) < sp.r) {
              me.pending = null; me.path = null; me.stuck = 0;
              triggerSpot(sp);
              return;
            }
          }
          me.path = null; me.pending = null; me.stuck = 0;
        }
      } else me.stuck = 0;
    }
  }
  sendPos(false);
}
function interpOthers(dt) {
  for (const [, p] of players) {
    const dx = p.tx - p.x, dy = p.ty - p.y;
    if (Math.hypot(dx, dy) > 0.5) {
      const k = Math.min(1, dt * 14);
      p.x += dx * k; p.y += dy * k;
      p.walk = true;
      if (Math.abs(dx) > 0.4) p.face = dx > 0 ? 1 : -1;
    } else p.walk = false;
  }
}

// ---------- scene drawing ----------
function fillRect(x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function frameRect(x, y, w, h, c, t) {
  const T = t || 1;
  fillRect(x, y, w, T, c);
  fillRect(x, y + h - T, w, T, c);
  fillRect(x, y, T, h, c);
  fillRect(x + w - T, y, T, h, c);
}
function text(str, cx, cy, size, color) {
  ctx.font = `${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, Math.round(cx), Math.round(cy));
}
function textFit(str, cx, cy, maxW, size, color) {
  let s = size;
  ctx.font = `${s}px ${FONT}`;
  while (s > 6 && ctx.measureText(str).width > maxW) {
    s--;
    ctx.font = `${s}px ${FONT}`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, Math.round(cx), Math.round(cy));
}

function drawRoom(t) {
  // --- interior floor (booth) ---
  const fx = 15, fy = 50, fw = 450, fh = 242;
  fillRect(fx, fy, fw, fh, '#d8c198');
  for (let row = 0; row * 16 < fh; row++) {
    const y = fy + row * 16;
    if (row % 2 === 0) fillRect(fx, y, fw, Math.min(16, fy + fh - y), '#d2b98d');
    fillRect(fx, y, fw, 1, '#b89e73');
    const off = (row % 2) ? 24 : 56;
    for (let x = fx + off; x < fx + fw; x += 64) fillRect(x, y, 1, Math.min(16, fy + fh - y), '#b89e73');
  }
  // --- corridor outside (top strip, cool tiles) ---
  fillRect(15, 0, 450, 34, '#8f9aa6');
  for (let gx = 15; gx < 465; gx += 15) fillRect(gx, 0, 1, 34, '#7d8894');
  for (let gy = 0; gy < 34; gy += 11) fillRect(15, gy, 450, 1, '#7d8894');
  fillRect(15, 0, 450, 2, '#6b757f');
  // corridor door (right)
  fillRect(430, 4, 30, 30, '#5f4a38');
  frameRect(430, 4, 30, 30, '#3f3024', 1);
  fillRect(436, 8, 18, 22, '#7a5f48');
  fillRect(438, 10, 14, 6, '#bcd6e0');
  fillRect(438, 10, 14, 1, '#e8f2f6');
  fillRect(451, 20, 2, 2, '#e8c16a');
  text('入口', 445, 30, 7, '#f6ecd4');
  fillRect(432, 0, 26, 3, '#3f9c5c');
  fillRect(427, 31, 36, 3, '#5a4630');
  // corridor bench (left)
  fillRect(24, 22, 112, 6, '#8a6a48');
  fillRect(24, 28, 112, 3, '#6b4f34');
  fillRect(28, 31, 4, 3, '#4f3a27');
  fillRect(128, 31, 4, 3, '#4f3a27');
  // corridor poster
  fillRect(340, 6, 62, 16, '#e3d5b5');
  frameRect(340, 6, 62, 16, '#6b5a45', 1);
  textFit('順番をお待ちください', 371, 14, 56, 7, '#5a4023');
  // center opening floor continues under the window
  fillRect(168, 34, 144, 16, '#8f9aa6');
  for (let gx = 168; gx < 312; gx += 15) fillRect(gx, 34, 1, 16, '#7d8894');
  fillRect(168, 44, 144, 1, '#7d8894');
  // corridor queue figures
  drawQueue(t);
  // --- wall band (left & right of window) ---
  for (const [wx, ww] of [[15, 153], [312, 153]]) {
    fillRect(wx, 34, ww, 16, '#3b332e');
    fillRect(wx, 34, ww, 4, '#57493f');
    fillRect(wx, 48, ww, 2, '#27211d');
  }
  // wall clock (left)
  drawClock(56, 42, t);
  // calendar (right) showing the day
  fillRect(392, 36, 44, 12, '#f6ecd4');
  frameRect(392, 36, 44, 12, '#8a7a5e', 1);
  fillRect(392, 36, 44, 3, '#c8503f');
  text(`DAY ${server ? server.day : 1}`, 414, 43, 8, '#33210f');
  // --- window beam & sign ---
  fillRect(156, 20, 168, 9, '#2f2a26');
  fillRect(156, 20, 168, 1, '#54504a');
  text('審査窓口', 240, 25, 8, '#f6ecd4');
  fillRect(160, 29, 8, 23, '#2f2a26'); fillRect(161, 29, 1, 23, '#54504a');
  fillRect(312, 29, 8, 23, '#2f2a26'); fillRect(313, 29, 1, 23, '#54504a');
  fillRect(168, 30, 2, 22, '#2f2a26');
  fillRect(310, 30, 2, 22, '#2f2a26');
  // floor edge under wall
  fillRect(fx, fy, fw, 2, '#c0a87e');
  // rug
  fillRect(198, 134, 84, 34, '#b98f6a');
  frameRect(198, 134, 84, 34, '#a07c58', 2);
  frameRect(204, 140, 72, 22, '#c9a279', 1);
  // outer frame
  frameRect(13, 0, 454, 294, '#191512', 2);
  // props
  drawWallNotes();
  drawPlant();
  drawCabinet();
}
function drawWallNotes() {
  // pinned memos on the left band
  fillRect(108, 36, 14, 12, '#e9dcc0'); fillRect(113, 35, 2, 2, '#c8503f');
  fillRect(109, 39, 10, 1, '#a89a7c'); fillRect(109, 42, 8, 1, '#a89a7c');
  fillRect(126, 38, 12, 10, '#f3e6b0'); fillRect(130, 37, 2, 2, '#3f5c8a');
  fillRect(127, 41, 9, 1, '#b0a284');
  // notice board on the right band
  fillRect(344, 36, 40, 12, '#5e4a36'); frameRect(344, 36, 40, 12, '#3a2c1f', 1);
  fillRect(347, 39, 10, 7, '#e9dcc0'); fillRect(360, 38, 9, 8, '#d8e2ea'); fillRect(371, 40, 9, 6, '#f3e6b0');
}
function drawLamps(t) {
  for (const lx of [92, 396]) {
    fillRect(lx, 34, 1, 20, '#1f1a16');
    fillRect(lx - 9, 54, 19, 2, '#3d4a3c');
    fillRect(lx - 6, 56, 13, 3, '#314030');
    fillRect(lx - 4, 59, 9, 2, '#f6e3a8');
  }
  const g1 = ctx.createRadialGradient(92, 68, 2, 92, 68, 74);
  g1.addColorStop(0, 'rgba(255,226,150,0.20)'); g1.addColorStop(1, 'rgba(255,226,150,0)');
  ctx.fillStyle = g1; ctx.fillRect(18, 50, 148, 100);
  const g2 = ctx.createRadialGradient(396, 68, 2, 396, 68, 74);
  g2.addColorStop(0, 'rgba(255,226,150,0.20)'); g2.addColorStop(1, 'rgba(255,226,150,0)');
  ctx.fillStyle = g2; ctx.fillRect(322, 50, 148, 100);
}
function drawAmbient(t) {
  const lw = ctx.createLinearGradient(15, 0, 75, 0);
  lw.addColorStop(0, 'rgba(10,8,6,0.30)'); lw.addColorStop(1, 'rgba(10,8,6,0)');
  ctx.fillStyle = lw; ctx.fillRect(15, 34, 60, 258);
  const rw = ctx.createLinearGradient(465, 0, 405, 0);
  rw.addColorStop(0, 'rgba(10,8,6,0.30)'); rw.addColorStop(1, 'rgba(10,8,6,0)');
  ctx.fillStyle = rw; ctx.fillRect(405, 34, 60, 258);
  const vg = ctx.createLinearGradient(0, 0, 0, 292);
  vg.addColorStop(0, 'rgba(8,6,5,0.20)'); vg.addColorStop(0.25, 'rgba(8,6,5,0)');
  vg.addColorStop(0.8, 'rgba(8,6,5,0)'); vg.addColorStop(1, 'rgba(8,6,5,0.34)');
  ctx.fillStyle = vg; ctx.fillRect(15, 0, 450, 292);
  // cool daylight through the window
  const wg = ctx.createRadialGradient(240, 34, 4, 240, 34, 96);
  wg.addColorStop(0, 'rgba(200,230,255,0.14)'); wg.addColorStop(1, 'rgba(200,230,255,0)');
  ctx.fillStyle = wg; ctx.fillRect(150, 0, 180, 100);
  // desk lamp glow (gently breathing)
  const k = 0.85 + Math.sin(t / 1400) * 0.15;
  const lg = ctx.createRadialGradient(180, 138, 3, 180, 138, 52);
  lg.addColorStop(0, `rgba(255,220,140,${(0.26 * k).toFixed(3)})`); lg.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = lg; ctx.fillRect(126, 84, 108, 108);
}
function drawQueue(t) {
  const names = server && server.queue && server.queue.length ? server.queue : [];
  const xs = [56, 94, 132];
  const hairs = ['short', 'bob', 'twin', 'long', 'spiky'];
  for (let i = 0; i < Math.min(names.length, 3); i++) {
    const bob = Math.round(Math.sin(t / 900 + i * 1.7) * 0.5);
    const lk = { ...visitorLook({ name: names[i] }) };
    lk.hair = hairs[(i * 2 + lk.hairColor) % hairs.length];
    lk.hairColor = (lk.hairColor + i * 2) % 6;
    lk.cloth = (lk.cloth + i * 3 + 1) % 6;
    drawAvatar(ctx, xs[i], 33 + bob, lk, { scale: 1, shadow: false });
  }
}
function drawCabinet() {
  fillRect(418, 56, 46, 48, '#6b5a48');
  frameRect(418, 56, 46, 48, '#3f3327', 2);
  fillRect(421, 60, 40, 6, '#8a7a66');
  const spines = ['#8a3f37', '#3f5c8a', '#3f7a55', '#8a6a2e', '#5a4f8a', '#7a4f5a'];
  for (let i = 0; i < 6; i++) {
    fillRect(423 + i * 6, 70, 5, 26, spines[i]);
    fillRect(423 + i * 6, 74, 5, 2, 'rgba(255,255,255,0.25)');
  }
  fillRect(421, 96, 40, 4, '#4f4132');
  // waste bin beside the cabinet
  fillRect(404, 92, 10, 14, '#6f7780'); fillRect(405, 91, 8, 2, '#9aa3ad'); fillRect(406, 91, 6, 1, '#3a4047');
}
function drawClock(cx, cy, t) {
  fillRect(cx - 8, cy - 8, 16, 16, '#2e2620');
  fillRect(cx - 7, cy - 7, 14, 14, '#e7dcc4');
  const a = t / 1000 * 0.08;
  fillRect(cx - 1 + Math.round(Math.cos(a) * 3), cy - 1 + Math.round(Math.sin(a) * 3), 2, 2, '#2e2620');
  fillRect(cx - 1 + Math.round(Math.cos(a * 12 + 1) * 5), cy - 1 + Math.round(Math.sin(a * 12 + 1) * 5), 2, 2, '#2e2620');
  fillRect(cx - 1, cy - 1, 2, 2, '#2e2620');
}
function drawPlant() {
  fillRect(35, 62, 10, 14, '#9a5b3c');
  fillRect(34, 59, 12, 4, '#b06e4a');
  fillRect(37, 50, 6, 10, '#4e8f56');
  fillRect(32, 54, 5, 6, '#4e8f56');
  fillRect(43, 52, 5, 6, '#4e8f56');
  fillRect(39, 45, 4, 5, '#66a86c');
  fillRect(33, 48, 4, 3, '#66a86c');
  fillRect(43, 46, 4, 3, '#66a86c');
  fillRect(36, 56, 2, 2, '#3f7a48');
  fillRect(42, 58, 2, 2, '#3f7a48');
}

function drawFigure(x, y, o) {
  const rx = Math.round(x), ry = Math.round(y);
  if (o.isMe) {
    ctx.fillStyle = 'rgba(255,236,150,0.95)';
    ctx.fillRect(rx - 11, ry + 1, 4, 1); ctx.fillRect(rx - 11, ry - 1, 1, 4);
    ctx.fillRect(rx + 7, ry + 1, 4, 1); ctx.fillRect(rx + 10, ry - 1, 1, 4);
  }
  drawAvatar(ctx, rx, ry, o.look || DEFAULT_LOOK, { scale: 1, shadow: true, walk: o.walk });
  if (o.hold) {
    // clipboard held in hand
    const hx = rx + 7, hy = ry - 17 - (o.walk ? 1 : 0);
    fillRect(hx, hy, 8, 11, '#f8f3e2');
    frameRect(hx, hy, 8, 11, '#8a7a5c', 1);
    fillRect(hx + 1, hy + 2, 6, 1, '#b9ad94');
    fillRect(hx + 1, hy + 4, 4, 1, '#b9ad94');
    fillRect(hx + 4, hy + 7, 2, 2, '#c8503f');
    fillRect(hx + 2, hy - 1, 4, 2, '#6b5a3e');
  }
  if (o.name) nameTag(o.name, rx, ry - 30, o.isMe);
}
function nameTag(str, cx, cy, isMe) {
  ctx.font = `8px ${FONT}`;
  const w = Math.ceil(ctx.measureText(str).width) + 6;
  const x = Math.round(cx - w / 2), y = Math.round(cy - 5);
  fillRect(x, y, w, 11, isMe ? '#2c5c96' : 'rgba(24,18,14,0.85)');
  ctx.fillStyle = isMe ? '#bfe0ff' : '#8a7a66';
  ctx.fillRect(x, y, w, 1);
  ctx.fillRect(x, y + 10, w, 1);
  ctx.fillStyle = '#fff';
  ctx.font = `8px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, cx, cy + 0.5);
}

function drawVisitor(t) {
  if (!server || !server.caseData) return;
  const bob = Math.round(Math.sin(t / 700));
  drawAvatar(ctx, 240, 53 + bob, visitorLook(server.caseData), { scale: 1, shadow: false });
  // glass pane over the window
  ctx.fillStyle = 'rgba(190,225,240,0.16)';
  ctx.fillRect(170, 30, 140, 20);
  ctx.fillStyle = 'rgba(255,255,255,0.32)';
  for (let i = 0; i < 5; i++) { ctx.fillRect(178 + i * 26, 32 + i, 1, 14); ctx.fillRect(182 + i * 26, 32 + i, 1, 9); }
  ctx.fillStyle = '#2f2a26';
  ctx.fillRect(168, 49, 144, 2);
}
function drawCounter() {
  const x = 164, y = 50, w = 152, h = 36;
  fillRect(x - 2, y - 2, w + 4, 6, '#b98355');
  fillRect(x, y + 4, w, h - 4, '#8a5a3a');
  fillRect(x, y + 4, w, 2, '#a06a45');
  fillRect(x, y + h - 2, w, 2, '#5e3b20');
  for (let i = 1; i < 4; i++) fillRect(x + Math.round(w / 4) * i, y + 7, 1, h - 10, '#74492e');
  if (server && server.caseData) {
    fillRect(x + 16, y + 6, w - 44, 15, '#f5e8cd');
    frameRect(x + 16, y + 6, w - 44, 15, '#b89f74', 1);
    textFit(`申請者：${server.caseData.name}`, x + (w - 28) / 2, y + 14, w - 52, 8, '#4a3018');
    fillRect(x + 16, y + 23, w - 44, 11, '#2a2521');
    frameRect(x + 16, y + 23, w - 44, 11, '#5e544a', 1);
    text(`整理番号 No.${String(server.entrantNo || 0).padStart(2, '0')}`, x + (w - 28) / 2, y + 28.5, 7, '#ffe9a8');
  }
  // intercom speaker
  fillRect(x + w - 16, y + 10, 9, 13, '#3b3631');
  fillRect(x + w - 14, y + 12, 5, 1, '#8a8278');
  fillRect(x + w - 14, y + 15, 5, 1, '#8a8278');
  fillRect(x + w - 14, y + 18, 5, 1, '#8a8278');
  // service bell
  fillRect(174, 45, 10, 4, '#d9d2c0');
  fillRect(176, 43, 6, 2, '#f0e9d6');
  fillRect(173, 49, 12, 1, '#8a8278');
}

function drawDesk() {
  fillRect(44, 210, 150, 4, 'rgba(0,0,0,0.18)');
  fillRect(46, 202, 10, 10, '#6b4429'); fillRect(172, 202, 10, 10, '#6b4429');
  fillRect(40, 140, 148, 54, '#b07a4f');
  fillRect(40, 140, 148, 3, '#c48a5a');
  fillRect(46, 150, 136, 1, '#9d6a42');
  fillRect(46, 164, 136, 1, '#9d6a42');
  fillRect(46, 178, 136, 1, '#9d6a42');
  // rulebook
  fillRect(48, 152, 14, 18, '#3f5c8a');
  fillRect(48, 152, 3, 18, '#2f466b');
  fillRect(53, 157, 6, 1, '#d9ceb2'); fillRect(53, 160, 6, 1, '#d9ceb2'); fillRect(53, 163, 4, 1, '#d9ceb2');
  // front panel
  fillRect(40, 194, 148, 10, '#7c4f2f');
  fillRect(40, 202, 148, 2, '#5e3b20');
  fillRect(100, 197, 28, 3, '#e0c88a'); fillRect(100, 197, 28, 1, '#f2dfa8');
  drawPaper(80, 167, '本人確認');
  drawPaper(140, 167, '申請書');
  // folders
  fillRect(44, 143, 16, 8, '#8a3f37'); fillRect(44, 143, 16, 1, '#a85448');
  fillRect(46, 147, 12, 1, '#6f2f29'); fillRect(45, 143, 2, 8, '#6f2f29');
  // pencil cup
  fillRect(154, 144, 9, 7, '#3b4a5c'); fillRect(155, 143, 7, 1, '#566b84');
  fillRect(155, 139, 1, 5, '#e0c060'); fillRect(158, 138, 1, 6, '#c8503f'); fillRect(161, 140, 1, 4, '#6fa0d0');
  // desk lamp
  fillRect(168, 148, 18, 3, '#2f2a26'); fillRect(176, 132, 2, 16, '#2f2a26');
  fillRect(170, 124, 14, 8, '#3f6b52'); fillRect(170, 124, 14, 2, '#568a6c');
  fillRect(172, 132, 10, 2, '#ffe9a8');
}
function drawPaper(cx, cy, label) {
  fillRect(cx - 10 + 1, cy - 12 + 1, 20, 24, 'rgba(0,0,0,0.25)');
  fillRect(cx - 10, cy - 12, 20, 24, '#f8f3e2');
  frameRect(cx - 10, cy - 12, 20, 24, '#b8a988', 1);
  for (let i = 0; i < 4; i++) fillRect(cx - 7, cy - 8 + i * 4, 14 - (i % 2) * 4, 1, '#b9ad94');
  fillRect(cx + 3, cy + 4, 3, 3, '#c8503f');
  ctx.font = `8px ${FONT}`;
  const w = Math.ceil(ctx.measureText(label).width) + 6;
  const tx = Math.round(cx - w / 2), ty = cy + 14;
  fillRect(tx, ty, w, 11, '#38291a');
  ctx.font = `8px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9c0';
  ctx.fillText(label, cx, ty + 5.5);
}

function drawStampTable() {
  fillRect(292, 209, 152, 4, 'rgba(0,0,0,0.18)');
  fillRect(296, 201, 10, 10, '#6b4429'); fillRect(430, 201, 10, 10, '#6b4429');
  fillRect(294, 148, 148, 54, '#b07a4f');
  fillRect(294, 148, 148, 3, '#c48a5a');
  fillRect(300, 158, 136, 1, '#9d6a42');
  fillRect(300, 176, 136, 1, '#9d6a42');
  fillRect(300, 190, 136, 1, '#9d6a42');
  fillRect(294, 202, 148, 8, '#7c4f2f');
  fillRect(294, 210, 148, 2, '#5e3b20');
  drawPad(336, 176, '人間', '#3f9c5c', '#2b7242');
  drawPad(398, 176, 'AI', '#d0503f', '#993628');
  // paper tray
  fillRect(300, 154, 22, 4, '#585048'); fillRect(301, 151, 20, 3, '#f1e8d0'); fillRect(302, 150, 18, 1, '#d8cdb0');
  // spare stamp in the middle gap
  fillRect(358, 174, 12, 3, '#3a3a42'); fillRect(362, 164, 4, 10, '#6b4a2f'); fillRect(363, 162, 2, 2, '#8a5f3c');
  // ink bottle
  fillRect(302, 193, 10, 8, '#2a2f3f'); fillRect(303, 192, 8, 1, '#3b4258'); fillRect(305, 189, 4, 3, '#c8503f');
  // form stack
  fillRect(428, 154, 12, 6, '#efe4c8'); fillRect(429, 153, 10, 1, '#cfc2a0');
}
function drawPad(cx, cy, label, c1, c2) {
  fillRect(cx - 18, cy - 14, 36, 30, c2);
  fillRect(cx - 16, cy - 16, 32, 28, c1);
  fillRect(cx - 12, cy - 12, 24, 3, 'rgba(255,255,255,0.22)');
  text(label, cx, cy - 1, 10, '#fff');
}

function bracketBox(cx, cy, w, h, color) {
  const x = Math.round(cx - w / 2), y = Math.round(cy - h / 2), L = 5, T = 2;
  ctx.fillStyle = color;
  ctx.fillRect(x, y, L, T); ctx.fillRect(x, y, T, L);
  ctx.fillRect(x + w - L, y, L, T); ctx.fillRect(x + w - T, y, T, L);
  ctx.fillRect(x, y + h - T, L, T); ctx.fillRect(x, y + h - L, T, L);
  ctx.fillRect(x + w - L, y + h - T, L, T); ctx.fillRect(x + w - T, y + h - L, T, L);
}
function bubble(str, cx, cy) {
  ctx.font = `8px ${FONT}`;
  const w = Math.ceil(ctx.measureText(str).width) + 10;
  const x = Math.round(cx - w / 2), y = Math.round(cy - 6);
  fillRect(x, y, w, 13, 'rgba(20,16,12,0.93)');
  frameRect(x, y, w, 13, '#ffe36e', 1);
  ctx.font = `8px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(str, cx, cy + 0.5);
}

function drawHighlights() {
  if (!canAct()) return;
  const near = nearestSpot();
  const blink = Math.floor(time / 280) % 2 === 0;
  for (const s of SPOTS) {
    const d = Math.hypot(me.x - s.x, me.y - s.y);
    if (d < s.r) {
      const big = s === near;
      if (big || blink) bracketBox(s.x, s.y, 40, 40, big ? '#ffe36e' : '#b99a4c');
    }
  }
  if (near) {
    const by = near.kind === 'interview' ? 142 : near.y - 29;
    bubble(near.label, near.x, by);
  }
}
function drawTargetMarker() {
  if (!canAct()) return;
  if (me.path && me.path.length) {
    const tp = me.path[me.path.length - 1];
    if (Math.floor(time / 250) % 2 === 0) {
      const x = Math.round(tp.x), y = Math.round(tp.y);
      fillRect(x - 3, y, 7, 1, '#6e5226');
      fillRect(x, y - 3, 1, 7, '#6e5226');
    }
  }
}

function draw(t) {
  ctx.imageSmoothingEnabled = false;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  fillRect(0, 0, W, H, '#1b1611');
  // talk mode: zoom in on the counter window
  if (ui.talk && server && server.phase === 'play') ctx.setTransform(2, 0, 0, 2, -240, -36);
  drawRoom(t);
  drawLamps(t);
  drawVisitor(t);
  drawCounter();
  drawDesk();
  drawStampTable();
  drawAmbient(t);
  drawTargetMarker();
  drawHighlights();
  // dust puffs from footsteps
  for (let i = PUFFS.length - 1; i >= 0; i--) {
    const p = PUFFS[i];
    const age = t - p.t;
    if (age > 450) { PUFFS.splice(i, 1); continue; }
    const py = p.y - Math.floor(age / 120);
    fillRect(p.x, py, 2, 1, age < 150 ? '#a98f66' : age < 300 ? '#bfa77e' : '#d3c099');
  }
  const hold = !!(server && server.phase === 'play' && server.inspected.length > 0);
  const list = [];
  for (const [id, p] of players) {
    if (id === myId) continue;
    list.push({ x: p.x, y: p.y, color: p.color || '#4f9dde', name: p.name || '', look: p.look, isMe: false, walk: p.walk, hold });
  }
  list.push({ x: me.x, y: me.y, color: myColor, name: myName, look: ui.look, isMe: true, walk: me.moving, hold: hold || !!ui.talk });
  list.sort((a, b) => a.y - b.y);
  for (const p of list) {
    drawFigure(p.x, p.y, { look: p.look, name: p.name, isMe: p.isMe, walk: p.walk, hold: p.hold });
  }
}

// ---------- loop ----------
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time = now;
  if (!boot.done) {
    updateBoot(now);
    drawBoot(now);
    requestAnimationFrame(loop);
    return;
  }
  updateMovement(dt);
  interpOthers(dt);
  if (me.moving && canAct() && now - lastPuff > 180) {
    lastPuff = now;
    PUFFS.push({ x: Math.round(me.x) - 1 + (Math.random() < 0.5 ? -2 : 2), y: Math.round(me.y) - 1, t: now });
    if (PUFFS.length > 10) PUFFS.shift();
  }
  draw(now);
  drawCreatorPreview();
  updateMovie(now);
  requestAnimationFrame(loop);
}

// ---------- wiring ----------
$('btnLeave').onclick = () => {
  if (!ui.joined) return;
  doLeave();
};
$('btnHelp').onclick = () => { ui.tutorial = true; ui.tutStep = 0; renderUI(); };

// title screen controls
startBtn.addEventListener('click', (e) => { e.stopPropagation(); ui.desk.startOpen = !ui.desk.startOpen; renderStartMenu(); });
document.addEventListener('pointerdown', (e) => {
  if (!ui.desk.startOpen) return;
  if (e.target.closest('#startMenu') || e.target.closest('#startBtn')) return;
  ui.desk.startOpen = false;
  renderStartMenu();
});
bootCv.addEventListener('pointerdown', skipBoot);
window.addEventListener('keydown', () => skipBoot());
setInterval(updateClock, 15000);

renderUI();
connect();
requestAnimationFrame(loop);
// heartbeat + watchdog: reconnect quietly if the socket goes silent
setInterval(() => { try { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: 'ping' })); } catch {} }, 15000);
setInterval(() => {
  if (ui.joined && ui.session && ws && ws.readyState === 1 && performance.now() - lastServerMsg > 45000) {
    try { ws.close(); } catch {}
  }
}, 5000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && ui.joined && ui.session && (!ws || ws.readyState > 1)) connect();
});
window.addEventListener('online', () => { if (ui.joined && ui.session && (!ws || ws.readyState > 1)) connect(); });
