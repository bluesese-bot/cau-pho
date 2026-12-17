/* CẦU PHỐ — toàn bộ phần vẽ: sân, nhân vật, quả cầu, hiệu ứng. Khung ảo 1280×720. */
(function (root) {
'use strict';
const { C, CHARS, SPECIAL_COL } = root.SIM;
const VW = 1280, VH = 720, GY = 612;
const TAU = Math.PI * 2;
const OUT = '#1d1420';

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function lin(g, x0, y0, x1, y1, stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => gr.addColorStop(o, c)); return gr; }
function shade(hex, k) { // k<0 tối hơn, k>0 sáng hơn
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
  return '#' + ((1 << 24) | (f(r) << 16) | (f(g) << 8) | f(b)).toString(16).slice(1);
}
function wire(g, x0, y0, x1, y1, sag) { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag, x1, y1); g.stroke(); }
const glowCache = {};
function glowSprite(col) {
  if (glowCache[col]) return glowCache[col];
  const c = mk(64, 64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return (glowCache[col] = c);
}

// ================= KHÁN GIẢ =================
function spectators(g, R, x0, x1, yBase, n, palette, scale) {
  const list = [];
  for (let i = 0; i < n; i++) {
    const x = x0 + (x1 - x0) * (i + R() * 0.6) / n, s = scale * (0.85 + R() * 0.3);
    list.push({ x, y: yBase + R() * 6, s, shirt: palette[Math.floor(R() * palette.length)], skin: ['#e8b388', '#d39a6e', '#f0c29b', '#c98d63'][Math.floor(R() * 4)], hair: R() < 0.15 ? '#ddd' : '#1c1512', ph: R() * TAU, kid: R() < 0.3 });
  }
  return list;
}
function drawSpectator(g, p, t, excite) {
  const bob = Math.max(0, Math.sin(t * (6 + excite * 4) + p.ph)) * (2 + excite * 7);
  const s = p.s * (p.kid ? 0.78 : 1), y = p.y - bob;
  g.fillStyle = p.shirt; rr(g, p.x - 11 * s, y - 30 * s, 22 * s, 30 * s, 7 * s); g.fill();
  g.fillStyle = p.skin; g.beginPath(); g.arc(p.x, y - 39 * s, 9 * s, 0, TAU); g.fill();
  g.fillStyle = p.hair; g.beginPath(); g.arc(p.x, y - 42 * s, 9 * s, Math.PI, 0); g.fill();
  if (excite > 0.3) { g.strokeStyle = p.skin; g.lineWidth = 4 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x - 9 * s, y - 26 * s); g.lineTo(p.x - 15 * s, y - 46 * s - bob * 0.5); g.moveTo(p.x + 9 * s, y - 26 * s); g.lineTo(p.x + 15 * s, y - 46 * s - bob * 0.5); g.stroke(); }
}

