/* CẦU PHỐ — trailer dựng bằng chính đồ hoạ, vật lý và AI của game.
   Mọi khung hình được tính theo thứ tự cố định nên bản xem trước và file MP4 giống hệt nhau. */
(function () {
'use strict';
const { C, CHARS, SPECIAL_COL } = SIM;
const { VW, VH, GY } = ART;
const FPS = 30, DUR = 60, NF = FPS * DUR;
const BPM = 128, BEAT = 60 / BPM, BAR = BEAT * 4;
const TAU = Math.PI * 2;
const cv = document.getElementById('cv'), g = cv.getContext('2d');
const ROSTER = ['minh', 'lan', 'tung', 'hung', 'hai', 'quynh', 'vy', 'khai', 'duc', 'bay'];
const GOLD = '#ffd34d', RED = '#e23b2e', INK = '#1d1420', PAPER = '#fff6e6';

// ---------- số ngẫu nhiên có hạt giống: tách riêng mô phỏng và hình ảnh ----------
function mulberry(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
let artR = mulberry(7);
function withR(r, fn) { const o = Math.random; Math.random = r; try { return fn(); } finally { Math.random = o; } }

// ---------- tiện ích vẽ ----------
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ease = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
const backOut = x => { x = clamp(x, 0, 1); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const fadeIO = (lt, a, b, f) => clamp(Math.min((lt - a) / f, (b - lt) / f), 0, 1);
function text(s, x, y, o) {
  o = o || {};
  g.save();
  g.font = `${o.w || 800} ${o.size || 40}px ${o.font === 'b' ? "'Be Vietnam Pro'" : "'Baloo 2'"}, sans-serif`;
  g.textAlign = o.align || 'center'; g.textBaseline = o.base || 'alphabetic';
  if (o.spacing) g.letterSpacing = o.spacing + 'px';
  g.globalAlpha *= o.alpha == null ? 1 : o.alpha;
  if (o.shadow) { g.fillStyle = o.shadow; g.fillText(s, x, y + (o.sh || 4)); }
  if (o.stroke) { g.lineJoin = 'round'; g.lineWidth = o.sw || 8; g.strokeStyle = o.stroke; g.strokeText(s, x, y); }
  g.fillStyle = o.col || PAPER; g.fillText(s, x, y);
  g.restore();
}
function vignette(k) {
  const gr = g.createRadialGradient(VW / 2, VH / 2, 260, VW / 2, VH / 2, 820);
  gr.addColorStop(0, 'rgba(10,6,14,0)'); gr.addColorStop(1, `rgba(10,6,14,${k})`);
  g.fillStyle = gr; g.fillRect(0, 0, VW, VH);
}
function cineBars(h) { g.fillStyle = '#000'; g.fillRect(0, 0, VW, h); g.fillRect(0, VH - h, VW, h); }
function rays(t, col, alpha, cx, cy) {
  g.save(); g.translate(cx || VW / 2, cy || VH / 2); g.rotate(t * 0.15); g.globalAlpha = alpha; g.fillStyle = col;
  for (let i = 0; i < 16; i++) { g.rotate(TAU / 16); g.beginPath(); g.moveTo(0, 0); g.lineTo(1400, -110); g.lineTo(1400, 110); g.closePath(); g.fill(); }
  g.restore();
}
function logo(x, y, sc, alpha, sub) {
  g.save(); g.translate(x, y); g.scale(sc, sc); g.globalAlpha = alpha;
  g.save(); g.rotate(-3 * Math.PI / 180);
  g.font = "800 168px 'Baloo 2', sans-serif"; g.textAlign = 'center'; g.letterSpacing = '3px';
  g.shadowColor = 'rgba(255,170,60,0.55)'; g.shadowBlur = 60; g.fillStyle = GOLD; g.fillText('CẦU PHỐ', 0, 0); g.shadowBlur = 0; g.shadowColor = 'transparent';
  g.fillStyle = INK; g.fillText('CẦU PHỐ', 0, 16);
  g.fillStyle = '#a3261c'; g.fillText('CẦU PHỐ', 0, 8);
  g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.fillStyle = GOLD; g.fillText('CẦU PHỐ', 0, 0);
  g.restore();
  if (sub > 0) {
    g.save(); g.rotate(1 * Math.PI / 180); g.globalAlpha = alpha * clamp(sub, 0, 1);
    text('MÙA HÈ NGÕ GẠCH', (1 - ease(sub)) * -60, 62, { size: 36, spacing: 9, col: PAPER, shadow: INK, sh: 4 });
    g.restore();
  }
  g.restore();
}
// nhân vật đứng (dùng chung hàm vẽ của game)
function stand(key, X, feetY, sc, face, t, o) {
  o = o || {};
  const fake = { i: ROSTER.indexOf(key), x: 0, y: o.hop || 0, vx: 0, face, ground: !(o.hop > 0), kickT: o.kickT || 0, kickAir: false, run: 0, meter: 0, stun: 0,
    celebrate: o.celebrate ? 1 : 0, sad: o.sad ? 1 : 0, headT: 0 };
  g.save(); g.translate(X, feetY); g.scale(sc, sc); g.translate(0, -GY);
  if (o.glow) { g.globalAlpha = o.glow; g.drawImage(ART.glowSprite(o.glowCol || 'rgba(255,220,140,0.9)'), -100, GY - 220, 200, 240); }
  g.globalAlpha = o.alpha == null ? 1 : o.alpha;
  ART.drawPlayer(g, fake, CHARS[key], t, o.ball || null, { noMeter: true, mood: o.mood });
  g.restore(); g.globalAlpha = 1;
}
// hộp phụ đề kiểu game
function subtitle(who, txt, lt, alpha) {
  const n = Math.floor(clamp(lt * 42, 0, txt.length));
  g.save(); g.globalAlpha = alpha;
  const x = 170, y = VH - 184, w = VW - 340, h = 104;
  g.fillStyle = 'rgba(20,14,28,0.9)'; ART.rr(g, x, y, w, h, 18); g.fill();
  g.strokeStyle = who ? 'rgba(255,211,77,0.55)' : 'rgba(255,246,230,0.25)'; g.lineWidth = 2; g.stroke();
  if (who) {
    const ch = CHARS[who];
    g.fillStyle = RED; ART.rr(g, x + 26, y - 22, 230, 40, 12); g.fill();
    text(ch.name, x + 42, y + 8, { size: 28, align: 'left', col: '#fff' });
    text(ch.title, x + 42 + g.measureText(ch.name).width + 64, y + 7, { size: 15, align: 'left', font: 'b', w: 600, col: 'rgba(255,246,230,0.85)' });
  }
  const shown = txt.slice(0, n);
  text(shown, x + 40, y + (who ? 70 : 64), { size: who ? 30 : 28, align: 'left', font: 'b', w: who ? 700 : 600, col: who ? PAPER : 'rgba(255,246,230,0.92)' });
  g.restore();
}
function lowerThird(lt, dur, big, small) {
  const a = fadeIO(lt, 0.05, dur - 0.05, 0.18), slide = ease((lt - 0.05) / 0.35);
  if (a <= 0) return;
  g.save(); g.globalAlpha = a; g.translate((1 - slide) * -420, 0);
  const x = 60, y = 150;
  g.fillStyle = 'rgba(20,14,28,0.82)'; g.beginPath(); g.moveTo(x - 80, y - 58); g.lineTo(x + 610, y - 58); g.lineTo(x + 560, y + 42); g.lineTo(x - 80, y + 42); g.closePath(); g.fill();
  g.fillStyle = GOLD; g.fillRect(x - 80, y + 36, 560 * clamp((lt - 0.2) / 0.4, 0, 1) + 80, 6);
  g.fillStyle = RED; g.fillRect(x - 6, y - 44, 8, 48);
  text(big, x + 18, y - 4, { size: 46, align: 'left', col: GOLD, spacing: 1 });
  text(small, x + 20, y + 26, { size: 19, align: 'left', font: 'b', w: 600, col: PAPER });
  g.restore();
}
function placeChip(name, lt) {
  const a = fadeIO(lt, 0.1, 99, 0.3); if (a <= 0) return;
  g.save(); g.globalAlpha = a * 0.92;
  g.font = "700 17px 'Be Vietnam Pro', sans-serif"; const w = g.measureText(name).width + 54;
  g.fillStyle = 'rgba(20,14,28,0.8)'; ART.rr(g, VW - w - 28, 26, w, 38, 19); g.fill();
  g.fillStyle = RED; g.beginPath(); g.arc(VW - w - 6, 45, 7, 0, TAU); g.fill();
  text(name, VW - 44, 51, { size: 17, font: 'b', w: 700, align: 'right', col: PAPER });
  g.restore();
}
function bigBanner(B, lt) {
  if (!B) return;
  const life = lt - B.t0; if (life < 0 || life > B.dur) return;
  const k = backOut(life / 0.22), a = Math.min(1, (B.dur - life) * 3);
  g.save(); g.translate(VW / 2, B.y || 250); g.scale(0.5 + 0.5 * k, 0.5 + 0.5 * k); g.globalAlpha = a;
  text(B.txt, 0, 0, { size: B.size || 88, col: B.col, stroke: 'rgba(20,10,20,0.92)', sw: 14, spacing: 2 });
  if (B.sub) text(B.sub, 0, 54, { size: 28, font: 'b', w: 700, col: PAPER, stroke: 'rgba(20,10,20,0.9)', sw: 7 });
  g.restore();
}

// ---------- âm thanh: các tín hiệu được ghi lại để tổng hợp sau ----------
let CUES = [];
const cue = (t, k, o) => CUES.push(Object.assign({ t, k }, o || {}));

// ---------- đoạn trận đấu (AI thật, tìm hạt giống cho pha bóng mong muốn) ----------
function newMatch(o, seed) {
  const r = mulberry(seed);
  const s = withR(r, () => SIM.createMatch({ players: o.players.map(p => ({ char: p[0], team: p[1], ai: true, diff: p[2] == null ? 2 : p[2] })), target: o.target || 11, wind: o.wind || 0, firstServe: o.firstServe || 0 }));
  if (o.setup) o.setup(s);
  return { s, r };
}
function search(o) {
  const t0 = performance.now();
  if (!o.want) return { seed: o.seed, start: o.skip || 0, marks: {} };
  for (let k = 0; k < 600; k++) {
    const seed = o.seed + k * 7919, { s, r } = newMatch(o, seed);
    const log = []; let hit = -1;
    const maxSteps = (o.maxT || 40) * 60, after = Math.round((o.after || 1.5) * 60), lead = Math.round(o.lead * 60);
    for (let st = 0; st < maxSteps; st++) {
      withR(r, () => SIM.step(s, [], C.DT));
      for (const e of s.events) { log.push([st, e]); if (hit < 0 && st >= lead && o.want(e, s)) hit = st; }
      s.events.length = 0;
      if (hit >= 0 && st >= hit + after) break;
      if (s.phase === 'over' && hit < 0) break;
    }
    if (hit < 0) continue;
    const start = hit - lead;
    const before = log.filter(([st]) => st >= start && st < hit), post = log.filter(([st]) => st > hit && st <= hit + after);
    if (!o.multiPoint && before.some(([, e]) => e.k === 'point')) continue;
    const marks = {};
    if (o.verify && !o.verify(before, post, hit, start, marks, log)) continue;
    console.log('clip', o.name, 'seed', seed, 'tries', k + 1, Math.round(performance.now() - t0) + 'ms');
    return { seed, start, marks };
  }
  console.warn('no clip found for', o.name);
  return { seed: o.seed, start: 120, marks: {} };
}
function Clip(o) { this.o = o; }
Clip.prototype.init = function () {
  const o = this.o; if (!o.found) o.found = search(o);
  const { s, r } = newMatch(o, o.found.seed);
  for (let i = 0; i < o.found.start; i++) { withR(r, () => SIM.step(s, [], C.DT)); s.events.length = 0; }
  Object.assign(this, { s, r, steps: 0, acc: 0, ps: [], trail: [], shake: 0, flash: 0, flashCol: '#fff', slow: 0, netShake: 0, excite: o.excite || 0.3,
    cam: { z: 1, x: VW / 2, y: VH / 2 }, camT: { z: 1, x: VW / 2, y: VH / 2 }, banner: null, lt: 0, won: false });
};
Clip.prototype.update = function (dt, gt) {
  this.lt += dt;
  this.shake = Math.max(0, this.shake - dt * 30); this.flash = Math.max(0, this.flash - dt * 2.2); this.netShake = Math.max(0, this.netShake - dt * 3);
  this.excite = Math.max(this.o.excite || 0.2, this.excite - dt * 0.4);
  let ts = 1; if (this.slow > 0) { this.slow -= dt; ts = 0.5; }
  this.acc += dt * ts * 60;
  while (this.acc >= 0.999) {
    this.acc -= 1;
    if (this.o.found.marks.slowAt === this.steps) this.startSlow(this.o.found.marks.slowDur || 1.3, gt);
    withR(this.r, () => SIM.step(this.s, [], C.DT));
    this.steps++;
    withR(artR, () => this.events(this.s.events, gt));
    this.s.events.length = 0;
  }
  withR(artR, () => ART.updateParticles(this.ps, dt));
  const b = this.s.ball;
  if (this.slow > 0) { this.camT.x = b.x; this.camT.y = GY - b.y; } else { this.camT.z = 1; this.camT.x = VW / 2; this.camT.y = VH / 2; }
  const k = 1 - Math.exp(-dt * 6);
  for (const key of ['z', 'x', 'y']) this.cam[key] += (this.camT[key] - this.cam[key]) * k;
};
Clip.prototype.startSlow = function (d, gt) { this.slow = d; this.camT.z = this.o.zoom || 1.14; cue(gt, 'slow', { d }); };
Clip.prototype.events = function (evs, gt) {
  const s = this.s, b = s.ball, sy = y => GY - y;
  for (const e of evs) {
    const p = e.p != null ? s.players[e.p] : null;
    switch (e.k) {
      case 'kick':
        cue(gt, e.type === 'smash' ? 'smash' : 'kick', { power: e.power, x: b.x });
        ART.burst(this.ps, b.x, sy(b.y), '#fff', e.type === 'smash' ? 14 : 6, e.type === 'smash' ? 340 : 160, 3);
        if (e.type === 'smash') {
          this.shake = 9; this.excite = Math.min(1, this.excite + 0.5);
          ART.particle(this.ps, { type: 'text', x: b.x, y: sy(b.y) - 30, vx: 0, vy: -50, life: 1.1, max: 1.1, col: GOLD, s: 36, txt: ['ĐẬP!', 'SẤM SÉT!', 'CẮM XUỐNG!'][Math.floor(Math.random() * 3)] });
          ART.particle(this.ps, { type: 'ring', x: b.x, y: sy(b.y), vx: 0, vy: 0, life: 0.35, max: 0.35, col: '#fff', s: 40 });
        }
        break;
      case 'header': cue(gt, 'header', { x: b.x }); ART.burst(this.ps, b.x, sy(b.y), '#fff', 5, 120, 2.5); break;
      case 'land': if (p) ART.burst(this.ps, p.x, GY, 'rgba(230,210,180,0.7)', 4, 60, 3, -40); break;
      case 'net': cue(gt, 'net', { x: b.x }); this.netShake = 1; break;
      case 'whistle': cue(gt, 'whistle'); break;
      case 'serve': cue(gt, 'kick', { power: 500, x: b.x }); break;
      case 'stun': cue(gt, 'stun'); if (p) ART.burst(this.ps, p.x, sy(p.y + 100), '#ffe66b', 10, 180, 3); break;
      case 'special': {
        const ch = CHARS[p.char], col = SPECIAL_COL[e.sp] || '#fff';
        cue(gt, 'special', { x: b.x, sp: e.sp });
        this.excite = 1; this.flash = 0.8; this.flashCol = col; this.shake = 7;
        this.startSlow(1.3, gt);
        this.banner = { txt: ch.spName.toUpperCase(), sub: ch.name + ' · ' + ch.title, col, t0: this.lt, dur: 1.6, y: 240 };
        ART.particle(this.ps, { type: 'ring', x: b.x, y: sy(b.y), vx: 0, vy: 0, life: 0.5, max: 0.5, col, s: 90 });
        ART.burst(this.ps, b.x, sy(b.y), col, 26, 420, 4);
        break;
      }
      case 'point': {
        cue(gt, 'point', { big: s.winner >= 0 || (e.rally || 0) >= 6, x: e.x });
        this.excite = 1;
        const lx = clamp(e.x, C.LEFT, C.RIGHT), tc = teamColor(s, e.team);
        ART.burst(this.ps, lx, GY, 'rgba(240,220,190,0.9)', 14, 200, 3, 300);
        const n = s.winner >= 0 ? 160 : 40;
        for (let i = 0; i < n; i++) ART.particle(this.ps, { type: 'confetti', x: s.winner >= 0 ? Math.random() * VW : (e.team === 0 ? 100 + Math.random() * 500 : 680 + Math.random() * 500), y: -10 - Math.random() * (s.winner >= 0 ? 300 : 0), vx: (Math.random() - 0.5) * 80, vy: 120 + Math.random() * 160, life: 3.2, max: 3.2, col: [GOLD, RED, '#fff', tc][i % 4], s: 5, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12, g: 30 });
        if (s.winner >= 0 && this.o.onWin) { this.won = true; this.o.onWin(this, gt); }
        break;
      }
    }
  }
};
function teamColor(s, t) { const p = s.players.find(q => q.team === t); return p ? CHARS[p.char].shirt : '#fff'; }
Clip.prototype.draw = function (gt) {
  const s = this.s, b = s.ball, A = ART.arena(this.o.arena), sy = y => GY - y;
  g.save();
  const z = this.cam.z, cx = clamp(this.cam.x, VW / 2 / z, VW - VW / 2 / z), cy = clamp(this.cam.y, VH / 2 / z, VH - VH / 2 / z);
  g.translate(VW / 2, VH / 2); g.scale(z, z); g.translate(-cx, -cy);
  if (this.shake > 0) g.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
  ART.drawArena(g, A, gt, this.excite);
  ART.drawCourt(g, A);
  if (s.wind) { g.strokeStyle = 'rgba(220,235,255,0.25)'; g.lineWidth = 2; for (let i = 0; i < 14; i++) { const x = ((i * 211 + gt * s.wind * 4) % 1400 + 1400) % 1400 - 60, y = 120 + (i * 97 % 420); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sign(s.wind) * 40, y); g.stroke(); } }
  ART.drawNet(g, gt, this.netShake);
  g.fillStyle = 'rgba(0,0,0,0.25)'; const bh = Math.max(0.3, 1 - b.y / 400); g.beginPath(); g.ellipse(b.x, GY + 4, 10 * bh, 3 * bh, 0, 0, TAU); g.fill();
  s.players.forEach((p, i) => ART.drawPlayer(g, p, CHARS[p.char], gt + i * 0.37, b, { serving: s.phase === 'serve' && s.server === i, noMeter: !this.o.meter }));
  if (b.held < 0) { this.trail.push([b.x, sy(b.y)]); if (this.trail.length > 12) this.trail.shift(); } else this.trail.length = 0;
  const sp = Math.hypot(b.vx, b.vy);
  if (this.trail.length > 2 && (sp > 650 || b.fx)) {
    const col = b.fx ? SPECIAL_COL[b.fx] : 'rgba(255,255,255,0.6)';
    g.strokeStyle = col; g.lineCap = 'round';
    for (let i = 1; i < this.trail.length; i++) { g.globalAlpha = i / this.trail.length * (b.fx ? 0.9 : 0.5); g.lineWidth = (b.fx ? 10 : 5) * i / this.trail.length; g.beginPath(); g.moveTo(this.trail[i - 1][0], this.trail[i - 1][1]); g.lineTo(this.trail[i][0], this.trail[i][1]); g.stroke(); }
    g.globalAlpha = 1;
    if (b.fx) { g.globalCompositeOperation = 'lighter'; g.drawImage(ART.glowSprite(col), b.x - 34, sy(b.y) - 34, 68, 68); g.globalCompositeOperation = 'source-over'; if (Math.random() < 0.7) ART.particle(this.ps, { x: b.x, y: sy(b.y), vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, life: 0.4, max: 0.4, col, s: 3 }); }
  }
  const ang = b.held >= 0 ? Math.PI / 2 : Math.atan2(-b.vy, b.vx);
  if (b.decoy > 0 && b.held < 0) for (const off of [-1, 1]) ART.drawShuttle(g, b.x + off * 70 * Math.min(1, b.decoy * 2), sy(b.y + off * 25), ang, 1.25, b.fx, gt, 0.55);
  ART.drawShuttle(g, b.x, sy(b.y), ang, 1.4, b.fx, gt);
  ART.drawParticles(g, this.ps);
  g.restore();
  if (this.flash > 0) { g.globalAlpha = this.flash * 0.45; g.fillStyle = this.flashCol; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
  if (this.slow > 0) { g.globalAlpha = Math.min(1, this.slow * 3) * 0.5; vignette(0.9); g.globalAlpha = 1; }
  if (this.o.hud) scoreboard(s, this.o.hud, gt);
  bigBanner(this.banner, this.lt);
};
function scoreboard(s, names, t) {
  const cx = VW / 2, y = 14, rr = ART.rr;
  g.save();
  g.fillStyle = 'rgba(20,14,28,0.86)'; rr(g, cx - 300, y, 600, 74, 18); g.fill();
  g.strokeStyle = 'rgba(255,246,230,0.18)'; g.lineWidth = 2; g.stroke();
  for (const t2 of [0, 1]) {
    const side = t2 === 0 ? -1 : 1, col = teamColor(s, t2);
    g.fillStyle = col; rr(g, cx + side * 64 - 42, y + 8, 84, 58, 12); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.18)'; rr(g, cx + side * 64 - 42, y + 40, 84, 26, 12); g.fill();
    text(String(s.score[t2]), cx + side * 64, y + 58, { size: 50, col: '#fff', stroke: 'rgba(20,10,20,0.6)', sw: 5 });
    text(names[t2], cx + side * 120, y + 38, { size: 21, align: t2 === 0 ? 'right' : 'left', col: PAPER });
    const n = s.touch.team === t2 ? s.touch.n : 0;
    for (let k = 0; k < 3; k++) { const dx = cx + side * (128 + k * 18) + (t2 === 0 ? -6 : 6); g.fillStyle = k < n ? (n >= 3 ? '#ff5a4a' : GOLD) : 'rgba(255,255,255,0.18)'; g.beginPath(); g.arc(dx, y + 54, 6, 0, TAU); g.fill(); }
    if (s.serveTeam === t2) ART.drawShuttle(g, cx + side * 20, y + 64, Math.PI / 2, 0.6, null, t);
  }
  text('ĐẾN ' + s.target, cx, y + 21, { size: 13, font: 'b', w: 700, col: 'rgba(255,246,230,0.55)' });
  g.restore();
}

// ---------- định nghĩa các đoạn trận ----------
const pointAfter = (team, within) => (before, post, hit) => post.some(([st, e]) => e.k === 'point' && e.team === team && st - hit <= within * 60);
const CLIPS = {
  rallyNgo: { name: 'rallyNgo', arena: 'ngo', players: [['minh', 0, 3], ['tung', 1, 3]], seed: 11, lead: 2.6, after: 0.4,
    want: (e) => e.k === 'point' && e.rally >= 5 && e.reason !== 'out' && e.reason !== 'touch' },
  smashCho: { name: 'smashCho', arena: 'cho', players: [['lan', 0, 3], ['minh', 0, 3], ['hung', 1, 2], ['hai', 1, 2]], seed: 23, lead: 1.9, after: 1.0, excite: 0.4,
    want: (e, s) => e.k === 'kick' && e.type === 'smash' && s.players[e.p].team === 0, verify: (b, post) => post.some(([, e]) => e.k === 'point' && e.team === 0) && b.filter(([, e]) => e.k === 'kick' || e.k === 'header').length >= 2 },
  smashHo: { name: 'smashHo', arena: 'ho', players: [['quynh', 0, 3], ['vy', 1, 3]], seed: 37, lead: 1.9, after: 1.0, wind: -40,
    want: (e, s) => e.k === 'kick' && e.type === 'smash', verify: (b, post) => post.some(([, e]) => e.k === 'point') && !post.some(([, e]) => e.k === 'kick') && b.filter(([, e]) => e.k === 'kick' || e.k === 'header').length >= 2 },
  rallySvd: { name: 'rallySvd', arena: 'svd', players: [['tung', 0, 3], ['lan', 0, 3], ['khai', 1, 3], ['duc', 1, 3]], seed: 41, lead: 2.6, after: 0.4, excite: 0.6,
    want: (e) => e.k === 'point' && e.rally >= 6 },
  spBua: { name: 'spBua', arena: 'cho', players: [['tung', 0, 3], ['lan', 1, 2]], seed: 51, lead: 0.9, after: 1.5, meter: true,
    setup: s => { s.players[0].meter = 1; }, want: (e) => e.k === 'special' && e.p === 0, verify: pointAfter(0, 1.45) },
  spPhuong: { name: 'spPhuong', arena: 'ho', players: [['minh', 0, 2], ['quynh', 1, 3]], seed: 63, lead: 0.9, after: 1.5, meter: true,
    setup: s => { s.players[1].meter = 1; }, want: (e) => e.k === 'special' && e.p === 1, verify: pointAfter(1, 1.45) },
  spRong: { name: 'spRong', arena: 'svd', players: [['khai', 0, 3], ['minh', 1, 2]], seed: 77, lead: 0.9, after: 1.5, meter: true, excite: 0.6,
    setup: s => { s.players[0].meter = 1; }, want: (e) => e.k === 'special' && e.p === 0, verify: pointAfter(0, 1.45) },
  bgModes: { name: 'bgModes', arena: 'ngo', players: [['minh', 0, 3], ['tung', 0, 3], ['hung', 1, 3], ['hai', 1, 3]], seed: 5, skip: 420 },
  final: { name: 'final', arena: 'svd', players: [['minh', 0, 3], ['lan', 0, 3], ['khai', 1, 2], ['duc', 1, 2]], seed: 99, lead: 4.3, after: 0.3, excite: 0.7, target: 15, firstServe: 0,
    hud: ['NGÕ GẠCH', 'ÁNH KIM'], multiPoint: false,
    setup: s => { s.score = [14, 13]; s.serveTeam = 0; },
    want: (e, s) => e.k === 'point' && e.team === 0 && s.winner === 0,
    verify: (before, post, hit, start, marks) => {
      const kicks = before.filter(([, e]) => e.k === 'kick' || e.k === 'header');
      if (kicks.length < 5 || !before.some(([, e]) => e.k === 'serve')) return false;
      const last = kicks[kicks.length - 1]; if (hit - last[0] > 70) return false;
      marks.slowAt = Math.max(0, last[0] - start - 3); marks.slowDur = 1.6; return true;
    },
    onWin: (c, gt) => { c.banner = { txt: 'VÔ ĐỊCH!', sub: 'Ngõ Gạch giữ được sân gạch', col: GOLD, t0: c.lt + 0.25, dur: 3.5, y: 270, size: 120 }; c.flash = 1; c.flashCol = '#fff'; cue(gt, 'win'); } },
};
for (const k in CLIPS) CLIPS[k] = new Clip(CLIPS[k]);

// ---------- các cảnh ----------
const T = { intro: 0, title: 5 * BAR, montage: 7 * BAR, roster: 13 * BAR, specials: 15 * BAR, modes: 20 * BAR, final: 23 * BAR, end: 28 * BAR };
const SCENES = [];
function scene(start, end, o) { SCENES.push(Object.assign({ start, end }, o)); }

// 1. MỞ ĐẦU — cốt truyện
const INTRO_LINES = [
  [1.5, 3.1, '', '', 'Cuối ngõ Gạch có một sân cầu lát gạch đỏ...'],
  [3.1, 5.4, 'bay', 'sad', 'Cuối hè này, họ sẽ san sân để xây toà nhà.'],
  [5.4, 7.3, 'minh', 'angry', 'Không được! Cả ngõ lớn lên ở sân này mà!'],
  [7.3, T.title, 'khai', 'happy', 'Muốn giữ sân? Thắng Ánh Kim ở Cúp Phố đi.'],
];
scene(T.intro, T.title, {
  draw(lt, gt) {
    const ngo = ART.arena('ngo');
    g.fillStyle = '#000'; g.fillRect(0, 0, VW, VH);
    if (lt < 7.3) {
      const z = 1.16 - 0.1 * ease(lt / 7.3);
      g.save(); g.translate(VW / 2, VH / 2); g.scale(z, z); g.translate(-VW / 2, -VH / 2 + 20);
      ART.drawArena(g, ngo, gt, 0.05); ART.drawCourt(g, ngo); ART.drawNet(g, gt, 0);
      g.restore();
      const dark = lt < 1.2 ? 1 : lt < 2.6 ? 1 - 0.7 * ease((lt - 1.2) / 1.4) : 0.3;
      g.fillStyle = `rgba(8,5,12,${dark})`; g.fillRect(0, 0, VW, VH);
      // nắng chiều
      const gr = g.createLinearGradient(0, 0, VW, VH); gr.addColorStop(0, 'rgba(255,170,80,0.18)'); gr.addColorStop(1, 'rgba(120,40,90,0.18)'); g.fillStyle = gr; g.fillRect(0, 0, VW, VH);
      if (lt >= 3.1) {
        const sp = lt < 5.4 ? 'bay' : 'minh', mood = sp === 'bay' ? 'sad' : 'angry';
        const inA = ease((lt - 3.1) / 0.5);
        g.save(); g.globalAlpha = inA;
        const gr2 = g.createLinearGradient(0, 380, 0, VH); gr2.addColorStop(0, 'rgba(18,12,22,0)'); gr2.addColorStop(1, 'rgba(18,12,22,0.8)'); g.fillStyle = gr2; g.fillRect(0, 380, VW, VH - 380);
        stand('bay', 400 - (1 - inA) * 60, 515, sp === 'bay' ? 2.05 : 1.8, 1, gt, { mood: sp === 'bay' ? mood : 'sad', alpha: sp === 'bay' ? 1 : 0.6, glow: sp === 'bay' ? 0.5 : 0, hop: sp === 'bay' ? Math.abs(Math.sin(lt * 5)) * 3 : 0 });
        stand('minh', 880 + (1 - inA) * 60, 515, sp === 'minh' ? 2.05 : 1.8, -1, gt, { mood: sp === 'minh' ? mood : 'idle', alpha: sp === 'minh' ? 1 : 0.6, glow: sp === 'minh' ? 0.5 : 0, hop: sp === 'minh' ? Math.abs(Math.sin(lt * 6)) * 4 : 0 });
        g.restore();
      }
    } else {
      // Ánh Kim: nhà thi đấu, ánh đỏ
      const svd = ART.arena('svd'), l2 = lt - 7.3, z = 1.04 + 0.06 * ease(l2 / 2);
      g.save(); g.translate(VW / 2, VH / 2); g.scale(z, z); g.translate(-VW / 2, -VH / 2);
      ART.drawArena(g, svd, gt, 0.3); ART.drawCourt(g, svd); ART.drawNet(g, gt, 0);
      g.restore();
      g.fillStyle = 'rgba(40,6,14,0.55)'; g.fillRect(0, 0, VW, VH);
      const gr2 = g.createLinearGradient(0, 380, 0, VH); gr2.addColorStop(0, 'rgba(18,12,22,0)'); gr2.addColorStop(1, 'rgba(18,12,22,0.8)'); g.fillStyle = gr2; g.fillRect(0, 380, VW, VH - 380);
      stand('duc', 1050, 500, 1.75, -1, gt, { mood: 'focus', alpha: 0.7 });
      stand('khai', 860, 515, 2.1, -1, gt, { mood: 'happy', glow: 0.45, glowCol: 'rgba(255,120,90,0.8)' });
      stand('minh', 330, 515, 1.8, 1, gt, { mood: 'angry', alpha: 0.75 });
    }
    // phụ đề
    for (const [a, b, who, mood, txt] of INTRO_LINES) if (lt >= a && lt < b) subtitle(who, txt, lt - a, Math.min(1, (lt - a) * 5, (b - lt) * 6));
    // tiêu đề mở màn
    const ta = fadeIO(lt, 0.25, 2.4, 0.5);
    if (ta > 0) {
      text('HÀ NỘI · MÙA HÈ', VW / 2, 330, { size: 30, font: 'b', w: 700, spacing: 12, col: GOLD, alpha: ta });
      g.fillStyle = `rgba(255,211,77,${ta * 0.8})`; g.fillRect(VW / 2 - 90 * ta, 350, 180 * ta, 2);
    }
    vignette(0.7);
    cineBars(64 * (1 - ease((lt - 8.6) / 0.7)));
  },
});

// 2. TIÊU ĐỀ
const TITLE_PS = [];
scene(T.title, T.montage, {
  init() { TITLE_PS.length = 0; for (let i = 0; i < 140; i++) ART.particle(TITLE_PS, { type: 'confetti', x: VW / 2 + (Math.random() - 0.5) * 300, y: 260, vx: (Math.random() - 0.5) * 1100, vy: -200 - Math.random() * 600, life: 3.6, max: 3.6, col: [GOLD, RED, '#fff', '#7dd3fc'][i % 4], s: 6, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12, g: 520 }); },
  update(dt) { ART.updateParticles(TITLE_PS, dt); },
  draw(lt, gt) {
    const svd = ART.arena('svd');
    const sh = Math.max(0, 1 - lt / 0.5) * 14;
    g.save(); g.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
    ART.drawArena(g, svd, gt, 1); ART.drawCourt(g, svd);
    g.restore();
    g.fillStyle = 'rgba(16,8,24,0.72)'; g.fillRect(0, 0, VW, VH);
    rays(gt, 'rgba(255,211,77,1)', 0.07, VW / 2, 250);
    // bộ tứ ngõ Gạch
    const crew = [['lan', 330, 1], ['minh', 520, 1], ['tung', 760, -1], ['bay', 950, -1]];
    crew.forEach(([k, x, f], i) => {
      const a = ease((lt - 0.5 - i * 0.12) / 0.4);
      if (a > 0) stand(k, x, VH - 20 + (1 - a) * 260, 1.35, f, gt, { celebrate: k !== 'bay', mood: k === 'bay' ? 'happy' : null });
    });
    ART.drawParticles(g, TITLE_PS);
    const k = backOut(lt / 0.32), sc = 2.6 - 1.6 * k;
    logo(VW / 2, 250, sc, clamp(lt / 0.08, 0, 1), (lt - 0.35) / 0.4);
    const ta = fadeIO(lt, 1.9, 99, 0.35);
    if (ta > 0) text('GAME ĐÁ CẦU ĐƯỜNG PHỐ · NHIỀU NGƯỜI CHƠI', VW / 2, 382, { size: 24, font: 'b', w: 700, spacing: 4, col: PAPER, alpha: ta, stroke: 'rgba(20,10,20,0.7)', sw: 6 });
    vignette(0.65);
  },
});

// 3. NHỮNG PHA BÓNG
const MONT = [
  [CLIPS.rallyNgo, 'ĐÁ CẦU ĐƯỜNG PHỐ', 'Môn thể thao của mọi con ngõ Hà Nội'],
  [CLIPS.smashCho, 'TÂNG · CHUYỀN · ĐẬP', 'Luật 3 chạm, đá đôi phối hợp ăn ý'],
  [CLIPS.smashHo, 'BẬT NHẢY CẮM CẦU', 'Quả cầu bay theo vật lý thật, cả gió hồ'],
  [CLIPS.rallySvd, '4 SÂN ĐẤU', 'Từ ngõ phố cổ tới nhà thi đấu Cúp Phố'],
];
const MLEN = 1.5 * BAR;
MONT.forEach(([clip, big, small], i) => {
  scene(T.montage + i * MLEN, T.montage + (i + 1) * MLEN, {
    init() { clip.init(); }, update(dt, gt) { clip.update(dt, gt); },
    draw(lt, gt) { clip.draw(gt); placeChip(ART.ARENA_NAMES[clip.o.arena], lt); lowerThird(lt, MLEN, big, small); vignette(0.45); },
  });
});

// 4. DÀN NHÂN VẬT
scene(T.roster, T.specials, {
  draw(lt, gt) {
    const gr = g.createLinearGradient(0, 0, 0, VH); gr.addColorStop(0, '#2a1838'); gr.addColorStop(1, '#120a18'); g.fillStyle = gr; g.fillRect(0, 0, VW, VH);
    rays(gt, 'rgba(226,59,46,1)', 0.12, VW / 2, 760);
    g.fillStyle = 'rgba(255,211,77,0.06)';
    for (let y = 0; y < VH; y += 22) for (let x = (y / 22 % 2) * 11; x < VW; x += 22) { g.beginPath(); g.arc(x, y, 2, 0, TAU); g.fill(); }
    // sàn sân khấu
    g.fillStyle = 'rgba(255,211,77,0.12)'; g.beginPath(); g.ellipse(VW / 2, 565, 660, 44, 0, 0, TAU); g.fill();
    const ta = ease(lt / 0.3);
    text('10 NHÂN VẬT', VW / 2, 110 - (1 - ta) * 40, { size: 78, col: GOLD, stroke: INK, sw: 10, alpha: ta, spacing: 3 });
    text('Mỗi người một lối đá, một tuyệt chiêu', VW / 2, 156, { size: 24, font: 'b', w: 600, col: PAPER, alpha: ease((lt - 0.2) / 0.3) });
    const ball = { x: VW / 2, y: GY - 120 };
    ROSTER.forEach((k, i) => {
      const t0 = 0.2 + i * BEAT / 2, a = (lt - t0) / 0.3;
      if (a <= 0) return;
      const x = VW / 2 + (i - 4.5) * 122, drop = (1 - backOut(a)) * -300;
      const hi = Math.floor((lt - 2.6) / (BEAT / 2)) === i;
      stand(k, x, 560 + drop, 1.42, i < 5 ? 1 : -1, gt + i, { ball, celebrate: hi, glow: hi ? 0.6 : 0, glowCol: SPECIAL_COL[CHARS[k].sp] });
      const na = clamp(a, 0, 1);
      text(CHARS[k].name, x, 606, { size: 24, col: hi ? GOLD : PAPER, alpha: na });
      text(CHARS[k].spName, x, 630, { size: 13, font: 'b', w: 700, col: SPECIAL_COL[CHARS[k].sp], alpha: na });
    });
    vignette(0.5);
  },
});

// 5. TUYỆT CHIÊU (quay chậm)
const SPL = [CLIPS.spBua, CLIPS.spPhuong, CLIPS.spRong], SPLEN = (T.modes - T.specials) / 3;
SPL.forEach((clip, i) => {
  scene(T.specials + i * SPLEN, T.specials + (i + 1) * SPLEN, {
    init() { clip.init(); }, update(dt, gt) { clip.update(dt, gt); },
    draw(lt, gt) {
      clip.draw(gt);
      const a = fadeIO(lt, 0, SPLEN, 0.2);
      g.save(); g.globalAlpha = a;
      g.fillStyle = RED; ART.rr(g, 40, 30, 214, 44, 10); g.fill();
      text('TUYỆT CHIÊU', 147, 62, { size: 30, col: '#fff', spacing: 2 });
      text((i + 1) + ' / 3', 274, 61, { size: 22, align: 'left', col: 'rgba(255,246,230,0.7)' });
      g.restore();
      placeChip(ART.ARENA_NAMES[clip.o.arena], lt);
      vignette(0.45);
    },
  });
});

// 6. CHẾ ĐỘ CHƠI
const MODES = [
  ['📖', 'CỐT TRUYỆN 6 CHƯƠNG', 'Cứu sân gạch khỏi tập đoàn Ánh Kim'],
  ['⚡', 'ĐẤU NHANH', 'Đánh đơn hoặc đánh đôi · 4 mức độ khó'],
  ['🎮', '2 NGƯỜI MỘT MÁY', 'Đối đầu hoặc cùng đội trên một bàn phím'],
  ['🌐', 'TRỰC TUYẾN', 'Tối đa 4 người · vào phòng bằng mã'],
];
scene(T.modes, T.final, {
  init() { CLIPS.bgModes.init(); }, update(dt, gt) { CLIPS.bgModes.update(dt, gt); },
  draw(lt, gt) {
    g.save(); g.filter = 'blur(5px) saturate(0.8)'; CLIPS.bgModes.draw(gt); g.restore();
    g.fillStyle = 'rgba(16,10,22,0.62)'; g.fillRect(0, 0, VW, VH);
    const ta = ease(lt / 0.3);
    text('CHƠI THEO CÁCH CỦA BẠN', VW / 2, 120 - (1 - ta) * 30, { size: 60, col: GOLD, stroke: INK, sw: 9, alpha: ta, spacing: 2 });
    MODES.forEach(([ic, big, small], i) => {
      const t0 = 0.25 + i * BAR / 2, a = (lt - t0) / 0.28; if (a <= 0) return;
      const col = i % 2, row = i >> 1, x = 140 + col * 520, y = 200 + row * 200, k = backOut(a);
      g.save(); g.translate(x + 240, y + 80); g.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k); g.globalAlpha = clamp(a * 2, 0, 1); g.translate(-240, -80);
      g.fillStyle = 'rgba(29,20,32,0.92)'; ART.rr(g, 0, 0, 480, 160, 22); g.fill();
      g.strokeStyle = i === 0 ? RED : GOLD; g.lineWidth = 3; g.stroke();
      g.fillStyle = i === 0 ? RED : 'rgba(255,211,77,0.16)'; ART.rr(g, 20, 24, 112, 112, 20); g.fill();
      g.fillStyle = '#fff'; g.font = "64px 'Segoe UI Emoji', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ic, 76, 84); g.textBaseline = 'alphabetic';
      text(big, 152, 78, { size: 34, align: 'left', col: GOLD });
      text(small, 153, 112, { size: 17, align: 'left', font: 'b', w: 600, col: PAPER });
      g.restore();
    });
    vignette(0.5);
  },
});

// 7. CHUNG KẾT
scene(T.final, T.end, {
  init() { this.clipOn = false; },
  update(dt, gt, lt) {
    if (lt >= BAR && !this.clipOn) { this.clipOn = true; CLIPS.final.init(); }
    if (this.clipOn) CLIPS.final.update(dt, gt);
  },
  draw(lt, gt) {
    if (lt < BAR) {
      const svd = ART.arena('svd'), beat = (lt % BEAT) / BEAT, pulse = 1 + 0.03 * Math.exp(-beat * 6);
      g.save(); g.translate(VW / 2, VH / 2); g.scale(pulse * 1.06, pulse * 1.06); g.translate(-VW / 2, -VH / 2);
      ART.drawArena(g, svd, gt, 0.9); ART.drawCourt(g, svd); ART.drawNet(g, gt, 0);
      g.restore();
      g.fillStyle = 'rgba(10,4,12,0.7)'; g.fillRect(0, 0, VW, VH);
      const a = ease(lt / 0.25);
      text('CHUNG KẾT CÚP PHỐ', VW / 2, 270, { size: 84, col: GOLD, stroke: INK, sw: 10, alpha: a, spacing: 3 });
      // tỉ số
      const y = 330;
      g.save(); g.globalAlpha = ease((lt - 0.3) / 0.3);
      g.fillStyle = CHARS.minh.shirt; ART.rr(g, VW / 2 - 330, y, 270, 70, 14); g.fill();
      g.fillStyle = CHARS.khai.shirt; ART.rr(g, VW / 2 + 60, y, 270, 70, 14); g.fill();
      text('NGÕ GẠCH', VW / 2 - 195, y + 46, { size: 34, col: '#fff', stroke: 'rgba(0,0,0,0.4)', sw: 5 });
      text('ÁNH KIM', VW / 2 + 195, y + 46, { size: 34, col: '#fff', stroke: 'rgba(0,0,0,0.4)', sw: 5 });
      text('14 – 13', VW / 2, y + 50, { size: 46, col: PAPER });
      g.restore();
      const pa = ease((lt - 0.8) / 0.3) * (0.7 + 0.3 * Math.sin(lt * 14));
      text('ĐIỂM QUYẾT ĐỊNH', VW / 2, 468, { size: 34, font: 'b', w: 700, spacing: 8, col: '#ff6a5a', alpha: pa });
      vignette(0.8);
      return;
    }
    CLIPS.final.draw(gt);
    const l2 = lt - BAR;
    if (l2 < 1.6) { const a = fadeIO(l2, 0.1, 1.6, 0.25); text('ĐIỂM QUYẾT ĐỊNH!', VW / 2, 200, { size: 44, col: '#ff6a5a', stroke: INK, sw: 8, alpha: a }); }
    vignette(0.45);
  },
});

// 8. KẾT
const END_PS = [];
scene(T.end, DUR + 1, {
  init() { END_PS.length = 0; },
  update(dt, gt, lt) {
    if (Math.random() < 0.6) ART.particle(END_PS, { type: 'confetti', x: Math.random() * VW, y: -10, vx: (Math.random() - 0.5) * 60, vy: 80 + Math.random() * 80, life: 6, max: 6, col: [GOLD, RED, '#fff'][Math.floor(Math.random() * 3)], s: 4, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 8, g: 10 });
    ART.updateParticles(END_PS, dt);
  },
  draw(lt, gt) {
    const ngo = ART.arena('ngo');
    ART.drawArena(g, ngo, gt, 0.6); ART.drawCourt(g, ngo); ART.drawNet(g, gt, 0);
    const gr = g.createLinearGradient(0, 0, 0, VH); gr.addColorStop(0, 'rgba(255,140,60,0.35)'); gr.addColorStop(0.6, 'rgba(120,40,90,0.35)'); gr.addColorStop(1, 'rgba(20,10,30,0.6)');
    g.fillStyle = gr; g.fillRect(0, 0, VW, VH);
    g.fillStyle = 'rgba(14,8,20,0.45)'; g.fillRect(0, 0, VW, VH);
    const crew = [['lan', 140, 1], ['minh', 270, 1], ['tung', 1010, -1], ['bay', 1140, -1]];
    crew.forEach(([k, x, f], i) => stand(k, x, GY + 40, 1.25, f, gt, { celebrate: k !== 'bay', mood: k === 'bay' ? 'happy' : null }));
    ART.drawParticles(g, END_PS);
    const k = backOut(lt / 0.35);
    logo(VW / 2, 250, 0.5 + 0.5 * k, clamp(lt / 0.1, 0, 1), (lt - 0.3) / 0.4);
    text('Giữ lấy sân gạch. Giữ lấy mùa hè.', VW / 2, 368, { size: 32, font: 'b', w: 600, col: PAPER, alpha: ease((lt - 0.9) / 0.5), stroke: 'rgba(20,10,20,0.6)', sw: 6 });
    const ba = ease((lt - 1.6) / 0.4), pul = 1 + 0.025 * Math.sin(lt * 6);
    if (ba > 0) {
      g.save(); g.translate(VW / 2, 450); g.scale(pul * (0.8 + 0.2 * ba), pul * (0.8 + 0.2 * ba)); g.globalAlpha = ba;
      g.fillStyle = INK; ART.rr(g, -230, -30, 460, 72, 18); g.fill();
      g.fillStyle = '#b8860b'; ART.rr(g, -230, -36, 460, 70, 18); g.fill();
      g.fillStyle = GOLD; ART.rr(g, -230, -42, 460, 70, 18); g.fill();
      text('CHƠI NGAY', 0, 8, { size: 40, col: INK, spacing: 2 });
      g.restore();
    }
    text('Trên trình duyệt · Máy tính & điện thoại · Miễn phí', VW / 2, 532, { size: 20, font: 'b', w: 600, col: 'rgba(255,246,230,0.85)', alpha: ease((lt - 2.2) / 0.4) });
    text('CỐT TRUYỆN  ·  ĐẤU NHANH  ·  2 NGƯỜI MỘT MÁY  ·  TRỰC TUYẾN', VW / 2, 572, { size: 18, spacing: 2, col: GOLD, alpha: ease((lt - 2.5) / 0.4) });
    vignette(0.6);
    const out = clamp((lt - (DUR - T.end - 1.2)) / 1.2, 0, 1);
    if (out > 0) { g.fillStyle = `rgba(0,0,0,${out})`; g.fillRect(0, 0, VW, VH); }
  },
});

// ---------- bộ chạy khung hình ----------
let curIdx = -1, lastFrame = -1;
function reset() { curIdx = -1; lastFrame = -1; CUES = []; artR = mulberry(7); }
function frame(i, draw) {
  const t = i / FPS;
  const idx = SCENES.findIndex(s => t >= s.start && t < s.end), sc = SCENES[idx];
  const lt = t - sc.start;
  if (idx !== curIdx) { curIdx = idx; sc.cut = t; if (sc.init) withR(artR, () => sc.init()); }
  if (sc.update && lt > 0) withR(artR, () => sc.update(1 / FPS, t, lt));
  lastFrame = i;
  if (!draw) return;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.filter = 'none';
  withR(artR, () => sc.draw(lt, t));
  // chớp trắng khi chuyển cảnh lớn
  if (idx > 0) { const f = clamp(1 - lt / 0.18, 0, 1) * (sc.start === T.title || sc.start === T.end ? 1 : 0.35); if (f > 0) { g.fillStyle = `rgba(255,255,255,${f})`; g.fillRect(0, 0, VW, VH); } }
}
function runTo(i, draw) { if (i < lastFrame || lastFrame < 0) { reset(); } for (let k = lastFrame + 1; k <= i; k++) frame(k, draw && k === i); }

// ---------- tổng hợp âm thanh (OfflineAudioContext) ----------
async function renderAudio() {
  reset(); for (let i = 0; i < NF; i++) frame(i, false);
  const cues = CUES.slice();
  const SR = 48000, ac = new OfflineAudioContext(2, SR * DUR, SR);
  const nr = mulberry(1234);
  const noiseBuf = ac.createBuffer(1, SR * 2, SR); { const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = nr() * 2 - 1; }
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3.5; comp.knee.value = 8; comp.attack.value = 0.004; comp.release.value = 0.18;
  const master = ac.createGain(); master.gain.setValueAtTime(1.45, 0); master.gain.setValueAtTime(1.45, DUR - 1.4); master.gain.linearRampToValueAtTime(0, DUR - 0.05);
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -4; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08;
  comp.connect(master); master.connect(lim); lim.connect(ac.destination);
  const musLP = ac.createBiquadFilter(); musLP.type = 'lowpass'; musLP.frequency.value = 18000; musLP.Q.value = 0.8; musLP.connect(comp);
  const mus = ac.createGain(); mus.gain.value = 0.62; mus.connect(musLP);
  const sfx = ac.createGain(); sfx.gain.value = 0.75; sfx.connect(comp);
  const amb = ac.createGain(); amb.gain.value = 1; amb.connect(comp);
  const mf = n => 440 * Math.pow(2, (n - 69) / 12);
  function out(bus, pan) { if (!pan) return bus; const p = ac.createStereoPanner(); p.pan.value = clamp(pan, -0.8, 0.8); p.connect(bus); return p; }
  function tone(t, f, dur, type, gain, o) {
    o = o || {}; if (t < 0 || t > DUR) return;
    const osc = ac.createOscillator(), a = ac.createGain();
    osc.type = type || 'sine'; osc.frequency.setValueAtTime(o.from || f, t);
    if (o.from) osc.frequency.exponentialRampToValueAtTime(f, t + (o.glide || 0.06));
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slide), t + dur);
    if (o.detune) osc.detune.value = o.detune;
    if (o.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.5; lg.gain.value = f * 0.012; l.connect(lg); lg.connect(osc.frequency); l.start(t + 0.15); l.stop(t + dur + 0.1); }
    const atk = o.atk || 0.006, rel = o.rel || dur;
    a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(gain, t + atk);
    if (o.hold) a.gain.setValueAtTime(gain, t + o.hold);
    a.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(atk + 0.01, rel));
    let node = osc;
    if (o.lp) { const f2 = ac.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = o.lp; osc.connect(f2); node = f2; }
    node.connect(a); a.connect(out(o.bus || mus, o.pan)); osc.start(t); osc.stop(t + Math.max(atk + 0.01, rel) + 0.05);
  }
  function noise(t, dur, f, q, gain, type, o) {
    o = o || {}; if (t < 0 || t > DUR) return;
    const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), a = ac.createGain();
    s.buffer = noiseBuf; s.loop = dur > 1.9; fl.type = type || 'bandpass'; fl.frequency.setValueAtTime(f, t); if (o.fEnd) fl.frequency.exponentialRampToValueAtTime(o.fEnd, t + dur); fl.Q.value = q || 1;
    const atk = o.atk || 0.005;
    a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(gain, t + atk);
    if (o.hold) a.gain.setValueAtTime(gain, t + o.hold);
    a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(a); a.connect(out(o.bus || mus, o.pan)); s.start(t, nr() * 1.5); s.stop(t + dur + 0.05);
  }
  // --- trống & nhạc cụ ---
  const kick = (t, g0) => { tone(t, 48, 0.32, 'sine', g0 || 0.9, { from: 150, glide: 0.08 }); noise(t, 0.02, 3000, 1, 0.15); };
  const snare = (t, g0) => { noise(t, 0.16, 1900, 0.8, g0 || 0.32); tone(t, 190, 0.09, 'triangle', (g0 || 0.32) * 0.8, { slide: 140 }); };
  const hat = (t, g0) => noise(t, 0.045, 8000, 0.8, g0 || 0.09, 'highpass');
  const crash = (t, g0) => noise(t, 1.8, 6500, 0.5, g0 || 0.28, 'highpass');
  const boom = t => { tone(t, 30, 1.4, 'sine', 1.0, { from: 90, glide: 0.5 }); noise(t, 0.5, 200, 0.7, 0.4, 'lowpass'); };
  const pad = (t, notes, dur, g0) => notes.forEach((n, i) => { tone(t, mf(n), dur, 'triangle', g0 || 0.05, { atk: 0.35, hold: dur - 0.5, rel: dur + 0.4, detune: i % 2 ? 7 : -7, lp: 1800, pan: (i - 1) * 0.45 }); tone(t, mf(n), dur, 'sine', (g0 || 0.05) * 0.8, { atk: 0.4, hold: dur - 0.5, rel: dur + 0.4 }); });
  const bau = (t, n, dur, g0) => tone(t, mf(n), dur, 'sine', g0 || 0.16, { from: mf(n - 1.2), glide: 0.09, vib: true, atk: 0.02, hold: dur * 0.5, rel: dur * 1.1 }); // tiếng đàn bầu
  const pluck = (t, n, g0, pan) => { tone(t, mf(n), 0.28, 'triangle', g0 || 0.08, { pan }); tone(t, mf(n + 12), 0.12, 'sine', (g0 || 0.08) * 0.4, { pan }); };
  const CH = { G: [43, [55, 59, 62]], Em: [40, [55, 59, 64]], C: [36, [55, 60, 64]], D: [38, [54, 57, 62]] };
  const PROG = ['G', 'Em', 'C', 'D'];
  const MEL_A = [[74, -1, 71, 74, 76, 74, 71, 67], [71, -1, 67, 71, 74, 71, 69, 67], [67, 69, 71, -1, 74, -1, 76, 74], [69, -1, 71, 69, 67, -1, 62, -1]];
  const MEL_B = [[79, -1, 76, 79, 81, 79, 76, 74], [76, 74, 71, 74, 76, -1, 79, -1], [76, 79, 81, -1, 83, 81, 79, 76], [74, -1, 76, 74, 71, 69, 67, -1]];
  function groove(t0, bars, o) {
    o = o || {};
    for (let b = 0; b < bars; b++) {
      const tb = t0 + b * BAR, chn = PROG[(b + (o.off || 0)) % 4], [root, triad] = CH[chn];
      if (o.pad !== false) pad(tb, triad, BAR, o.padG || 0.035);
      if (o.stab) triad.concat(triad.map(n => n + 12)).forEach(n => tone(tb, mf(n), 0.7, 'sawtooth', 0.035, { lp: 3000 }));
      for (let k = 0; k < 8; k++) {
        const t = tb + k * BEAT / 2;
        if (o.drums !== false) {
          if (k % 2 === 0) kick(t, o.kickG);
          if (k === 2 || k === 6) snare(t);
          if (k % 2 === 1) hat(t, 0.1); else if (o.busy) hat(t, 0.05);
          if (o.busy) hat(t + BEAT / 4, 0.05);
          if (o.fill && b === bars - 1 && k >= 4) { snare(t + BEAT / 4, 0.18 + k * 0.02); }
        }
        if (o.bass !== false) { const bn = [0, 0, 12, 0, 7, 0, 12, 7][k]; tone(t, mf(root + bn), BEAT * 0.45, 'triangle', 0.22, { lp: 900 }); tone(t, mf(root + bn), BEAT * 0.4, 'square', 0.035, { lp: 600 }); }
        if (o.lead) { const n = (o.lead === 'B' ? MEL_B : MEL_A)[(b + (o.off || 0)) % 4][k]; if (n > 0) { tone(t, mf(n), BEAT * 0.7, o.wave || 'square', o.wave === 'sawtooth' ? 0.045 : 0.05, { lp: o.wave === 'sawtooth' ? 3200 : 2600, pan: -0.15 }); tone(t, mf(n - 12), BEAT * 0.6, 'triangle', 0.05, { pan: 0.15 }); } }
        if (o.arp) { pluck(t, triad[[0, 1, 2, 1, 2, 0, 1, 2][k]] + 12, 0.06, (k % 2 ? 0.4 : -0.4)); pluck(t + BEAT / 4, triad[[2, 0, 1, 2, 0, 1, 2, 1][k]] + 12, 0.04, (k % 2 ? -0.4 : 0.4)); }
      }
    }
  }
  // --- 1. Mở đầu: ve kêu, phố xa, đàn bầu trên nền pad ---
  noise(0.2, T.title - 0.4, 380, 0.6, 0.025, 'lowpass', { atk: 1.5, hold: 7, bus: amb });
  { // tiếng ve: nhiễu dải hẹp rung biên độ
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 5200; f.Q.value = 7;
    const a = ac.createGain(); a.gain.value = 0; const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 26; lg.gain.value = 0.02; lfo.connect(lg); lg.connect(a.gain);
    const env = ac.createGain(); env.gain.setValueAtTime(0, 0); env.gain.linearRampToValueAtTime(1, 1.2); env.gain.setValueAtTime(1, 6.5); env.gain.linearRampToValueAtTime(0, 8.6);
    s.connect(f); f.connect(a); a.connect(env); env.connect(amb); s.start(0); lfo.start(0); s.stop(T.title); lfo.stop(T.title);
  }
  ['G', 'Em', 'C', 'D'].forEach((c, i) => pad(i * BAR + 0.3, CH[c][1], BAR + 0.2, 0.028));
  [[0, 43], [1, 40], [2, 36], [3, 38]].forEach(([b, n]) => tone(b * BAR + 0.3, mf(n), BAR, 'sine', 0.08, { atk: 0.2, hold: BAR - 0.4, rel: BAR }));
  [[0.5, 74, 2], [2, 71, 1], [3, 69, 1], [4, 67, 3], [7, 64, 1], [8, 67, 2], [10, 69, 1], [11, 71, 1], [12, 74, 3], [15, 76, 1]].forEach(([b, n, d]) => bau(0.3 + b * BEAT, n, d * BEAT));
  // trầm xuống khi Ánh Kim xuất hiện
  tone(7.3, mf(31), 2.1, 'sawtooth', 0.08, { atk: 0.3, lp: 400, rel: 2.1 }); tone(7.3, mf(38), 2.1, 'sawtooth', 0.05, { atk: 0.3, lp: 500, rel: 2.1 });
  // dồn lên tiêu đề
  noise(7.5, T.title - 7.5, 400, 1.2, 0.22, 'bandpass', { fEnd: 7000, atk: 1.6 });
  tone(7.6, 900, T.title - 7.6, 'sawtooth', 0.03, { from: 110, glide: T.title - 7.6, lp: 2500, atk: 1.4 });
  for (let i = 0; i < 16; i++) snare(T.title - BAR / 2 + i * BAR / 32, 0.06 + i * 0.016);
  // --- 2. Tiêu đề ---
  boom(T.title); crash(T.title, 0.35); kick(T.title, 1);
  tone(T.title, 110, 2.5, 'sine', 0.35, { slide: 98 }); tone(T.title, 220, 2, 'sine', 0.14); tone(T.title, 331, 1.5, 'sine', 0.08); // cồng
  noise(T.title + 0.05, 2.4, 900, 0.5, 0.12, 'bandpass', { atk: 0.3, bus: amb }); // khán giả hò reo
  groove(T.title, 2, { stab: true, lead: null, fill: true, padG: 0.04 });
  // --- 3. Pha bóng ---
  crash(T.montage, 0.22);
  groove(T.montage, 6, { lead: 'A' });
  // --- 4. Nhân vật ---
  crash(T.roster, 0.2);
  groove(T.roster, 2, { arp: true, lead: null, busy: true });
  ROSTER.forEach((k, i) => { const t = T.roster + 0.2 + i * BEAT / 2; tone(t, mf(79 + [0, 2, 4, 7, 9][i % 5]), 0.12, 'sine', 0.1, { pan: (i - 4.5) / 6 }); noise(t, 0.08, 3000, 1, 0.05, 'bandpass', { fEnd: 6000 }); });
  // --- 5. Tuyệt chiêu ---
  crash(T.specials, 0.24);
  groove(T.specials, 5, { lead: 'B', busy: true });
  // --- 6. Chế độ ---
  crash(T.modes, 0.2);
  groove(T.modes, 3, { lead: 'A', off: 0 });
  MODES.forEach((m, i) => { const t = T.modes + 0.25 + i * BAR / 2; noise(t, 0.25, 600, 0.8, 0.12, 'bandpass', { fEnd: 4000 }); tone(t + 0.05, mf(86), 0.2, 'triangle', 0.08); });
  // --- 7. Chung kết: nín thở rồi bùng nổ ---
  for (let b = 0; b < 4; b++) { const t = T.final + b * BEAT; tone(t, 55, 0.25, 'sine', 0.8, { from: 90, glide: 0.06 }); tone(t + 0.16, 50, 0.22, 'sine', 0.55, { from: 80, glide: 0.06 }); }
  tone(T.final, mf(31), BAR, 'sawtooth', 0.09, { atk: 0.2, lp: 500, hold: BAR - 0.3, rel: BAR });
  tone(T.final, mf(43), BAR, 'sawtooth', 0.05, { atk: 0.2, lp: 700, hold: BAR - 0.3, rel: BAR, detune: 8 });
  noise(T.final, BAR, 800, 0.5, 0.06, 'bandpass', { atk: 1.2, bus: amb });
  for (let i = 0; i < 8; i++) snare(T.final + BAR / 2 + i * BAR / 16, 0.05 + i * 0.025);
  crash(T.final + BAR, 0.3); kick(T.final + BAR, 1);
  groove(T.final + BAR, 4, { lead: 'B', wave: 'sawtooth', busy: true });
  noise(T.final + BAR, 4 * BAR, 800, 0.5, 0.05, 'bandpass', { atk: 0.5, hold: 4 * BAR - 1, bus: amb });
  // --- 8. Kết ---
  boom(T.end); crash(T.end, 0.32);
  tone(T.end, 110, 3, 'sine', 0.3, { slide: 98 }); tone(T.end, 220, 2.4, 'sine', 0.12);
  ['G', 'C', 'D', 'G'].forEach((c, i) => pad(T.end + i * BAR, CH[c][1].concat(CH[c][1][0] + 12), i === 3 ? BAR + 2 : BAR, 0.03));
  [[0, 43], [1, 36], [2, 38], [3, 43]].forEach(([b, n]) => tone(T.end + b * BAR, mf(n), BAR, 'triangle', 0.12, { atk: 0.05, hold: BAR - 0.3, rel: BAR, lp: 900 }));
  for (let b = 0; b < 3; b++) for (let k = 0; k < 8; k++) { const t = T.end + b * BAR + k * BEAT / 2; if (k % 2 === 1) hat(t, 0.05); if (k === 0 || k === 5) kick(t, 0.55); }
  [[0.5, 79, 1.5], [2, 76, 1], [3, 74, 1], [4, 71, 2], [6, 74, 2], [8, 76, 1.5], [9.5, 74, 0.5], [10, 71, 1], [11, 69, 1], [12, 67, 4]].forEach(([b, n, d]) => bau(T.end + b * BEAT, n, d * BEAT, 0.15));
  // --- hiệu ứng từ trận đấu ---
  const pan = x => (x == null ? 0 : (x - VW / 2) / 800);
  for (const c of cues) {
    const p = pan(c.x);
    switch (c.k) {
      case 'kick': { const k = Math.min(1, (c.power || 600) / 1400); tone(c.t, 60, 0.1, 'sine', 0.5, { from: 160 + k * 60, glide: 0.08, bus: sfx, pan: p }); noise(c.t, 0.05, 2400, 1.2, 0.22 + k * 0.15, 'bandpass', { bus: sfx, pan: p }); break; }
      case 'smash': tone(c.t, 45, 0.18, 'sine', 0.75, { from: 130, glide: 0.1, bus: sfx, pan: p }); noise(c.t, 0.14, 1800, 0.8, 0.5, 'bandpass', { bus: sfx, pan: p }); noise(c.t, 0.3, 5000, 0.5, 0.16, 'highpass', { bus: sfx, pan: p }); noise(c.t + 0.04, 1.2, 900, 0.5, 0.12, 'bandpass', { atk: 0.12, bus: amb }); break;
      case 'header': tone(c.t, 120, 0.08, 'triangle', 0.35, { from: 230, glide: 0.06, bus: sfx, pan: p }); noise(c.t, 0.04, 1200, 1, 0.18, 'bandpass', { bus: sfx, pan: p }); break;
      case 'net': noise(c.t, 0.2, 600, 3, 0.22, 'bandpass', { bus: sfx, pan: p }); tone(c.t, 90, 0.12, 'sine', 0.2, { bus: sfx }); break;
      case 'whistle': tone(c.t, 2100, 0.3, 'sine', 0.1, { bus: sfx }); tone(c.t, 2160, 0.3, 'sine', 0.06, { bus: sfx }); break;
      case 'stun': tone(c.t, 440, 0.25, 'square', 0.05, { from: 880, glide: 0.25, bus: sfx }); break;
      case 'special':
        noise(c.t, 0.8, 300, 0.7, 0.4, 'bandpass', { fEnd: 5000, bus: sfx, pan: p }); tone(c.t, 900, 0.6, 'sawtooth', 0.1, { from: 160, glide: 0.5, lp: 3000, bus: sfx });
        tone(c.t, 36, 0.8, 'sine', 0.8, { from: 110, glide: 0.4, bus: sfx }); noise(c.t + 0.1, 1.8, 900, 0.5, 0.16, 'bandpass', { atk: 0.2, bus: amb }); break;
      case 'slow': // nhạc chìm xuống khi quay chậm
        musLP.frequency.setTargetAtTime(700, c.t, 0.05); musLP.frequency.setTargetAtTime(18000, c.t + c.d * 0.9, 0.15);
        tone(c.t, 60, c.d, 'sine', 0.25, { from: 120, glide: c.d, bus: sfx, atk: 0.05 }); break;
      case 'point': noise(c.t, c.big ? 2.2 : 1.4, 850, 0.5, c.big ? 0.2 : 0.12, 'bandpass', { atk: 0.15, bus: amb }); noise(c.t, 0.1, 300, 1, 0.2, 'lowpass', { bus: sfx, pan: p }); break;
      case 'win':
        crash(c.t, 0.3); boom(c.t);
        [67, 71, 74, 79, 74, 79, 83].forEach((n, i) => tone(c.t + 0.1 + i * 0.11, mf(n), 0.3, 'triangle', 0.16, { bus: sfx }));
        noise(c.t, 3.5, 900, 0.45, 0.26, 'bandpass', { atk: 0.2, hold: 1.5, bus: amb }); break;
    }
  }
  return ac.startRendering();
}

