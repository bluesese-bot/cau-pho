/* CẦU PHỐ — vòng lặp, giao diện, cốt truyện, chơi mạng. */
(function () {
'use strict';
const { C, CHARS, SPECIAL_COL } = SIM;
const { VW, VH, GY } = ART;
const $ = id => document.getElementById(id);
const cv = $('cv'), g = cv.getContext('2d'), stage = $('stage');
const ROSTER = ['minh', 'lan', 'tung', 'hung', 'hai', 'quynh', 'vy', 'khai', 'duc', 'bay'];
const ARENAS = ['ngo', 'cho', 'ho', 'svd'];
const DIFF_NAMES = ['Dễ', 'Thường', 'Khó', 'Huyền thoại'];
const FOE_NAMES = { 1: 'HÀNG ĐỒNG', 2: 'CHỢ HOA', 3: 'HỔ LONG BIÊN', 4: 'ÔNG BẢY', 5: 'RỒNG TÂY HỒ', 6: 'ÁNH KIM' };
const TOUCH_DEV = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
let touchMode = TOUCH_DEV && !!(window.matchMedia && matchMedia('(pointer:coarse)').matches);

// ================= KHUNG HÌNH =================
let scale = 1, offX = 0, offY = 0, dpr = 1;
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = innerWidth, h = innerHeight;
  cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  cv.style.width = w + 'px'; cv.style.height = h + 'px';
  scale = Math.min(w / VW, h / VH); offX = (w - VW * scale) / 2; offY = (h - VH * scale) / 2;
  stage.style.transform = `translate(${offX}px,${offY}px) scale(${scale})`;
}
addEventListener('resize', resize); resize();

// ================= LƯU TRỮ =================
const SAVE_KEY = 'caupho_v1';
function defSave() { return { v: 1, done: 0, stars: {}, set: { sfx: 0.8, music: 0.45, hint: 1, shake: 1, sdiff: 0 }, name: '', server: '', wins: 0, played: 0, quick: null }; }
function loadSave() {
  try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.v === 1) { const d = defSave(); return Object.assign(d, s, { set: Object.assign(d.set, s.set || {}) }); } } catch (e) { /* bỏ qua */ }
  return defSave();
}
let save = loadSave();
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* chế độ riêng tư */ } }
function unlocked() {
  const u = new Set(['minh', 'lan', 'tung']);
  for (let i = 1; i <= save.done; i++) (STORY.UNLOCK[i] || []).forEach(c => u.add(c));
  return u;
}

// ================= ĐIỀU KHIỂN =================
const keys = {}, touchK = { l: 0, r: 0, j: 0, k: 0, s: 0, d: 0 };
const BLOCK = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Slash', 'Period'];
addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') { if (e.code === 'Enter') e.target.dispatchEvent(new Event('enter')); return; }
  keys[e.code] = true;
  if (touchMode) { touchMode = false; $('touch').hidden = true; }
  if (BLOCK.includes(e.code) && (state === 'match' || state === 'dialog' || state === 'pause')) e.preventDefault();
  if (!e.repeat) onKey(e.code);
});
addEventListener('keyup', e => { keys[e.code] = false; });
// phím bấm-nhả quá nhanh (giữa hai nhịp mô phỏng) vẫn được tính một nhịp
const tapped = new Map();
addEventListener('keydown', e => { if (!e.repeat) tapped.set(e.code, performance.now()); }, true);
addEventListener('blur', () => { for (const k in keys) keys[k] = false; for (const k in touchK) touchK[k] = 0; if (M && !M.online && state === 'match') openPause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && M && !M.online && state === 'match') openPause(); });
const any = (...c) => (c.some(k => keys[k] || performance.now() - (tapped.get(k) || -1e9) < 60) ? 1 : 0);
function pad(i) {
  const gps = navigator.getGamepads ? navigator.getGamepads() : [];
  const gp = gps && gps[i]; if (!gp) return null;
  const b = n => (gp.buttons[n] && gp.buttons[n].pressed ? 1 : 0), ax = gp.axes[0] || 0;
  return { l: ax < -0.4 || b(14) ? 1 : 0, r: ax > 0.4 || b(15) ? 1 : 0, j: b(0) || b(12) ? 1 : 0, k: b(2) || b(1) ? 1 : 0, s: b(3) || b(5) || b(7) ? 1 : 0, d: b(4) || b(6) ? 1 : 0, start: b(9) };
}
function readInput(who, solo) {
  let i;
  if (who === 'p1') {
    i = { l: any('KeyA'), r: any('KeyD'), j: any('KeyW'), k: any('KeyF', 'Space', 'KeyJ'), s: any('KeyG', 'KeyK'), d: any('ShiftLeft', 'KeyL', 'KeyS') };
    if (solo) { i.l |= any('ArrowLeft'); i.r |= any('ArrowRight'); i.j |= any('ArrowUp'); i.k |= any('KeyX', 'Period', 'Numpad1'); i.s |= any('KeyC', 'Slash', 'Numpad2'); i.d |= any('ShiftRight', 'KeyZ', 'Numpad3'); }
    for (const k in touchK) i[k] |= touchK[k];
    const p = pad(0); if (p) for (const k in i) i[k] |= p[k];
  } else {
    i = { l: any('ArrowLeft'), r: any('ArrowRight'), j: any('ArrowUp'), k: any('Period', 'Numpad1', 'NumpadEnter'), s: any('Slash', 'Numpad2'), d: any('ShiftRight', 'Comma', 'Numpad3') };
    const p = pad(1); if (p) for (const k in i) i[k] |= p[k];
  }
  return i;
}
// nút cảm ứng
document.querySelectorAll('#touch .tb').forEach(el => {
  const k = el.dataset.k;
  const on = e => { e.preventDefault(); AUD.init(); if (k === 'pause') { togglePause(); return; } touchK[k] = 1; el.classList.add('on'); };
  const off = e => { e.preventDefault(); if (k !== 'pause') touchK[k] = 0; el.classList.remove('on'); };
  el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off);
});

// ================= ĐIỀU HƯỚNG MÀN HÌNH =================
const SCREENS = ['menu', 'chapters', 'quick', 'online', 'room', 'dialog', 'pick', 'pause', 'result', 'help', 'settings'];
let state = 'menu', helpFrom = 'menu';
function show(id) {
  for (const s of SCREENS) $(s).hidden = s !== id;
  if (id === 'chapters') buildChapters();
  if (id === 'quick') buildQuick();
  if (id === 'settings') buildSettings();
  if (id === 'online') buildOnline();
  const first = $(id) && $(id).querySelector('.btn:not([disabled]):not(.back)');
  if (first && !touchMode) setTimeout(() => first.focus({ preventScroll: true }), 30);
}
function goMenu() {
  if (net.ws && state !== 'room') { /* giữ kết nối */ }
  M = null; state = 'menu'; show('menu'); $('touch').hidden = true; startDemo(); AUD.music('menu'); AUD.crowdIdle(false);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-go]'); if (!b) return;
  AUD.init(); AUD.S.click();
  const to = b.dataset.go;
  if (to === 'help') { helpFrom = b.dataset.from || (state === 'menu' ? 'menu' : state); show('help'); return; }
  if (to === 'menu') { goMenu(); return; }
  show(to);
});
document.addEventListener('pointerdown', e => { AUD.init(); if (e.pointerType === 'touch' && !touchMode) { touchMode = true; if (state === 'match' && M && !M.cfg.two) $('touch').hidden = false; } });
document.addEventListener('mouseover', e => { if (e.target.closest && e.target.closest('.btn,.chip,.cc,.chc')) AUD.S.hover(); });
$('helpBack').onclick = () => { AUD.S.click(); if (helpFrom === 'pause') show('pause'); else show('menu'); };
function toast(msg, t) { const el = $('toast'); el.textContent = msg; el.style.opacity = 1; clearTimeout(toast.h); toast.h = setTimeout(() => (el.style.opacity = 0), t || 2200); }

function onKey(code) {
  AUD.init();
  if (state === 'dialog' && (code === 'Space' || code === 'Enter' || code === 'KeyJ' || code === 'KeyF')) { dlgAdvance(); return; }
  if ((code === 'Escape' || code === 'KeyP') && (state === 'match' || state === 'pause')) { togglePause(); return; }
  if (code === 'Escape') {
    if (!$('help').hidden) { $('helpBack').click(); return; }
    for (const s of ['chapters', 'quick', 'online', 'settings']) if (!$(s).hidden) { goMenu(); return; }
  }
}

