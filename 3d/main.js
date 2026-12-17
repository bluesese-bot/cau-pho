/* CẦU PHỐ 3D — bản thử 2.5D bằng Three.js.
   Luật chơi, AI, vật lý: js/sim.js (bản sao của bản 2D, không đổi).
   File này chỉ dựng hình, âm thanh, điều khiển và giao diện. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const SIM = window.SIM, AUD = window.AUD, C = SIM.C, CHARS = SIM.CHARS;
const SPC = SIM.SPECIAL_COL || {};
const $ = id => document.getElementById(id);
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const pick = a => a[Math.floor(Math.random() * a.length)];
// toạ độ mô phỏng (px) -> thế giới 3D (1 đơn vị = 100 px, lưới ở x = 0)
const WX = x => (x - C.NET_X) / 100, WY = y => y / 100;

// ================= TRÌNH DỰNG =================
const isTouch = matchMedia('(pointer: coarse)').matches;
const saved = (() => { try { return JSON.parse(localStorage.getItem('caupho3d') || '{}'); } catch (e) { return {}; } })();
const opts = Object.assign({ me: 'minh', foe: 'tung', diff: 1, two: false, gfx: isTouch ? 'low' : 'high' }, saved);
const persist = () => { try { localStorage.setItem('caupho3d', JSON.stringify(opts)); } catch (e) { /* riêng tư */ } };

const cv = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.1, 200);
let composer = null, bloom = null;

function applyGfx() {
  const hi = opts.gfx === 'high';
  renderer.setPixelRatio(hi ? Math.min(devicePixelRatio, 2) : Math.min(devicePixelRatio, 1));
  renderer.shadowMap.enabled = hi;
  sun.castShadow = hi;
  scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => (m.needsUpdate = true)); });
  if (hi && !composer) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.4, 0.9);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
  }
  resize();
}
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); }
  parts.forEach(p => p.setScale(h * renderer.getPixelRatio()));
}
addEventListener('resize', () => resize());

// ================= VẬT LIỆU =================
const grad = new THREE.DataTexture(new Uint8Array([110, 110, 110, 255, 185, 185, 185, 255, 255, 255, 255, 255]), 3, 1);
grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
const matCache = {};
function toon(color, o) {
  const key = color + JSON.stringify(o || {});
  if (!o && matCache[key]) return matCache[key];
  const m = new THREE.MeshToonMaterial(Object.assign({ color, gradientMap: grad }, o || {}));
  if (!o) matCache[key] = m;
  return m;
}
const outlineMat = new THREE.MeshBasicMaterial({ color: 0x1b1022, side: THREE.BackSide });
outlineMat.onBeforeCompile = sh => {
  sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normal * 0.016;');
};
function mesh(geo, mat, outline, parent) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true; m.receiveShadow = true;
  if (outline) { const o = new THREE.Mesh(geo, outlineMat); o.castShadow = false; m.add(o); }
  if (parent) parent.add(m);
  return m;
}
function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
function shade(hex, k) {
  const c = new THREE.Color(hex);
  if (k < 0) c.multiplyScalar(1 + k); else c.lerp(new THREE.Color(1, 1, 1), k);
  return '#' + c.getHexString();
}

// ================= ÁNH SÁNG & BẦU TRỜI =================
scene.background = canvasTex(16, 512, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#2a1f4d'); gr.addColorStop(0.38, '#6b3f7a'); gr.addColorStop(0.62, '#d9706a'); gr.addColorStop(0.8, '#ffb46b'); gr.addColorStop(1, '#ffd79a');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
scene.fog = new THREE.Fog(0x7a4d78, 22, 60);
const hemi = new THREE.HemisphereLight(0xa596e6, 0x6a4632, 1.25); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffc48a, 2.4);
sun.position.set(-7, 11, 9); sun.target.position.set(0, 0, 0);
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 7, bottom: -4, near: 1, far: 40 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target);
const rim = new THREE.DirectionalLight(0x8fb8ff, 0.7); rim.position.set(6, 5, -8); scene.add(rim);