// ================= SÂN 1: NGÕ GẠCH =================
function buildNgo() {
  const c = mk(VW, VH), g = c.getContext('2d'), R = rng(7);
  g.fillStyle = lin(g, 0, 0, 0, GY, [[0, '#3b2a63'], [0.45, '#b4527a'], [0.8, '#ff9a5c'], [1, '#ffc47a']]); g.fillRect(0, 0, VW, GY);
  g.drawImage(glowSprite('rgba(255,214,140,0.9)'), 760, 250, 360, 360);
  g.fillStyle = '#ffe2a8'; g.beginPath(); g.arc(940, 430, 46, 0, TAU); g.fill();
  // đường chân trời xa: toà nhà, cần cẩu "Ánh Kim Tower"
  g.fillStyle = '#5a3d6e';
  for (let x = -20; x < VW; x += 50 + R() * 60) { const h = 120 + R() * 170, w = 40 + R() * 60; g.fillRect(x, 470 - h, w, h + 40); }
  g.fillStyle = '#4a3160'; g.fillRect(1040, 150, 110, 360);
  g.strokeStyle = '#4a3160'; g.lineWidth = 4; g.beginPath(); g.moveTo(1095, 150); g.lineTo(1095, 90); g.lineTo(880, 90); g.moveTo(1095, 90); g.lineTo(1170, 90); g.stroke();
  g.lineWidth = 1.5; g.beginPath(); g.moveTo(940, 90); g.lineTo(940, 150); g.stroke(); g.fillRect(932, 150, 16, 10);
  for (let i = 0; i < 40; i++) { g.fillStyle = R() < 0.6 ? 'rgba(255,220,140,0.85)' : 'rgba(255,240,200,0.4)'; g.fillRect(1050 + (i % 5) * 20, 170 + Math.floor(i / 5) * 40, 8, 12); }
  // dãy nhà ống phía sau
  const houseCols = ['#e8c77a', '#9cc7a4', '#e59a7a', '#efe0c0', '#c9b6e4', '#f2b96a', '#a8c8d8'];
  const signs = ['PHỞ BÒ', 'TẠP HOÁ', 'CẮT TÓC', 'SỬA XE', 'TRÀ ĐÁ', 'BÚN CHẢ', 'IN ẤN', 'KARAOKE'];
  let x = -30, k = 0;
  while (x < VW) {
    const w = 120 + R() * 60, h = 250 + R() * 150, top = GY - 40 - h, col = houseCols[k % houseCols.length];
    g.fillStyle = shade(col, -0.12); g.fillRect(x, top, w, h);
    g.fillStyle = col; g.fillRect(x + 4, top + 4, w - 8, h - 4);
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + w - 10, top, 10, h);
    // mái, bồn nước, ăng-ten
    g.fillStyle = shade(col, -0.35); g.fillRect(x - 4, top - 8, w + 8, 10);
    if (R() < 0.7) { g.fillStyle = '#cfd6dc'; rr(g, x + 14 + R() * (w - 60), top - 34, 40, 26, 8); g.fill(); g.fillStyle = '#9aa4ad'; g.fillRect(x + 20, top - 12, 30, 4); }
    if (R() < 0.6) { g.strokeStyle = '#3a2a3a'; g.lineWidth = 2; const ax = x + w - 30; g.beginPath(); g.moveTo(ax, top - 8); g.lineTo(ax, top - 50); g.moveTo(ax - 14, top - 40); g.lineTo(ax + 14, top - 40); g.moveTo(ax - 10, top - 30); g.lineTo(ax + 10, top - 30); g.stroke(); }
    // các tầng: cửa sổ, ban công, cây cảnh, điều hoà
    for (let f = 0; f < Math.floor((h - 90) / 80); f++) {
      const fy = top + 22 + f * 80;
      g.fillStyle = '#2f3b45'; g.fillRect(x + 18, fy, w - 36, 44);
      g.fillStyle = R() < 0.5 ? 'rgba(255,214,140,0.85)' : '#4a5a66'; g.fillRect(x + 22, fy + 4, (w - 44) / 2 - 2, 36); g.fillRect(x + w / 2 + 2, fy + 4, (w - 44) / 2 - 2, 36);
      g.fillStyle = '#3f8a5a'; for (let s = 0; s < 6; s++) g.fillRect(x + 18, fy + s * 7, 7, 4), g.fillRect(x + w - 25, fy + s * 7, 7, 4);
      g.strokeStyle = '#2a2a30'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 10, fy + 52); g.lineTo(x + w - 10, fy + 52); for (let r = x + 14; r < x + w - 10; r += 8) { g.moveTo(r, fy + 52); g.lineTo(r, fy + 66); } g.moveTo(x + 10, fy + 66); g.lineTo(x + w - 10, fy + 66); g.stroke();
      if (R() < 0.7) for (let pp = 0; pp < 3; pp++) { const px = x + 20 + R() * (w - 40); g.fillStyle = '#a0522d'; g.fillRect(px - 6, fy + 42, 12, 10); g.fillStyle = ['#3f9a4a', '#58b35a', '#2d7a3e'][pp % 3]; g.beginPath(); g.arc(px, fy + 38, 9, 0, TAU); g.arc(px - 6, fy + 42, 6, 0, TAU); g.arc(px + 6, fy + 42, 6, 0, TAU); g.fill(); if (R() < 0.4) { g.fillStyle = '#ff5a7a'; g.beginPath(); g.arc(px + 3, fy + 34, 3, 0, TAU); g.fill(); } }
      if (R() < 0.45) { g.fillStyle = '#e8ecef'; rr(g, x + w - 44, fy + 70, 30, 18, 3); g.fill(); g.fillStyle = '#9aa4ad'; g.beginPath(); g.arc(x + w - 29, fy + 79, 6, 0, TAU); g.fill(); }
    }
    // tầng trệt: cửa cuốn + biển hiệu
    g.fillStyle = '#5b5f66'; g.fillRect(x + 10, GY - 120, w - 20, 80);
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; for (let r = GY - 116; r < GY - 40; r += 6) { g.beginPath(); g.moveTo(x + 10, r); g.lineTo(x + w - 10, r); g.stroke(); }
    const sc = ['#c8302a', '#1f5fae', '#e8b020', '#2a8a4a'][Math.floor(R() * 4)];
    g.fillStyle = sc; rr(g, x + 8, GY - 160, w - 16, 32, 4); g.fill();
    g.fillStyle = sc === '#e8b020' ? '#3a1a10' : '#fff8e0'; g.font = "800 17px 'Baloo 2', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(signs[k % signs.length], x + w / 2, GY - 143);
    x += w; k++;
  }
  // cột điện và dây điện chằng chịt
  g.fillStyle = '#4a4048'; g.fillRect(205, 150, 12, GY - 150); g.fillRect(1062, 170, 12, GY - 170);
  g.fillStyle = '#5a5058'; g.fillRect(190, 175, 42, 8); g.fillRect(1047, 195, 42, 8);
  g.strokeStyle = 'rgba(30,20,35,0.85)';
  for (let i = 0; i < 9; i++) { g.lineWidth = 1 + R() * 1.6; wire(g, 211, 160 + i * 6, 1068, 180 + i * 5, 30 + R() * 50); }
  for (let i = 0; i < 6; i++) { g.lineWidth = 1.4; wire(g, -10, 120 + i * 18, 211, 165 + i * 4, 20 + R() * 20); wire(g, 1068, 185 + i * 4, VW + 10, 140 + i * 16, 20 + R() * 25); }
  g.fillStyle = '#2a2028'; for (let i = 0; i < 4; i++) { rr(g, 196 + i * 3, 220 + i * 18, 30, 14, 3); g.fill(); }
  // mặt sân gạch
  g.fillStyle = '#9a4a32'; g.fillRect(0, GY, VW, VH - GY);
  for (let row = 0; row < 12; row++) {
    const y = GY + row * 10 + row * row * 0.6, hh = 10 + row * 1.2;
    for (let bx = (row % 2) * 30 - 60; bx < VW + 60; bx += 60) {
      g.fillStyle = ['#a8533a', '#b25c40', '#9c4a33', '#ad5a3e'][Math.floor(R() * 4)];
      g.fillRect(bx + 1, y + 1, 58, hh - 2);
    }
  }
  g.fillStyle = lin(g, 0, GY, 0, VH, [[0, 'rgba(255,190,120,0.25)'], [1, 'rgba(40,10,30,0.35)']]); g.fillRect(0, GY, VW, VH - GY);
  // ánh hoàng hôn phủ toàn cảnh
  g.fillStyle = 'rgba(255,140,80,0.10)'; g.fillRect(0, 0, VW, GY);
  // đạo cụ hai bên: quán trà đá, xe máy
  drawMotorbike(g, 20, GY + 6, '#c8302a'); drawMotorbike(g, 1188, GY + 6, '#2a6ab8', true);
  drawTeaStall(g, 1130, GY);
  const R2 = rng(77), crowd = spectators(g, R2, 8, 60, GY + 2, 2, ['#3a7bd5', '#e94b3c', '#f6c344'], 1).concat(spectators(g, R2, 1215, 1275, GY + 2, 2, ['#2aa58f', '#e94b3c'], 1));
  return { kind: 'ngo', bg: c, crowd, laundry: [{ x0: 260, y0: 250, x1: 560, y1: 262 }, { x0: 720, y0: 230, x1: 1000, y1: 246 }], floor: '#9a4a32', line: 'rgba(255,248,230,0.85)', tint: null };
}
function drawMotorbike(g, x, y, col, flip) {
  g.save(); g.translate(x, y); if (flip) g.scale(-1, 1);
  g.fillStyle = '#1e1a20'; g.beginPath(); g.arc(-22, -14, 14, 0, TAU); g.arc(30, -14, 14, 0, TAU); g.fill();
  g.fillStyle = '#9aa0a6'; g.beginPath(); g.arc(-22, -14, 6, 0, TAU); g.arc(30, -14, 6, 0, TAU); g.fill();
  g.fillStyle = col; rr(g, -30, -44, 54, 22, 10); g.fill(); g.fillStyle = '#26201f'; rr(g, -26, -52, 34, 10, 5); g.fill();
  g.strokeStyle = '#3a3a40'; g.lineWidth = 4; g.beginPath(); g.moveTo(22, -40); g.lineTo(34, -64); g.lineTo(22, -66); g.stroke();
  g.restore();
}
function drawTeaStall(g, x, y) {
  g.fillStyle = '#3a6ab8'; rr(g, x - 30, y - 40, 60, 40, 4); g.fill();
  g.fillStyle = '#e94b3c'; for (const dx of [-46, 40]) { rr(g, x + dx - 9, y - 22, 18, 22, 3); g.fill(); }
  g.fillStyle = '#d9d2c4'; g.beginPath(); g.ellipse(x - 8, y - 48, 12, 9, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,245,220,0.8)'; for (let i = 0; i < 4; i++) { g.fillRect(x + 6 + i * 6, y - 52, 4, 10); }
}