// ================= CHÂN DUNG NHỎ =================
function portraitCanvas(key, size, mood) {
  const c = document.createElement('canvas'); c.width = size * 2; c.height = size * 2;
  const x = c.getContext('2d'); x.scale(2, 2);
  ART.drawPortrait(x, key, size / 2, size * 0.62, size / 110, mood || 'idle');
  return c;
}
function charCard(key, on, locked, onClick, tag) {
  const b = document.createElement('button'); b.className = 'cc' + (on ? ' on' : '') + (locked ? ' lock' : '');
  b.appendChild(portraitCanvas(key, 80)); const s = document.createElement('span'); s.textContent = CHARS[key].name; b.appendChild(s);
  if (tag) { const t = document.createElement('div'); t.className = 'tag'; t.textContent = tag; b.appendChild(t); }
  b.title = locked ? 'Mở khoá qua Cốt truyện' : CHARS[key].title;
  b.onclick = () => { if (locked) { toast('Mở khoá nhân vật này trong chế độ Cốt truyện'); return; } AUD.S.click(); onClick(); };
  return b;
}
function chips(el, list, cur, onPick, dis) {
  el.innerHTML = '';
  list.forEach(([v, label]) => {
    const b = document.createElement('button'); b.className = 'chip' + (v === cur ? ' on' : ''); b.textContent = label;
    if (dis && dis(v)) b.disabled = true;
    b.onclick = () => { AUD.S.click(); onPick(v); };
    el.appendChild(b);
  });
}

// ================= ĐẤU NHANH =================
let Q = Object.assign({ mode: '1v1', p2: 'off', me: 'minh', mate: 'lan', foe: 'tung', foe2: 'random', diff: 1, arena: 'ngo', target: 11 }, save.quick || {});
let qSlot = 'me';
const SLOT_LABEL = { me: 'Bạn', mate: 'Đồng đội', foe: 'Đối thủ', foe2: 'Đối thủ 2' };
function qSlots() { return Q.mode === '2v2' ? ['me', 'mate', 'foe', 'foe2'] : ['me', 'foe']; }
function slotHuman(k) { return k === 'me' || (k === 'mate' && Q.p2 === 'mate') || (k === 'foe' && Q.p2 === 'foe'); }
function buildQuick() {
  const U = unlocked();
  if (!U.has(Q.me)) Q.me = 'minh';
  if (Q.p2 === 'mate' && Q.mode === '1v1') Q.p2 = 'off';
  for (const k of ['mate', 'foe']) if (slotHuman(k) && (Q[k] === 'random' || !U.has(Q[k]))) Q[k] = k === 'mate' ? 'lan' : 'tung';
  if (!qSlots().includes(qSlot)) qSlot = 'me';
  chips($('qMode'), [['1v1', 'Đơn 1 đấu 1'], ['2v2', 'Đôi 2 đấu 2']], Q.mode, v => { Q.mode = v; buildQuick(); });
  chips($('qP2'), [['off', 'Không'], ['foe', 'Đối thủ'], ['mate', 'Đồng đội']], Q.p2, v => { Q.p2 = v; if (v === 'mate') Q.mode = '2v2'; buildQuick(); });
  chips($('qDiff'), DIFF_NAMES.map((n, i) => [i, n]), Q.diff, v => { Q.diff = v; buildQuick(); });
  chips($('qArena'), ARENAS.map(a => [a, ART.ARENA_NAMES[a]]), Q.arena, v => { Q.arena = v; buildQuick(); });
  chips($('qTarget'), [[7, '7'], [11, '11'], [15, '15'], [21, '21']], Q.target, v => { Q.target = v; buildQuick(); });
  $('qHint').textContent = Q.p2 === 'off' ? 'Một người: A D / ← → chạy, W / ↑ nhảy, J / Space đá, K tuyệt chiêu.' : 'Hai người một bàn phím: P1 dùng A D W, F đá, G tuyệt chiêu. P2 dùng ← → ↑, phím . đá, phím / tuyệt chiêu. Hoặc cắm hai tay cầm.';
  // ô chọn vị trí
  const st = $('qSlots'); st.innerHTML = '';
  qSlots().forEach(k => {
    const b = document.createElement('button'); b.className = 'stab' + (qSlot === k ? ' on' : '') + (k.startsWith('foe') ? ' foe' : '');
    const v = Q[k];
    if (v === 'random') { const d = document.createElement('div'); d.style.cssText = 'width:40px;height:40px;border-radius:10px;background:rgba(0,0,0,.25);display:flex;align-items:center;justify-content:center;font-size:24px'; d.textContent = '?'; b.appendChild(d); }
    else b.appendChild(portraitCanvas(v, 40));
    const who = slotHuman(k) ? (k === 'me' ? (Q.p2 === 'off' ? 'Bạn' : 'Người chơi 1') : 'Người chơi 2') : (k.startsWith('foe') ? 'Máy · ' + SLOT_LABEL[k] : 'Máy · đồng đội');
    b.insertAdjacentHTML('beforeend', '<div>' + (v === 'random' ? 'Ngẫu nhiên' : CHARS[v].name) + '<small>' + who + '</small></div>');
    b.onclick = () => { AUD.S.click(); qSlot = k; buildQuick(); };
    st.appendChild(b);
  });
  // lưới nhân vật
  const grid = $('qGrid'); grid.innerHTML = '';
  const lockAll = slotHuman(qSlot);
  if (!lockAll) { const b = document.createElement('button'); b.className = 'cc' + (Q[qSlot] === 'random' ? ' on' : ''); b.innerHTML = '<div style="font-size:44px;margin-top:14px">?</div><span>Ngẫu nhiên</span>'; b.onclick = () => { AUD.S.click(); Q[qSlot] = 'random'; buildQuick(); }; grid.appendChild(b); }
  ROSTER.forEach(k => grid.appendChild(charCard(k, Q[qSlot] === k, lockAll && !U.has(k), () => {
    Q[qSlot] = k; qFocus = k;
    const order = qSlots(), i = order.indexOf(qSlot); if (i < order.length - 1) qSlot = order[i + 1];
    buildQuick();
  })));
  showInfo(qFocus);
}
let qFocus = 'minh';
function showInfo(k) {
  const ch = CHARS[k]; if (!ch) return;
  $('qInfoName').textContent = ch.name; $('qInfoTitle').textContent = ch.title + ' · ' + ch.spName;
  const st = [['Tốc độ', ch.spd], ['Bật nhảy', ch.jump], ['Sức mạnh', ch.pow], ['Khéo léo', ch.ctrl]];
  $('qInfo').innerHTML = st.map(([n, v]) => `<span>${n}</span><div class="bar"><i style="width:${Math.round(((v - 0.8) / 0.5) * 100)}%"></i></div>`).join('');
}
function pickRandom(exclude) { const pool = ROSTER.filter(k => !exclude.includes(k)); return pool[Math.floor(Math.random() * pool.length)]; }
$('qGo').onclick = () => {
  AUD.S.click();
  save.quick = Q; persist();
  const used = [Q.me];
  const mate = Q.mode === '2v2' ? (Q.mate === 'random' ? pickRandom(used) : Q.mate) : null; if (mate) used.push(mate);
  const foe = Q.foe === 'random' ? pickRandom(used) : Q.foe; used.push(foe);
  const foe2 = Q.mode === '2v2' ? (Q.foe2 === 'random' ? pickRandom(used) : Q.foe2) : null;
  const players = [{ char: Q.me, team: 0, ctrl: 'p1' }];
  if (mate) players.push({ char: mate, team: 0, ctrl: Q.p2 === 'mate' ? 'p2' : null, ai: Q.p2 !== 'mate', diff: Math.max(Q.diff, 1) });
  players.push({ char: foe, team: 1, ctrl: Q.p2 === 'foe' ? 'p2' : null, ai: Q.p2 !== 'foe', diff: Q.diff });
  if (foe2) players.push({ char: foe2, team: 1, ai: true, diff: Q.diff });
  const names = [players.filter(p => p.team === 0).map(p => CHARS[p.char].name).join(' & '), players.filter(p => p.team === 1).map(p => CHARS[p.char].name).join(' & ')];
  startMatch({ kind: 'quick', players, arena: Q.arena, target: Q.target, names, wind: Q.arena === 'ho' ? (Math.random() < 0.5 ? -50 : 50) : 0, two: Q.p2 !== 'off' });
};