// ---------- xem trước ----------
let audioBuf = null, playCtx = null, playing = false;
async function ensureAudio(status) { if (!audioBuf) { status('Đang tổng hợp âm thanh...'); audioBuf = await renderAudio(); } return audioBuf; }
async function play(status) {
  const buf = await ensureAudio(status);
  if (playCtx) playCtx.close();
  playCtx = new AudioContext(); const src = playCtx.createBufferSource(); src.buffer = buf; src.connect(playCtx.destination);
  const t0 = playCtx.currentTime + 0.1; src.start(t0); playing = true; reset(); status('Đang phát');
  const loop = () => {
    if (!playing) return;
    const i = Math.floor((playCtx.currentTime - t0) * FPS);
    if (i >= NF) { playing = false; status('Hết'); return; }
    if (i >= 0) runTo(i, true);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

// ---------- xuất MP4 ----------
async function exportMP4(status, opts) {
  opts = opts || {};
  playing = false;
  const buf = await ensureAudio(status);
  // âm thanh -> AAC
  const aChunks = []; let asc = null;
  const ae = new AudioEncoder({ output: (ch, meta) => { const d = new Uint8Array(ch.byteLength); ch.copyTo(d); aChunks.push({ data: d, ts: ch.timestamp }); if (meta && meta.decoderConfig && meta.decoderConfig.description) asc = new Uint8Array(meta.decoderConfig.description); }, error: e => console.error(e) });
  ae.configure({ codec: 'mp4a.40.2', sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 });
  const L = buf.getChannelData(0), R = buf.getChannelData(1), N = 4800;
  for (let i = 0; i < L.length; i += N) {
    const n = Math.min(N, L.length - i), d = new Float32Array(n * 2); d.set(L.subarray(i, i + n), 0); d.set(R.subarray(i, i + n), n);
    const ad = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(i / 48 * 1000), data: d });
    ae.encode(ad); ad.close();
  }
  await ae.flush(); ae.close();
  if (!asc) asc = new Uint8Array([0x11, 0x90]);
  // hình -> H.264
  const vChunks = []; let avcC = null;
  const ve = new VideoEncoder({ output: (ch, meta) => { const d = new Uint8Array(ch.byteLength); ch.copyTo(d); vChunks.push({ data: d, ts: ch.timestamp, key: ch.type === 'key' }); if (meta && meta.decoderConfig && meta.decoderConfig.description) avcC = new Uint8Array(meta.decoderConfig.description); }, error: e => console.error(e) });
  ve.configure({ codec: opts.codec || 'avc1.640028', width: VW, height: VH, bitrate: opts.bitrate || 8e6, framerate: FPS, avc: { format: 'avc' }, latencyMode: 'quality' });
  reset();
  const t0 = performance.now();
  for (let i = 0; i < NF; i++) {
    runTo(i, true);
    const vf = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
    ve.encode(vf, { keyFrame: i % 60 === 0 }); vf.close();
    if (i % 30 === 0) { status(`Đang kết xuất ${Math.round(i / NF * 100)}%`); await new Promise(r => setTimeout(r, 0)); }
    while (ve.encodeQueueSize > 6) await new Promise(r => setTimeout(r, 1));
  }
  await ve.flush(); ve.close();
  const mono = vChunks.every((c, i) => i === 0 || c.ts > vChunks[i - 1].ts);
  const vt = 90000, fd = vt / FPS;
  const v = { width: VW, height: VH, timescale: vt, avcC, samples: vChunks.map((c, i) => ({ data: c.data, dur: fd, key: c.key, cto: mono ? 0 : Math.max(0, Math.round(c.ts / 1e6 * vt) - i * fd) })) };
  const a = { sampleRate: 48000, channels: 2, asc, bitrate: 192000, timescale: 48000, samples: aChunks.map(c => ({ data: c.data, dur: 1024 })) };
  const blob = MP4.mux(v, a);
  const info = { frames: vChunks.length, keys: vChunks.filter(c => c.key).length, mono, aac: aChunks.length, bytes: blob.size, ms: Math.round(performance.now() - t0) };
  status(`Xong: ${(blob.size / 1048576).toFixed(1)} MB`);
  return { blob, info };
}

// ---------- giao diện ----------
const st = document.getElementById('status'), setSt = m => (st.textContent = m);
document.getElementById('play').onclick = () => play(setSt);
document.getElementById('exp').onclick = async () => {
  const { blob } = await exportMP4(setSt);
  const a = document.getElementById('dl'); a.href = URL.createObjectURL(blob); a.download = 'cau-pho-trailer.mp4'; a.hidden = false;
};
async function fontsReady() { await Promise.all(["800 40px 'Baloo 2'", "700 20px 'Be Vietnam Pro'", "600 20px 'Be Vietnam Pro'"].map(f => document.fonts.load(f, 'CẦU PHỐ ạ'))); }
fontsReady().then(() => { runTo(Math.round((T.title + 1.5) * FPS), true); setSt('Sẵn sàng'); });
window.TR = { exportMP4, renderAudio, runTo, reset, T, NF, FPS, CLIPS, SCENES, get cues() { return CUES; }, frame: i => { runTo(i, true); } };
})();
