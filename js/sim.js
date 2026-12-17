/* CẦU PHỐ — lõi mô phỏng dùng chung cho trình duyệt và máy chủ.
   Hệ toạ độ: x từ trái sang phải, y hướng lên, mặt sân y = 0. */
(function (root) {
'use strict';

const C = {
  W: 1280, LEFT: 70, RIGHT: 1210, NET_X: 640, NET_H: 152, NET_HALF: 5,
  G: 1350, DRAG: 0.0017, PG: 2100, CR: 9, MAX_TOUCH: 3, DT: 1 / 60,
  RUN: 350, JUMP: 640,
  DASH_T: 0.2, DASH_MUL: 2.5, DASH_CD: 0.6, TAP_GAP: 0.24,
};

// Nhân vật: chỉ số nhân với giá trị gốc. sp = mã tuyệt chiêu.
const CHARS = {
  minh:  { name: 'Minh',    title: 'Gió ngõ Gạch',     spd: 1.00, jump: 1.00, pow: 1.00, ctrl: 1.00, sp: 'gio',    spName: 'Cầu Gió Lốc',
           skin: '#e8b388', hair: '#1c1512', style: 'spiky',    shirt: '#e23b2e', trim: '#ffd34d', shorts: '#1e2a55', shoe: '#f3efe6', num: 7 },
  lan:   { name: 'Lan',     title: 'Én chợ Long Biên', spd: 1.13, jump: 1.10, pow: 0.88, ctrl: 1.06, sp: 'en',     spName: 'Én Liệng',
           skin: '#f0c29b', hair: '#231816', style: 'ponytail', shirt: '#2aa58f', trim: '#f4f1e4', shorts: '#203a40', shoe: '#ffffff', num: 3 },
  tung:  { name: 'Tùng',    title: 'Búa Hàng Đồng',    spd: 0.88, jump: 0.93, pow: 1.22, ctrl: 0.92, sp: 'bua',    spName: 'Búa Sấm',
           skin: '#c98d63', hair: '#15110f', style: 'buzz',     shirt: '#f08a24', trim: '#3a2414', shorts: '#2b2b2b', shoe: '#d8d2c4', num: 9 },
  hung:  { name: 'Hùng',    title: 'Hổ Long Biên',     spd: 0.96, jump: 1.00, pow: 1.13, ctrl: 0.95, sp: 'ho',     spName: 'Hổ Vồ',
           skin: '#d39a6e', hair: '#2a1a0e', style: 'mohawk',   shirt: '#f2b01e', trim: '#1a1a1a', shorts: '#1a1a1a', shoe: '#f2b01e', num: 1 },
  hai:   { name: 'Hải',     title: 'Móng Hổ',          spd: 1.02, jump: 1.02, pow: 1.00, ctrl: 0.98, sp: 'ho',     spName: 'Hổ Vồ',
           skin: '#e0a77c', hair: '#1a1410', style: 'short',    shirt: '#f2b01e', trim: '#1a1a1a', shorts: '#1a1a1a', shoe: '#ffffff', num: 4 },
  quynh: { name: 'Quỳnh',   title: 'Rồng Tây Hồ',      spd: 1.05, jump: 1.06, pow: 1.00, ctrl: 1.12, sp: 'phuong', spName: 'Phượng Lửa',
           skin: '#f3c9a5', hair: '#120d14', style: 'bun',      shirt: '#3b4fd8', trim: '#9fd8ff', shorts: '#16205a', shoe: '#ffffff', num: 8 },
  vy:    { name: 'Vy',      title: 'Sóng Tây Hồ',      spd: 1.08, jump: 1.04, pow: 0.95, ctrl: 1.05, sp: 'en',     spName: 'Én Liệng',
           skin: '#f1c6a0', hair: '#3a2418', style: 'bob',      shirt: '#3b4fd8', trim: '#9fd8ff', shorts: '#16205a', shoe: '#9fd8ff', num: 5 },
  khai:  { name: 'Khải',    title: 'Ánh Kim',          spd: 1.08, jump: 1.08, pow: 1.10, ctrl: 1.10, sp: 'rong',   spName: 'Rồng Ảo Ảnh',
           skin: '#f0c39c', hair: '#d9b25a', style: 'slick',    shirt: '#151515', trim: '#e7c35a', shorts: '#151515', shoe: '#e7c35a', num: 10 },
  duc:   { name: 'Đức',     title: 'Khiên Ánh Kim',    spd: 0.98, jump: 1.00, pow: 1.12, ctrl: 1.00, sp: 'bua',    spName: 'Búa Sấm',
           skin: '#d8a07a', hair: '#141010', style: 'short',    shirt: '#151515', trim: '#e7c35a', shorts: '#151515', shoe: '#ffffff', num: 2 },
  bay:   { name: 'Ông Bảy', title: 'Huyền thoại ngõ Gạch', spd: 0.86, jump: 0.86, pow: 1.05, ctrl: 1.28, sp: 'thien', spName: 'Thiên Lý Cầu',
           skin: '#d9a47c', hair: '#e8e4dc', style: 'bald',     shirt: '#f4efe2', trim: '#8a1a14', shorts: '#4a3a2a', shoe: '#3a2a1a', num: 40 },
};

const SPECIAL_COL = { gio: '#9fe8ff', en: '#7dffcf', bua: '#ffe66b', ho: '#ffab2e', phuong: '#ff5a2a', rong: '#e7c35a', thien: '#ffffff' };

// Độ khó AI: 0 dễ, 1 thường, 2 khó, 3 huyền thoại
const DIFF = {
  react:   [0.34, 0.21, 0.13, 0.08],
  err:     [80, 44, 20, 9],
  speed:   [0.74, 0.88, 0.97, 1.0],
  smash:   [0.15, 0.45, 0.78, 0.95],
  special: [0.25, 0.55, 0.85, 1.0],
  miss:    [0.14, 0.06, 0.02, 0.0],
  sweet:   [0.88, 0.72, 0.58, 0.48],   // AI đá khi cầu vào trong bán kính này (càng nhỏ càng chuẩn)
  ret:     [0.70, 0.84, 0.92, 0.97],   // xác suất đỡ được một cú bình thường
};

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const Z = { l: 0, r: 0, j: 0, k: 0, s: 0, d: 0 };

function newPlayer(cfg, i) {
  const ch = CHARS[cfg.char] ? cfg.char : 'minh';
  return {
    i, team: cfg.team, char: ch, name: cfg.name || CHARS[ch].name,
    x: 0, y: 0, vx: 0, vy: 0, face: cfg.team === 0 ? 1 : -1, ground: true,
    kickT: 0, kickCd: 0, kickAir: false, kickDone: false, kickSp: false, kickDir: 0, kBuf: 0, kBufSp: 0, dashT: 0, dashCd: 0, dashDir: 0, tapL: 0, tapR: 0,
    meter: 0, stun: 0, touchCd: 0, run: 0, celebrate: 0, sad: 0, headT: 0, role: 0,
    prev: { j: 0, k: 0, s: 0 }, cur: { ...Z, kE: 0, sE: 0, jE: 0 },
    ai: cfg.ai ? { diff: clamp(cfg.diff == null ? 1 : cfg.diff, 0, 3), think: 0, plan: null, err: 0, errFor: -2, serveT: 1 } : null,
  };
}

function createMatch(o) {
  const s = {
    t: 0, phase: 'intro', phaseT: 1.8, score: [0, 0],
    target: o.target || 11, cap: o.cap || (o.target || 11) + 4,
    serveTeam: o.firstServe == null ? 0 : o.firstServe, serveIdx: [0, 0], server: 0, serveTimer: 6,
    touch: { team: -1, n: 0, last: -1 },
    players: o.players.map(newPlayer),
    ball: { x: 0, y: 0, vx: 0, vy: 0, held: -1, fx: null, fxT: 0, crossed: false, tx: 0, spin: 0, lastP: -1, decoy: 0, team: -1 },
    events: [], winner: -1, hitId: 0, wind: o.wind || 0, rally: 0,
    stats: { smash: [0, 0], special: [0, 0], longest: 0, points: [] },
  };
  for (const t of [0, 1]) teamOf(s, t).forEach((p, k) => (p.role = k));
  setupServe(s);
  s.phase = 'intro'; s.phaseT = 1.8;
  return s;
}

function teamOf(s, t) { return s.players.filter(p => p.team === t); }
function dirOf(p) { return p.team === 0 ? 1 : -1; }
function homeX(s, p) {
  const n = teamOf(s, p.team).length, d = p.team === 0 ? -1 : 1;
  if (n === 1) return C.NET_X + d * 300;
  return C.NET_X + d * (p.role === 0 ? 175 : 420);
}
function bounds(p) {
  return p.team === 0 ? [C.LEFT - 40, C.NET_X - 26] : [C.NET_X + 26, C.RIGHT + 40];
}
function foot(p) {
  return p.kickAir || !p.ground
    ? { x: p.x + p.face * 30, y: p.y + 80, r: 52 }
    : { x: p.x + p.face * 34, y: p.y + 36, r: 46 };
}

function setupServe(s) {
  const t = s.serveTeam, tp = teamOf(s, t), srv = tp[s.serveIdx[t] % tp.length];
  for (const p of s.players) {
    p.x = homeX(s, p); p.y = 0; p.vx = p.vy = 0; p.ground = true;
    p.kickT = 0; p.kBuf = 0; p.dashT = 0; p.dashCd = 0; p.stun = 0; p.celebrate = 0; p.sad = 0; p.headT = 0;
    if (p.ai) { p.ai.plan = null; p.ai.think = 0; }
  }
  srv.x = t === 0 ? C.LEFT + 60 : C.RIGHT - 60;
  s.server = srv.i;
  const b = s.ball;
  Object.assign(b, { held: srv.i, fx: null, fxT: 0, vx: 0, vy: 0, decoy: 0, crossed: false, lastP: -1, team: -1 });
  s.touch = { team: -1, n: 0, last: -1 };
  s.rally = 0; s.serveTimer = 6;
  if (srv.ai) srv.ai.serveT = rand(0.7, 1.4);
  placeHeld(s);
  s.phase = 'serve';
}
function placeHeld(s) {
  const p = s.players[s.ball.held];
  s.ball.x = p.x + p.face * 20; s.ball.y = p.y + 60;
}

// ---------- quỹ đạo ----------
function simLand(x, y, vx, vy, wind) {
  wind = wind || 0;
  const dt = 1 / 120; let crossed = false, clear = true, t = 0;
  for (; t < 3.5; t += dt) {
    vy -= C.G * dt; vx += wind * dt;
    const sp = Math.hypot(vx, vy);
    vx -= vx * sp * C.DRAG * dt; vy -= vy * sp * C.DRAG * dt;
    const nx = x + vx * dt, ny = y + vy * dt;
    if (!crossed && (x - C.NET_X) * (nx - C.NET_X) <= 0) { crossed = true; if (ny < C.NET_H + C.CR + 8) clear = false; }
    x = nx; y = ny;
    if (y <= C.CR) break;
  }
  return { x, t, crossed, clear };
}
function aim(x, y, dir, tx, vyBase, wind) {
  for (let vy = vyBase; vy <= vyBase + 1100; vy += 55) {
    let lo = 30, hi = 1600;
    for (let k = 0; k < 15; k++) {
      const mid = (lo + hi) / 2, r = simLand(x, y, dir * mid, vy, wind);
      if ((r.x - tx) * dir < 0) lo = mid; else hi = mid;
    }
    const v = (lo + hi) / 2, r = simLand(x, y, dir * v, vy, wind);
    if (r.crossed && r.clear && Math.abs(r.x - tx) < 40) return { vx: dir * v, vy };
  }
  return { vx: dir * 430, vy: 880 };
}
function oppCourt(team) {
  return team === 0 ? [C.NET_X + 70, C.RIGHT - 45] : [C.LEFT + 45, C.NET_X - 70];
}
function openSpot(s, team) {
  const [a, b] = oppCourt(team), opp = teamOf(s, 1 - team);
  let best = (a + b) / 2, bestD = -1;
  for (let k = 0; k <= 10; k++) {
    const x = a + (b - a) * k / 10;
    const d = Math.min(...opp.map(o => Math.abs(o.x - x)));
    if (d > bestD) { bestD = d; best = x; }
  }
  return best;
}

// ---------- vòng lặp ----------
function step(s, inputs, dt) {
  dt = dt || C.DT;
  s.t += dt;
  const b = s.ball;
  if (b.decoy > 0) b.decoy -= dt;
  if (s.phase === 'intro') {
    s.phaseT -= dt; movePlayers(s, inputs, dt, true);
    if (s.phaseT <= 0) { s.phase = 'serve'; s.events.push({ k: 'whistle' }); }
    return;
  }
  if (s.phase === 'point') {
    s.phaseT -= dt; movePlayers(s, inputs, dt, true); ballPhysics(s, dt, true);
    if (s.phaseT <= 0) {
      if (s.winner >= 0) { s.phase = 'over'; s.phaseT = 0; s.events.push({ k: 'win', team: s.winner }); }
      else setupServe(s);
    }
    return;
  }
  if (s.phase === 'over') { s.phaseT += dt; movePlayers(s, inputs, dt, true); ballPhysics(s, dt, true); return; }

  movePlayers(s, inputs, dt, false);
  if (s.phase === 'serve') {
    placeHeld(s); s.serveTimer -= dt;
    const srv = s.players[s.server];
    if (srv.cur.kE || srv.cur.sE || s.serveTimer <= 0) doServe(s, srv, srv.cur.sE || (srv.cur.kE && srv.cur.s));
    return;
  }
  ballPhysics(s, dt, false);
  kicks(s);
  if (s.phase === 'rally') bodyHits(s);
  if (s.phase === 'rally') checkLand(s);
}

function movePlayers(s, inputs, dt, frozen) {
  for (const p of s.players) {
    let inp = Z;
    if (p.ai) inp = frozen ? Z : aiInput(s, p, dt);
    else if (inputs && inputs[p.i]) inp = inputs[p.i];
    const ch = CHARS[p.char];
    p.cur = { l: inp.l, r: inp.r, j: inp.j, k: inp.k, s: inp.s,
      kE: inp.k && !p.prev.k ? 1 : 0, sE: inp.s && !p.prev.s ? 1 : 0, jE: inp.j && !p.prev.j ? 1 : 0 };
    // lướt: bấm phím lướt, hoặc gõ đúp A/D (chỉ người chơi, AI không gõ đúp)
    let dashReq = 0;
    if (!p.ai) {
      if (inp.l && !p.prev.l) { if (p.tapL > 0) dashReq = -1; p.tapL = C.TAP_GAP; }
      if (inp.r && !p.prev.r) { if (p.tapR > 0) dashReq = 1; p.tapR = C.TAP_GAP; }
      if (inp.d && !p.prev.d) dashReq = (inp.r ? 1 : 0) - (inp.l ? 1 : 0) || p.face;
    }
    p.tapL -= dt; p.tapR -= dt; p.dashCd -= dt;
    p.prev = { j: inp.j, k: inp.k, s: inp.s, l: inp.l, r: inp.r, d: inp.d };
    if (p.stun > 0) { p.stun -= dt; p.cur = { ...Z, kE: 0, sE: 0, jE: 0 }; }
    if (p.celebrate > 0) p.celebrate -= dt;
    if (p.sad > 0) p.sad -= dt;
    if (p.headT > 0) p.headT -= dt;
    const isServer = s.phase === 'serve' && s.server === p.i;
    let mv = frozen || isServer ? 0 : (p.cur.r ? 1 : 0) - (p.cur.l ? 1 : 0);
    const spd = C.RUN * ch.spd;
    // tăng tốc nhanh, đổi hướng còn gắt hơn để cảm giác bám tay
    const turning = mv !== 0 && p.vx * mv < 0;
    if (dashReq && p.dashCd <= 0 && !frozen && !isServer && p.stun <= 0) {
      p.dashT = C.DASH_T; p.dashCd = C.DASH_CD; p.dashDir = dashReq;
      s.events.push({ k: 'dash', p: p.i, dir: dashReq });
    }
    if (p.dashT > 0 && !frozen) { p.dashT -= dt; p.vx = p.dashDir * spd * C.DASH_MUL * (0.55 + 0.45 * Math.min(1, p.dashT / C.DASH_T * 2)); }
    else p.vx += (mv * spd - p.vx) * Math.min(1, dt * (turning ? 26 : mv ? 18 : 14));
    if (!frozen && !isServer && p.cur.j && p.ground) {
      p.vy = C.JUMP * ch.jump; p.ground = false; s.events.push({ k: 'jump', p: p.i });
    }
    p.vy -= C.PG * dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.y <= 0) { if (!p.ground) s.events.push({ k: 'land', p: p.i }); p.y = 0; p.vy = 0; p.ground = true; }
    const [lo, hi] = bounds(p);
    if (p.x < lo) { p.x = lo; p.vx = 0; } if (p.x > hi) { p.x = hi; p.vx = 0; }
    p.kickT -= dt; p.kickCd -= dt; p.touchCd -= dt; p.kBuf -= dt;
    p.run += Math.abs(p.vx) * dt;
    if (!frozen && p.stun <= 0) {
      // nhớ lệnh đá 0,15 giây: bấm sớm lúc chân chưa thu về vẫn ra đòn
      if (p.cur.kE || p.cur.sE) { p.kBuf = 0.15; p.kBufSp = p.cur.sE ? 1 : 0; }
      if (p.kBuf > 0 && p.kickCd <= 0 && !isServer) {
        p.kBuf = 0;
        p.kickT = 0.24; p.kickCd = 0.26; p.kickAir = !p.ground; p.kickDone = false;
        p.kickSp = (p.kBufSp || p.cur.s) && p.meter >= 1;
        const toward = dirOf(p), h = (p.cur.r ? 1 : 0) - (p.cur.l ? 1 : 0);
        p.kickDir = h === 0 ? 0 : h === toward ? 1 : -1;
        s.events.push({ k: 'swing', p: p.i, air: p.kickAir });
      }
    }
  }
  // tách đồng đội đứng chồng lên nhau
  for (let a = 0; a < s.players.length; a++) for (let c = a + 1; c < s.players.length; c++) {
    const p = s.players[a], q = s.players[c];
    if (p.team !== q.team) continue;
    const dx = q.x - p.x;
    if (Math.abs(dx) < 36 && Math.abs(p.y - q.y) < 60) {
      const push = (36 - Math.abs(dx)) / 2 * (dx >= 0 ? 1 : -1);
      p.x -= push; q.x += push;
    }
  }
}

function doServe(s, p, special) {
  const b = s.ball, dir = dirOf(p);
  b.held = -1; b.lastP = p.i; b.team = p.team; s.hitId++;
  s.touch = { team: p.team, n: 0, last: p.i };
  s.phase = 'rally';
  p.kickT = 0.24; p.kickAir = false; p.kickDone = true;
  if (special && p.meter >= 1) { launchSpecial(s, p); s.events.push({ k: 'serve', p: p.i, sp: true }); return; }
  const [a, c] = oppCourt(p.team);
  const tx = rand(a + (c - a) * 0.25, a + (c - a) * 0.85);
  const sol = aim(b.x, b.y, dir, tx, 640, s.wind);
  b.vx = sol.vx; b.vy = sol.vy; b.fx = null; b.crossed = false;
  s.events.push({ k: 'serve', p: p.i });
}

function ballPhysics(s, dt, dead) {
  const b = s.ball;
  if (b.held >= 0) return;
  b.fxT += dt;
  const ox = b.x, oy = b.y;
  let g = C.G, drag = C.DRAG;
  const dir = b.team === 0 ? 1 : -1;
  if (!b.crossed && (b.x - C.NET_X) * dir > 0) b.crossed = true;
  const home = (k, grav) => { if (b.crossed) { b.vx += ((b.tx - b.x) * k - b.vx) * Math.min(1, dt * 5); g = grav; } };
  switch (b.fx) {
    case 'gio': drag *= 0.45; home(3.0, C.G + 2800); break;
    case 'en': drag *= 0.6; if (b.crossed) { b.vy += Math.cos(b.fxT * 13) * 1100 * dt; } home(1.4, b.fxT > 1.1 ? C.G * 1.9 : C.G * 0.5); break;
    case 'bua': if (!b.crossed) { g = 0; drag = 0; } else home(1.3, C.G * 1.3); break;
    case 'ho': drag *= 0.5; home(2.2, C.G * 1.35); break;
    case 'phuong': drag *= 0.45; if (b.crossed) b.vx *= 1 + 0.9 * dt; home(1.6, C.G * 1.5); break;
    case 'rong': drag *= 0.6; home(2.1, C.G * 1.35); break;
    case 'thien': drag *= 0.7; home(2.4, C.G * 1.6); break;
  }
  b.vy -= g * dt; b.vx += s.wind * dt;
  const sp = Math.hypot(b.vx, b.vy);
  b.vx -= b.vx * sp * drag * dt; b.vy -= b.vy * sp * drag * dt;
  b.x += b.vx * dt; b.y += b.vy * dt;
  b.spin += (b.vx >= 0 ? 1 : -1) * sp * dt * 0.02;
  // lưới
  const L = C.NET_X - C.NET_HALF - C.CR, R = C.NET_X + C.NET_HALF + C.CR;
  if (b.y < C.NET_H + C.CR && b.x > L && b.x < R) {
    if (oy >= C.NET_H + C.CR - 1) {
      // chạm mép lưới: nảy lên và luôn bị đẩy rơi về một bên
      const side = Math.abs(b.x - C.NET_X) < 1 ? (Math.random() < 0.5 ? -1 : 1) : Math.sign(b.x - C.NET_X);
      b.y = C.NET_H + C.CR; b.vy = Math.min(260, Math.abs(b.vy) * 0.3 + 90);
      b.vx = side * (90 + Math.abs(b.vx) * 0.35);
    }
    else { b.x = ox <= C.NET_X ? L : R; b.vx = -b.vx * 0.22; b.vy *= 0.6; if (b.fx) b.fx = null; }
    if (!dead) s.events.push({ k: 'net', x: b.x, y: b.y });
  }
  if (dead && b.y <= C.CR) { b.y = C.CR; b.vy = Math.abs(b.vy) * 0.2; b.vx *= 0.5; if (b.vy < 30) b.vy = 0; }
}

function registerTouch(s, p, kind) {
  const b = s.ball;
  if (s.touch.team !== p.team) s.touch = { team: p.team, n: 1, last: p.i };
  else { s.touch.n++; s.touch.last = p.i; }
  b.lastP = p.i; b.team = p.team; b.crossed = false;
  s.rally++; s.hitId++;
  if (s.touch.n > C.MAX_TOUCH) { point(s, 1 - p.team, 'touch', b.x); return false; }
  p.meter = Math.min(1, p.meter + (kind === 'head' ? 0.04 : 0.075));
  return true;
}

function kicks(s) {
  const b = s.ball;
  if (s.phase !== 'rally') return;
  for (const p of s.players) {
    if (p.kickT <= 0.04 || p.kickDone || p.touchCd > 0) continue;
    const f = foot(p), dx = b.x - f.x, dy = b.y - f.y, d2 = dx * dx + dy * dy;
    const reach = (p.ai ? f.r : f.r * 1.2) * (p.dashCd > C.DASH_CD - 0.4 ? 1.18 : 1); // người chơi được nới vùng chạm, phần nới thêm luôn tính là chạm mép
    if (d2 < reach * reach) {
      p.kickDone = true; p.touchCd = 0.16;
      if (!registerTouch(s, p, 'kick')) return;
      // chất lượng tiếp xúc: chạm giữa mu bàn chân thì chuẩn, chạm mép thì dễ hỏng
      hitBall(s, p, Math.max(0, 1 - Math.sqrt(d2) / f.r));
      return;
    }
  }
}

function hitBall(s, p, q) {
  const b = s.ball, ch = CHARS[p.char], dir = dirOf(p);
  if (p.kickSp && p.meter >= 1) { launchSpecial(s, p); return; }
  q = q == null ? 0.6 : q;
  const err = rand(-1, 1) * (35 + 150 * (1 - q)) / ch.ctrl;
  const [a0, c0] = oppCourt(p.team);
  // chạm mép quá: cầu có thể bay ra ngoài sân
  const shank = q < 0.22 && Math.random() < 0.55 - q;
  const a = shank ? (p.team === 0 ? a0 : C.LEFT - 170) : a0, c = shank ? (p.team === 0 ? C.RIGHT + 170 : c0) : c0;
  const depthPt = d => (p.team === 0 ? a + (c - a) * d : c - (c - a) * d);
  if (shank) s.events.push({ k: 'shank', p: p.i });
  const nearNet = Math.abs(p.x - C.NET_X) < 330;
  let type, sol;
  if (p.kickAir && b.y > C.NET_H + 12 && nearNet) {
    type = 'smash';
    const d = p.kickDir < 0 ? 0.2 : p.kickDir > 0 ? 0.88 : rand(0.4, 0.7);
    const tx = clamp(depthPt(d) + err * 0.6, a, c);
    sol = aim(b.x, b.y, dir, tx, -520 + (1 - ch.pow) * 300, s.wind);
    const sp = Math.hypot(sol.vx, sol.vy);
    if (sol.vy > 200) type = 'volley';
    s.stats.smash[p.team] += type === 'smash' ? 1 : 0;
    b.vx = sol.vx; b.vy = sol.vy;
    s.events.push({ k: 'kick', p: p.i, type, power: sp });
  } else if (p.kickDir < 0 && s.touch.n < C.MAX_TOUCH) {
    type = 'set';
    b.vx = dir * rand(40, 90) + (p.x - b.x) * 0.5; b.vy = 760;
    s.events.push({ k: 'kick', p: p.i, type, power: 500 });
  } else {
    type = p.kickAir ? 'volley' : 'lob';
    const d = shank ? rand(0.82, 1) : p.kickDir > 0 ? 0.86 : rand(0.35, 0.7);
    const tx = clamp(depthPt(d) + err, a, c);
    const base = (p.kickAir ? 360 : 590) / Math.sqrt(ch.pow);
    sol = aim(b.x, b.y, dir, tx, base, s.wind);
    b.vx = sol.vx; b.vy = sol.vy;
    s.events.push({ k: 'kick', p: p.i, type, power: Math.hypot(sol.vx, sol.vy) });
  }
  b.fx = null; b.fxT = 0;
}

function launchSpecial(s, p) {
  const b = s.ball, ch = CHARS[p.char], dir = dirOf(p);
  p.meter = 0;
  const tx = openSpot(s, p.team);
  const vyBase = { gio: 260, en: 520, bua: -700, ho: 220, phuong: 300, rong: 380, thien: 460 }[ch.sp] || 400;
  let sol = aim(b.x, b.y, dir, tx, vyBase, s.wind);
  if (ch.sp === 'bua') {
    const dx = tx - b.x, dy = -b.y, L = Math.hypot(dx, dy) || 1;
    const vx = dx / L * 1250, vy = dy / L * 1250;
    const tNet = (C.NET_X - b.x) / vx, yNet = b.y + vy * tNet;
    sol = yNet > C.NET_H + 30 ? { vx, vy } : aim(b.x, b.y, dir, tx, -350, s.wind);
  }
  b.vx = sol.vx; b.vy = sol.vy; b.fx = ch.sp; b.fxT = 0; b.tx = tx; b.crossed = false;
  if (ch.sp === 'rong') b.decoy = 1.25;
  s.stats.special[p.team]++;
  s.events.push({ k: 'special', p: p.i, sp: ch.sp });
}

function bodyHits(s) {
  const b = s.ball;
  if (b.held >= 0) return;
  for (const p of s.players) {
    if (p.touchCd > 0 || p.stun > 0) continue;
    const parts = [[p.x - p.face * 2, p.y + 99, 18, "head"], [p.x - p.face * 2, p.y + 66, 15, "chest"]];
    for (const [cx, cy, r, kind] of parts) {
      const dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy);
      if (d >= r + C.CR || d === 0) continue;
      const nx = dx / d, ny = dy / d, rvx = b.vx - p.vx, rvy = b.vy - p.vy, vn = rvx * nx + rvy * ny;
      if (vn >= 0) continue;
      const enemyFx = b.fx && b.team !== p.team ? b.fx : null;
      p.touchCd = 0.18;
      if (enemyFx === 'bua') { p.stun = 0.9; s.events.push({ k: 'stun', p: p.i }); }
      if (enemyFx === 'phuong') { p.stun = 0.45; s.events.push({ k: 'stun', p: p.i }); }
      if (enemyFx === 'ho') { p.vx = -dirOf(p) * 560; p.vy = 200; p.ground = false; s.events.push({ k: 'stun', p: p.i }); }
      if (!registerTouch(s, p, 'head')) return;
      const dir = dirOf(p), ch = CHARS[p.char];
      b.x = cx + nx * (r + C.CR + 1); b.y = Math.max(b.y, cy + ny * (r + C.CR + 1));
      if (kind === 'head' && Math.abs(p.x - C.NET_X) < 430 && s.touch.n <= C.MAX_TOUCH) {
        // đánh đầu: đưa cầu qua lưới nhẹ nhàng, kém chính xác hơn đá
        const [a, c] = oppCourt(p.team);
        const tx = clamp((a + c) / 2 + rand(-1, 1) * (c - a) * 0.3 + rand(-1, 1) * 50 / ch.ctrl, a, c);
        const sol = aim(b.x, b.y, dir, tx, 430, s.wind);
        b.vx = sol.vx; b.vy = sol.vy;
      } else {
        // đỡ ngực hoặc ở xa lưới: tâng cầu lên để chạm tiếp
        b.vx = dir * rand(110, 200); b.vy = rand(560, 660);
      }
      b.fx = null;
      p.headT = 0.25;
      s.events.push({ k: 'header', p: p.i, kind });
      return;
    }
  }
}