// ================= SÂN & PHỐ =================
const world = new THREE.Group(); scene.add(world);
const RNG = (() => { let a = 20240712; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();

function buildGround() {
  const brick = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#8a4a34'; g.fillRect(0, 0, w, h);
    const bw = 64, bh = 32;
    for (let r = 0; r < h / bh; r++) for (let c = -1; c < w / bw + 1; c++) {
      const x = c * bw + (r % 2) * bw / 2, y = r * bh;
      const v = RNG();
      g.fillStyle = `hsl(${12 + v * 10},${42 + v * 14}%,${33 + v * 12}%)`;
      g.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      g.fillStyle = 'rgba(255,220,190,0.08)'; g.fillRect(x + 2, y + 2, bw - 4, 4);
    }
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(30,15,10,${RNG() * 0.18})`; g.beginPath(); g.arc(RNG() * w, RNG() * h, 2 + RNG() * 10, 0, TAU); g.fill(); }
  }, [15, 12]);
  const ground = mesh(new THREE.PlaneGeometry(60, 48), new THREE.MeshStandardMaterial({ map: brick, roughness: 0.9 }), false, world);
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, 18); ground.castShadow = false;
  // vạch sân
  const lineM = new THREE.MeshStandardMaterial({ color: 0xfff4dc, roughness: 0.7 });
  const L = WX(C.LEFT), R = WX(C.RIGHT), Z0 = -1.5, Z1 = 1.5, lw = 0.06;
  const strip = (w, d, x, z) => { const m = mesh(new THREE.PlaneGeometry(w, d), lineM, false, world); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.005, z); m.castShadow = false; };
  strip(R - L, lw, 0, Z0); strip(R - L, lw, 0, Z1); strip(lw, Z1 - Z0, L, 0); strip(lw, Z1 - Z0, R, 0); strip(lw, Z1 - Z0, 0, 0);
  strip(lw, Z1 - Z0, WX(C.NET_X - 200), 0); strip(lw, Z1 - Z0, WX(C.NET_X + 200), 0);
  // vỉa hè phía sau & phía trước
  const tile = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#9b8f86'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = `hsl(25,${8 + RNG() * 6}%,${52 + RNG() * 8}%)`; g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); }
  }, [36, 2]);
  const walk = mesh(new THREE.BoxGeometry(36, 0.12, 2.2), new THREE.MeshStandardMaterial({ map: tile, roughness: 0.85 }), false, world);
  walk.position.set(0, 0.06, -3.7);
  const curb = mesh(new THREE.BoxGeometry(36, 0.14, 0.14), toon('#cfc6bb'), false, world); curb.position.set(0, 0.07, -2.6);
  const front = mesh(new THREE.BoxGeometry(36, 0.12, 2), new THREE.MeshStandardMaterial({ map: tile, roughness: 0.85 }), false, world);
  front.position.set(0, 0.06, 4.1);
}

function buildNet() {
  const g = new THREE.Group(); world.add(g);
  const postM = toon('#3d5a6c');
  for (const z of [-1.62, 1.62]) {
    const p = mesh(new THREE.CylinderGeometry(0.045, 0.06, 1.62, 12), postM, true, g); p.position.set(0, 0.81, z);
    const b = mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.12, 14), toon('#2b2b2b'), true, g); b.position.set(0, 0.06, z);
  }
  const netTex = canvasTex(256, 64, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(245,240,230,0.85)'; c.lineWidth = 2;
    for (let x = 0; x <= w; x += 8) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let y = 0; y <= h; y += 8) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  });
  const netTop = WY(C.NET_H), netBot = netTop - 0.72;
  const net = new THREE.Mesh(new THREE.PlaneGeometry(3.24, netTop - netBot, 24, 6), new THREE.MeshStandardMaterial({ map: netTex, transparent: true, side: THREE.DoubleSide, alphaTest: 0.2, roughness: 1 }));
  net.rotation.y = Math.PI / 2; net.position.set(0, (netTop + netBot) / 2, 0); net.castShadow = true;
  g.add(net);
  const tape = mesh(new THREE.BoxGeometry(0.04, 0.06, 3.24), toon('#fbf6ea'), true, g); tape.position.set(0, netTop - 0.02, 0);
  const base = net.geometry.attributes.position.array.slice();
  return { g, net, base, wob: 0 };
}

const SIGNS = [['PHỞ BÒ', '#c62828'], ['BÚN CHẢ', '#1565c0'], ['TẠP HOÁ', '#2e7d32'], ['CẮT TÓC', '#6a1b9a'], ['SỬA XE', '#e65100'], ['TRÀ ĐÁ', '#00838f'], ['KARAOKE', '#ad1457'], ['IN ẤN', '#283593'], ['BÁNH MÌ', '#bf360c'], ['CÀ PHÊ', '#4e342e'], ['XÔI', '#558b2f'], ['NỘI THẤT', '#37474f']];
const WALLS = ['#f3d27a', '#f2a7a0', '#a9d8c4', '#9fc3e8', '#f6e7c8', '#e8b48a', '#c9b6e4', '#f0c27a', '#b9d98c', '#f4b6c2'];
const shopLights = [];
function buildHouses() {
  let x = -15.5, i = 0;
  const zf = -4.8;
  while (x < 15.5) {
    const w = 1.7 + RNG() * 0.8, floors = 3 + Math.floor(RNG() * 4), fh = 1.15, h = floors * fh + 0.4;
    const wall = WALLS[(i * 7 + 3) % WALLS.length], sign = SIGNS[i % SIGNS.length];
    const lit = [];
    for (let f = 1; f < floors; f++) lit.push(RNG() < 0.45);
    const fac = canvasTex(256, Math.round(256 * h / w), (g, W, H) => {
      const px = W / w, flH = fh * px;
      g.fillStyle = wall; g.fillRect(0, 0, W, H);
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(40,20,10,0.25)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(60,40,30,${RNG() * 0.08})`; g.fillRect(RNG() * W, RNG() * H, 2 + RNG() * 18, 4 + RNG() * 40); }
      // các tầng trên: cửa sổ + chớp xanh
      for (let f = 1; f < floors; f++) {
        const y0 = H - (f + 1) * flH + flH * 0.18, wh = flH * 0.56, ww = W * 0.5, x0 = (W - ww) / 2;
        g.fillStyle = lit[f - 1] ? '#ffd88a' : '#3b3a4f'; g.fillRect(x0, y0, ww, wh);
        if (lit[f - 1]) { g.fillStyle = 'rgba(255,170,80,0.45)'; g.fillRect(x0 + ww * 0.1, y0 + wh * 0.5, ww * 0.8, wh * 0.5); }
        g.strokeStyle = '#4a3a30'; g.lineWidth = 4; g.strokeRect(x0, y0, ww, wh);
        g.beginPath(); g.moveTo(W / 2, y0); g.lineTo(W / 2, y0 + wh); g.stroke();
        g.fillStyle = '#3f8f6a';
        for (const sx of [x0 - ww * 0.26, x0 + ww + 2]) { g.fillRect(sx, y0, ww * 0.24, wh); g.fillStyle = 'rgba(0,0,0,0.15)'; for (let l = 0; l < 6; l++) g.fillRect(sx, y0 + l * wh / 6, ww * 0.24, 3); g.fillStyle = '#3f8f6a'; }
      }
      // tầng trệt: cửa cuốn / quán sáng đèn
      const gy = H - flH;
      g.fillStyle = '#e9a85e'; g.fillRect(W * 0.08, gy + flH * 0.22, W * 0.84, flH * 0.78);
      g.fillStyle = 'rgba(255,140,60,0.5)'; g.fillRect(W * 0.08, gy + flH * 0.6, W * 0.84, flH * 0.4);
      g.fillStyle = 'rgba(80,40,20,0.35)';
      for (let k = 0; k < 5; k++) g.fillRect(W * 0.12 + k * W * 0.17, gy + flH * 0.55, W * 0.08, flH * 0.45);
    });
    const house = mesh(new THREE.BoxGeometry(w, h, 4), [toon(shade(wall, -0.2)), toon(shade(wall, -0.2)), toon(shade(wall, -0.3)), toon(wall), new THREE.MeshToonMaterial({ map: fac, gradientMap: grad, emissive: 0xffffff, emissiveMap: fac, emissiveIntensity: 0.07 }), toon(wall)], false, world);
    house.position.set(x + w / 2, h / 2, zf - 2);
    // biển hiệu
    const sg = canvasTex(256, 64, (g, W, H) => {
      g.fillStyle = sign[1]; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#ffe9a8'; g.lineWidth = 5; g.strokeRect(4, 4, W - 8, H - 8);
      g.fillStyle = '#fff8e0'; g.font = '800 38px "Baloo 2", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(sign[0], W / 2, H / 2 + 3);
    });
    const sb = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.3, 0.08), [toon(sign[1]), toon(sign[1]), toon(sign[1]), toon(sign[1]), new THREE.MeshBasicMaterial({ map: sg, toneMapped: false }), toon(sign[1])]);
    sb.position.set(x + w / 2, fh * 1.0 + 0.05, zf + 0.06); world.add(sb);
    // mái hiên bạt sọc
    const aw = canvasTex(64, 32, (g, W, H) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#f4efe2' : sign[1]; g.fillRect(k * 8, 0, 8, H); } });
    const awn = mesh(new THREE.BoxGeometry(w * 0.9, 0.04, 0.7), new THREE.MeshToonMaterial({ map: aw, gradientMap: grad }), false, world);
    awn.position.set(x + w / 2, fh * 0.82, zf + 0.35); awn.rotation.x = 0.28;
    // ban công + lan can + cục nóng điều hoà + chậu cây
    for (let f = 1; f < floors; f++) {
      const by = f * fh + 0.02;
      const slab = mesh(new THREE.BoxGeometry(w * 0.8, 0.07, 0.45), toon('#e8e0d2'), false, world); slab.position.set(x + w / 2, by, zf + 0.22);
      const rail = mesh(new THREE.BoxGeometry(w * 0.8, 0.32, 0.03), toon('#3c3c48', { transparent: true, opacity: 0.85 }), false, world); rail.position.set(x + w / 2, by + 0.2, zf + 0.44);
      if (RNG() < 0.5) { const ac = mesh(new THREE.BoxGeometry(0.34, 0.24, 0.2), toon('#e9ecef'), true, world); ac.position.set(x + w * (RNG() < 0.5 ? 0.18 : 0.82), by + fh * 0.62, zf + 0.1); }
      if (RNG() < 0.7) for (let k = 0; k < 3; k++) {
        const pot = mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.1, 8), toon('#b5562f'), false, world); pot.position.set(x + w * (0.25 + k * 0.25), by + 0.09, zf + 0.3);
        const leaf = mesh(new THREE.IcosahedronGeometry(0.1, 0), toon(pick(['#4f9b4a', '#6cb35a', '#3d7f44'])), false, world); leaf.position.set(pot.position.x, by + 0.2, zf + 0.3);
      }
    }
    // bồn nước inox + ăng-ten trên mái
    const tank = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 14), new THREE.MeshStandardMaterial({ color: 0xd9dde2, metalness: 0.8, roughness: 0.3 }), false, world);
    tank.rotation.z = Math.PI / 2; tank.position.set(x + w * 0.5, h + 0.26, zf - 1);
    if (RNG() < 0.6) { const ant = mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.8, 4), toon('#333'), false, world); ant.position.set(x + w * 0.2, h + 0.4, zf - 0.6); }
    if (i % 3 === 1) shopLights.push(x + w / 2);
    x += w + 0.02; i++;
  }
  // dãy nhà xa phía sau
  for (let k = 0; k < 26; k++) {
    const w = 2 + RNG() * 3, h = 7 + RNG() * 10;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2), new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(0.75, 0.25, 0.16 + RNG() * 0.06) }));
    b.position.set(-30 + k * 2.4 + RNG(), h / 2, -16 - RNG() * 6); world.add(b);
    for (let n = 0; n < 6; n++) {
      if (RNG() < 0.5) continue;
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.3), new THREE.MeshBasicMaterial({ color: 0xffd27a, toneMapped: false }));
      win.position.set(b.position.x - w / 2 + 0.3 + RNG() * (w - 0.6), 1 + RNG() * (h - 2), b.position.z + 1.01); world.add(win);
    }
  }
}

// dây điện chằng chịt, cờ dây, đèn lồng, cột đèn
const lanterns = [];
function catenary(a, b, sag, n) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const t = i / n; const p = a.clone().lerp(b, t); p.y -= sag * 4 * t * (1 - t); pts.push(p); }
  return pts;
}
function buildWires() {
  const wireM = new THREE.MeshBasicMaterial({ color: 0x15101a });
  const poles = [-8.6, 8.6];
  for (const px of poles) {
    const p = mesh(new THREE.CylinderGeometry(0.08, 0.11, 6.2, 8), toon('#6d6a66'), true, world); p.position.set(px, 3.1, -2.9);
    const arm = mesh(new THREE.BoxGeometry(0.9, 0.08, 0.08), toon('#555'), false, world); arm.position.set(px, 5.7, -2.9);
    const box = mesh(new THREE.BoxGeometry(0.3, 0.4, 0.25), toon('#8a8f93'), true, world); box.position.set(px, 4.4, -2.75);
  }
  for (let k = 0; k < 9; k++) {
    const y0 = 5.2 + RNG() * 0.6, y1 = 5.2 + RNG() * 0.6, z0 = -2.9 + (RNG() - 0.5) * 0.3, z1 = -2.9 + (RNG() - 0.5) * 0.3;
    const pts = catenary(new THREE.Vector3(-8.6, y0, z0), new THREE.Vector3(8.6, y1, z1), 0.6 + RNG() * 0.9, 40);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.012, 4), wireM); world.add(tube);
  }
  // dây chéo từ cột vào nhà
  for (let k = 0; k < 6; k++) {
    const px = pick([-8.6, 8.6]);
    const pts = catenary(new THREE.Vector3(px, 5.4, -2.9), new THREE.Vector3(px + (px < 0 ? -1 : 1) * (2 + RNG() * 4), 4 + RNG() * 2, -4.8), 0.3, 16);
    world.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.01, 4), wireM));
  }
  // cờ dây ngũ sắc vắt ngang sân
  const flagCols = ['#e23b2e', '#ffd34d', '#2aa58f', '#3b4fd8', '#f08a24', '#f4efe2'];
  const fpts = catenary(new THREE.Vector3(-8.6, 4.6, -2.6), new THREE.Vector3(8.6, 4.6, -2.6), 0.9, 60);
  world.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fpts), 60, 0.01, 4), wireM));
  const triG = new THREE.BufferGeometry();
  triG.setAttribute('position', new THREE.Float32BufferAttribute([-0.1, 0, 0, 0.1, 0, 0, 0, -0.26, 0], 3)); triG.computeVertexNormals();
  for (let i = 1; i < fpts.length - 1; i += 1) {
    const f = new THREE.Mesh(triG, new THREE.MeshToonMaterial({ color: flagCols[i % flagCols.length], gradientMap: grad, side: THREE.DoubleSide }));
    f.position.copy(fpts[i]); f.userData.ph = i * 0.7; world.add(f); flags.push(f);
  }
  // đèn lồng đỏ
  const lp = catenary(new THREE.Vector3(-8.6, 5.0, -2.2), new THREE.Vector3(8.6, 5.0, -2.2), 1.0, 14);
  world.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lp), 40, 0.01, 4), wireM));
  for (let i = 1; i < lp.length - 1; i++) {
    const l = new THREE.Group(); l.position.copy(lp[i]);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshStandardMaterial({ color: 0xd8261b, emissive: 0xff5a2a, emissiveIntensity: 1.6, roughness: 0.6 }));
    body.scale.y = 0.85; body.position.y = -0.22; l.add(body);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 10), toon('#e8b830')); cap.position.y = -0.07; l.add(cap);
    const tas = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.03, 0.16, 6), toon('#e8b830')); tas.position.y = -0.44; l.add(tas);
    l.userData.ph = i; world.add(l); lanterns.push(l);
  }
  // cột đèn đường
  const lamp = new THREE.Group(); lamp.position.set(6.9, 0, -3.1); world.add(lamp);
  mesh(new THREE.CylinderGeometry(0.05, 0.07, 3.6, 8), toon('#3a4a55'), true, lamp).position.y = 1.8;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), new THREE.MeshBasicMaterial({ color: 0xfff0c0, toneMapped: false })); head.position.y = 3.65; lamp.add(head);
  const pl = new THREE.PointLight(0xffb870, 6, 9, 1.6); pl.position.set(6.9, 3.4, -2.6); world.add(pl);
  // ánh đèn hắt ra từ các quán
  for (const sx of shopLights.filter(x => Math.abs(x) < 12).slice(0, 4)) { const l = new THREE.PointLight(0xffa860, 1.4, 4.5, 1.8); l.position.set(sx, 0.9, -4.1); world.add(l); }
}
const flags = [];