// ================= SÂN 2: BÃI GIỮA SÔNG HỒNG =================
function buildCho() {
  const c = mk(VW, VH), g = c.getContext('2d'), R = rng(21);
  g.fillStyle = lin(g, 0, 0, 0, 430, [[0, '#2c3e7a'], [0.4, '#d66a8a'], [0.75, '#ffb15c'], [1, '#ffd890']]); g.fillRect(0, 0, VW, 430);
  g.drawImage(glowSprite('rgba(255,220,150,0.95)'), 380, 210, 300, 300); g.fillStyle = '#fff0c0'; g.beginPath(); g.arc(530, 360, 52, 0, TAU); g.fill();
  for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(255,200,190,0.45)'; const cx = R() * VW, cy = 60 + R() * 180; for (let j = 0; j < 5; j++) { g.beginPath(); g.ellipse(cx + j * 28, cy + Math.sin(j) * 6, 40, 12, 0, 0, TAU); g.fill(); } }
  // bờ xa
  g.fillStyle = '#6a4a6a'; for (let x = 0; x < VW; x += 30 + R() * 40) { const h = 20 + R() * 60; g.fillRect(x, 400 - h, 30 + R() * 30, h + 10); }
  // sông
  g.fillStyle = lin(g, 0, 400, 0, 520, [[0, '#c97a6a'], [1, '#6a5a7a']]); g.fillRect(0, 400, VW, 130);
  // cầu sắt dàn thép
  const by = 300;
  g.strokeStyle = '#4a2e2a'; g.fillStyle = '#4a2e2a';
  g.fillRect(0, by + 60, VW, 12);
  for (let span = -60; span < VW; span += 200) {
    g.lineWidth = 6; g.beginPath(); g.moveTo(span, by + 60); g.quadraticCurveTo(span + 100, by - 10, span + 200, by + 60); g.stroke();
    g.lineWidth = 2.5; for (let k = 0; k <= 8; k++) { const xx = span + k * 25, top = by + 60 - Math.sin(k / 8 * Math.PI) * 52; g.beginPath(); g.moveTo(xx, by + 60); g.lineTo(xx, top); g.stroke(); if (k < 8) { const top2 = by + 60 - Math.sin((k + 1) / 8 * Math.PI) * 52; g.beginPath(); g.moveTo(xx, top); g.lineTo(xx + 25, by + 60); g.moveTo(xx, by + 60); g.lineTo(xx + 25, top2); g.stroke(); } }
    g.fillRect(span + 190, by + 70, 22, 150);
  }
  // bãi giữa: chuối, ô dù chợ, xe hoa
  g.fillStyle = lin(g, 0, 500, 0, GY, [[0, '#8a7a5a'], [1, '#b39a6a']]); g.fillRect(0, 500, VW, GY - 500);
  for (const tx of [60, 170, 1110, 1220]) drawBanana(g, tx, GY - 30, R);
  const umb = [['#e94b3c', '#fff'], ['#2a8adb', '#fff'], ['#f6c344', '#e94b3c']];
  for (let i = 0; i < 5; i++) { const ux = 260 + i * 190 + R() * 40, uc = umb[i % 3]; g.fillStyle = '#3a2a20'; g.fillRect(ux - 2, 470, 4, 70); for (let s = 0; s < 6; s++) { g.fillStyle = uc[s % 2]; g.beginPath(); g.moveTo(ux, 455); g.arc(ux, 485, 52, Math.PI + s * Math.PI / 6, Math.PI + (s + 1) * Math.PI / 6); g.closePath(); g.fill(); } g.fillStyle = '#7a5a3a'; g.fillRect(ux - 40, 520, 80, 24); for (let f = 0; f < 6; f++) { g.fillStyle = ['#ff7a9a', '#ffd34d', '#ff5a3a', '#fff'][f % 4]; g.beginPath(); g.arc(ux - 32 + f * 13, 516, 6, 0, TAU); g.fill(); } }
  // mặt sân cát
  g.fillStyle = '#d9b77a'; g.fillRect(0, GY, VW, VH - GY);
  for (let i = 0; i < 900; i++) { g.fillStyle = R() < 0.5 ? 'rgba(150,110,60,0.25)' : 'rgba(255,240,200,0.3)'; g.fillRect(R() * VW, GY + R() * (VH - GY), 2, 2); }
  g.fillStyle = lin(g, 0, GY, 0, VH, [[0, 'rgba(255,200,140,0.2)'], [1, 'rgba(60,30,30,0.3)']]); g.fillRect(0, GY, VW, VH - GY);
  const R2 = rng(99), crowd = spectators(g, R2, 4, 64, GY + 2, 3, ['#e94b3c', '#f6c344', '#2aa58f'], 1).concat(spectators(g, R2, 1214, 1276, GY + 2, 3, ['#3a7bd5', '#f6c344'], 1));
  return { kind: 'cho', bg: c, crowd, river: true, floor: '#d9b77a', line: 'rgba(255,255,255,0.9)' };
}
function drawBanana(g, x, y, R) {
  g.fillStyle = '#5a6a3a'; g.fillRect(x - 5, y - 120, 10, 120);
  for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.45; g.save(); g.translate(x, y - 118); g.rotate(a); g.fillStyle = i % 2 ? '#4f8a3a' : '#62a046'; g.beginPath(); g.ellipse(36, 0, 40, 11, 0, 0, TAU); g.fill(); g.restore(); }
}

// ================= SÂN 3: HỒ TÂY ĐÊM GIÓ =================
function buildHo() {
  const c = mk(VW, VH), g = c.getContext('2d'), R = rng(33);
  g.fillStyle = lin(g, 0, 0, 0, 420, [[0, '#070a24'], [0.6, '#16215a'], [1, '#2a3a7a']]); g.fillRect(0, 0, VW, 420);
  g.drawImage(glowSprite('rgba(220,230,255,0.6)'), 140, 30, 180, 180); g.fillStyle = '#f4f2e6'; g.beginPath(); g.arc(230, 120, 30, 0, TAU); g.fill(); g.fillStyle = '#16215a'; g.beginPath(); g.arc(244, 112, 27, 0, TAU); g.fill();
  // thành phố bên kia hồ
  for (let x = 0; x < VW; x += 18 + R() * 30) { const h = 20 + R() * 90; g.fillStyle = '#121a40'; g.fillRect(x, 410 - h, 22 + R() * 20, h); for (let w = 0; w < h / 12; w++) if (R() < 0.5) { g.fillStyle = ['#ffd890', '#9fd8ff', '#ff9ad5'][Math.floor(R() * 3)]; g.fillRect(x + 4 + R() * 12, 410 - h + 4 + w * 12, 3, 4); } }
  // ngôi chùa nhiều tầng
  const px = 820; g.fillStyle = '#2a1830';
  for (let i = 0; i < 9; i++) { const w = 54 - i * 4, y = 400 - i * 22; g.fillRect(px - w / 2, y - 16, w, 16); g.beginPath(); g.moveTo(px - w / 2 - 10, y - 16); g.lineTo(px + w / 2 + 10, y - 16); g.lineTo(px + w / 2, y - 22); g.lineTo(px - w / 2, y - 22); g.fill(); g.fillStyle = 'rgba(255,200,120,0.8)'; for (let k = 0; k < 3; k++) g.fillRect(px - w / 2 + 6 + k * (w - 12) / 2.5, y - 12, 4, 6); g.fillStyle = '#2a1830'; }
  g.fillRect(px - 2, 180, 4, 30);
  // mặt hồ
  g.fillStyle = lin(g, 0, 410, 0, 540, [[0, '#1c2a66'], [1, '#0c1436']]); g.fillRect(0, 410, VW, 130);
  g.fillStyle = 'rgba(255,240,200,0.15)'; g.fillRect(205, 420, 50, 100);
  // hàng liễu và lối đi bờ hồ
  for (const tx of [40, 330, 1000, 1240]) drawWillow(g, tx, 545, R);
  g.fillStyle = '#2a3458'; g.fillRect(0, 540, VW, GY - 540);
  g.strokeStyle = '#3a4570'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 548); g.lineTo(VW, 548); g.stroke();
  for (let x = 0; x < VW; x += 40) { g.fillStyle = '#3a4570'; g.fillRect(x, 548, 4, 40); }
  // nền gạch lát bờ hồ
  g.fillStyle = '#5a6488'; g.fillRect(0, GY, VW, VH - GY);
  for (let row = 0; row < 8; row++) for (let bx = (row % 2) * 40 - 80; bx < VW + 80; bx += 80) { g.fillStyle = ['#626c92', '#58628a', '#6a7498'][Math.floor(R() * 3)]; g.fillRect(bx + 1, GY + row * 14 + 1, 78, 12); }
  g.fillStyle = lin(g, 0, GY, 0, VH, [[0, 'rgba(255,220,160,0.12)'], [1, 'rgba(0,0,20,0.45)']]); g.fillRect(0, GY, VW, VH - GY);
  const R2 = rng(55), crowd = spectators(g, R2, 4, 64, GY + 2, 3, ['#ff9ad5', '#9fd8ff', '#f6c344'], 1).concat(spectators(g, R2, 1214, 1276, GY + 2, 3, ['#e94b3c', '#ffffff'], 1));
  return { kind: 'ho', bg: c, crowd, night: true, lake: true, stars: Array.from({ length: 90 }, () => [R() * VW, R() * 330, R() * TAU, 0.5 + R() * 1.4]), floor: '#5a6488', line: 'rgba(255,255,255,0.85)' };
}
function drawWillow(g, x, y, R) {
  g.fillStyle = '#141a30'; g.fillRect(x - 6, y - 150, 12, 150);
  g.strokeStyle = '#1d3a3a'; g.lineWidth = 2;
  for (let i = 0; i < 40; i++) { const sx = x + (R() - 0.5) * 140, sy = y - 150 - R() * 40; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx + 10, sy + 60, sx + (R() - 0.5) * 20, sy + 90 + R() * 60); g.stroke(); }
}