function checkLand(s) {
  const b = s.ball;
  if (b.y <= C.CR) {
    const side = b.x < C.NET_X ? 0 : 1;
    const inCourt = b.x >= C.LEFT && b.x <= C.RIGHT;
    if (inCourt) point(s, 1 - side, 'land', b.x);
    else point(s, 1 - (s.touch.team >= 0 ? s.touch.team : side), 'out', b.x);
  } else if (b.x < -300 || b.x > C.W + 300) {
    point(s, 1 - (s.touch.team >= 0 ? s.touch.team : (b.x < 0 ? 0 : 1)), 'out', b.x);
  }
}

function point(s, team, reason, x) {
  if (s.phase !== 'rally') return;
  s.score[team]++;
  s.stats.longest = Math.max(s.stats.longest, s.rally);
  s.stats.points.push(team);
  if (team !== s.serveTeam) { s.serveIdx[team]++; s.serveTeam = team; }
  for (const p of s.players) {
    if (p.team === team) p.celebrate = 1.3;
    else { p.sad = 1.3; p.meter = Math.min(1, p.meter + 0.1); }
  }
  const sc = s.score[team], so = s.score[1 - team];
  if ((sc >= s.target && sc - so >= 2) || sc >= s.cap) {
    s.winner = team;
    for (const p of s.players) if (p.team === team) p.celebrate = 99;
  }
  s.phase = 'point'; s.phaseT = s.winner >= 0 ? 2.4 : 1.6;
  s.ball.fx = null;
  const matchPt = s.winner < 0 && Math.max(sc, so) >= s.target - 1 && Math.abs(sc - so) >= 1;
  s.events.push({ k: 'point', team, reason, x, rally: s.rally, matchPt });
}