// tiền cảnh: ghế nhựa, xe máy, mèo, cây
let cat = null;
function buildProps() {
  const stool = (x, z, col) => {
    const g = new THREE.Group(); g.position.set(x, 0.12, z); world.add(g);
    mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.4, 12, 1, true), toon(col, { side: THREE.DoubleSide }), true, g).position.y = 0.2;
    mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 12), toon(col), true, g).position.y = 0.41;
    return g;
  };
  stool(-7.2, 3.7, '#d8261b'); stool(-6.6, 3.9, '#2f6fd6'); stool(7.6, 3.6, '#d8261b'); stool(4.9, -3.4, '#2f6fd6'); stool(-4.3, -3.5, '#d8261b'); stool(-3.8, -3.3, '#d8261b');
  // xe máy
  const bike = new THREE.Group(); bike.position.set(-9.6, 0.12, 3.6); bike.rotation.y = 0.5; world.add(bike);
  for (const x of [-0.5, 0.5]) { const w = mesh(new THREE.TorusGeometry(0.22, 0.07, 8, 18), toon('#1d1d1d'), true, bike); w.position.set(x, 0.22, 0); }
  mesh(new THREE.BoxGeometry(0.9, 0.25, 0.28), toon('#c62828'), true, bike).position.set(0, 0.45, 0);
  mesh(new THREE.BoxGeometry(0.5, 0.1, 0.3), toon('#222'), true, bike).position.set(-0.15, 0.62, 0);
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), toon('#999'), false, bike).position.set(0.48, 0.7, 0);
  // mèo ngủ trên ghế
  cat = new THREE.Group(); cat.position.set(-6.6, 0.56, 3.9); world.add(cat);
  const fur = toon('#e0a35a');
  mesh(new THREE.SphereGeometry(0.15, 12, 10), fur, true, cat).scale.set(1.3, 0.7, 1);
  const hd = mesh(new THREE.SphereGeometry(0.09, 12, 10), fur, true, cat); hd.position.set(0.18, 0.04, 0.03);
  for (const z of [-0.04, 0.05]) { const e = mesh(new THREE.ConeGeometry(0.035, 0.07, 4), fur, false, hd); e.position.set(0, 0.08, z); }
  const tail = mesh(new THREE.CapsuleGeometry(0.025, 0.2, 3, 6), fur, true, cat); tail.position.set(-0.2, 0, 0.05); tail.rotation.z = 1.3; cat.userData.tail = tail;
  // cây bàng ở góc
  const tree = new THREE.Group(); tree.position.set(10.4, 0, -3.3); world.add(tree);
  mesh(new THREE.CylinderGeometry(0.16, 0.22, 3.2, 8), toon('#6a4a32'), true, tree).position.y = 1.6;
  for (let k = 0; k < 6; k++) { const l = mesh(new THREE.IcosahedronGeometry(0.9 + RNG() * 0.4, 1), toon(pick(['#3f8a3e', '#4f9b4a', '#2f7a3a'])), false, tree); l.position.set((RNG() - 0.5) * 1.6, 3.4 + RNG() * 0.9, (RNG() - 0.5) * 1.2); }
}

// khán giả đứng xem trên vỉa hè
const crowd = [];
function buildCrowd() {
  const shirts = ['#e23b2e', '#2aa58f', '#3b4fd8', '#f2b01e', '#f4efe2', '#8e44ad', '#f08a24', '#1abc9c', '#e84393'];
  const skins = ['#e8b388', '#d39a6e', '#f0c29b', '#c98d63'];
  const spots = [-9.8, -9.1, -7.7, -6.9, -5.6, -2.6, -1.8, 1.4, 2.3, 3.4, 5.8, 8.0, 9.4, 10.2];
  for (const x of spots) {
    const kid = RNG() < 0.3, s = kid ? 0.62 : 0.85;
    const g = new THREE.Group(); g.position.set(x + (RNG() - 0.5) * 0.4, 0.12, -3.2 - RNG() * 0.7); g.scale.setScalar(s); world.add(g);
    const body = mesh(new THREE.CapsuleGeometry(0.17, 0.4, 4, 10), toon(pick(shirts)), true, g); body.position.y = 0.55;
    const head = mesh(new THREE.SphereGeometry(0.17, 14, 10), toon(pick(skins)), true, g); head.position.y = 1.05;
    const hair = mesh(new THREE.SphereGeometry(0.18, 14, 8, 0, TAU, 0, Math.PI * 0.5), toon(RNG() < 0.15 ? '#ddd' : '#1c1512'), false, head); hair.rotation.x = -0.3;
    if (RNG() < 0.25) { const hat = mesh(new THREE.ConeGeometry(0.34, 0.18, 16), toon('#e9d9a6'), true, head); hat.position.y = 0.16; }
    const arms = [];
    for (const sd of [-1, 1]) { const a = new THREE.Group(); a.position.set(sd * 0.2, 0.78, 0); g.add(a); mesh(new THREE.CapsuleGeometry(0.05, 0.3, 3, 6), toon(skins[0]), false, a).position.y = -0.18; a.rotation.z = sd * 0.15; arms.push(a); }
    g.rotation.y = (RNG() - 0.5) * 0.6;
    crowd.push({ g, arms, ph: RNG() * TAU, base: g.position.y });
  }
}