// ================= SÂN 4: NHÀ THI ĐẤU (CHUNG KẾT) =================
function buildSvd() {
  const c = mk(VW, VH), g = c.getContext('2d'), R = rng(44);
  g.fillStyle = lin(g, 0, 0, 0, GY, [[0, '#06060e'], [1, '#141a30']]); g.fillRect(0, 0, VW, GY);
  // khán đài
  const tiers = [];
  for (let t = 0; t < 7; t++) {
    const y = 150 + t * 52;
    g.fillStyle = t % 2 ? '#1c2240' : '#20284a'; g.fillRect(0, y, VW, 52);
    g.fillStyle = '#2a3460'; g.fillRect(0, y, VW, 3);
    tiers.push(y);
  }
  // biển lớn và màn hình
  g.fillStyle = '#c8302a'; rr(g, 420, 96, 440, 46, 10); g.fill(); g.strokeStyle = '#ffd34d'; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#ffd34d'; g.font = "800 32px 'Baloo 2', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('CÚP PHỐ HÀ NỘI', 640, 121);
  for (const lx of [80, 1200]) { g.fillStyle = '#2a2a36'; g.fillRect(lx - 4, 20, 8, 120); g.fillStyle = '#e8ecf0'; rr(g, lx - 50, 10, 100, 34, 6); g.fill(); for (let i = 0; i < 8; i++) { g.fillStyle = '#fffbe8'; g.beginPath(); g.arc(lx - 40 + (i % 4) * 26, 19 + Math.floor(i / 4) * 16, 6, 0, TAU); g.fill(); } }
  // biển quảng cáo dọc sân
  const ads = [['#1f5fae', 'NƯỚC MÍA PHỐ CỔ'], ['#e8b020', 'BÁNH MÌ 24H'], ['#2a8a4a', 'PHỞ GIA TRUYỀN'], ['#c8302a', 'CẦU LÔNG VŨ VIỆT']];
  for (let i = 0; i < 6; i++) { const a = ads[i % 4]; g.fillStyle = a[0]; g.fillRect(i * 214, GY - 46, 212, 46); g.fillStyle = '#fff'; g.font = "800 20px 'Baloo 2', sans-serif"; g.fillText(a[1], i * 214 + 106, GY - 22); }
  // sàn sân
  g.fillStyle = '#1f7a5a'; g.fillRect(0, GY, VW, VH - GY);
  g.fillStyle = '#c27a3a'; g.fillRect(0, GY + 70, VW, VH - GY - 70);
  g.fillStyle = lin(g, 0, GY, 0, VH, [[0, 'rgba(255,255,255,0.12)'], [1, 'rgba(0,0,0,0.4)']]); g.fillRect(0, GY, VW, VH - GY);
  const R2 = rng(66), pal = ['#e23b2e', '#ffd34d', '#f4f1e4', '#151515', '#e7c35a', '#3a7bd5', '#e23b2e', '#e23b2e'];
  let crowd = [];
  tiers.forEach((y, t) => { crowd = crowd.concat(spectators(g, R2, -10, VW + 10, y + 50, 46, pal, 0.62 + t * 0.03)); });
  return { kind: 'svd', bg: c, crowd, stadium: true, floor: '#1f7a5a', line: 'rgba(255,255,255,0.95)', crowdExcite: 0.2 };
}

const BUILDERS = { ngo: buildNgo, cho: buildCho, ho: buildHo, svd: buildSvd };
const ARENA_NAMES = { ngo: 'Sân gạch ngõ Gạch', cho: 'Bãi giữa sông Hồng', ho: 'Bờ Hồ Tây lộng gió', svd: 'Nhà thi đấu Cúp Phố' };
const cache = {};
function arena(name) { if (!cache[name]) cache[name] = (BUILDERS[name] || buildNgo)(); return cache[name]; }

// ================= VẼ NỀN ĐỘNG =================
function drawArena(g, A, t, excite) {
  g.drawImage(A.bg, 0, 0);
  if (A.stars) for (const [x, y, ph, s] of A.stars) { g.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + ph)); g.fillStyle = '#fff'; g.fillRect(x, y, s, s); } g.globalAlpha = 1;
  if (A.river || A.lake) {
    g.strokeStyle = A.lake ? 'rgba(160,190,255,0.25)' : 'rgba(255,230,190,0.35)'; g.lineWidth = 2;
    for (let i = 0; i < 26; i++) { const y = 418 + (i * 37 % 110), x = ((i * 173 + t * (12 + i % 5 * 6)) % (VW + 200)) - 100; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30 + (i % 4) * 14, y); g.stroke(); }
  }
  if (A.laundry) for (const L of A.laundry) {
    g.strokeStyle = '#2a2028'; g.lineWidth = 1.5; wire(g, L.x0, L.y0, L.x1, L.y1, 18);
    const cols = ['#e94b3c', '#f4f1e4', '#3a7bd5', '#f6c344', '#ff9ad5', '#2aa58f'];
    for (let i = 0; i < 7; i++) {
      const u = (i + 0.5) / 7, x = L.x0 + (L.x1 - L.x0) * u, y = L.y0 + (L.y1 - L.y0) * u + Math.sin(u * Math.PI) * 18 * 0.9;
      const sw = Math.sin(t * 1.8 + i) * 0.12;
      g.save(); g.translate(x, y); g.rotate(sw); g.fillStyle = cols[i % cols.length];
      if (i % 3 === 0) { g.fillRect(-12, 0, 24, 30); g.fillRect(-18, 0, 8, 12); g.fillRect(10, 0, 8, 12); }
      else if (i % 3 === 1) { g.fillRect(-9, 0, 18, 12); g.fillRect(-9, 12, 7, 18); g.fillRect(2, 12, 7, 18); }
      else { g.beginPath(); g.moveTo(-10, 0); g.lineTo(10, 0); g.lineTo(14, 32); g.lineTo(-14, 32); g.fill(); }
      g.restore();
    }
  }
  if (A.night) {
    // dây đèn lấp lánh
    const bulbs = ['#ff5a5a', '#ffd34d', '#7dffcf', '#9fd8ff', '#ff9ad5'];
    for (const [x0, x1, yy] of [[-20, 640, 190], [640, 1300, 200]]) {
      g.strokeStyle = 'rgba(20,20,30,0.9)'; g.lineWidth = 1.5; wire(g, x0, yy, x1, yy, 60);
      for (let i = 1; i < 14; i++) {
        const u = i / 14, x = x0 + (x1 - x0) * u, y = yy + Math.sin(u * Math.PI) * 60 * 0.9 + 6;
        const col = bulbs[i % bulbs.length], on = 0.55 + 0.45 * Math.sin(t * 3 + i * 1.7);
        g.globalAlpha = on; g.drawImage(glowSprite(col), x - 16, y - 16, 32, 32); g.globalAlpha = 1;
        g.fillStyle = col; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill();
      }
    }
  }
  if (A.stadium) {
    for (const lx of [80, 1200]) { g.globalAlpha = 0.35 + 0.05 * Math.sin(t * 7); g.drawImage(glowSprite('rgba(255,250,225,0.8)'), lx - 160, -120, 320, 320); g.globalAlpha = 1; }
    if (Math.random() < 0.25 + excite * 0.5) { const fx = Math.random() * VW, fy = 160 + Math.random() * 340; g.drawImage(glowSprite('rgba(255,255,255,0.9)'), fx - 10, fy - 10, 20, 20); }
  }
  drawAmbient(g, A, t);
  for (const p of A.crowd) drawSpectator(g, p, t, excite);
  if (A.stadium) { g.fillStyle = 'rgba(8,8,24,0.5)'; g.fillRect(0, 140, VW, GY - 46 - 140); }
}