// ---------- AI ----------
function predict(b, wind) {
  let x = b.x, y = b.y, vx = b.vx, vy = b.vy;
  const out = [], dt = 1 / 60;
  for (let i = 1; i <= 150; i++) {
    vy -= C.G * dt; vx += wind * dt;
    const sp = Math.hypot(vx, vy);
    vx -= vx * sp * C.DRAG * dt; vy -= vy * sp * C.DRAG * dt;
    x += vx * dt; y += vy * dt;
    out.push({ x, y, vy, t: i * dt });
    if (y <= C.CR) break;
  }
  return out;
}

function aiPlan(s, p, a, d) {
  const b = s.ball, dir = dirOf(p);
  if (b.held >= 0) { a.plan = null; return; }
  if (a.errFor !== s.hitId) {
    a.errFor = s.hitId;
    let e = DIFF.err[d];
    if (b.decoy > 0 || b.fx === 'en' || b.fx === 'rong') e *= 2.2; else if (b.fx === 'thien') e *= 1.8;
    a.err = rand(-1, 1) * e;
    // cú đánh nhanh của đối thủ: có thể phản ứng chậm, chạy sai chỗ
    // mỗi cú đánh của đối thủ: tung xúc xắc xem có đọc kịp không, cú càng khó càng dễ hỏng
    a.fail = 0;
    if (b.team !== p.team) {
      const pv = predict(b, s.wind), land = pv[pv.length - 1];
      const need = Math.abs(land.x - p.x) / (C.RUN * CHARS[p.char].spd * Math.max(0.3, land.t));
      const hard = clamp((Math.hypot(b.vx, b.vy) - 700) / 1500, 0, 0.3) + clamp(need - 0.45, 0, 0.6) * 0.45 + (b.fx ? 0.22 : 0);
      if (Math.random() > DIFF.ret[d] - hard) a.fail = rand(55, 110) * (Math.random() < 0.5 ? -1 : 1);
    }
  }
  let path = predict(b, s.wind);
  if (b.fx && b.team !== p.team && b.crossed) {
    // tuyệt chiêu khó đoán: AI chỉ đoán gần đúng điểm rơi
    path = path.map(q => ({ ...q, x: q.x + (b.tx - q.x) * Math.min(1, q.t * 1.5) }));
  }
  const mine = q => (q.x - C.NET_X) * dir < -4;
  const low = path.find(q => mine(q) && q.y <= 62 && q.vy < 0) || (mine(path[path.length - 1]) ? path[path.length - 1] : null);
  if (!low) { a.plan = null; return; }
  if (s.touch.team === p.team && s.touch.n >= C.MAX_TOUCH) { a.plan = null; return; }
  const mates = teamOf(s, p.team).filter(q => q !== p);
  if (mates.length) {
    const m = mates[0];
    if (Math.abs(m.x - low.x) + 30 < Math.abs(p.x - low.x) && m.stun <= 0) { a.plan = null; return; }
  }
  const high = path.find(q => mine(q) && Math.abs(q.x - C.NET_X) < 230 && q.y > C.NET_H + 28 && q.y < 222 && q.t > 0.22);
  if (high && Math.random() < DIFF.smash[d] && (p.role === 0 || !mates.length)) {
    a.plan = { tx: high.x - dir * 14, t: high.t, t0: s.t, smash: true };
  } else {
    a.plan = { tx: low.x - dir * 34, t: low.t, t0: s.t, smash: false };
  }
}