// ================= NHÂN VẬT CHIBI =================
function capsuleLimb(parent, r, len, col, y) {
  const m = mesh(new THREE.CapsuleGeometry(r, len, 4, 10), toon(col), true, parent);
  m.position.y = y; return m;
}
function buildHair(head, ch, R) {
  const H = toon(ch.hair), st = ch.style;
  const cap = (theta, tilt, sc) => { const m = mesh(new THREE.SphereGeometry(R * (sc || 1.06), 22, 14, 0, TAU, 0, theta), H, true, head); m.rotation.x = tilt; return m; };
  if (st === 'bald') {
    for (const sd of [-1, 1]) { const s = mesh(new THREE.SphereGeometry(R * 0.32, 10, 8), H, true, head); s.position.set(sd * R * 0.86, -R * 0.05, -R * 0.25); s.scale.set(0.6, 1, 1.2); }
    const mus = mesh(new THREE.CapsuleGeometry(0.022, 0.1, 3, 6), H, true, head); mus.rotation.z = Math.PI / 2; mus.position.set(0, -R * 0.38, R * 0.9);
    return;
  }
  if (st === 'buzz') { cap(Math.PI * 0.5, -0.35, 1.03); return; }
  if (st === 'mohawk') {
    cap(Math.PI * 0.45, -0.4, 1.02).material = toon(shade(ch.hair, 0.15));
    const m = mesh(new THREE.BoxGeometry(0.07, 0.14, R * 2.1), H, true, head); m.position.set(0, R * 0.95, -R * 0.1); m.rotation.x = -0.2; return;
  }
  cap(Math.PI * (st === 'bob' ? 0.68 : 0.55), -0.32);
  if (st === 'spiky') {
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * TAU, sp = mesh(new THREE.ConeGeometry(0.06, 0.18, 6), H, true, head);
      const v = new THREE.Vector3(Math.cos(a) * 0.55, 0.75, Math.sin(a) * 0.55 - 0.25).normalize();
      sp.position.copy(v.clone().multiplyScalar(R * 1.02)); sp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
    }
    const fr = mesh(new THREE.ConeGeometry(0.07, 0.2, 6), H, true, head); fr.position.set(0.04, R * 0.72, R * 0.72); fr.rotation.x = 1.1;
  } else if (st === 'ponytail') {
    const b = mesh(new THREE.SphereGeometry(0.08, 12, 10), H, true, head); b.position.set(0, R * 0.35, -R * 0.98);
    const t = new THREE.Group(); t.position.set(0, R * 0.35, -R * 1.05); head.add(t);
    capsuleLimb(t, 0.07, 0.22, ch.hair, -0.14); t.rotation.x = 0.5; head.userData.tail = t;
    const bang = mesh(new THREE.SphereGeometry(R * 0.55, 12, 8, 0, TAU, 0, Math.PI * 0.5), H, true, head); bang.position.set(R * 0.2, R * 0.5, R * 0.55); bang.rotation.x = 1.0;
  } else if (st === 'bun') {
    const b = mesh(new THREE.SphereGeometry(0.11, 12, 10), H, true, head); b.position.set(0, R * 1.1, -R * 0.35);
    const pin = mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 4), toon(ch.trim), false, b); pin.rotation.z = 1.2;
  } else if (st === 'bob') {
    const fr = mesh(new THREE.BoxGeometry(R * 1.5, 0.08, 0.1), H, true, head); fr.position.set(0, R * 0.6, R * 0.82); fr.rotation.x = 0.4;
  } else if (st === 'slick') {
    const q = mesh(new THREE.CapsuleGeometry(0.07, 0.16, 4, 8), H, true, head); q.position.set(0, R * 0.88, R * 0.55); q.rotation.set(1.2, 0, 0.3);
  } else { // short
    const fr = mesh(new THREE.BoxGeometry(R * 1.4, 0.07, 0.1), H, true, head); fr.position.set(0, R * 0.72, R * 0.72); fr.rotation.x = 0.7;
  }
}
function buildChar(key) {
  const ch = CHARS[key];
  const root = new THREE.Group();
  const yaw = new THREE.Group(); root.add(yaw);
  const body = new THREE.Group(); body.position.y = 0.5; yaw.add(body);
  const rig = { root, yaw, body, ch, legs: [], arms: [], ph: 0, blink: 2, look: 0, spin: 0 };
  // chân
  for (const sd of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(sd * 0.095, 0, 0); body.add(hip);
    capsuleLimb(hip, 0.072, 0.12, ch.shorts, -0.1);
    const knee = new THREE.Group(); knee.position.y = -0.23; hip.add(knee);
    capsuleLimb(knee, 0.056, 0.12, ch.skin, -0.1);
    const sock = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 10), toon('#fbf8f0'), false, knee); sock.position.y = -0.19;
    const shoe = mesh(new THREE.BoxGeometry(0.12, 0.08, 0.21), toon(ch.shoe), true, knee); shoe.position.set(0, -0.25, 0.04);
    const sole = mesh(new THREE.BoxGeometry(0.125, 0.025, 0.215), toon(shade(ch.trim, -0.2)), false, shoe); sole.position.y = -0.045;
    rig.legs.push({ hip, knee });
  }
  // thân
  const torso = new THREE.Group(); body.add(torso); rig.torso = torso;
  const shirt = mesh(new THREE.CapsuleGeometry(0.17, 0.16, 6, 14), toon(ch.shirt), true, torso); shirt.position.y = 0.2; shirt.scale.set(1, 1, 0.82);
  const shorts = mesh(new THREE.CylinderGeometry(0.175, 0.16, 0.13, 14), toon(ch.shorts), true, torso); shorts.position.y = 0.03; shorts.scale.z = 0.85;
  const band = mesh(new THREE.TorusGeometry(0.168, 0.018, 6, 20), toon(ch.trim), false, torso); band.rotation.x = Math.PI / 2; band.position.y = 0.1; band.scale.set(1, 0.85, 1);
  const collar = mesh(new THREE.TorusGeometry(0.075, 0.022, 6, 16), toon(ch.trim), false, torso); collar.rotation.x = Math.PI / 2; collar.position.y = 0.37;
  // số áo phía trước ngực
  const numT = canvasTex(64, 64, (g, w, h) => { g.fillStyle = ch.trim; g.font = '800 46px "Baloo 2", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(ch.num), w / 2, h / 2 + 4); });
  const num = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.15), new THREE.MeshToonMaterial({ map: numT, transparent: true, gradientMap: grad }));
  num.position.set(0.0, 0.22, 0.145); torso.add(num);
  // tay
  for (const sd of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(sd * 0.215, 0.32, 0); torso.add(sh);
    const sl = mesh(new THREE.SphereGeometry(0.07, 10, 8), toon(ch.shirt), true, sh); sl.scale.set(1, 0.9, 1);
    capsuleLimb(sh, 0.046, 0.08, ch.skin, -0.1);
    const el = new THREE.Group(); el.position.y = -0.17; sh.add(el);
    capsuleLimb(el, 0.042, 0.07, ch.skin, -0.07);
    mesh(new THREE.SphereGeometry(0.055, 10, 8), toon(ch.skin), true, el).position.y = -0.15;
    rig.arms.push({ sh, el, sd });
  }
  // đầu to kiểu chibi
  const neck = new THREE.Group(); neck.position.y = 0.4; torso.add(neck); rig.neck = neck;
  const R = 0.25;
  const head = mesh(new THREE.SphereGeometry(R, 26, 20), toon(ch.skin), true, neck); head.position.y = 0.2; rig.head = head;
  for (const sd of [-1, 1]) { const ear = mesh(new THREE.SphereGeometry(0.05, 10, 8), toon(ch.skin), true, head); ear.position.set(sd * R * 0.98, -0.01, -0.01); ear.scale.set(0.6, 1, 0.8); }
  const eyeM = toon('#1a1218'), whiteM = new THREE.MeshBasicMaterial({ color: 0xffffff });
  rig.eyes = [];
  for (const sd of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), eyeM); e.position.set(sd * 0.085, 0.01, R * 0.9); e.scale.set(0.85, 1.15, 0.6); head.add(e);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.012, 6, 6), whiteM); hl.position.set(0.012, 0.016, 0.03); e.add(hl);
    const brow = mesh(new THREE.BoxGeometry(0.07, 0.016, 0.02), toon(ch.hair === '#e8e4dc' ? '#bdb6aa' : ch.hair), false, head); brow.position.set(sd * 0.085, 0.075, R * 0.93); brow.rotation.z = -sd * 0.12;
    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.03, 10), new THREE.MeshBasicMaterial({ color: 0xff8a8a, transparent: true, opacity: 0.45 })); blush.position.set(sd * 0.14, -0.06, R * 0.88); blush.rotation.y = sd * 0.5; head.add(blush);
    rig.eyes.push(e);
  }
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), toon('#7a2a2a')); mouth.position.set(0, -0.09, R * 0.93); mouth.scale.set(1.2, 0.35, 0.5); head.add(mouth); rig.mouth = mouth;
  buildHair(head, ch, R);
  rig.tail = head.userData.tail || null;
  // đốm bóng dưới chân (giúp đọc độ cao khi nhảy, kể cả lúc tắt bóng đổ)
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.32, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.012; rig.blob = blob;
  // sao choáng
  rig.stars = new THREE.Group(); rig.stars.position.y = 1.45;
  for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.05), new THREE.MeshBasicMaterial({ color: 0xffe66b, toneMapped: false })); rig.stars.add(s); }
  rig.stars.visible = false; root.add(rig.stars);
  return rig;
}

