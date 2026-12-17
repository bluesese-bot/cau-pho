/* CẦU PHỐ — máy chủ trực tuyến.
   Chạy:  node server.js            (cổng mặc định 8080)
          PORT=3000 node server.js
   Phục vụ luôn các tệp trò chơi qua HTTP và nhận người chơi qua WebSocket tại /ws.
   Không cần cài thêm gói nào: WebSocket được viết tay theo RFC 6455. */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const SIM = require('./js/sim.js');

const PORT = +process.env.PORT || 8080;
const ROOT = __dirname;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json', '.mp4': 'video/mp4' };

// ---------------- HTTP tĩnh ----------------
const server = http.createServer((req, res) => {
  let p = decodeURIComponent((req.url || '/').split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  if (p === '/health') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ ok: true, rooms: rooms.size, players: clients.size })); return; }
  const file = path.normalize(path.join(ROOT, p));
  if (!file.startsWith(ROOT) || p.includes('..') || /server\.js$|node_modules|\.git/.test(file)) { res.writeHead(403); res.end('Cấm truy cập'); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Không tìm thấy'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

// ---------------- WebSocket tối giản ----------------
const clients = new Map(); // id -> client
let nextId = 1;
server.on('upgrade', (req, socket) => {
  if (!(req.url || '').startsWith('/ws') || (req.headers.upgrade || '').toLowerCase() !== 'websocket') { socket.destroy(); return; }
  const key = req.headers['sec-websocket-key'];
  if (!key) { socket.destroy(); return; }
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  socket.setNoDelay(true);
  const c = { id: 'u' + (nextId++), socket, buf: Buffer.alloc(0), name: 'Khách', char: 'minh', room: null, input: { l: 0, r: 0, j: 0, k: 0, s: 0 }, alive: true, msgs: 0, msgT: Date.now(), frag: null };
  clients.set(c.id, c);
  send(c, { t: 'welcome', id: c.id });
  socket.on('data', d => onData(c, d));
  socket.on('close', () => drop(c));
  socket.on('error', () => drop(c));
});
function frame(str) {
  const payload = Buffer.from(str);
  const n = payload.length;
  let head;
  if (n < 126) { head = Buffer.alloc(2); head[1] = n; }
  else if (n < 65536) { head = Buffer.alloc(4); head[1] = 126; head.writeUInt16BE(n, 2); }
  else { head = Buffer.alloc(10); head[1] = 127; head.writeBigUInt64BE(BigInt(n), 2); }
  head[0] = 0x81;
  return Buffer.concat([head, payload]);
}
function send(c, obj) { if (c.socket.writable) { try { c.socket.write(frame(JSON.stringify(obj))); } catch (e) { /* bỏ qua */ } } }
function sendRaw(c, buf) { if (c.socket.writable) { try { c.socket.write(buf); } catch (e) { /* bỏ qua */ } } }
function onData(c, d) {
  c.buf = Buffer.concat([c.buf, d]);
  if (c.buf.length > 1 << 20) { c.socket.destroy(); return; }
  while (c.buf.length >= 2) {
    const b0 = c.buf[0], b1 = c.buf[1], fin = (b0 & 0x80) !== 0, op = b0 & 0x0f, masked = (b1 & 0x80) !== 0;
    let len = b1 & 0x7f, off = 2;
    if (len === 126) { if (c.buf.length < 4) return; len = c.buf.readUInt16BE(2); off = 4; }
    else if (len === 127) { if (c.buf.length < 10) return; const big = c.buf.readBigUInt64BE(2); if (big > 65536n) { c.socket.destroy(); return; } len = Number(big); off = 10; }
    if (!masked) { c.socket.destroy(); return; }
    if (c.buf.length < off + 4 + len) return;
    const mask = c.buf.slice(off, off + 4); off += 4;
    const data = Buffer.alloc(len);
    for (let i = 0; i < len; i++) data[i] = c.buf[off + i] ^ mask[i & 3];
    c.buf = c.buf.slice(off + len);
    if (op === 0x8) { try { c.socket.end(Buffer.from([0x88, 0])); } catch (e) { /* */ } drop(c); return; }
    if (op === 0x9) { const pong = Buffer.concat([Buffer.from([0x8a, data.length]), data]); sendRaw(c, pong); continue; }
    if (op === 0xA) continue;
    if (op === 0x1 || op === 0x0) {
      if (op === 0x1) c.frag = data; else if (c.frag) c.frag = Buffer.concat([c.frag, data]);
      if (fin && c.frag) { const txt = c.frag.toString('utf8'); c.frag = null; handle(c, txt); }
    }
  }
}
function drop(c) {
  if (!clients.has(c.id)) return;
  clients.delete(c.id);
  if (c.room) leaveRoom(c);
  try { c.socket.destroy(); } catch (e) { /* */ }
}

// ---------------- Phòng chơi ----------------
const rooms = new Map();
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const CHARS = Object.keys(SIM.CHARS);
const ARENAS = ['ngo', 'cho', 'ho', 'svd'];
const ARENA_LABEL = { ngo: 'NGÕ GẠCH', cho: 'BÃI GIỮA', ho: 'HỒ TÂY', svd: 'CÚP PHỐ' };
function newCode() { let s; do { s = ''; for (let i = 0; i < 4; i++) s += LETTERS[Math.floor(Math.random() * LETTERS.length)]; } while (rooms.has(s)); return s; }
function clean(s) { return String(s || '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12) || 'Khách'; }
function roomView(R) {
  return { code: R.code, host: R.host, mode: R.mode, target: R.target, arena: R.arena, state: R.state, slots: R.members.map(id => { const c = clients.get(id); return { id, name: c.name, char: c.char, team: c.team, ready: !!c.ready }; }) };
}
function broadcastRoom(R) { const v = { t: 'room', room: roomView(R) }; R.members.forEach(id => { const c = clients.get(id); if (c) send(c, v); }); }
function perTeam(R) { return R.mode === '2v2' ? 2 : 1; }
function pickTeam(R) { const n0 = R.members.filter(id => clients.get(id).team === 0).length, n1 = R.members.length - n0; return n0 <= n1 ? 0 : 1; }
function createRoom(c) {
  if (c.room) leaveRoom(c);
  const R = { code: newCode(), host: c.id, members: [], mode: '1v1', target: 11, arena: 'ngo', state: 'lobby', match: null, timer: null, created: Date.now(), lastActive: Date.now() };
  rooms.set(R.code, R);
  joinRoom(c, R);
  return R;
}
function joinRoom(c, R) {
  if (R.state !== 'lobby') { send(c, { t: 'err', m: 'Phòng đang thi đấu, đợi trận xong nhé.' }); return; }
  if (R.members.length >= 4) { send(c, { t: 'err', m: 'Phòng đã đủ 4 người.' }); return; }
  if (c.room) leaveRoom(c);
  if (R.members.length >= 2 && R.mode === '1v1') R.mode = '2v2';
  c.room = R.code; c.ready = false; c.team = pickTeam(R);
  R.members.push(c.id); R.lastActive = Date.now();
  broadcastRoom(R);
}
function leaveRoom(c) {
  const R = rooms.get(c.room); c.room = null; c.ready = false;
  if (clients.has(c.id)) send(c, { t: 'left' });
  if (!R) return;
  R.members = R.members.filter(id => id !== c.id);
  if (R.match) { // người rời giữa trận: máy đá thay
    const idx = R.match.map[c.id];
    if (idx != null) { const p = R.match.s.players[idx]; p.ai = { diff: 1, think: 0, plan: null, err: 0, errFor: -2, serveT: 1 }; delete R.match.map[c.id]; }
  }
  if (!R.members.length) { stopMatch(R); rooms.delete(R.code); return; }
  if (R.host === c.id) R.host = R.members[0];
  broadcastRoom(R);
}
function startMatch(R) {
  const members = R.members.map(id => clients.get(id));
  const per = perTeam(R);
  const players = [], map = {}, names = [[], []];
  for (const t of [0, 1]) {
    const humans = members.filter(c => c.team === t).slice(0, per);
    for (let k = 0; k < per; k++) {
      const c = humans[k];
      if (c) { map[c.id] = players.length; players.push({ char: c.char, team: t, ai: false, name: c.name }); names[t].push(c.name); }
      else { const used = players.map(p => p.char); const ch = CHARS.filter(x => !used.includes(x) && x !== 'bay')[Math.floor(Math.random() * 6)] || 'tung'; players.push({ char: ch, team: t, ai: true, diff: 1, name: 'Máy · ' + SIM.CHARS[ch].name }); names[t].push('Máy'); }
    }
  }
  const wind = R.arena === 'ho' ? (Math.random() < 0.5 ? -50 : 50) : 0;
  const cfg = { players, arena: R.arena, target: R.target, wind, names: names.map(n => n.join(' & ').toUpperCase()) };
  const s = SIM.createMatch({ players, target: R.target, wind, firstServe: Math.random() < 0.5 ? 0 : 1 });
  R.match = { s, map, cfg, tick: 0, overT: 0, events: [] };
  R.state = 'playing';
  members.forEach(c => { c.ready = false; c.input = { l: 0, r: 0, j: 0, k: 0, s: 0 }; send(c, { t: 'start', cfg, you: map[c.id] }); });
  broadcastRoom(R);
  let last = process.hrtime.bigint(), acc = 0;
  R.timer = setInterval(() => {
    const now = process.hrtime.bigint(); acc += Number(now - last) / 1e9; last = now;
    if (acc > 0.25) acc = 0.25;
    while (acc >= SIM.C.DT) { stepRoom(R); acc -= SIM.C.DT; if (!R.match) return; }
  }, 8);
}
function stepRoom(R) {
  const M = R.match;
  const inputs = [];
  for (const id in M.map) { const c = clients.get(id); if (c) inputs[M.map[id]] = c.input; }
  SIM.step(M.s, inputs, SIM.C.DT);
  if (M.s.events.length) { M.events.push(...M.s.events); M.s.events.length = 0; }
  M.tick++;
  if (M.tick % 2 === 0) { // 30 lần/giây
    const buf = frame(JSON.stringify({ t: 's', d: SIM.pack(M.s), e: M.events }));
    M.events = [];
    R.members.forEach(id => { const c = clients.get(id); if (c) sendRaw(c, buf); });
  }
  if (M.s.phase === 'over') {
    M.overT += SIM.C.DT;
    if (M.overT > 3.2) {
      R.members.forEach(id => { const c = clients.get(id); if (c) send(c, { t: 'end', winner: M.s.winner }); });
      stopMatch(R); R.state = 'lobby'; broadcastRoom(R);
    }
  }
}
function stopMatch(R) { if (R.timer) clearInterval(R.timer); R.timer = null; R.match = null; }

// ---------------- Xử lý tin nhắn ----------------
function handle(c, txt) {
  // chống spam: tối đa 120 tin/giây
  const now = Date.now(); if (now - c.msgT > 1000) { c.msgT = now; c.msgs = 0; } if (++c.msgs > 120) return;
  let m; try { m = JSON.parse(txt); } catch (e) { return; }
  if (!m || typeof m.t !== 'string') return;
  const R = c.room ? rooms.get(c.room) : null;
  switch (m.t) {
    case 'hello': c.name = clean(m.name); if (CHARS.includes(m.char)) c.char = m.char; break;
    case 'ping': send(c, { t: 'pong', c: m.c }); break;
    case 'create': if (m.name) c.name = clean(m.name); createRoom(c); break;
    case 'join': {
      if (m.name) c.name = clean(m.name);
      const r = rooms.get(String(m.code || '').toUpperCase());
      if (!r) send(c, { t: 'err', m: 'Không tìm thấy phòng ' + String(m.code || '').toUpperCase().slice(0, 4) });
      else joinRoom(c, r);
      break;
    }
    case 'quick': {
      if (m.name) c.name = clean(m.name);
      const open = [...rooms.values()].find(r => r.state === 'lobby' && r.members.length < 4 && r.members.length > 0);
      if (open) joinRoom(c, open); else createRoom(c);
      break;
    }
    case 'leave': if (R) leaveRoom(c); break;
    case 'char': if (R && R.state === 'lobby' && CHARS.includes(m.char)) { c.char = m.char; c.ready = false; broadcastRoom(R); } else if (CHARS.includes(m.char)) c.char = m.char; break;
    case 'swap': if (R && R.state === 'lobby') { const other = 1 - c.team, n = R.members.filter(id => clients.get(id).team === other).length; if (n < perTeam(R) || R.mode === '1v1' && n < 1) { c.team = other; c.ready = false; broadcastRoom(R); } else send(c, { t: 'err', m: 'Đội bên kia đã đủ người.' }); } break;
    case 'ready': if (R && R.state === 'lobby') { c.ready = !!m.v; broadcastRoom(R); } break;
    case 'opt':
      if (R && R.state === 'lobby' && R.host === c.id) {
        if (m.k === 'mode' && (m.v === '1v1' || m.v === '2v2')) { if (m.v === '1v1' && R.members.length > 2) { send(c, { t: 'err', m: 'Phòng có hơn 2 người, không chọn 1 đấu 1 được.' }); break; } R.mode = m.v; if (m.v === '1v1') { const ids = R.members; if (ids.length === 2 && clients.get(ids[0]).team === clients.get(ids[1]).team) clients.get(ids[1]).team = 1 - clients.get(ids[0]).team; } }
        if (m.k === 'target' && [7, 11, 15].includes(m.v)) R.target = m.v;
        if (m.k === 'arena' && ARENAS.includes(m.v)) R.arena = m.v;
        R.members.forEach(id => { if (id !== R.host) clients.get(id).ready = false; });
        broadcastRoom(R);
      }
      break;
    case 'start':
      if (R && R.state === 'lobby' && R.host === c.id) {
        const per = perTeam(R);
        if (R.members.some(id => id !== R.host && !clients.get(id).ready)) { send(c, { t: 'err', m: 'Chưa phải ai cũng sẵn sàng.' }); break; }
        for (const t of [0, 1]) if (R.members.filter(id => clients.get(id).team === t).length > per) { send(c, { t: 'err', m: 'Một đội đang thừa người, hãy chọn 2 đấu 2.' }); return; }
        startMatch(R);
      }
      break;
    case 'in':
      if (typeof m.i === 'string' && m.i.length >= 5) { const b = m.i; c.input = { d: b[5] === '1' ? 1 : 0, l: b[0] === '1' ? 1 : 0, r: b[1] === '1' ? 1 : 0, j: b[2] === '1' ? 1 : 0, k: b[3] === '1' ? 1 : 0, s: b[4] === '1' ? 1 : 0 }; }
      break;
  }
}

// dọn phòng bỏ hoang
setInterval(() => { for (const R of rooms.values()) if (!R.members.length) { stopMatch(R); rooms.delete(R.code); } }, 30000);

server.listen(PORT, () => {
  const nets = require('os').networkInterfaces(), ips = [];
  for (const k in nets) for (const n of nets[k]) if (n.family === 'IPv4' && !n.internal) ips.push(n.address);
  console.log('');
  console.log('  CẦU PHỐ — máy chủ đã chạy');
  console.log('  Trên máy này:   http://localhost:' + PORT);
  ips.forEach(ip => console.log('  Trong mạng LAN: http://' + ip + ':' + PORT));
  console.log('  Nhấn Ctrl+C để dừng.');
  console.log('');
});
module.exports = { server, rooms };