function bird(g, x, y, t, s, col) {
  const f = Math.sin(t * 10) * 5 * s;
  g.strokeStyle = col; g.lineWidth = 2.2 * s; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x - 9 * s, y - f); g.quadraticCurveTo(x - 4 * s, y - 3 * s, x, y); g.quadraticCurveTo(x + 4 * s, y - 3 * s, x + 9 * s, y - f); g.stroke();
}
function drawAmbient(g, A, t) {
  if (A.kind === 'ngo' || A.kind === 'cho') {
    for (let i = 0; i < 5; i++) { const sp = 34 + i * 7, x = ((t * sp + i * 330) % 1700) - 200, y = 70 + i * 22 + Math.sin(t * 1.3 + i) * 10; bird(g, x, y, t + i, 0.9 - i * 0.08, A.kind === 'ngo' ? 'rgba(50,30,60,0.75)' : 'rgba(70,40,70,0.7)'); }
  }
  if (A.kind === 'ngo') {
    // hơi trà bốc lên từ quán trà đá
    for (let i = 0; i < 4; i++) { const k = (t * 0.6 + i / 4) % 1, x = 1122 + Math.sin(k * 6 + i) * 6, y = GY - 58 - k * 50; g.globalAlpha = (1 - k) * 0.5; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 4 + k * 7, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
    // mèo vàng nằm trên mái quán
    const cx = 1160, cy = GY - 40;
    g.fillStyle = '#e8a54a'; g.strokeStyle = OUT; g.lineWidth = 2;
    g.beginPath(); g.ellipse(cx, cy - 8, 16, 9, 0, 0, TAU); g.fill(); g.stroke();
    g.beginPath(); g.arc(cx - 14, cy - 16, 8, 0, TAU); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(cx - 20, cy - 21); g.lineTo(cx - 19, cy - 30); g.lineTo(cx - 14, cy - 23); g.moveTo(cx - 12, cy - 23); g.lineTo(cx - 8, cy - 30); g.lineTo(cx - 7, cy - 20); g.fill(); g.stroke();
    const tw = Math.sin(t * 2.2) * 0.6;
    g.lineWidth = 5; g.strokeStyle = OUT; g.beginPath(); g.moveTo(cx + 14, cy - 8); g.quadraticCurveTo(cx + 28, cy - 10 + tw * 8, cx + 30 + tw * 6, cy - 26); g.stroke();
    g.lineWidth = 3; g.strokeStyle = '#e8a54a'; g.stroke();
    const blink = (t % 4) < 0.15; g.fillStyle = OUT; if (blink) g.fillRect(cx - 18, cy - 17, 8, 1.5); else { g.beginPath(); g.arc(cx - 17, cy - 17, 1.4, 0, TAU); g.arc(cx - 11, cy - 17, 1.4, 0, TAU); g.fill(); }
  }
  if (A.kind === 'cho') {
    for (let i = 0; i < 3; i++) {
      const dir = i % 2 ? -1 : 1, x = ((t * (14 + i * 6) * dir + i * 520) % 1600 + 1600) % 1600 - 160, y = 446 + i * 22;
      g.save(); g.translate(x, y + Math.sin(t * 2 + i) * 1.5); g.scale(dir, 1);
      g.fillStyle = '#4a2e2a'; g.beginPath(); g.moveTo(-34, 0); g.lineTo(34, 0); g.lineTo(26, 9); g.lineTo(-26, 9); g.closePath(); g.fill();
      g.fillStyle = '#d8c090'; g.beginPath(); g.moveTo(-12, 0); g.quadraticCurveTo(-2, -16, 10, 0); g.fill();
      g.fillStyle = '#2a1c18'; g.beginPath(); g.arc(18, -6, 4, 0, TAU); g.fill(); g.fillStyle = '#e8d098'; g.beginPath(); g.moveTo(12, -8); g.lineTo(24, -8); g.lineTo(18, -14); g.fill();
      g.strokeStyle = 'rgba(255,230,190,0.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-40, 10); g.lineTo(-70, 10); g.stroke();
      g.restore();
    }
  }
  if (A.kind === 'ho') {
    // hoa đăng trôi trên hồ
    for (let i = 0; i < 9; i++) {
      const x = ((t * (6 + i % 3 * 3) + i * 157) % 1400) - 60, y = 470 + (i * 23 % 60) + Math.sin(t * 1.4 + i) * 2;
      g.globalAlpha = 0.8; g.drawImage(glowSprite('rgba(255,180,90,0.8)'), x - 14, y - 16, 28, 28); g.globalAlpha = 1;
      g.fillStyle = '#ff7a5a'; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 6, y); g.lineTo(x + 4, y - 7); g.lineTo(x - 4, y - 7); g.closePath(); g.fill();
      g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(x, y - 8, 2, 0, TAU); g.fill();
    }
    // đom đóm dưới hàng liễu
    for (let i = 0; i < 22; i++) {
      const x = (i * 97 + Math.sin(t * 0.7 + i) * 40) % VW, y = 420 + (i * 41 % 140) + Math.cos(t * 0.9 + i * 2) * 18, a = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i));
      g.globalAlpha = a; g.drawImage(glowSprite('rgba(200,255,140,0.9)'), x - 8, y - 8, 16, 16); g.globalAlpha = 1;
    }
  }
  if (A.kind === 'svd') {
    // cờ cổ vũ phất trên khán đài
    for (let i = 0; i < 6; i++) {
      const x = 120 + i * 210, y = 190 + (i % 3) * 90, w = Math.sin(t * 5 + i) * 6;
      g.strokeStyle = '#ddd'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 46); g.stroke();
      g.fillStyle = i % 2 ? '#e23b2e' : '#ffd34d'; g.beginPath(); g.moveTo(x, y - 46); g.quadraticCurveTo(x + 18, y - 46 + w, x + 34, y - 40); g.lineTo(x + 34, y - 22); g.quadraticCurveTo(x + 18, y - 26 + w, x, y - 24); g.closePath(); g.fill();
      if (i % 2) { g.fillStyle = '#ffd34d'; drawStar(g, x + 16, y - 34, 5); }
    }
  }
}
function drawCourt(g, A) {
  // vạch biên phối cảnh và vạch giữa
  g.lineCap = 'round';
  for (const pass of [0, 1]) { g.strokeStyle = pass ? A.line : 'rgba(40,20,30,0.35)'; g.lineWidth = pass ? 4 : 8;
  const line = (x, k) => { g.beginPath(); g.moveTo(x, GY + 2); g.lineTo(x + (x - 640) * k, VH); g.stroke(); };
  line(C.LEFT, 0.12); line(C.RIGHT, 0.12); line(C.NET_X, 0);
  g.beginPath(); g.moveTo(C.LEFT, GY + 2); g.lineTo(C.RIGHT, GY + 2); g.stroke();
  }
}
function drawNet(g, t, shake) {
  const x = C.NET_X, top = GY - C.NET_H, bot = top + 72, sw = Math.sin(t * 30) * shake * 4;
  g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.ellipse(x, GY + 4, 26, 6, 0, 0, TAU); g.fill();
  // cột sau
  g.fillStyle = OUT; g.fillRect(x + 8, top - 6, 8, GY - top + 6);
  g.fillStyle = '#7a8088'; g.fillRect(x + 10, top - 4, 4, GY - top + 4);
  // dải lưới đan
  const L = x - 11, R = x + 11;
  g.save(); g.beginPath(); g.moveTo(L, top); g.lineTo(R, top); g.quadraticCurveTo(R + sw, (top + bot) / 2, R + sw * 0.6, bot); g.lineTo(L + sw * 0.6, bot); g.quadraticCurveTo(L + sw, (top + bot) / 2, L, top); g.closePath();
  g.fillStyle = 'rgba(25,20,30,0.35)'; g.fill(); g.clip();
  g.strokeStyle = 'rgba(250,250,250,0.75)'; g.lineWidth = 1.3;
  for (let d = -80; d < 100; d += 7) { g.beginPath(); g.moveTo(L + d, top); g.lineTo(L + d + 72, bot); g.stroke(); g.beginPath(); g.moveTo(R - d, top); g.lineTo(R - d - 72, bot); g.stroke(); }
  g.restore();
  // viền trên (băng trắng) và viền dưới
  g.fillStyle = OUT; g.fillRect(L - 3, top - 5, R - L + 6, 11); g.fillRect(L - 2 + sw * 0.6, bot - 3, R - L + 4, 7);
  g.fillStyle = '#ffffff'; g.fillRect(L - 1, top - 3, R - L + 2, 7);
  g.fillStyle = '#e8e2d4'; g.fillRect(L + sw * 0.6, bot - 1, R - L, 3);
  // cột trước
  g.fillStyle = OUT; g.fillRect(x - 16, top - 10, 8, GY - top + 10);
  g.fillStyle = '#c9ced4'; g.fillRect(x - 14, top - 8, 4, GY - top + 8);
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(x - 14, top - 8, 1.5, GY - top + 8);
  g.fillStyle = OUT; rr(g, x - 22, GY - 6, 20, 10, 3); g.fill();
  g.fillStyle = '#e23b2e'; g.strokeStyle = OUT; g.lineWidth = 2; g.beginPath(); g.arc(x - 12, top - 13, 5, 0, TAU); g.fill(); g.stroke();
}