// ================= CỐT TRUYỆN =================
function buildChapters() {
  const grid = $('chgrid'); grid.innerHTML = '';
  const tot = Object.values(save.stars).reduce((a, b) => a + b, 0);
  $('chprog').textContent = `Đã qua ${save.done}/6 chương · ${tot}/18 ngôi sao`;
  STORY.CHAPTERS.forEach(ch => {
    const open = ch.id <= save.done + 1, st = save.stars[ch.id] || 0;
    const b = document.createElement('button'); b.className = 'chc'; b.disabled = !open;
    b.innerHTML = `<b>CHƯƠNG ${ch.id} · ${ch.place.toUpperCase()}</b><h3>${ch.title}</h3><p>${open ? ch.blurb : 'Hoàn thành chương trước để mở.'}</p><div class="st">${'★'.repeat(st)}<span style="opacity:.25">${'★'.repeat(3 - st)}</span></div>`;
    b.onclick = () => { AUD.S.click(); playChapter(ch.id); };
    grid.appendChild(b);
  });
}
let SC = null; // phiên cốt truyện hiện tại
function playChapter(id) {
  const ch = STORY.CHAPTERS.find(c => c.id === id);
  SC = { ch, mate: ch.match.me[1] };
  AUD.music(id === 6 ? 'final' : 'story');
  chapterCard(ch, () => runDialog(ch.intro, ch.arena, () => {
    if (ch.match.pickMate) pickMate(ch.match.pickMate, m => { SC.mate = m; storyMatch(); });
    else storyMatch();
  }));
}
function chapterCard(ch, done) {
  const el = $('card'); el.hidden = false; el.className = 'cardin';
  el.innerHTML = `<b>CHƯƠNG ${ch.id}</b><h2>${ch.title}</h2><p>${ch.place}</p>`;
  state = 'card'; for (const s of SCREENS) $(s).hidden = true;
  DLG = { arena: ch.arena, cast: castOf(ch.intro), speaker: null, t: 0, allies: alliesFor(ch) };
  AUD.S.gong();
  setTimeout(() => { el.hidden = true; done(); }, 2300);
}
function castOf(lines) { const c = []; lines.forEach(([w]) => { if (w && !c.includes(w)) c.push(w); }); return c; }
function pickMate(opts, cb) {
  show('pick'); state = 'pick';
  const row = $('pickRow'); row.innerHTML = '';
  opts.forEach(k => row.appendChild(charCard(k, false, false, () => cb(k))));
}
function storyMatch() {
  const ch = SC.ch, m = ch.match, d = Math.max(0, Math.min(3, m.diff + save.set.sdiff));
  const players = [{ char: m.me[0], team: 0, ctrl: 'p1' }];
  if (m.mode === '2v2') players.push({ char: SC.mate, team: 0, ai: true, diff: Math.max(1, Math.min(3, m.diff + 1)) });
  m.foe.forEach(f => players.push({ char: f, team: 1, ai: true, diff: d }));
  startMatch({ kind: 'story', chapter: ch.id, players, arena: ch.arena, target: m.target, wind: m.wind || 0, names: ['NGÕ GẠCH', FOE_NAMES[ch.id]] });
}

// ---- hộp thoại ----
let DLG = null;
function alliesFor(ch) {
  if (!ch) return null;
  const a = ['minh', 'bay']; if (ch.id >= 2) a.push('tung'); if (ch.id >= 3) a.push('lan');
  return a.filter(k => !ch.match.foe.includes(k));
}
function runDialog(lines, arena, done) {
  state = 'dialog'; show('dialog');
  DLG = { lines, i: -1, arena, cast: castOf(lines), done, allies: alliesFor(SC && SC.ch), shown: 0, full: '', t: 0, speaker: null, mood: 'idle' };
  dlgAdvance();
}
function dlgAdvance() {
  if (!DLG || state !== 'dialog') return;
  if (DLG.i >= 0 && DLG.shown < DLG.full.length) { DLG.shown = DLG.full.length; return; }
  DLG.i++;
  if (DLG.i >= DLG.lines.length) { const d = DLG.done; $('dialog').hidden = true; d && d(); return; }
  const [who, mood, text] = DLG.lines[DLG.i];
  DLG.speaker = who; DLG.mood = mood || 'idle'; DLG.full = text; DLG.shown = 0;
  const box = $('dBox'); box.classList.toggle('narr', !who);
  $('dName').innerHTML = who ? `${CHARS[who].name}<small>${CHARS[who].title}</small>` : '';
  if (who) { const pc = $('dPort').getContext('2d'); pc.setTransform(1, 0, 0, 1, 0, 0); pc.clearRect(0, 0, 300, 300); ART.drawPortrait(pc, who, 150, 190, 2.6, DLG.mood); }
  $('dText').textContent = '';
}
$('dBox').onclick = () => { AUD.init(); dlgAdvance(); };
$('dSkip').onclick = e => { e.stopPropagation(); if (!DLG) return; AUD.S.click(); DLG.i = DLG.lines.length - 1; DLG.full = ''; DLG.shown = 0; dlgAdvance(); };
function updateDialog(dt) {
  if (!DLG) return;
  DLG.t += dt;
  if (state === 'dialog' && DLG.shown < DLG.full.length) {
    const before = Math.floor(DLG.shown); DLG.shown = Math.min(DLG.full.length, DLG.shown + dt * 55);
    if (Math.floor(DLG.shown) !== before && Math.floor(DLG.shown) % 3 === 0) AUD.S.text();
    $('dText').textContent = DLG.full.slice(0, Math.floor(DLG.shown));
  }
}
function drawDialogScene(t) {
  const A = ART.arena(DLG.arena);
  ART.drawArena(g, A, t, 0.05); ART.drawCourt(g, A); ART.drawNet(g, t, 0);
  const ours = DLG.allies || ['minh', 'lan', 'tung', 'bay'];
  const L = DLG.cast.filter(c => ours.includes(c)), R = DLG.cast.filter(c => !ours.includes(c));
  g.fillStyle = 'rgba(18,12,22,0.35)'; g.fillRect(0, 0, VW, VH);
  const grd = g.createLinearGradient(0, 380, 0, VH); grd.addColorStop(0, 'rgba(18,12,22,0)'); grd.addColorStop(1, 'rgba(18,12,22,0.75)'); g.fillStyle = grd; g.fillRect(0, 380, VW, VH - 380);
  const place = (list, side) => list.forEach((k, i) => {
    const X = side < 0 ? 370 - i * 135 : 910 + i * 135;
    const speak = DLG.speaker === k, sc = speak ? 1.95 : 1.7;
    const fake = { i: ROSTER.indexOf(k), x: 0, y: speak ? Math.abs(Math.sin(t * 5)) * 4 : 0, vx: 0, face: side < 0 ? 1 : -1, ground: true, kickT: 0, run: 0, meter: 0, stun: 0, celebrate: speak && DLG.mood === 'happy' ? 1 : 0, sad: speak && DLG.mood === 'sad' ? 1 : 0, headT: 0 };
    g.save(); g.translate(X, 500); g.scale(sc, sc); g.translate(0, -GY);
    if (speak) { g.globalAlpha = 0.5; g.drawImage(ART.glowSprite('rgba(255,220,140,0.9)'), -90, GY - 200, 180, 220); }
    g.globalAlpha = speak || !DLG.speaker ? 1 : 0.55;
    ART.drawPlayer(g, fake, CHARS[k], t, null, { noMeter: true, mood: speak ? DLG.mood : 'idle' });
    g.restore(); g.globalAlpha = 1;
  });
  place(L, -1); place(R, 1);
}