function aiInput(s, p, dt) {
  const a = p.ai, d = a.diff, inp = { l: 0, r: 0, j: 0, k: 0, s: 0 }, dir = dirOf(p), b = s.ball;
  const goTo = (x, tol) => {
    const dx = x - p.x;
    if (Math.random() > DIFF.speed[d] + 0.08) return;
    if (dx > tol) inp.r = 1; else if (dx < -tol) inp.l = 1;
  };
  if (s.phase === 'serve') {
    if (s.server === p.i) {
      a.serveT -= dt;
      if (a.serveT <= 0) { inp.k = 1; if (p.meter >= 1 && Math.random() < DIFF.special[d] * 0.6) inp.s = 1; }
    } else goTo(homeX(s, p), 14);
    return inp;
  }
  if (s.phase !== 'rally') { goTo(homeX(s, p), 14); return inp; }
  a.think -= dt;
  if (a.think <= 0) { a.think = DIFF.react[d] * rand(0.7, 1.3); aiPlan(s, p, a, d); }
  const pl = a.plan;
  if (!pl) { goTo(homeX(s, p), 16); }
  else {
    // sai số đoán điểm rơi giảm dần khi cầu tới gần (người thật cũng chỉnh bước cuối)
    const left = pl.t - (s.t - pl.t0);
    goTo(pl.tx + a.err * clamp(left / 0.55, 0, 1) + (a.fail || 0), 7);
    if (pl.smash && p.ground) {
      if (left <= 0.31 && Math.abs(p.x - pl.tx) < 45) inp.j = 1;
    }
  }
  const f = foot(p), dx = b.x - f.x, dy = b.y - f.y;
  const onMySide = (b.x - C.NET_X) * dir < 20;
  const canTouch = !(s.touch.team === p.team && s.touch.n >= C.MAX_TOUCH);
  const falling = b.vy < 0 || b.y < f.y;
  const ratio = falling ? DIFF.sweet[d] : 0.92;
  if (b.held < 0 && onMySide && canTouch && dx * dx + dy * dy < (f.r * ratio) ** 2 && Math.random() > DIFF.miss[d]) {
    inp.k = 1;
    inp.l = dir < 0 ? 1 : 0; inp.r = dir > 0 ? 1 : 0;
    if (Math.random() < 0.35) { inp.l = 0; inp.r = 0; }
    const mates = teamOf(s, p.team).filter(q => q !== p);
    if (mates.length && s.touch.team !== p.team && b.y < 40 && Math.abs(p.x - C.NET_X) > 380 && Math.random() < 0.5) {
      inp.l = dir > 0 ? 1 : 0; inp.r = dir < 0 ? 1 : 0;
    }
    if (p.meter >= 1 && Math.random() < DIFF.special[d] * 0.5) inp.s = 1;
  }
  return inp;
}