// ================= NHÂN VẬT =================
function limb(g, x0, y0, x1, y1, w, col) {
  g.lineCap = 'round';
  g.strokeStyle = OUT; g.lineWidth = w + 4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
}
function leg(g, hx, hy, thigh, knee, ch, side) {
  // thigh: góc đùi so với phương thẳng đứng (dương = đưa ra trước); knee: độ gập gối
  const L1 = 27, L2 = 27;
  const kx = hx + Math.sin(thigh) * L1, ky = hy + Math.cos(thigh) * L1;
  const sa = thigh - knee, fx = kx + Math.sin(sa) * L2, fy = ky + Math.cos(sa) * L2;
  limb(g, kx, ky, fx, fy, 10, ch.skin);
  limb(g, hx, hy, kx + (kx - hx) * 0.1, ky + (ky - hy) * 0.1, 14, ch.shorts);
  // tất + giày
  limb(g, kx + (fx - kx) * 0.72, ky + (fy - ky) * 0.72, fx, fy, 10.5, '#f6f4ee');
  g.save(); g.translate(fx, fy); g.rotate(sa + Math.PI / 2 - 0.15);
  g.fillStyle = OUT; rr(g, -7, -8, 24, 13, 6); g.fill();
  g.fillStyle = ch.shoe; rr(g, -5, -6, 20, 9, 4.5); g.fill();
  g.fillStyle = shade(ch.shoe, -0.35); g.fillRect(-5, 1, 20, 2);
  g.restore();
  return { fx, fy };
}
function arm(g, sx, sy, up, el, ch) {
  const L1 = 19, L2 = 18;
  const ex = sx + Math.sin(up) * L1, ey = sy + Math.cos(up) * L1;
  const fa = up + el, hx = ex + Math.sin(fa) * L2, hy = ey + Math.cos(fa) * L2;
  limb(g, ex, ey, hx, hy, 8.5, ch.skin);
  limb(g, sx, sy, ex, ey, 10.5, ch.shirt);
  g.fillStyle = OUT; g.beginPath(); g.arc(hx, hy, 6.2, 0, TAU); g.fill(); g.fillStyle = ch.skin; g.beginPath(); g.arc(hx, hy, 4.4, 0, TAU); g.fill();
  return { hx, hy };
}
function hair(g, ch, r, t, vx) {
  const H = ch.hair;
  g.fillStyle = H; g.strokeStyle = OUT; g.lineWidth = 2.5;
  const cap = (a0, a1, rr2) => { g.beginPath(); g.arc(0, 0, rr2 || r + 1.5, a0, a1); g.closePath(); g.fill(); g.stroke(); };
  switch (ch.style) {
    case 'spiky':
      g.beginPath(); g.moveTo(-r - 2, 2);
      for (let i = 0; i <= 6; i++) { const a = Math.PI + i / 6 * Math.PI, rad = i % 2 ? r + 12 : r + 2; g.lineTo(Math.cos(a) * rad + (i % 2 ? -3 : 0), Math.sin(a) * rad - 2); }
      g.lineTo(r + 2, 0); g.quadraticCurveTo(4, -r * 0.5, -r - 2, 2); g.closePath(); g.fill(); g.stroke(); break;
    case 'ponytail': {
      const sw = Math.sin(t * 9) * 0.25 - vx * 0.0012;
      g.save(); g.translate(-r + 2, -r * 0.35); g.rotate(0.6 + sw); g.beginPath(); g.ellipse(-12, 0, 16, 7, 0, 0, TAU); g.fill(); g.stroke(); g.restore();
      cap(Math.PI * 0.95, Math.PI * 2.05); g.fillStyle = '#e94b3c'; g.beginPath(); g.arc(-r + 2, -r * 0.35, 4, 0, TAU); g.fill(); break; }
    case 'buzz': cap(Math.PI * 1.02, Math.PI * 1.98, r + 0.8); break;
    case 'mohawk': cap(Math.PI * 1.1, Math.PI * 1.9, r + 0.5); g.fillStyle = H; g.beginPath(); g.moveTo(-8, -r + 2); g.lineTo(-2, -r - 14); g.lineTo(4, -r - 6); g.lineTo(8, -r - 12); g.lineTo(10, -r + 3); g.closePath(); g.fill(); g.stroke(); break;
    case 'short': cap(Math.PI * 0.98, Math.PI * 2.02); g.beginPath(); g.moveTo(r - 2, -4); g.lineTo(r + 4, 2); g.lineTo(r - 6, -1); g.closePath(); g.fill(); break;
    case 'bun': cap(Math.PI * 0.96, Math.PI * 2.04); g.beginPath(); g.arc(-4, -r - 6, 8, 0, TAU); g.fill(); g.stroke(); break;
    case 'bob': g.beginPath(); g.arc(0, 0, r + 2, Math.PI * 0.75, Math.PI * 2.1); g.lineTo(r + 1, 8); g.lineTo(-r - 2, 12); g.closePath(); g.fill(); g.stroke(); break;
    case 'slick': g.beginPath(); g.moveTo(r + 2, -2); g.quadraticCurveTo(r, -r - 8, -r * 0.3, -r - 4); g.quadraticCurveTo(-r - 8, -r * 0.4, -r - 3, 6); g.lineTo(-r * 0.2, -r * 0.2); g.closePath(); g.fill(); g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 2; g.beginPath(); g.arc(0, -4, r - 4, Math.PI * 1.2, Math.PI * 1.6); g.stroke(); break;
    case 'bald': g.fillStyle = H; g.beginPath(); g.ellipse(-r + 3, 2, 5, 9, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; g.beginPath(); g.arc(-3, -6, r - 6, Math.PI * 1.15, Math.PI * 1.5); g.stroke();
      g.fillStyle = H; g.beginPath(); g.moveTo(2, 12); g.quadraticCurveTo(8, 24, 14, 12); g.fill(); break;
  }
}
function face(g, ch, r, look, mood, blink) {
  // tai
  g.fillStyle = ch.skin; g.strokeStyle = OUT; g.lineWidth = 2; g.beginPath(); g.ellipse(-r * 0.45, 3, 4, 6, 0, 0, TAU); g.fill(); g.stroke();
  const ex = r * 0.38, ey = -1;
  // mắt
  if (blink || mood === 'dizzy') {
    g.strokeStyle = OUT; g.lineWidth = 2.4;
    if (mood === 'dizzy') { for (const s of [-1, 1]) { const cx = ex + s * 5 - 2; g.beginPath(); g.moveTo(cx - 3, ey - 3); g.lineTo(cx + 3, ey + 3); g.moveTo(cx + 3, ey - 3); g.lineTo(cx - 3, ey + 3); g.stroke(); } }
    else { g.beginPath(); g.moveTo(ex - 6, ey); g.lineTo(ex + 3, ey); g.stroke(); }
  } else {
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ex, ey, 4.6, 5.6, 0, 0, TAU); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.6; g.stroke();
    g.fillStyle = '#2a1c18'; g.beginPath(); g.arc(ex + look[0] * 2.2 + 0.8, ey + look[1] * 2.2, 2.8, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + look[0] * 2.2 + 1.8, ey + look[1] * 2.2 - 1.2, 0.9, 0, TAU); g.fill();
  }
  // lông mày
  g.strokeStyle = shade(ch.hair === '#e8e4dc' ? '#9a948c' : ch.hair, 0); g.lineWidth = 2.6;
  const tilt = mood === 'angry' || mood === 'focus' ? 0.35 : mood === 'sad' ? -0.35 : 0;
  g.beginPath(); g.moveTo(ex - 6, ey - 8 + tilt * -4); g.lineTo(ex + 4, ey - 9 + tilt * 4); g.stroke();
  // má
  g.fillStyle = 'rgba(255,120,110,0.35)'; g.beginPath(); g.ellipse(ex - 2, 8, 4, 2.4, 0, 0, TAU); g.fill();
  // miệng
  g.strokeStyle = OUT; g.lineWidth = 2;
  const mx = r * 0.42, my = 11;
  if (mood === 'happy') { g.fillStyle = '#7a2a2a'; g.beginPath(); g.arc(mx - 1, my - 1, 5, 0, Math.PI); g.closePath(); g.fill(); g.stroke(); }
  else if (mood === 'shout' || mood === 'kick') { g.fillStyle = '#7a2a2a'; g.beginPath(); g.ellipse(mx, my, 3.4, 4.4, 0, 0, TAU); g.fill(); g.stroke(); }
  else if (mood === 'sad') { g.beginPath(); g.arc(mx - 1, my + 4, 4, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
  else if (mood === 'focus' || mood === 'angry') { g.beginPath(); g.moveTo(mx - 4, my); g.lineTo(mx + 3, my - 1); g.stroke(); }
  else { g.beginPath(); g.arc(mx - 1, my - 2, 4, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); }
}
function head(g, ch, x, y, r, look, mood, t, blink, vx) {
  g.save(); g.translate(x, y);
  g.fillStyle = OUT; g.beginPath(); g.arc(0, 0, r + 2.2, 0, TAU); g.fill();
  g.fillStyle = ch.skin; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.08)'; g.beginPath(); g.arc(-3, 3, r - 2, Math.PI * 0.6, Math.PI * 1.4); g.fill();
  face(g, ch, r, look, mood, blink);
  hair(g, ch, r, t, vx || 0);
  g.restore();
}
function torso(g, ch, hx, hy, sx, sy, num) {
  const w0 = 13, w1 = 16;
  g.fillStyle = OUT; g.beginPath(); g.moveTo(hx - w0 - 2, hy + 2); g.lineTo(sx - w1 - 2, sy - 2); g.quadraticCurveTo(sx, sy - 8, sx + w1 + 2, sy - 2); g.lineTo(hx + w0 + 2, hy + 2); g.closePath(); g.fill();
  g.fillStyle = ch.shirt; g.beginPath(); g.moveTo(hx - w0, hy); g.lineTo(sx - w1, sy); g.quadraticCurveTo(sx, sy - 6, sx + w1, sy); g.lineTo(hx + w0, hy); g.closePath(); g.fill();
  g.strokeStyle = ch.trim; g.lineWidth = 4; g.beginPath(); g.moveTo(sx - w1 + 3, sy + 2); g.lineTo(hx + w0 - 3, hy - 3); g.stroke();
  g.fillStyle = shade(ch.shirt, -0.2); g.beginPath(); g.moveTo(hx - w0, hy); g.lineTo(sx - w1, sy); g.lineTo(sx - w1 + 6, sy + 2); g.lineTo(hx - w0 + 5, hy); g.fill();
  g.fillStyle = ch.trim; g.font = "800 13px 'Baloo 2', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(String(num), (hx + sx) / 2 + 3, (hy + sy) / 2 + 3);
}

function drawPlayer(g, p, ch, t, ball, opts) {
  opts = opts || {};
  const X = p.x, Y = GY - p.y, F = p.face;
  const k = p.kickT > 0 ? 1 - p.kickT / 0.24 : -1;
  const air = !p.ground;
  const moving = Math.abs(p.vx) > 40 && !air;
  const ph = p.run * 0.05;
  // bóng đổ
  const sh = Math.max(0.35, 1 - p.y / 260);
  g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.ellipse(X, GY + 3, 24 * sh, 6 * sh, 0, 0, TAU); g.fill();
  g.save(); g.translate(X, Y); g.scale(F, 1);
  // tư thế
  let bob = 0, lean = 0, thF = 0.08, knF = 0.12, thB = -0.08, knB = 0.12, aF = 0.3, eF = -0.4, aB = -0.3, eB = -0.4, headNod = 0;
  let mood = 'idle';
  if (moving) {
    const sn = Math.sin(ph); thF = sn * 0.75; knF = Math.max(0, -Math.cos(ph)) * 1.1 + 0.15; thB = -sn * 0.75; knB = Math.max(0, Math.cos(ph)) * 1.1 + 0.15;
    aF = -sn * 0.8; aB = sn * 0.8; eF = eB = -1.0; bob = Math.abs(Math.cos(ph)) * 3; lean = 0.12 * Math.sign(p.vx * F); mood = 'focus';
  } else if (!air) { bob = Math.sin(t * 3.2 + p.i) * 1.3; aF = 0.25 + Math.sin(t * 3.2) * 0.05; }
  if (air) { thF = 0.6; knF = 1.3; thB = -0.2; knB = 1.0; aF = -2.3; eF = -0.3; aB = 2.4; eB = 0.3; mood = 'focus'; }
  if (k >= 0) {
    mood = 'kick';
    const e = k < 0.45 ? k / 0.45 : 1 - (k - 0.45) / 0.55 * 0.6;
    if (p.kickAir) { thF = -0.4 + e * 2.9; knF = 0.6 * (1 - e) + 0.1; thB = -0.9; knB = 1.2; lean = -0.55 * e; aF = -1.4; eF = -0.6; aB = -2.6; eB = 0.2; }
    else { thF = -0.7 + e * 2.15; knF = 1.0 * (1 - e) + 0.15; thB = -0.12; knB = 0.35; lean = -0.28 * e; aF = -1.2 * e - 0.2; eF = -0.8; aB = 1.0 * e; eB = -0.6; }
  }
  if (p.headT > 0) { headNod = 0.25; mood = 'shout'; }
  if (p.celebrate > 0 && !air && k < 0) { aF = Math.PI - 0.3 + Math.sin(t * 14) * 0.25; aB = -(Math.PI - 0.3) + Math.sin(t * 14 + 1) * 0.25; eF = eB = 0; bob = Math.abs(Math.sin(t * 9)) * 7; mood = 'happy'; }
  if (p.sad > 0 && !air && k < 0) { lean = 0.25; aF = 0.05; aB = -0.05; eF = eB = 0; mood = 'sad'; headNod = 0.3; }
  if (p.stun > 0) { mood = 'dizzy'; lean = Math.sin(t * 8) * 0.18; }
  if (opts.serving) { aF = 1.25; eF = -0.6; }
  if (opts.mood) mood = opts.mood;

  const hipY = -54 - bob, hipX = 0;
  const shX = hipX + Math.sin(lean) * 36, shY = hipY - Math.cos(lean) * 36;
  arm(g, shX - 3, shY + 4, aB, eB, { ...ch, shirt: shade(ch.shirt, -0.25), skin: shade(ch.skin, -0.12) });
  leg(g, hipX - 3, hipY, thB, knB, { ...ch, shorts: shade(ch.shorts, -0.25), skin: shade(ch.skin, -0.12), shoe: shade(ch.shoe, -0.15) });
  torso(g, ch, hipX, hipY + 2, shX, shY, ch.num);
  leg(g, hipX + 3, hipY, thF, knF, ch);
  const hand = arm(g, shX + 3, shY + 4, aF, eF, ch);
  // nhìn về phía quả cầu
  const hx = shX + Math.sin(lean + headNod) * 22, hy = shY - Math.cos(lean + headNod) * 22;
  let look = [1, 0];
  if (ball) { const dx = (ball.x - X) * F - hx, dy = (GY - ball.y - Y) - hy, d = Math.hypot(dx, dy) || 1; look = [dx / d, dy / d]; }
  const blink = (t + p.i * 1.3) % 3.4 < 0.12;
  head(g, ch, hx, hy, 19, look, mood, t, blink, p.vx * F);
  if (p.stun > 0) { for (let i = 0; i < 3; i++) { const a = t * 6 + i * TAU / 3; g.fillStyle = '#ffe66b'; drawStar(g, hx + Math.cos(a) * 22, hy - 24 + Math.sin(a) * 6, 5); } }
  g.restore();
  // thanh tuyệt chiêu trên đầu
  if (!opts.noMeter) {
    const mx = X, my = Y - 150, w = 40;
    if (p.meter >= 1) { const pulse = 0.6 + 0.4 * Math.sin(t * 10); g.globalAlpha = pulse; g.drawImage(glowSprite(SPECIAL_COL[ch.sp] || '#fff'), mx - 30, my - 18, 60, 36); g.globalAlpha = 1; }
    g.fillStyle = 'rgba(0,0,0,0.55)'; rr(g, mx - w / 2 - 2, my - 4, w + 4, 8, 4); g.fill();
    g.fillStyle = p.meter >= 1 ? (SPECIAL_COL[ch.sp] || '#fff') : '#ffd34d'; rr(g, mx - w / 2, my - 2, w * Math.min(1, p.meter), 4, 2); g.fill();
    if (opts.tag) { g.font = "800 13px 'Baloo 2', sans-serif"; g.textAlign = 'center'; g.fillStyle = opts.tagCol || '#fff'; g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = 3; g.strokeText(opts.tag, mx, my - 12); g.fillText(opts.tag, mx, my - 12); }
  }
  return { hand: { x: X + hand.hx * F, y: Y + hand.hy } };
}
function drawStar(g, x, y, r) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.closePath(); g.fill(); }