// góc khớp đích -> làm mượt
function setJ(o, axis, v, k, dt) { o.rotation[axis] = damp(o.rotation[axis], v, k, dt); }
function animChar(rig, p, s, dt, t) {
  const face = p.face, ground = p.ground;
  rig.root.position.set(p.rx, p.ry, rig.z);
  rig.blob.position.set(p.rx, 0.012, rig.z);
  const hgt = Math.max(0, p.ry); rig.blob.scale.setScalar(clamp(1 - hgt * 0.35, 0.4, 1)); rig.blob.material.opacity = 0.28 * clamp(1 - hgt * 0.4, 0.3, 1);
  const baseYaw = face > 0 ? Math.PI / 2 - 0.5 : -(Math.PI / 2 - 0.5);
  if (p.stun > 0) rig.spin += dt * 14; else rig.spin = damp(rig.spin, Math.round(rig.spin / TAU) * TAU, 10, dt);
  rig.yaw.rotation.y = baseYaw + rig.spin;
  rig.stars.visible = p.stun > 0;
  if (p.stun > 0) rig.stars.children.forEach((st, k) => { const a = t * 6 + k * TAU / 4; st.position.set(Math.cos(a) * 0.3, Math.sin(t * 9 + k) * 0.04, Math.sin(a) * 0.3); st.rotation.y = t * 8; });

  const rel = p.vx * face, sp = Math.abs(p.vx), runA = ground ? clamp(sp / 330, 0, 1.3) : 0;
  rig.ph += dt * sp / 330 * 12 * (rel >= 0 ? 1 : -1);
  const S = Math.sin(rig.ph), Cc = Math.cos(rig.ph);
  const K = 22; // độ bám khớp
  // mặc định: đứng / chạy
  let hipL = -S * 0.85 * runA, hipR = S * 0.85 * runA, kneeL = Math.max(0, Cc) * 1.1 * runA + 0.08, kneeR = Math.max(0, -Cc) * 1.1 * runA + 0.08;
  let shL = S * 0.8 * runA, shR = -S * 0.8 * runA, shZ = 0.12, elb = -0.5 - 0.4 * runA, lean = clamp(rel / 330, -1, 1.3) * 0.16;
  let bodyY = 0.5 + Math.abs(S) * 0.045 * runA - 0.015 * (1 - runA) * (1 + Math.sin(t * 3.2)) * 0.5;
  let neckX = 0, mouthO = 0.35, armUp = 0;
  if (!ground) { hipL = -0.55; hipR = -0.15; kneeL = 1.1; kneeR = 0.7; shZ = 0.9; elb = -0.3; }
  if (p.dashT > 0) { lean = 0.42 * Math.sign(rel || 1); shL = 0.9; shR = 0.9; elb = -0.2; hipL = -0.9; hipR = 0.7; kneeL = 0.4; kneeR = 1.2; }
  if (p.celebrate > 0) { armUp = 1; shL = shR = -2.9 + Math.sin(t * 14) * 0.25; shZ = 0.35; elb = -0.15; mouthO = 1.4; bodyY += Math.abs(Math.sin(t * 9)) * 0.08; }
  if (p.sad > 0) { neckX = 0.45; shL = shR = 0.1; shZ = 0.05; elb = -0.1; mouthO = 0.2; lean = 0.18; }
  if (p.headT > 0) neckX = -0.45;
  let kickK = 30;
  if (p.kickT > 0) {
    const k = clamp(1 - p.kickT / 0.24, 0, 1), e = 1 - Math.pow(1 - Math.min(1, k * 1.7), 3);
    mouthO = 1.1;
    if (p.kickAir) {
      hipR = lerp(0.6, -2.7, e); kneeR = lerp(1.2, 0.15, e); hipL = 0.7; kneeL = 1.3; lean = -0.65 * e; shZ = 1.1; shL = -0.6; shR = 0.6; elb = -0.3;
    } else {
      hipR = lerp(0.55, -1.55, e); kneeR = lerp(1.0, 0.12, e); hipL = 0.1; kneeL = 0.2; lean = -0.2 * e; shZ = 0.75; shL = -0.4; shR = 0.5; elb = -0.4;
    }
    kickK = 60;
  }
  // người phát cầu: tay trái cầm cầu đưa ra trước
  const serving = s.phase === 'serve' && s.server === p.i;
  setJ(rig.legs[0].hip, 'x', hipL, K, dt); setJ(rig.legs[0].knee, 'x', kneeL, K, dt);
  setJ(rig.legs[1].hip, 'x', hipR, kickK, dt); setJ(rig.legs[1].knee, 'x', kneeR, kickK, dt);
  setJ(rig.arms[0].sh, 'x', serving ? -1.25 : shL, K, dt); setJ(rig.arms[1].sh, 'x', shR, K, dt);
  for (const a of rig.arms) { setJ(a.sh, 'z', a.sd * (armUp ? 0.35 : shZ), K, dt); setJ(a.el, 'x', serving && a.sd < 0 ? -0.3 : elb, K, dt); }
  setJ(rig.body, 'x', lean, 14, dt);
  rig.body.position.y = damp(rig.body.position.y, bodyY, 30, dt);
  // nhìn theo quả cầu
  const b = s.ball, dx = (b.rx - p.rx) * face, dy = b.ry - (p.ry + 1.1);
  const lookY = clamp(Math.atan2(dy, Math.max(0.3, Math.abs(dx))) * 0.5, -0.3, 0.5);
  setJ(rig.neck, 'x', neckX - lookY, 12, dt);
  // chớp mắt
  rig.blink -= dt; if (rig.blink < 0) rig.blink = 1.5 + Math.random() * 3;
  const bl = rig.blink < 0.09 ? 0.15 : 1; rig.eyes.forEach(e => (e.scale.y = 1.15 * bl));
  rig.mouth.scale.y = damp(rig.mouth.scale.y, 0.35 * mouthO, 20, dt);
  if (rig.tail) rig.tail.rotation.x = 0.5 + Math.sin(t * 6) * 0.12 - clamp(p.vy / 1200, -0.5, 0.5) + lean;
}

// ================= QUẢ CẦU =================
function buildShuttle() {
  const g = new THREE.Group();
  const inner = new THREE.Group(); g.add(inner); inner.scale.setScalar(2.1);
  const cork = mesh(new THREE.SphereGeometry(0.038, 16, 12, 0, TAU, Math.PI * 0.4, Math.PI * 0.6), toon('#fbf8f0'), true, inner); cork.rotation.x = 0;
  const base = mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.02, 16), toon('#d8261b'), true, inner); base.position.y = 0.012;
  const featherT = canvasTex(128, 64, (c, w, h) => {
    c.fillStyle = '#fffdf6'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(120,110,100,0.5)'; c.lineWidth = 2; for (let x = 0; x < w; x += 8) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    c.fillStyle = '#2aa58f'; c.fillRect(0, h * 0.62, w, h * 0.1); c.fillStyle = '#e23b2e'; c.fillRect(0, h * 0.75, w, h * 0.08);
  });
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.03, 0.12, 18, 1, true), new THREE.MeshToonMaterial({ map: featherT, gradientMap: grad, side: THREE.DoubleSide }));
  skirt.position.y = 0.08; skirt.castShadow = true; inner.add(skirt);
  const so = new THREE.Mesh(skirt.geometry, outlineMat); skirt.add(so);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  glow.scale.setScalar(0.6); g.add(glow);
  g.userData = { inner, glow };
  return g;
}
const glowTex = canvasTex(64, 64, (g, w, h) => {
  const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});

// vệt bay: dải băng mỏng hướng về camera
class Trail {
  constructor(n) {
    this.n = n; this.pts = []; this.w = 0; this.col = new THREE.Color(1, 1, 1);
    const geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 2 * 3); this.cols = new Float32Array(n * 2 * 4);
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.cols, 4));
    const idx = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    geo.setIndex(idx);
    this.mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }));
    this.mesh.frustumCulled = false;
  }
  push(x, y, z, width) { this.pts.unshift([x, y, z]); if (this.pts.length > this.n) this.pts.pop(); this.w = width; }
  clear() { this.pts.length = 0; }
  update(strength) {
    const P = this.pts, n = this.n;
    for (let i = 0; i < n; i++) {
      const p = P[Math.min(i, P.length - 1)] || [0, -10, 0], q = P[Math.min(i + 1, P.length - 1)] || p;
      let tx = p[0] - q[0], ty = p[1] - q[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
      const f = 1 - i / n, w = this.w * f;
      this.pos.set([p[0] - ty * w, p[1] + tx * w, p[2], p[0] + ty * w, p[1] - tx * w, p[2]], i * 6);
      const a = i < P.length ? f * f * strength : 0;
      for (let k = 0; k < 2; k++) this.cols.set([this.col.r, this.col.g, this.col.b, a], i * 8 + k * 4);
    }
    this.mesh.geometry.attributes.position.needsUpdate = true; this.mesh.geometry.attributes.color.needsUpdate = true;
  }
}

// ================= HẠT HIỆU ỨNG =================
class Particles {
  constructor(max, additive) {
    this.max = max; this.i = 0;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(max * 3); this.col = new Float32Array(max * 3); this.al = new Float32Array(max); this.sz = new Float32Array(max);
    this.vel = new Float32Array(max * 3); this.life = new Float32Array(max); this.ml = new Float32Array(max); this.gr = new Float32Array(max); this.s0 = new Float32Array(max); this.a0 = new Float32Array(max); this.dr = new Float32Array(max);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('pcol', new THREE.BufferAttribute(this.col, 3));
    g.setAttribute('alpha', new THREE.BufferAttribute(this.al, 1));
    g.setAttribute('size', new THREE.BufferAttribute(this.sz, 1));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: 400 } },
      vertexShader: 'attribute vec3 pcol; attribute float alpha; attribute float size; uniform float uScale; varying vec3 vC; varying float vA;\nvoid main(){ vC=pcol; vA=alpha; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=size*uScale/max(0.1,-mv.z); gl_Position=projectionMatrix*mv; }',
      fragmentShader: 'varying vec3 vC; varying float vA;\nvoid main(){ vec2 c=gl_PointCoord-0.5; float d=length(c); if(d>0.5) discard; gl_FragColor=vec4(vC, vA*smoothstep(0.5,0.25,d)); }',
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false;
  }
  setScale(hpx) { this.mat.uniforms.uScale.value = hpx / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)); }
  spawn(x, y, z, vx, vy, vz, col, size, life, grav, alpha, drag) {
    const i = this.i; this.i = (this.i + 1) % this.max;
    this.pos.set([x, y, z], i * 3); this.vel.set([vx, vy, vz], i * 3);
    const c = col instanceof THREE.Color ? col : new THREE.Color(col);
    this.col.set([c.r, c.g, c.b], i * 3);
    this.life[i] = life; this.ml[i] = life; this.gr[i] = grav; this.s0[i] = size; this.a0[i] = alpha == null ? 1 : alpha; this.dr[i] = drag == null ? 2 : drag;
  }
  burst(x, y, z, col, n, spd, size, o) {
    o = o || {};
    for (let k = 0; k < n; k++) {
      const a = Math.random() * TAU, e = (Math.random() - 0.3) * Math.PI, v = spd * (0.4 + Math.random() * 0.6);
      this.spawn(x, y, z, Math.cos(a) * Math.cos(e) * v, Math.abs(Math.sin(e)) * v * (o.up || 1) + (o.lift || 0), Math.sin(a) * Math.cos(e) * v * 0.6,
        Array.isArray(col) ? pick(col) : col, size * (0.6 + Math.random() * 0.6), (o.life || 0.5) * (0.6 + Math.random() * 0.6), o.grav == null ? -4 : o.grav, o.alpha, o.drag);
    }
  }
  update(dt) {
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) { this.al[i] = 0; continue; }
      this.life[i] -= dt;
      const j = i * 3, d = Math.exp(-this.dr[i] * dt);
      this.vel[j] *= d; this.vel[j + 2] *= d; this.vel[j + 1] = this.vel[j + 1] * d + this.gr[i] * dt;
      this.pos[j] += this.vel[j] * dt; this.pos[j + 1] += this.vel[j + 1] * dt; this.pos[j + 2] += this.vel[j + 2] * dt;
      if (this.pos[j + 1] < 0.02) { this.pos[j + 1] = 0.02; this.vel[j + 1] *= -0.3; }
      const f = clamp(this.life[i] / this.ml[i], 0, 1);
      this.al[i] = this.a0[i] * Math.min(1, f * 2.5); this.sz[i] = this.s0[i] * (0.5 + 0.5 * f);
    }
    const a = this.pts.geometry.attributes; a.position.needsUpdate = a.alpha.needsUpdate = a.size.needsUpdate = a.pcol.needsUpdate = true;
  }
}
const dust = new Particles(700, false), sparks = new Particles(700, true);
const parts = [dust, sparks];
scene.add(dust.pts, sparks.pts);