// ================= TRẬN ĐẤU =================
let M = null;
function teamColor(s, t) { const p = s.players.find(q => q.team === t); return p ? CHARS[p.char].shirt : '#fff'; }
function startMatch(cfg) {
  const s = SIM.createMatch({ players: cfg.players.map(p => ({ char: p.char, team: p.team, ai: !!p.ai, diff: p.diff, name: p.name })), target: cfg.target, wind: cfg.wind, firstServe: cfg.firstServe || 0 });
  M = { cfg, s, A: ART.arena(cfg.arena), online: cfg.kind === 'online', demo: cfg.kind === 'demo', acc: 0, ps: [], trail: [], shake: 0, flash: 0, flashCol: '#fff', hitstop: 0, slow: 0, banner: null, netShake: 0, excite: 0, t: 0, myTeam: cfg.myTeam || 0, snaps: [], pend: [], rt: null, overT: 0, resultShown: false, ghost: [] };
  M.ctrl = {}; cfg.players.forEach((p, i) => { if (p.ctrl) M.ctrl[i] = p.ctrl; });
  if (M.online) M.ctrl = { [cfg.you]: 'p1' };
  if (M.demo) return;
  state = 'match'; for (const sId of SCREENS) $(sId).hidden = true;
  $('touch').hidden = !touchMode || cfg.two;
  AUD.music(cfg.chapter === 6 ? 'final' : 'match'); AUD.crowdIdle(true);
  save.played++; persist();
}
function startDemo() {
  const pool = ['minh', 'lan', 'tung', 'hung', 'quynh', 'khai', 'vy', 'duc'];
  const a = pool.splice(Math.floor(Math.random() * pool.length), 1)[0], b = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
  const c = pool.splice(Math.floor(Math.random() * pool.length), 1)[0], d = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
  const two = Math.random() < 0.5;
  const players = two ? [{ char: a, team: 0, ai: true, diff: 2 }, { char: c, team: 0, ai: true, diff: 2 }, { char: b, team: 1, ai: true, diff: 2 }, { char: d, team: 1, ai: true, diff: 2 }] : [{ char: a, team: 0, ai: true, diff: 2 }, { char: b, team: 1, ai: true, diff: 2 }];
  startMatch({ kind: 'demo', players, arena: ARENAS[Math.floor(Math.random() * 4)], target: 7, names: ['', ''] });
}
function gatherInputs() {
  const out = [];
  const solo = !M.cfg.two;
  for (const i in M.ctrl) out[i] = readInput(M.ctrl[i], solo);
  return out;
}
function updateMatch(dt) {
  M.t += dt;
  if (M.shake > 0) M.shake = Math.max(0, M.shake - dt * 30);
  if (M.flash > 0) M.flash = Math.max(0, M.flash - dt * 2.5);
  if (M.netShake > 0) M.netShake = Math.max(0, M.netShake - dt * 3);
  M.excite = Math.max(0, M.excite - dt * 0.4);
  if (M.banner) { M.banner.t -= dt; if (M.banner.t <= 0) M.banner = null; }
  ART.updateParticles(M.ps, dt);
  if (M.online) { updateOnline(dt); return; }
  if (state === 'pause') return;
  if (M.hitstop > 0) { M.hitstop -= dt; return; }
  let ts = 1; if (M.slow > 0) { M.slow -= dt; ts = 0.35; }
  M.acc += dt * ts;
  let n = 0;
  while (M.acc >= C.DT && n < 5) {
    M.prevPos = { b: [M.s.ball.x, M.s.ball.y], p: M.s.players.map(p => [p.x, p.y]) };
    SIM.step(M.s, M.demo ? [] : gatherInputs(), C.DT); tapped.clear();
    handleEvents(M.s.events); M.s.events.length = 0;
    M.acc -= C.DT; n++;
  }
  if (n >= 5) M.acc = 0;
  if (M.s.phase === 'over') {
    M.overT += dt;
    if (M.demo && M.overT > 3) startDemo();
    else if (!M.demo && M.overT > 2.6 && !M.resultShown) showResult();
  }
}
const SAY = {
  smash: ['ĐẬP!', 'SẤM SÉT!', 'CẮM XUỐNG!', 'NẢY LỬA!'],
  rally: ['Pha cầu đẹp quá!', 'Không ai chịu nhường!', 'Khán giả đứng cả dậy!'],
  set: ['Tâng chuẩn!', 'Đẹp!'],
};
const pick = a => a[Math.floor(Math.random() * a.length)];
function sx(x) { return x; } function sy(y) { return GY - y; }
function floatText(x, y, txt, col, size) { ART.particle(M.ps, { type: 'text', x, y, vx: 0, vy: -50, life: 1.1, max: 1.1, col, s: size || 30, txt }); }
function handleEvents(evs) {
  const s = M.s, b = s.ball, mine = t => t === M.myTeam;
  const quiet = M.demo;
  for (const e of evs) {
    const p = e.p != null ? s.players[e.p] : null;
    switch (e.k) {
      case 'kick': {
        if (!quiet) e.type === 'smash' ? AUD.S.smash() : AUD.S.kick(e.power);
        ART.burst(M.ps, b.x, sy(b.y), '#fff', e.type === 'smash' ? 14 : 6, e.type === 'smash' ? 340 : 160, 3);
        if (e.type === 'smash') { M.shake = save.set.shake && !quiet ? 9 : 0; M.hitstop = quiet ? 0 : 0.06; M.excite = Math.min(1, M.excite + 0.5); floatText(b.x, sy(b.y) - 30, pick(SAY.smash), '#ffd34d', 34); if (!quiet) AUD.cheer(0.6); ART.particle(M.ps, { type: 'ring', x: b.x, y: sy(b.y), vx: 0, vy: 0, life: 0.35, max: 0.35, col: '#fff', s: 40 }); }
        break;
      }
      case 'header': if (!quiet) AUD.S.header(); ART.burst(M.ps, b.x, sy(b.y), '#fff', 5, 120, 2.5); break;
      case 'swing': if (!quiet) AUD.S.swing(); break;
      case 'jump': if (!quiet) AUD.S.jump(); break;
      case 'dash': if (!quiet) AUD.S.dash(); if (p) { ART.burst(M.ps, p.x - e.dir * 20, GY - 6, 'rgba(230,210,180,0.75)', 7, 110, 3.5, -30); ART.particle(M.ps, { type: 'ring', x: p.x, y: GY - 60, vx: 0, vy: 0, life: 0.22, max: 0.22, col: 'rgba(255,255,255,0.6)', s: 26 }); } break;
      case 'land': if (!quiet) AUD.S.land(); if (p) ART.burst(M.ps, p.x, GY, 'rgba(230,210,180,0.7)', 4, 60, 3, -40); break;
      case 'net': if (!quiet) AUD.S.net(); M.netShake = 1; break;
      case 'whistle': if (!quiet) AUD.S.whistle(); break;
      case 'serve': if (!quiet) AUD.S.kick(500); break;
      case 'shank': if (p) floatText(p.x, sy(p.y + 150), 'Đá hỏng!', '#ff9a8a', 24); break;
      case 'stun': if (!quiet) AUD.S.stun(); if (p) ART.burst(M.ps, p.x, sy(p.y + 100), '#ffe66b', 10, 180, 3); break;
      case 'special': {
        const ch = CHARS[p.char], col = SPECIAL_COL[e.sp] || '#fff';
        if (!quiet) { AUD.S.special(); AUD.cheer(0.9); }
        M.excite = 1;
        if (!quiet) { M.flash = 0.7; M.flashCol = col; M.slow = M.online ? 0 : 0.35; M.shake = save.set.shake ? 6 : 0; M.banner = { txt: ch.spName.toUpperCase(), sub: ch.name, col, t: 1.3, big: true }; }
        ART.particle(M.ps, { type: 'ring', x: b.x, y: sy(b.y), vx: 0, vy: 0, life: 0.5, max: 0.5, col, s: 90 });
        ART.burst(M.ps, b.x, sy(b.y), col, 26, 420, 4);
        if (s.stats) s.stats.special[p.team] = s.stats.special[p.team] || 0;
        break;
      }
      case 'point': {
        const good = M.demo ? true : mine(e.team) || !!M.cfg.two;
        if (!quiet) { AUD.S.point(good); AUD.cheer(e.rally >= 8 ? 1.3 : 0.8); }
        M.excite = 1;
        const nm = (M.cfg.names && M.cfg.names[e.team]) || (e.team === 0 ? 'ĐỘI TRÁI' : 'ĐỘI PHẢI');
        const why = e.reason === 'out' ? 'Cầu ra ngoài' : e.reason === 'touch' ? 'Chạm quá 3 lần' : e.rally >= 10 ? pick(SAY.rally) : 'Cầu chạm đất';
        if (!M.demo) M.banner = { txt: '+1 ' + nm, sub: why + (e.matchPt ? ' · ĐIỂM QUYẾT ĐỊNH!' : ''), col: teamColor(s, e.team), t: 1.5 };
        const lx = Math.max(C.LEFT, Math.min(C.RIGHT, e.x));
        ART.burst(M.ps, lx, GY, 'rgba(240,220,190,0.9)', 14, 200, 3, 300);
        for (let i = 0; i < 40; i++) ART.particle(M.ps, { type: 'confetti', x: e.team === 0 ? 100 + Math.random() * 500 : 680 + Math.random() * 500, y: -10, vx: (Math.random() - 0.5) * 80, vy: 120 + Math.random() * 160, life: 2.2, max: 2.2, col: ['#ffd34d', '#e23b2e', '#fff', teamColor(s, e.team)][i % 4], s: 5, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12, g: 30 });
        break;
      }
      case 'win': {
        if (quiet) break;
        const won = M.cfg.two ? true : e.team === M.myTeam;
        won ? AUD.S.win() : AUD.S.lose();
        M.banner = { txt: won && !M.cfg.two ? 'CHIẾN THẮNG!' : M.cfg.two ? (M.cfg.names[e.team] + ' THẮNG!') : 'THUA RỒI...', sub: '', col: won ? '#ffd34d' : '#9ab', t: 2.6, big: true };
        break;
      }
    }
  }
}