// chân dung cho hội thoại
function drawPortrait(g, key, cx, cy, s, mood, flip) {
  const ch = CHARS[key]; if (!ch) return;
  g.save(); g.translate(cx, cy); g.scale(s * (flip ? -1 : 1), s);
  g.fillStyle = OUT; g.beginPath(); g.moveTo(-46, 70); g.quadraticCurveTo(-44, 14, 0, 10); g.quadraticCurveTo(44, 14, 46, 70); g.closePath(); g.fill();
  g.fillStyle = ch.shirt; g.beginPath(); g.moveTo(-43, 70); g.quadraticCurveTo(-41, 17, 0, 13); g.quadraticCurveTo(41, 17, 43, 70); g.closePath(); g.fill();
  g.strokeStyle = ch.trim; g.lineWidth = 5; g.beginPath(); g.moveTo(-30, 66); g.lineTo(18, 16); g.stroke();
  g.fillStyle = ch.skin; g.beginPath(); g.moveTo(-8, 8); g.lineTo(8, 8); g.lineTo(6, 20); g.lineTo(-6, 20); g.fill();
  g.fillStyle = ch.trim; g.font = "800 20px 'Baloo 2', sans-serif"; g.textAlign = 'center'; g.fillText(String(ch.num), 18, 52);
  head(g, ch, 2, -18, 30, [0.6, 0.1], mood || 'idle', performance.now() / 1000, false, 0);
  g.restore();
}