// ================= ĐIỀU KHIỂN =================
const keys = {}, tapped = new Map(), touchK = { l: 0, r: 0, j: 0, k: 0, s: 0, d: 0 };
const BLOCK = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
addEventListener('keydown', e => {
  keys[e.code] = true; if (!e.repeat) tapped.set(e.code, performance.now());
  if (BLOCK.includes(e.code) && state !== 'menu') e.preventDefault();
  if (!e.repeat) onKey(e.code);
  AUD.init();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; if (state === 'match') setPause(true); });
const any = (...c) => (c.some(k => keys[k] || performance.now() - (tapped.get(k) || -1e9) < 60) ? 1 : 0);
function pad() {
  const gp = navigator.getGamepads ? navigator.getGamepads()[0] : null; if (!gp) return null;
  const b = n => (gp.buttons[n] && gp.buttons[n].pressed ? 1 : 0), ax = gp.axes[0] || 0;
  return { l: ax < -0.4 || b(14) ? 1 : 0, r: ax > 0.4 || b(15) ? 1 : 0, j: b(0) || b(12) ? 1 : 0, k: b(2) || b(1) ? 1 : 0, s: b(3) || b(5) || b(7) ? 1 : 0, d: b(4) || b(6) ? 1 : 0 };
}
function readInput() {
  const i = {
    l: any('KeyA', 'ArrowLeft'), r: any('KeyD', 'ArrowRight'), j: any('KeyW', 'ArrowUp'),
    k: any('KeyJ', 'Space', 'KeyF', 'KeyX'), s: any('KeyK', 'KeyG', 'KeyC'), d: any('KeyL', 'ShiftLeft', 'ShiftRight', 'KeyS', 'KeyZ'),
  };
  for (const k in touchK) i[k] |= touchK[k];
  const p = pad(); if (p) for (const k in i) i[k] |= p[k];
  return i;
}
document.querySelectorAll('#touch .tb').forEach(el => {
  const k = el.dataset.k;
  const on = e => { e.preventDefault(); AUD.init(); touchK[k] = 1; el.classList.add('on'); };
  const off = e => { e.preventDefault(); touchK[k] = 0; el.classList.remove('on'); };
  el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off);
});

// ================= TRẬN ĐẤU =================
let state = 'menu', M = null;
let rigs = [], shuttle = null, trail = null, ballBlob = null, hintRing = null, ballLight = null, netObj = null;

function clearMatchObjects() {
  rigs.forEach(r => { scene.remove(r.root); scene.remove(r.blob); });
  rigs = [];
}
function startMatch(cfg, demo) {
  clearMatchObjects();
  const s = SIM.createMatch({ players: cfg.players, target: cfg.target || 7, wind: 0, firstServe: Math.random() < 0.5 ? 0 : 1 });
  M = { s, demo, cfg, acc: 0, prev: null, slow: 0, hitstop: 0, shake: 0, zoom: 0, excite: 0, overT: 0, shown: false, me: demo ? -1 : 0, camX: 0 };
  s.players.forEach(p => {
    const rig = buildChar(p.char);
    const n = SIM.teamOf(s, p.team).length;
    rig.z = n > 1 ? (p.role === 0 ? 0.45 : -0.45) : 0;
    scene.add(rig.root, rig.blob); rigs.push(rig);
  });
  trail.clear();
  // HUD
  const nm = t => {
    const ps = SIM.teamOf(s, t);
    if (!demo && t === 0) return ps.length > 1 ? 'BẠN & ' + CHARS[ps[1].char].name.toUpperCase() : 'BẠN · ' + CHARS[ps[0].char].name.toUpperCase();
    return ps.map(p => CHARS[p.char].name.toUpperCase()).join(' & ');
  };
  $('nm0').textContent = nm(0); $('nm1').textContent = nm(1);
  $('tgt').textContent = 'ĐẾN ' + s.target;
  $('hud').classList.toggle('hidden', demo);
  $('touch').classList.toggle('hidden', demo || !isTouch);
  tagEl.style.display = demo ? 'none' : '';
}
function newGame() {
  const pool = Object.keys(CHARS).filter(k => k !== opts.me && k !== opts.foe);
  const players = [{ char: opts.me, team: 0 }];
  if (opts.two) players.push({ char: pick(pool), team: 0, ai: true, diff: Math.max(1, opts.diff) });
  players.push({ char: opts.foe, team: 1, ai: true, diff: opts.diff });
  if (opts.two) players.push({ char: pick(pool.filter(k => k !== players[1].char)), team: 1, ai: true, diff: opts.diff });
  startMatch({ players, target: 7 }, false);
  state = 'match';
  AUD.music('match'); AUD.crowdIdle(true);
}
function startDemo() {
  const ks = Object.keys(CHARS).filter(k => k !== 'bay');
  const a = pick(ks), b = pick(ks.filter(k => k !== a));
  startMatch({ players: [{ char: a, team: 0, ai: true, diff: 2 }, { char: b, team: 1, ai: true, diff: 2 }], target: 7 }, true);
}

const SAY = { smash: ['ĐẬP!', 'BÙM!', 'CẮM!', 'SẤM SÉT!'], rally: ['Pha cầu dài!', 'Quá đỉnh!', 'Căng như dây đàn!'], save: ['Cứu!', 'Đỡ đẹp!'] };
function handleEvents(evs) {
  const s = M.s, b = s.ball, quiet = M.demo && state !== 'menu' ? true : M.demo;
  for (const e of evs) {
    const p = e.p != null ? s.players[e.p] : null;
    const bx = WX(b.x), by = WY(b.y);
    switch (e.k) {
      case 'kick': {
        const sm = e.type === 'smash';
        if (!quiet) sm ? AUD.S.smash() : AUD.S.kick(e.power);
        sparks.burst(bx, by, 0, '#ffffff', sm ? 26 : 10, sm ? 5 : 2.4, sm ? 0.09 : 0.06, { life: 0.35, grav: -2 });
        if (sm) {
          M.shake = 0.22; M.hitstop = quiet ? 0 : 0.07; M.slow = quiet ? 0 : 0.3; M.zoom = 1; M.excite = Math.min(1, M.excite + 0.6);
          floatText(bx, by + 0.3, pick(SAY.smash), '#ffd34d', 40);
          if (!quiet) AUD.cheer(0.6);
          sparks.burst(bx, by, 0, ['#ffd34d', '#ffffff'], 30, 6, 0.08, { life: 0.4, grav: 0 });
        }
        break;
      }
      case 'header': if (!quiet) AUD.S.header(); sparks.burst(bx, by, 0, '#ffffff', 8, 2, 0.06, { life: 0.3 }); floatText(bx, by + 0.3, 'Đánh đầu!', '#9fe8ff', 24); break;
      case 'swing': if (!quiet) AUD.S.swing(); break;
      case 'jump': if (!quiet) AUD.S.jump(); if (p) dust.burst(WX(p.x), 0.05, 0, '#e8d2b8', 5, 1.2, 0.12, { life: 0.5, grav: 0.4, alpha: 0.6 }); break;
      case 'land': if (!quiet) AUD.S.land(); if (p) dust.burst(WX(p.x), 0.05, rigs[p.i].z, '#e8d2b8', 8, 1.4, 0.13, { life: 0.5, grav: 0.3, alpha: 0.65, up: 0.4 }); break;
      case 'dash': if (!quiet) AUD.S.dash(); if (p) { dust.burst(WX(p.x) - e.dir * 0.2, 0.06, rigs[p.i].z, '#eadac6', 14, 2.2, 0.16, { life: 0.55, grav: 0.4, alpha: 0.7, up: 0.35 }); } break;
      case 'net': if (!quiet) AUD.S.net(); netObj.wob = 1; break;
      case 'serve': if (!quiet) AUD.S.kick(500); if (e.sp) specialFx(p); break;
      case 'special': specialFx(p); break;
      case 'stun': if (!quiet) AUD.S.stun(); floatText(WX(p.x), 1.7, 'Choáng!', '#ffe66b', 24); break;
      case 'shank': floatText(bx, by + 0.3, 'Hỏng!', '#ff8a7a', 26); break;
      case 'whistle': if (!quiet) AUD.S.whistle(); break;
      case 'point': {
        const mine = !M.demo && e.team === 0;
        if (!quiet) { AUD.S.point(M.demo || mine); AUD.cheer(e.rally >= 8 ? 1.2 : 0.7); }
        M.excite = Math.min(1, M.excite + 0.5 + Math.min(0.5, e.rally / 20));
        const col = e.team === 0 ? '#ff6b5e' : '#ffae5e';
        const why = e.reason === 'out' ? 'Cầu ra ngoài' : e.reason === 'touch' ? 'Chạm quá 3 lần' : e.rally >= 10 ? pick(SAY.rally) : 'Cầu chạm đất';
        if (!M.demo) banner(e.matchPt ? 'ĐIỂM QUYẾT ĐỊNH!' : (mine ? 'ĐIỂM!' : 'MẤT ĐIỂM'), why + (e.rally >= 4 ? ' · ' + e.rally + ' chạm' : ''), mine ? '#ffd34d' : col);
        const px = e.x != null ? WX(e.x) : bx;
        sparks.burst(px, 0.1, 0, [col, '#ffffff'], 24, 3, 0.09, { life: 0.6, grav: -3, lift: 1.5 });
        dust.burst(px, 0.05, 0, '#e8d2b8', 14, 1.8, 0.14, { life: 0.6, grav: 0.3, alpha: 0.6, up: 0.3 });
        if (mine || M.demo) confetti(e.team);
        break;
      }
      case 'win': {
        if (!M.demo) { const won = e.team === 0; won ? AUD.S.win() : AUD.S.lose(); banner(won ? 'CHIẾN THẮNG!' : 'THUA RỒI…', '', won ? '#ffd34d' : '#9fb4d8', 2.4); if (won) { confetti(0); confetti(0); } }
        break;
      }
    }
  }
}
function specialFx(p) {
  if (!p) return;
  const ch = CHARS[p.char], col = SPC[ch.sp] || '#ffffff';
  if (!M.demo) { AUD.S.special(); AUD.cheer(1); }
  M.slow = M.demo ? 0 : 0.55; M.zoom = 1.3; M.shake = 0.15; M.excite = 1;
  flash(col, 0.5);
  if (!M.demo) banner(ch.spName.toUpperCase(), ch.name + ' tung tuyệt chiêu', col, 1.4);
  sparks.burst(WX(p.x), WY(p.y) + 0.8, 0, [col, '#ffffff'], 60, 5, 0.12, { life: 0.7, grav: 0 });
}
function confetti(team) {
  const x0 = team === 0 ? -3 : 3;
  for (let k = 0; k < 70; k++) dust.spawn(x0 + (Math.random() - 0.5) * 6, 3.6 + Math.random(), (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, Math.random() * 2, (Math.random() - 0.5), pick(['#e23b2e', '#ffd34d', '#2aa58f', '#3b4fd8', '#f4efe2', '#ff7ab6']), 0.07, 2 + Math.random() * 1.5, -2.2, 1, 1.2);
}

// ---- giao diện nổi ----
const tagsLayer = $('tags');
const tagEl = document.createElement('div'); tagEl.className = 'tag'; tagEl.textContent = 'BẠN'; tagEl.style.color = '#ffd34d'; tagsLayer.appendChild(tagEl);
const ftxts = [];
function floatText(x, y, text, col, size) {
  const el = document.createElement('div'); el.className = 'ftxt'; el.textContent = text; el.style.color = col; el.style.fontSize = size + 'px';
  tagsLayer.appendChild(el); ftxts.push({ el, x, y, t: 0 });
}
let bannerT = 0;
function banner(text, sub, col, dur) {
  const b = $('banner'); b.innerHTML = text + (sub ? '<small>' + sub + '</small>' : ''); b.style.color = col || '#fff';
  b.classList.add('show'); bannerT = dur || 1.3;
}
let flashT = 0;
function flash(col, a) { const f = $('flash'); f.style.background = col; flashT = a; }
const v3 = new THREE.Vector3();
function toScreen(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x * 0.5 + 0.5) * innerWidth, (-v3.y * 0.5 + 0.5) * innerHeight, v3.z < 1]; }