// ---- vẽ trận đấu ----
// nội suy vị trí giữa hai nhịp mô phỏng 60 Hz để màn 120/144 Hz không bị giật
function drawMatch(t) {
  const P = M.prevPos, s = M.s;
  if (M.online || !P || state === 'pause' || P.p.length !== s.players.length) return drawMatchRaw(t);
  const a = Math.max(0, Math.min(1, M.acc / C.DT)), saved = [];
  const lerp = (o, pr) => { saved.push([o, o.x, o.y]); if (Math.abs(o.x - pr[0]) < 120 && Math.abs(o.y - pr[1]) < 120) { o.x = pr[0] + (o.x - pr[0]) * a; o.y = pr[1] + (o.y - pr[1]) * a; } };
  lerp(s.ball, P.b); s.players.forEach((p, i) => lerp(p, P.p[i]));
  try { drawMatchRaw(t); } finally { for (const [o, x, y] of saved) { o.x = x; o.y = y; } }
}
function drawMatchRaw(t) {
  const s = M.s, b = s.ball;
  g.save();
  if (M.shake > 0) g.translate((Math.random() - 0.5) * M.shake, (Math.random() - 0.5) * M.shake);
  ART.drawArena(g, M.A, t, M.excite);
  ART.drawCourt(g, M.A);
  if (s.wind) { g.strokeStyle = 'rgba(220,235,255,0.25)'; g.lineWidth = 2; for (let i = 0; i < 14; i++) { const x = ((i * 211 + t * s.wind * 4) % 1400 + 1400) % 1400 - 60, y = 120 + (i * 97 % 420); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sign(s.wind) * 40, y); g.stroke(); } }
  // gợi ý điểm rơi
  if (save.set.hint && !M.demo && s.phase === 'rally' && b.held < 0 && !b.fx) {
    const path = SIM.predict(b, s.wind), land = path[path.length - 1];
    const onMine = M.cfg.two ? true : (land.x - C.NET_X) * (M.myTeam === 0 ? 1 : -1) < 0;
    if (onMine && b.vy < 200 && land.t < 1.4) {
      const a = 0.25 + 0.25 * Math.sin(t * 12);
      g.strokeStyle = `rgba(255,240,200,${a + 0.2})`; g.lineWidth = 3; g.beginPath(); g.ellipse(land.x, GY + 6, 20, 6, 0, 0, Math.PI * 2); g.stroke();
    }
  }
  ART.drawNet(g, t, M.netShake);
  // bóng cầu
  g.fillStyle = 'rgba(0,0,0,0.25)'; const bh = Math.max(0.3, 1 - b.y / 400); g.beginPath(); g.ellipse(b.x, GY + 4, 10 * bh, 3 * bh, 0, 0, Math.PI * 2); g.fill();
  // người chơi
  s.players.forEach((p, i) => {
    const ch = CHARS[p.char];
    let tag = null, tagCol = '#fff';
    if (!M.demo) {
      if (M.online) { tag = (M.cfg.players[i] && M.cfg.players[i].name) || ch.name; if (i === M.cfg.you) { tag = '▼ ' + tag; tagCol = '#ffd34d'; } }
      else if (M.ctrl[i] === 'p1') { tag = M.cfg.two ? 'P1' : 'BẠN'; tagCol = '#ffd34d'; }
      else if (M.ctrl[i] === 'p2') { tag = 'P2'; tagCol = '#7dffcf'; }
    }
    ART.drawPlayer(g, p, ch, t + i * 0.37, b, { tag, tagCol, serving: s.phase === 'serve' && s.server === i, noMeter: M.demo });
  });
  // vệt cầu
  if (b.held < 0) { M.trail.push([b.x, sy(b.y)]); if (M.trail.length > 12) M.trail.shift(); } else M.trail.length = 0;
  const sp = Math.hypot(b.vx, b.vy);
  if (M.trail.length > 2 && (sp > 650 || b.fx)) {
    const col = b.fx ? SPECIAL_COL[b.fx] : 'rgba(255,255,255,0.6)';
    g.strokeStyle = col; g.lineCap = 'round';
    for (let i = 1; i < M.trail.length; i++) { g.globalAlpha = i / M.trail.length * (b.fx ? 0.9 : 0.5); g.lineWidth = (b.fx ? 10 : 5) * i / M.trail.length; g.beginPath(); g.moveTo(M.trail[i - 1][0], M.trail[i - 1][1]); g.lineTo(M.trail[i][0], M.trail[i][1]); g.stroke(); }
    g.globalAlpha = 1;
    if (b.fx) { g.globalCompositeOperation = 'lighter'; g.drawImage(ART.glowSprite(col), b.x - 34, sy(b.y) - 34, 68, 68); g.globalCompositeOperation = 'source-over'; if (Math.random() < 0.7) ART.particle(M.ps, { x: b.x, y: sy(b.y), vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60, life: 0.4, max: 0.4, col, s: 3 }); }
  }
  const ang = b.held >= 0 ? Math.PI / 2 : Math.atan2(-b.vy, b.vx);
  // Rồng Ảo Ảnh: bóng cầu giả
  if (b.decoy > 0 && b.held < 0) { for (const off of [-1, 1]) ART.drawShuttle(g, b.x + off * 70 * Math.min(1, b.decoy * 2), sy(b.y + off * 25), ang, 1.25, b.fx, t, 0.55); }
  ART.drawShuttle(g, b.x, sy(b.y), ang, 1.4, b.fx, t);
  ART.drawParticles(g, M.ps);
  g.restore();
  if (M.flash > 0) { g.globalAlpha = M.flash * 0.45; g.fillStyle = M.flashCol; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
  if (!M.demo && state !== 'result') drawHUD(t);
}
function drawHUD(t) {
  const s = M.s, cx = VW / 2, y = 14;
  const rr = ART.rr;
  g.save();
  g.fillStyle = 'rgba(20,14,28,0.86)'; rr(g, cx - 300, y, 600, 74, 18); g.fill();
  g.strokeStyle = 'rgba(255,246,230,0.18)'; g.lineWidth = 2; g.stroke();
  for (const t2 of [0, 1]) {
    const side = t2 === 0 ? -1 : 1, col = teamColor(s, t2);
    // ô điểm
    g.fillStyle = col; rr(g, cx + side * 64 - 42, y + 8, 84, 58, 12); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.18)'; rr(g, cx + side * 64 - 42, y + 40, 84, 26, 12); g.fill();
    g.fillStyle = '#fff'; g.font = "800 50px 'Baloo 2', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 5; g.strokeStyle = 'rgba(20,10,20,0.6)'; g.strokeText(String(s.score[t2]), cx + side * 64, y + 41); g.fillText(String(s.score[t2]), cx + side * 64, y + 41);
    // tên đội
    const nm = (M.cfg.names && M.cfg.names[t2]) || '';
    g.font = "800 21px 'Baloo 2', sans-serif"; g.textAlign = t2 === 0 ? 'right' : 'left'; g.fillStyle = '#fff6e6';
    g.fillText(nm.length > 18 ? nm.slice(0, 17) + '…' : nm, cx + side * 120, y + 30);
    // số chạm
    const n = s.touch.team === t2 ? s.touch.n : 0;
    for (let k = 0; k < 3; k++) { const dx = cx + side * (128 + k * 18) + (t2 === 0 ? -6 : 6); g.fillStyle = k < n ? (n >= 3 ? '#ff5a4a' : '#ffd34d') : 'rgba(255,255,255,0.18)'; g.beginPath(); g.arc(dx, y + 54, 6, 0, Math.PI * 2); g.fill(); }
    // biểu tượng giao cầu
    if (s.serveTeam === t2) { ART.drawShuttle(g, cx + side * 20, y + 64, Math.PI / 2, 0.6, null, t); }
  }
  g.fillStyle = 'rgba(255,246,230,0.55)'; g.font = "700 13px 'Be Vietnam Pro', sans-serif"; g.textAlign = 'center';
  g.fillText('ĐẾN ' + s.target, cx, y + 16);
  // nhắc phát cầu
  if (s.phase === 'serve' && M.ctrl[s.server] && (!M.online || s.server === M.cfg.you)) {
    const a = 0.6 + 0.4 * Math.sin(t * 6);
    g.globalAlpha = a; g.font = "800 26px 'Baloo 2', sans-serif"; g.fillStyle = '#fff';
    const keyName = touchMode && !M.cfg.two ? 'ĐÁ' : M.ctrl[s.server] === 'p2' ? '.' : (M.cfg.two ? 'F' : 'J / Space');
    g.lineWidth = 6; g.strokeStyle = 'rgba(20,10,20,0.7)';
    const txt = `Bấm ${keyName} để phát cầu`; g.strokeText(txt, cx, 140); g.fillText(txt, cx, 140); g.globalAlpha = 1;
  }
  if (s.phase === 'intro') { const txt = 'CHUẨN BỊ...'; g.font = "800 60px 'Baloo 2', sans-serif"; g.fillStyle = '#fff'; g.lineWidth = 8; g.strokeStyle = 'rgba(20,10,20,0.8)'; g.strokeText(txt, cx, 300); g.fillText(txt, cx, 300); }
  // biểu ngữ lớn
  if (M.banner) {
    const B = M.banner, life = B.t, k = Math.min(1, (B.big ? 1.3 : 1.5) - life < 0.2 ? ((B.big ? 1.3 : 1.5) - life) / 0.2 : 1);
    const sc = 0.6 + 0.4 * Math.min(1, k) + (B.big ? Math.sin(t * 20) * 0.01 : 0);
    g.save(); g.translate(cx, B.big ? 260 : 220); g.scale(sc, sc); g.globalAlpha = Math.min(1, life * 2);
    g.font = `800 ${B.big ? 82 : 58}px 'Baloo 2', sans-serif`; g.textAlign = 'center';
    g.lineWidth = 12; g.strokeStyle = 'rgba(20,10,20,0.9)'; g.strokeText(B.txt, 0, 0);
    g.fillStyle = B.col; g.fillText(B.txt, 0, 0);
    if (B.sub) { g.font = "700 26px 'Be Vietnam Pro', sans-serif"; g.lineWidth = 6; g.strokeText(B.sub, 0, 52); g.fillStyle = '#fff6e6'; g.fillText(B.sub, 0, 52); }
    g.restore();
  }
  // hướng dẫn trong chương 1
  if (M.cfg.chapter === 1 && M.t < 48) {
    const tips = touchMode
      ? ['◀ ▶ để chạy, NHẢY để bật lên', 'ĐÁ khi cầu rơi tới chân. Giữ ▶ (về phía lưới) để đá sâu', 'Giữ ◀ khi đá để tâng cầu lên, rồi đá tiếp (tối đa 3 chạm)', 'Nhảy sát lưới rồi ĐÁ khi cầu cao: cú ĐẬP', 'Thanh vàng trên đầu đầy: bấm TUYỆT để tung tuyệt chiêu']
      : ['A / D để chạy, W để nhảy', 'J hoặc Space để đá khi cầu rơi tới chân. Giữ D (về phía lưới) để đá sâu', 'Giữ A khi đá để tâng cầu lên, rồi đá tiếp (tối đa 3 chạm)', 'Nhảy sát lưới rồi đá khi cầu cao: cú ĐẬP cắm xuống', 'Thanh vàng trên đầu đầy: bấm K để tung tuyệt chiêu'];
    const k = Math.floor(M.t / 9.5) % tips.length, a = Math.min(1, (M.t % 9.5) * 3, (9.5 - (M.t % 9.5)) * 3);
    g.globalAlpha = a; g.fillStyle = 'rgba(20,14,28,0.85)'; rr(g, cx - 380, VH - 64, 760, 46, 14); g.fill();
    g.strokeStyle = '#ffd34d'; g.lineWidth = 2; g.stroke();
    g.font = "700 20px 'Be Vietnam Pro', sans-serif"; g.fillStyle = '#fff6e6'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('💡 ' + tips[k], cx, VH - 41); g.globalAlpha = 1;
  }
  if (M.online) { g.font = "700 14px 'Be Vietnam Pro', sans-serif"; g.textAlign = 'left'; g.fillStyle = net.ping > 150 ? '#ff8a7a' : 'rgba(255,255,255,0.6)'; g.fillText('Ping ' + Math.round(net.ping) + ' ms', 16, VH - 16); }
  g.restore();
}