// ---------- đóng gói trạng thái để gửi qua mạng ----------
function pack(s) {
  const r = v => Math.round(v);
  return {
    t: +s.t.toFixed(3), ph: s.phase, pt: +s.phaseT.toFixed(2), sc: s.score, sv: s.server, w: s.winner,
    tc: [s.touch.team, s.touch.n], tg: s.target, st: s.phase === 'over' || s.phase === 'point' ? s.stats : undefined,
    b: [r(s.ball.x), r(s.ball.y), r(s.ball.vx), r(s.ball.vy), s.ball.held, s.ball.fx, +s.ball.decoy.toFixed(2), +s.ball.spin.toFixed(2), s.ball.team],
    p: s.players.map(p => [r(p.x), r(p.y), r(p.vx), r(p.vy), p.ground ? 1 : 0, +p.kickT.toFixed(3), p.kickAir ? 1 : 0, +p.meter.toFixed(2),
      +p.stun.toFixed(2), +p.celebrate.toFixed(2), +p.sad.toFixed(2), +p.headT.toFixed(2), r(p.run)]),
  };
}
function unpack(s, d) {
  s.t = d.t; s.phase = d.ph; s.phaseT = d.pt; s.score = d.sc; s.server = d.sv; s.winner = d.w; s.target = d.tg;
  s.touch = { team: d.tc[0], n: d.tc[1], last: -1 };
  if (d.st) s.stats = d.st;
  if (s.players[d.sv]) s.serveTeam = s.players[d.sv].team;
  const b = s.ball;
  [b.x, b.y, b.vx, b.vy, b.held, b.fx, b.decoy, b.spin, b.team] = d.b;
  d.p.forEach((q, i) => {
    const p = s.players[i]; if (!p) return;
    [p.x, p.y, p.vx, p.vy] = q; p.ground = !!q[4]; p.kickT = q[5]; p.kickAir = !!q[6]; p.meter = q[7];
    p.stun = q[8]; p.celebrate = q[9]; p.sad = q[10]; p.headT = q[11]; p.run = q[12];
  });
}

const API = { C, CHARS, SPECIAL_COL, DIFF, createMatch, step, foot, homeX, predict, pack, unpack, teamOf };
if (typeof module !== 'undefined' && module.exports) module.exports = API;
else root.SIM = API;
})(typeof window !== 'undefined' ? window : globalThis);