function updateHUD() {
  const s = M.s;
  $('sc0').textContent = s.score[0]; $('sc1').textContent = s.score[1];
  for (const t of [0, 1]) {
    const ps = SIM.teamOf(s, t), p = t === 0 && !M.demo ? s.players[0] : ps[0];
    const m = clamp(p.meter, 0, 1);
    const el = $('mt' + t); el.firstChild.style.width = (m * 100) + '%'; el.classList.toggle('full', m >= 1);
    $('sv' + t).classList.toggle('on', s.serveTeam === t);
  }
  const dots = $('dots').children;
  for (let k = 0; k < 3; k++) dots[k].classList.toggle('on', s.phase === 'rally' && k < s.touch.n);
  $('prompt').classList.toggle('show', !M.demo && s.phase === 'serve' && s.server === 0);
}

// ---- vòng lặp mô phỏng ----
function updateMatch(dt) {
  const s = M.s;
  M.excite = Math.max(0, M.excite - dt * 0.35);
  if (state === 'pause') return;
  if (M.hitstop > 0) { M.hitstop -= dt; return; }
  let ts = 1; if (M.slow > 0) { M.slow -= dt; ts = 0.35; }
  M.acc += dt * ts;
  let n = 0;
  while (M.acc >= C.DT && n < 6) {
    M.prev = { b: [s.ball.x, s.ball.y], p: s.players.map(p => [p.x, p.y]) };
    SIM.step(s, M.demo ? [] : [readInput()], C.DT); tapped.clear();
    handleEvents(s.events); s.events.length = 0;
    M.acc -= C.DT; n++;
  }
  if (n >= 6) M.acc = 0;
  if (s.phase === 'over') {
    M.overT += dt;
    if (M.demo && M.overT > 3) startDemo();
    else if (!M.demo && M.overT > 2.6 && !M.shown) showResult();
  }
}
// vị trí nội suy để vẽ (rx, ry theo đơn vị 3D)
function interp() {
  const s = M.s, P = M.prev, a = clamp(M.acc / C.DT, 0, 1);
  const li = (cur, pr) => (pr != null && Math.abs(cur - pr) < 120 ? pr + (cur - pr) * a : cur);
  s.ball.rx = WX(li(s.ball.x, P && P.b[0])); s.ball.ry = WY(li(s.ball.y, P && P.b[1]));
  s.players.forEach((p, i) => { p.rx = WX(li(p.x, P && P.p[i] && P.p[i][0])); p.ry = WY(li(p.y, P && P.p[i] && P.p[i][1])); });
}

const tmpQ = new THREE.Quaternion(), UP_NEG = new THREE.Vector3(0, -1, 0), dirV = new THREE.Vector3();
function drawWorld(dt, t) {
  const s = M.s, b = s.ball;
  interp();
  rigs.forEach((r, i) => animChar(r, s.players[i], s, dt, t));
  // quả cầu: đầu cầu (đế) luôn hướng theo đường bay
  shuttle.position.set(b.rx, b.ry, b.held >= 0 ? rigs[b.held].z + 0.25 : 0);
  const sp = Math.hypot(b.vx, b.vy);
  if (b.held < 0 && sp > 30) { dirV.set(b.vx, b.vy, 0).normalize(); tmpQ.setFromUnitVectors(UP_NEG, dirV); shuttle.quaternion.slerp(tmpQ, 1 - Math.exp(-dt * 18)); }
  else if (b.held >= 0) shuttle.quaternion.slerp(tmpQ.setFromUnitVectors(UP_NEG, dirV.set(0, -1, 0)), 0.3);
  shuttle.userData.inner.rotation.y += dt * (4 + sp / 80);
  const fxCol = b.fx ? new THREE.Color(SPC[b.fx] || '#fff') : null;
  const gl = shuttle.userData.glow; gl.material.color.set(fxCol || 0xffffff); gl.material.opacity = fxCol ? 0.9 : 0.3; gl.scale.setScalar(fxCol ? 1.2 + Math.sin(t * 20) * 0.1 : 0.55);
  ballLight.position.copy(shuttle.position); ballLight.color.set(fxCol || 0xffffff); ballLight.intensity = damp(ballLight.intensity, fxCol ? 5 : 0, 8, dt);
  if (fxCol && b.held < 0 && Math.random() < 0.8) sparks.spawn(b.rx, b.ry, 0, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6, 0, fxCol, 0.09, 0.4, 0, 0.9, 1);
  // vệt bay
  trail.col.set(fxCol || 0xffffff);
  if (b.held < 0 && s.phase !== 'serve') trail.push(b.rx, b.ry, 0, fxCol ? 0.07 : 0.035); else trail.clear();
  trail.update(fxCol ? 0.9 : clamp(sp / 900, 0, 0.6));
  // cầu ảo ảnh (Rồng Ảo Ảnh)
  decoys.forEach((d, k) => { d.visible = b.decoy > 0 && b.held < 0; if (d.visible) { const off = k ? 1 : -1, m = Math.min(1, b.decoy * 2); d.position.set(b.rx + off * 0.7 * m, b.ry + off * 0.25 * m, 0); d.quaternion.copy(shuttle.quaternion); } });
  // bóng cầu dưới đất + vòng báo điểm rơi
  ballBlob.position.set(b.rx, 0.013, 0); ballBlob.material.opacity = clamp(0.35 - b.ry * 0.05, 0.08, 0.35); ballBlob.scale.setScalar(clamp(0.6 + b.ry * 0.1, 0.6, 1.2));
  hintRing.visible = false;
  if (!M.demo && s.phase === 'rally' && b.held < 0 && !b.fx && b.vy < 200) {
    const path = SIM.predict(b, s.wind), land = path[path.length - 1];
    if (land && land.x < C.NET_X && land.t < 1.4) {
      hintRing.visible = true; hintRing.position.set(WX(land.x), 0.015, 0);
      hintRing.material.opacity = 0.35 + 0.25 * Math.sin(t * 12); hintRing.scale.setScalar(1 + (1 - clamp(land.t / 1.4, 0, 1)) * 0.3);
    }
  }
  // lưới rung
  netObj.wob = Math.max(0, netObj.wob - dt * 2.2);
  const pa = netObj.net.geometry.attributes.position, base = netObj.base;
  if (netObj.wob > 0 || netObj.dirty) {
    for (let i = 0; i < pa.count; i++) { const u = base[i * 3], v = base[i * 3 + 1]; pa.array[i * 3 + 2] = Math.sin(u * 3 + t * 30) * Math.cos(v * 4) * 0.06 * netObj.wob; }
    pa.needsUpdate = true; netObj.dirty = netObj.wob > 0;
  }
}