// ---- tạm dừng & kết quả ----
function togglePause() {
  if (!M || M.demo) return;
  if (M.online) { toast('Trận trực tuyến không tạm dừng được'); return; }
  if (state === 'match') openPause(); else if (state === 'pause') { state = 'match'; $('pause').hidden = true; }
}
function openPause() { if (state !== 'match' || !M || M.online) return; state = 'pause'; show('pause'); }
$('pResume').onclick = () => { AUD.S.click(); togglePause(); };
$('pRestart').onclick = () => { AUD.S.click(); const c = M.cfg; startMatch(c); };
$('pQuit').onclick = () => { AUD.S.click(); goMenu(); };
function showResult() {
  M.resultShown = true;
  const s = M.s, won = s.winner === M.myTeam, two = M.cfg.two;
  state = 'result'; show('result'); $('touch').hidden = true;
  const nm = M.cfg.names || ['', ''];
  $('resTitle').textContent = two ? `${nm[s.winner]} THẮNG!` : won ? 'CHIẾN THẮNG!' : 'THUA SÁT NÚT';
  $('resTitle').style.color = won || two ? '#ffd34d' : '#a9c1d9';
  $('resScore').innerHTML = `<span style="color:${teamColor(s, 0)}">${s.score[0]}</span> <span style="opacity:.5">–</span> <span style="color:${teamColor(s, 1)}">${s.score[1]}</span>`;
  const st = s.stats || { smash: [0, 0], special: [0, 0], longest: 0, points: [] };
  let best = [0, 0], run = [0, 0]; (st.points || []).forEach(tm => { run[tm]++; run[1 - tm] = 0; best[tm] = Math.max(best[tm], run[tm]); });
  $('resTable').innerHTML = `<tr class="hd"><td>${esc(nm[0] || 'Trái')}</td><td></td><td>${esc(nm[1] || 'Phải')}</td></tr>` +
    [['Cú đập', st.smash[0], st.smash[1]], ['Tuyệt chiêu', st.special[0], st.special[1]], ['Chuỗi điểm dài nhất', best[0], best[1]]].map(([n, a, b2]) => `<tr><td>${a}</td><td>${n}</td><td>${b2}</td></tr>`).join('') +
    `<tr><td colspan="3" style="text-align:center;font-family:'Be Vietnam Pro';font-size:15px;font-weight:600;opacity:.75">Pha cầu dài nhất: ${st.longest} lần chạm</td></tr>`;
  $('resStars').innerHTML = '';
  const btns = $('resBtns'); btns.innerHTML = '';
  const add = (label, cls, fn) => { const b = document.createElement('button'); b.className = 'btn ' + cls; b.textContent = label; b.onclick = () => { AUD.S.click(); fn(); }; btns.appendChild(b); };
  if (M.cfg.kind === 'story') {
    const id = M.cfg.chapter, ch = STORY.CHAPTERS.find(c => c.id === id);
    if (won) {
      const diff = s.score[0] - s.score[1], stars = diff >= 5 ? 3 : diff >= 3 ? 2 : 1;
      $('resStars').innerHTML = '★'.repeat(stars) + `<i>${'★'.repeat(3 - stars)}</i>`;
      const firstClear = save.done < id;
      save.stars[id] = Math.max(save.stars[id] || 0, stars); save.done = Math.max(save.done, id); save.wins++; persist();
      const newChars = firstClear ? (STORY.UNLOCK[id] || []).filter(c => !['minh', 'lan', 'tung'].includes(c)) : [];
      if (newChars.length) toast('Mở khoá nhân vật: ' + newChars.map(c => CHARS[c].name).join(', '), 3500);
      add('Tiếp tục ▸', 'red', () => runDialog(ch.win, ch.arena, () => { if (id === 6) goMenu(); else { show('chapters'); state = 'chapters'; AUD.music('menu'); M = null; startDemo(); } }));
      add('Đá lại', 'ghost', () => storyMatch());
    } else {
      add('Đá lại', 'red', () => runDialog(ch.lose, ch.arena, () => storyMatch()));
      add('Bản đồ', 'ghost', () => { M = null; show('chapters'); state = 'chapters'; startDemo(); AUD.music('menu'); });
    }
  } else if (M.cfg.kind === 'online') {
    add('Về phòng chờ', 'red', () => { M = null; state = 'room'; show('room'); startDemo(); AUD.music('menu'); renderRoom(); });
    add('Rời phòng', 'ghost', () => { netSend({ t: 'leave' }); goMenu(); });
  } else {
    if (won && !two) { save.wins++; persist(); }
    add('Đấu lại', 'red', () => startMatch(M.cfg));
    add('Đổi đội hình', 'ghost', () => { M = null; state = 'quick'; show('quick'); startDemo(); AUD.music('menu'); });
    add('Màn hình chính', 'ghost', goMenu);
  }
}