// ================= QUẢ CẦU =================
function drawShuttle(g, x, y, ang, s, fx, t, alpha) {
  g.save(); g.translate(x, y);
  if (alpha == null || alpha > 0.9) { g.fillStyle = 'rgba(20,10,30,0.28)'; g.beginPath(); g.arc(0, 0, 17 * s, 0, TAU); g.fill(); } g.rotate(ang); g.scale(s, s); g.globalAlpha = alpha == null ? 1 : alpha;
  const fc = fx ? SPECIAL_COL[fx] : '#ffffff';
  // lông vũ xoè phía sau (hướng -x)
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.22, L = 22 - Math.abs(i) * 1.5;
    g.save(); g.rotate(a);
    g.fillStyle = OUT; g.beginPath(); g.moveTo(-2, -2.5); g.lineTo(-L, -6.5); g.lineTo(-L - 3, 0); g.lineTo(-L, 6.5); g.lineTo(-2, 2.5); g.closePath(); g.fill();
    g.fillStyle = i % 2 ? shade(fc === '#ffffff' ? '#f4f1ea' : fc, -0.05) : fc; g.beginPath(); g.moveTo(-3, -1.5); g.lineTo(-L + 1, -5); g.lineTo(-L - 1, 0); g.lineTo(-L + 1, 5); g.lineTo(-3, 1.5); g.closePath(); g.fill();
    g.fillStyle = i === 0 ? '#e23b2e' : '#ffd34d'; g.beginPath(); g.moveTo(-L + 4, -4); g.lineTo(-L - 1, 0); g.lineTo(-L + 4, 4); g.closePath(); g.fill();
    g.restore();
  }
  // đế cao su xếp lớp
  g.fillStyle = OUT; rr(g, -3, -7, 12, 14, 4); g.fill();
  g.fillStyle = '#e23b2e'; rr(g, -1, -5.5, 4, 11, 2); g.fill(); g.fillStyle = '#2a2a30'; rr(g, 3, -5.5, 4, 11, 2); g.fill();
  g.restore();
}

// hiệu ứng hạt
function particle(ps, o) { if (ps.length > 400) ps.shift(); ps.push(o); }
function burst(ps, x, y, col, n, sp, size, grav) {
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * (0.3 + Math.random() * 0.7); particle(ps, { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.4 + Math.random() * 0.5, max: 0.9, col, s: size * (0.6 + Math.random() * 0.8), g: grav || 0 }); }
}
function updateParticles(ps, dt) {
  for (const p of ps) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; p.vx *= 0.98; if (p.rot != null) p.rot += p.vr * dt; }
  for (let i = ps.length - 1; i >= 0; i--) if (ps[i].life <= 0) ps.splice(i, 1);
}
function drawParticles(g, ps) {
  for (const p of ps) {
    const a = Math.max(0, Math.min(1, p.life / (p.max * 0.6)));
    g.globalAlpha = a;
    if (p.type === 'confetti') { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.col; g.fillRect(-p.s, -p.s * 0.4, p.s * 2, p.s * 0.8); g.restore(); }
    else if (p.type === 'ring') { g.strokeStyle = p.col; g.lineWidth = 3; g.beginPath(); g.arc(p.x, p.y, p.s * (1.6 - a), 0, TAU); g.stroke(); }
    else if (p.type === 'bolt') { g.strokeStyle = p.col; g.lineWidth = 3; g.beginPath(); g.moveTo(p.x, p.y); for (let i = 1; i < 5; i++) g.lineTo(p.x + (Math.random() - 0.5) * 30, p.y + i * 14); g.stroke(); }
    else if (p.type === 'text') { g.font = `800 ${p.s}px 'Baloo 2', sans-serif`; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = 'rgba(20,10,20,0.85)'; g.strokeText(p.txt, p.x, p.y); g.fillStyle = p.col; g.fillText(p.txt, p.x, p.y); }
    else { g.fillStyle = p.col; g.beginPath(); g.arc(p.x, p.y, p.s, 0, TAU); g.fill(); }
  }
  g.globalAlpha = 1;
}

root.ART = { VW, VH, GY, arena, ARENA_NAMES, drawArena, drawCourt, drawNet, drawPlayer, drawPortrait, drawShuttle, glowSprite, rr, burst, particle, updateParticles, drawParticles, drawStar, shade };
})(window);