// ---- camera ----
function updateCamera(dt, t) {
  const s = M.s, b = s.ball;
  const vfov = 30;
  if (window.__camDbg) { const c = window.__camDbg; camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); return; }
  const halfW = 6.35;
  const dist = Math.max(11, halfW / (Math.tan(THREE.MathUtils.degToRad(vfov / 2)) * camera.aspect));
  const menuDrift = state === 'menu' ? Math.sin(t * 0.15) * 1.2 : 0;
  const targetX = clamp((b.rx || 0) * 0.18, -1.2, 1.2) + menuDrift;
  M.camX = damp(M.camX, targetX, 2.2, dt);
  M.zoom = Math.max(0, M.zoom - dt * 1.6);
  const z = Math.min(1, M.zoom);
  const zx = lerp(M.camX, (b.rx || 0), z * 0.25), zy = lerp(1.35, b.ry || 1.35, z * 0.2);
  const d = dist * (1 - z * 0.12);
  M.shake = Math.max(0, M.shake - dt * 1.2);
  const sh = M.shake * (state === 'menu' ? 0 : 1);
  camera.position.set(zx + (Math.random() - 0.5) * sh, 3.3 + (state === 'menu' ? 0.3 : 0) + (Math.random() - 0.5) * sh, d);
  camera.lookAt(zx, zy + 0.35, -0.4);
  if (camera.fov !== vfov) { camera.fov = vfov; camera.updateProjectionMatrix(); }
}

// ---- khung cảnh sống động ----
function animateWorld(dt, t) {
  flags.forEach(f => { f.rotation.x = Math.sin(t * 3 + f.userData.ph) * 0.35; f.rotation.y = Math.sin(t * 2 + f.userData.ph) * 0.2; });
  lanterns.forEach(l => { l.rotation.z = Math.sin(t * 1.3 + l.userData.ph) * 0.08; });
  const ex = M ? M.excite : 0;
  crowd.forEach(c => {
    const hop = ex > 0.25 ? Math.abs(Math.sin(t * 9 + c.ph)) * 0.1 * ex : Math.sin(t * 2 + c.ph) * 0.01;
    c.g.position.y = c.base + hop;
    c.arms.forEach((a, k) => { a.rotation.z = (k ? 1 : -1) * (ex > 0.4 ? 2.6 + Math.sin(t * 12 + c.ph) * 0.3 : 0.15); });
    if (M && M.s) c.g.rotation.y = damp(c.g.rotation.y, clamp((M.s.ball.rx || 0) - c.g.position.x, -1, 1) * 0.35, 2, dt);
  });
  if (cat) { cat.userData.tail.rotation.z = 1.3 + Math.sin(t * 2) * 0.25; cat.scale.y = 1 + Math.sin(t * 1.6) * 0.03; }
}

// ---- tag tên, chữ nổi, banner ----
function updateOverlay(dt) {
  if (M && !M.demo && rigs[0]) {
    const p = M.s.players[0]; const [x, y, ok] = toScreen(p.rx, p.ry + 1.65, rigs[0].z);
    tagEl.style.display = ok ? '' : 'none'; tagEl.style.left = x + 'px'; tagEl.style.top = y + 'px';
  }
  for (let i = ftxts.length - 1; i >= 0; i--) {
    const f = ftxts[i]; f.t += dt;
    const [x, y] = toScreen(f.x, f.y + f.t * 0.8, 0);
    f.el.style.left = x + 'px'; f.el.style.top = y + 'px'; f.el.style.opacity = clamp(1.6 - f.t * 1.6, 0, 1);
    f.el.style.transform = `translate(-50%,-50%) scale(${f.t < 0.12 ? 0.6 + f.t * 4 : 1})`;
    if (f.t > 1.1) { f.el.remove(); ftxts.splice(i, 1); }
  }
  if (bannerT > 0) { bannerT -= dt; if (bannerT <= 0) $('banner').classList.remove('show'); }
  if (flashT > 0) { flashT = Math.max(0, flashT - dt * 1.6); $('flash').style.opacity = flashT * 0.6; }
}

// ================= MENU / KẾT QUẢ =================
function buildMenu() {
  const mk = (gid, key, foe) => {
    const g = $(gid); g.innerHTML = '';
    for (const k of Object.keys(CHARS)) {
      const ch = CHARS[k], d = document.createElement('div');
      d.className = 'ch' + (foe ? ' foe' : '') + (opts[key] === k ? ' sel' : '');
      d.innerHTML = `<div class="sw" style="background:${ch.shirt};color:${ch.trim}">${ch.num}</div><div class="n">${ch.name}</div><div class="t">${ch.spName}</div>`;
      d.onclick = () => { opts[key] = k; persist(); AUD.init(); AUD.S.click(); mk(gid, key, foe); };
      g.appendChild(d);
    }
  };
  mk('gMe', 'me', false); mk('gFoe', 'foe', true);
  const optRow = (id, list, key) => {
    const r = $(id); r.innerHTML = '';
    list.forEach(([v, label]) => {
      const d = document.createElement('div'); d.className = 'opt' + (opts[key] === v ? ' sel' : ''); d.textContent = label;
      d.onclick = () => { opts[key] = v; persist(); AUD.init(); AUD.S.click(); optRow(id, list, key); if (key === 'gfx') applyGfx(); };
      r.appendChild(d);
    });
  };
  optRow('oDiff', [[0, 'Dễ'], [1, 'Thường'], [2, 'Khó'], [3, 'Huyền thoại']], 'diff');
  optRow('oMode', [[false, '1 đấu 1'], [true, '2 đấu 2']], 'two');
  optRow('oGfx', [['high', 'Cao'], ['low', 'Thấp']], 'gfx');
}
function show(id, on) { $(id).classList.toggle('hidden', !on); }
function goMenu() {
  state = 'menu'; show('menu', true); show('pause', false); show('res', false);
  $('prompt').classList.remove('show'); $('banner').classList.remove('show');
  startDemo(); AUD.music('menu');
}
function setPause(on) {
  if (on && state === 'match') { state = 'pause'; show('pause', true); }
  else if (!on && state === 'pause') { state = 'match'; show('pause', false); }
}
function onKey(code) {
  if (code === 'Escape' || code === 'KeyP') { if (state === 'match') setPause(true); else if (state === 'pause') setPause(false); }
  if ((code === 'Enter' || code === 'Space') && state === 'menu') { $('go').click(); }
}
function showResult() {
  M.shown = true; state = 'result';
  const s = M.s, won = s.winner === 0;
  $('resT').textContent = won ? 'CHIẾN THẮNG!' : 'THUA RỒI…'; $('resT').style.color = won ? '#ffd34d' : '#9fb4d8';
  $('resS').textContent = s.score[0] + ' – ' + s.score[1];
  const st = s.stats;
  $('resSt').innerHTML = `<span></span><b>BẠN</b><b>ĐỐI THỦ</b>
    <span>Cú đập</span><b>${st.smash[0]}</b><b>${st.smash[1]}</b>
    <span>Tuyệt chiêu</span><b>${st.special[0]}</b><b>${st.special[1]}</b>
    <span>Pha cầu dài nhất</span><b style="grid-column:span 2">${st.longest} chạm</b>`;
  show('res', true); $('touch').classList.add('hidden'); $('prompt').classList.remove('show');
}
$('go').onclick = () => { AUD.init(); AUD.S.click(); show('menu', false); newGame(); };
$('resume').onclick = () => setPause(false);
$('quit').onclick = () => goMenu();
$('again').onclick = () => { show('res', false); newGame(); };
$('toMenu').onclick = () => goMenu();

// ================= KHỞI ĐỘNG =================
let decoys = [];
async function boot() {
  try { await Promise.race([document.fonts.load('800 40px "Baloo 2"'), new Promise(r => setTimeout(r, 2500))]); } catch (e) { /* dùng font dự phòng */ }
  buildGround(); buildHouses(); buildWires(); buildProps(); buildCrowd();
  netObj = buildNet();
  shuttle = buildShuttle(); scene.add(shuttle);
  decoys = [0, 1].map(() => { const d = buildShuttle(); d.traverse(o => { if (o.material && o.material !== outlineMat) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.45; } }); scene.add(d); return d; });
  trail = new Trail(26); scene.add(trail.mesh);
  ballBlob = new THREE.Mesh(new THREE.CircleGeometry(0.12, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }));
  ballBlob.rotation.x = -Math.PI / 2; scene.add(ballBlob);
  hintRing = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.28, 32), new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }));
  hintRing.rotation.x = -Math.PI / 2; scene.add(hintRing);
  ballLight = new THREE.PointLight(0xffffff, 0, 4, 2); scene.add(ballLight);
  // nhà tĩnh: không cần cập nhật ma trận mỗi khung
  world.traverse(o => { if (!flags.includes(o) && !lanterns.includes(o) && !crowd.some(c => c.g === o || c.arms.includes(o)) && o !== cat && !(cat && o === cat.userData.tail)) { o.updateMatrix(); } });
  applyGfx(); buildMenu(); startDemo();
  $('loading').remove();
  let last = performance.now();
  renderer.setAnimationLoop(now => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = now / 1000;
    AUD.tick(dt);
    if (M) { updateMatch(dt); drawWorld(dt, t); updateCamera(dt, t); if (!M.demo) updateHUD(); }
    for (const p of parts) p.update(dt);
    animateWorld(dt, t);
    updateOverlay(dt);
    if (composer && opts.gfx === 'high') composer.render(); else renderer.render(scene, camera);
  });
  window.__c3 = { get M() { return M; }, get state() { return state; }, newGame, goMenu, opts, renderer, scene };
}
addEventListener('error', e => { const l = $('loading'); if (l) l.textContent = 'Lỗi: ' + e.message; });
boot();