// ================= CÀI ĐẶT =================
function buildSettings() {
  $('sSfx').value = save.set.sfx; $('sMus').value = save.set.music;
  chips($('sHint'), [[1, 'Bật'], [0, 'Tắt']], save.set.hint, v => { save.set.hint = v; persist(); buildSettings(); });
  chips($('sShake'), [[1, 'Bật'], [0, 'Tắt']], save.set.shake, v => { save.set.shake = v; persist(); buildSettings(); });
  chips($('sDiff'), [[-1, 'Nhẹ nhàng'], [0, 'Tiêu chuẩn'], [1, 'Thử thách']], save.set.sdiff, v => { save.set.sdiff = v; persist(); buildSettings(); });
  $('sRec').textContent = `Đã đá ${save.played} trận · Thắng ${save.wins} trận`;
}
$('sSfx').oninput = e => { save.set.sfx = +e.target.value; AUD.setVol('sfx', save.set.sfx); persist(); AUD.S.kick(600); };
$('sMus').oninput = e => { save.set.music = +e.target.value; AUD.setVol('music', save.set.music); persist(); };
$('sReset').onclick = () => {
  if (!$('sReset').dataset.arm) { $('sReset').dataset.arm = 1; $('sReset').textContent = 'Bấm lần nữa để xoá hẳn'; setTimeout(() => { delete $('sReset').dataset.arm; $('sReset').textContent = 'Xoá tiến trình'; }, 3000); return; }
  const set = save.set; save = defSave(); save.set = set; persist(); delete $('sReset').dataset.arm; $('sReset').textContent = 'Đã xoá'; buildSettings();
};

// ================= TRỰC TUYẾN =================
const net = { ws: null, id: null, room: null, ping: 0, lastIn: '', inT: 0, pingT: 0, quick: false };
function defaultServer() {
  if (save.server) return save.server;
  if (location.protocol === 'http:' || location.protocol === 'https:') {
    if (/claude|anthropic|usercontent/.test(location.host)) return 'ws://localhost:8080';
    return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host;
  }
  return 'ws://localhost:8080';
}
function buildOnline() {
  $('oName').value = save.name || ''; $('oServer').value = defaultServer();
  $('oActions').hidden = !(net.ws && net.ws.readyState === 1);
  if (!net.ws) $('oStatus').textContent = '';
}
function setStatus(m) { $('oStatus').textContent = m; $('rStatus').textContent = m; }
function netSend(o) { if (net.ws && net.ws.readyState === 1) net.ws.send(JSON.stringify(o)); }
function myName() { return ($('oName').value || save.name || 'Khách').trim().slice(0, 12) || 'Khách'; }
function connect(after) {
  save.name = myName(); save.server = $('oServer').value.trim(); persist();
  if (net.ws && net.ws.readyState === 1) { after && after(); return; }
  let url = save.server || defaultServer();
  if (!/^wss?:\/\//.test(url)) url = 'ws://' + url;
  setStatus('Đang kết nối ' + url + ' ...');
  let ws;
  try { ws = new WebSocket(url.replace(/\/$/, '') + '/ws'); } catch (e) { setStatus('Địa chỉ máy chủ không hợp lệ.'); return; }
  net.ws = ws;
  const to = setTimeout(() => { if (ws.readyState !== 1) { try { ws.close(); } catch (e) { /* */ } setStatus('Không kết nối được. Hãy chạy "node server.js" rồi mở trò chơi tại http://localhost:8080'); } }, 5000);
  ws.onopen = () => { clearTimeout(to); netSend({ t: 'hello', name: save.name, char: save.netChar || 'minh', v: 1 }); setStatus('Đã kết nối máy chủ.'); $('oActions').hidden = false; after && after(); };
  ws.onclose = () => { clearTimeout(to); const was = net.ws === ws; if (was) net.ws = null; $('oActions').hidden = true; if (was && (state === 'room' || (M && M.online))) { toast('Mất kết nối máy chủ'); goMenu(); } else if (was) setStatus('Đã ngắt kết nối.'); };
  ws.onerror = () => setStatus('Lỗi kết nối. Máy chủ đã chạy chưa?');
  ws.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; } onNet(m); };
}
$('oConnect').onclick = () => { AUD.S.click(); connect(); };
$('oCreate').onclick = () => { AUD.S.click(); connect(() => netSend({ t: 'create', name: myName() })); };
$('oJoin').onclick = () => { AUD.S.click(); const c = $('oCode').value.trim().toUpperCase(); if (c.length !== 4) { setStatus('Mã phòng gồm 4 chữ cái.'); return; } connect(() => netSend({ t: 'join', code: c, name: myName() })); };
$('oCode').addEventListener('enter', () => $('oJoin').click());
$('oQuick').onclick = () => { AUD.S.click(); connect(() => netSend({ t: 'quick', name: myName() })); };
$('rLeave').onclick = () => { AUD.S.click(); netSend({ t: 'leave' }); net.room = null; state = 'online'; show('online'); };
$('rSwap').onclick = () => { AUD.S.click(); netSend({ t: 'swap' }); };
$('rReady').onclick = () => { AUD.S.click(); const me = net.room && net.room.slots.find(s => s.id === net.id); netSend({ t: 'ready', v: !(me && me.ready) }); };
$('rStart').onclick = () => { AUD.S.click(); netSend({ t: 'start' }); };
function onNet(m) {
  switch (m.t) {
    case 'welcome': net.id = m.id; break;
    case 'err': setStatus(m.m); toast(m.m); break;
    case 'room':
      net.room = m.room;
      if (state !== 'match' && state !== 'result' && state !== 'pause') { if (state !== 'room') { state = 'room'; show('room'); } renderRoom(); }
      break;
    case 'left': net.room = null; if (state === 'room') { state = 'online'; show('online'); } break;
    case 'start': {
      const cfg = m.cfg;
      startMatch({ kind: 'online', players: cfg.players, arena: cfg.arena, target: cfg.target, wind: cfg.wind, names: cfg.names, you: m.you, myTeam: cfg.players[m.you].team });
      break;
    }
    case 's': if (M && M.online) onSnap(m.d, m.e); break;
    case 'pong': net.ping = net.ping ? net.ping * 0.7 + (performance.now() - m.c) * 0.3 : performance.now() - m.c; break;
    case 'end': break;
  }
}
function renderRoom() {
  const R = net.room; if (!R) return;
  $('rCode').textContent = R.code;
  const host = R.host === net.id;
  const ho = $('rHostOpts'); ho.innerHTML = '';
  const mk = (label, list, cur, key) => { const w = document.createElement('div'); w.className = 'row'; w.innerHTML = `<span class="disp" style="font-size:18px;color:var(--gold)">${label}</span>`; const c = document.createElement('div'); c.className = 'chips'; chips(c, list, cur, v => netSend({ t: 'opt', k: key, v }), () => !host); w.appendChild(c); ho.appendChild(w); };
  mk('Thể thức', [['1v1', '1 đấu 1'], ['2v2', '2 đấu 2']], R.mode, 'mode');
  mk('Đến', [[7, '7'], [11, '11'], [15, '15']], R.target, 'target');
  mk('Sân', ARENAS.map(a => [a, ART.ARENA_NAMES[a].replace('Sân gạch ', '').replace('Nhà thi đấu ', '')]), R.arena, 'arena');
  const per = R.mode === '2v2' ? 2 : 1;
  for (const t of [0, 1]) {
    const el = $('rT' + t); el.innerHTML = `<h3 style="color:${t ? '#7dc8ff' : '#ff9a8a'}">${t ? 'ĐỘI PHẢI' : 'ĐỘI TRÁI'}</h3>`;
    const inTeam = R.slots.filter(s => s.team === t);
    for (let k = 0; k < per; k++) {
      const sl = inTeam[k], d = document.createElement('div'); d.className = 'slot' + (sl && sl.id === net.id ? ' me' : '');
      if (sl) { d.appendChild(portraitCanvas(sl.char, 52)); d.insertAdjacentHTML('beforeend', `<div><div class="nm">${esc(sl.name)}${sl.id === R.host ? ' 👑' : ''}</div><div style="font-size:13px;opacity:.7">${CHARS[sl.char].name}</div></div><div class="rd" style="color:${sl.ready ? '#7dffcf' : '#ffb08a'}">${sl.ready ? 'SẴN SÀNG' : 'chưa sẵn sàng'}</div>`); }
      else d.innerHTML = '<div style="opacity:.55;padding-left:8px">Chỗ trống · máy sẽ đá thay</div>';
      el.appendChild(d);
    }
  }
  const me = R.slots.find(s => s.id === net.id), U = unlocked();
  const rc = $('rChars'); rc.innerHTML = '';
  ROSTER.forEach(k => { const c = charCard(k, me && me.char === k, !U.has(k), () => { save.netChar = k; persist(); netSend({ t: 'char', char: k }); }); c.style.width = '64px'; c.style.height = '80px'; c.querySelector('canvas').style.width = '60px'; c.querySelector('canvas').style.height = '60px'; rc.appendChild(c); });
  $('rReady').textContent = me && me.ready ? 'Huỷ sẵn sàng' : 'Sẵn sàng';
  $('rStart').hidden = !host; $('rReady').hidden = host;
  const allReady = R.slots.every(s => s.ready || s.id === R.host);
  $('rStart').disabled = !allReady;
  setStatus(host ? (allReady ? 'Mọi người đã sẵn sàng. Bấm Bắt đầu!' : 'Chờ mọi người bấm Sẵn sàng...') : 'Chờ chủ phòng bắt đầu...');
}
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function onSnap(d, evs) {
  M.snaps.push(d); if (M.snaps.length > 40) M.snaps.shift();
  if (evs && evs.length) M.pend.push({ t: d.t, e: evs });
  if (M.rt == null) M.rt = d.t - 0.07;
}
function updateOnline(dt) {
  // gửi phím
  const me = readInput('p1', true), str = [me.l, me.r, me.j, me.k, me.s, me.d].join('');
  tapped.clear(); net.inT -= dt; net.pingT -= dt;
  if (str !== net.lastIn || net.inT <= 0) { netSend({ t: 'in', i: str }); net.lastIn = str; net.inT = 0.25; }
  if (net.pingT <= 0) { netSend({ t: 'ping', c: performance.now() }); net.pingT = 2; }
  const S = M.snaps; if (!S.length) return;
  const latest = S[S.length - 1].t;
  M.rt += dt;
  if (M.rt > latest - 0.02) M.rt = latest - 0.02;
  if (M.rt < latest - 0.3) M.rt = latest - 0.07;
  let a = S[0], b = S[S.length - 1];
  for (let i = S.length - 1; i > 0; i--) if (S[i - 1].t <= M.rt) { a = S[i - 1]; b = S[i]; break; }
  SIM.unpack(M.s, a);
  const f = b.t > a.t ? Math.max(0, Math.min(1, (M.rt - a.t) / (b.t - a.t))) : 0;
  if (f > 0) {
    b.p.forEach((q, i) => { const p = M.s.players[i]; if (!p) return; p.x += (q[0] - p.x) * f; p.y += (q[1] - p.y) * f; p.run += (q[12] - p.run) * f; });
    if (a.b[4] === b.b[4]) { M.s.ball.x += (b.b[0] - M.s.ball.x) * f; M.s.ball.y += (b.b[1] - M.s.ball.y) * f; }
  }
  // hướng mặt theo đội (không gửi qua mạng)
  M.s.players.forEach(p => (p.face = p.team === 0 ? 1 : -1));
  while (M.pend.length && M.pend[0].t <= M.rt + 0.001) { handleEvents(M.pend.shift().e); }
  if (M.s.phase === 'over') { M.overT += dt; if (M.overT > 2.8 && !M.resultShown) showResult(); }
}

// ================= VÒNG LẶP CHÍNH =================
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = now / 1000;
  AUD.tick(dt);
  // tay cầm: nút Start để tạm dừng
  const p0 = pad(0); if (p0 && p0.start && !frame.st) togglePause(); frame.st = p0 && p0.start;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#120c16'; g.fillRect(0, 0, cv.width, cv.height);
  const bgA = M ? M.A : DLG ? ART.arena(DLG.arena) : null;
  if (bgA && (offX > 1 || offY > 1)) {
    const cs = Math.max(cv.width / VW, cv.height / VH);
    g.globalAlpha = 0.45; g.drawImage(bgA.bg, (cv.width - VW * cs) / 2, (cv.height - VH * cs) / 2, VW * cs, VH * cs); g.globalAlpha = 1;
    g.fillStyle = 'rgba(18,12,22,0.55)'; g.fillRect(0, 0, cv.width, cv.height);
  }
  g.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * offX, dpr * offY);
  g.save(); g.beginPath(); g.rect(0, 0, VW, VH); g.clip();
  if ((state === 'dialog' || state === 'card' || state === 'pick') && DLG) { updateDialog(dt); drawDialogScene(t); }
  else if (M) {
    updateMatch(dt); drawMatch(t);
    if (M.demo || state === 'room' || state === 'online') { g.fillStyle = 'rgba(18,12,22,0.45)'; g.fillRect(0, 0, VW, VH); }
  }
  g.restore();
  requestAnimationFrame(frame);
}
AUD.setVol('sfx', save.set.sfx); AUD.setVol('music', save.set.music);
// lần đầu chạm: bật âm thanh và nhạc
document.addEventListener('pointerdown', function first() { AUD.init(); AUD.setVol('sfx', save.set.sfx); AUD.setVol('music', save.set.music); if (state === 'menu') AUD.music('menu'); document.removeEventListener('pointerdown', first); });
addEventListener('keydown', function firstK() { AUD.init(); AUD.setVol('sfx', save.set.sfx); AUD.setVol('music', save.set.music); if (state === 'menu') AUD.music('menu'); removeEventListener('keydown', firstK); });
const startUp = () => { show('menu'); startDemo(); requestAnimationFrame(frame); };
if (document.fonts && document.fonts.ready) { Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]).then(startUp); } else startUp();
window.__cp = { get M() { return M; }, get state() { return state; }, save: () => save, startMatch, playChapter, show, ff(sec) { for (let i = 0; i < sec * 60 && M; i++) { updateMatch(1 / 60); if (DLG && state === 'dialog') updateDialog(1 / 60); } } };
})();
