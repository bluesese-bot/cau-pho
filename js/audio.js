/* CẦU PHỐ — âm thanh tổng hợp bằng WebAudio (không dùng file ngoài). */
(function (root) {
'use strict';
let ctx = null, master, sfxBus, musBus, noiseBuf, musicOn = false, musicTimer = 0, step = 0, crowdNode = null, crowdGain = null;
const vol = { sfx: 0.8, music: 0.45 };

function init() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(master);
  sfxBus = ctx.createGain(); sfxBus.gain.value = vol.sfx; sfxBus.connect(comp);
  musBus = ctx.createGain(); musBus.gain.value = vol.music * 0.5; musBus.connect(comp);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // tiếng đám đông nền
  crowdNode = ctx.createBufferSource(); crowdNode.buffer = noiseBuf; crowdNode.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 0.6;
  crowdGain = ctx.createGain(); crowdGain.gain.value = 0;
  crowdNode.connect(bp); bp.connect(crowdGain); crowdGain.connect(sfxBus); crowdNode.start();
}
function setVol(k, v) { vol[k] = v; if (!ctx) return; if (k === 'sfx') sfxBus.gain.value = v; else musBus.gain.value = v * 0.5; }
function tone(f, dur, type, g, slide, delay, bus) {
  if (!ctx) return;
  const t = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), a = ctx.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
  a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g || 0.3, t + 0.008); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(a); a.connect(bus || sfxBus); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, f, q, g, type, delay, fEnd) {
  if (!ctx) return;
  const t = ctx.currentTime + (delay || 0), s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), a = ctx.createGain();
  s.buffer = noiseBuf; fl.type = type || 'bandpass'; fl.frequency.setValueAtTime(f, t); if (fEnd) fl.frequency.exponentialRampToValueAtTime(fEnd, t + dur); fl.Q.value = q || 1;
  a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g || 0.3, t + 0.01); a.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(a); a.connect(sfxBus); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
const S = {
  kick(p) { const k = Math.min(1, (p || 600) / 1400); tone(150 + k * 60, 0.09, 'sine', 0.55, 60); noise(0.05, 2400, 1.2, 0.25 + k * 0.2); },
  smash() { tone(120, 0.16, 'sine', 0.7, 45); noise(0.12, 1800, 0.8, 0.5); noise(0.25, 5000, 0.5, 0.15, 'highpass'); },
  header() { tone(220, 0.07, 'triangle', 0.4, 120); noise(0.04, 1200, 1, 0.2); },
  swing() { noise(0.1, 900, 1.5, 0.06, 'bandpass', 0, 2600); },
  dash() { noise(0.16, 700, 1.2, 0.16, 'bandpass', 0, 2200); tone(200, 0.08, 'sine', 0.06, 340); },
  jump() { tone(260, 0.08, 'sine', 0.08, 420); },
  land() { noise(0.05, 300, 1, 0.12, 'lowpass'); },
  net() { noise(0.18, 600, 3, 0.25); tone(90, 0.12, 'sine', 0.2); },
  whistle() { tone(2100, 0.32, 'sine', 0.22); tone(2160, 0.32, 'sine', 0.12); tone(2100, 0.08, 'square', 0.04, null, 0.3); },
  point(good) { if (good) { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.22, null, i * 0.07)); } else { tone(330, 0.2, 'triangle', 0.2, 250); tone(247, 0.3, 'triangle', 0.18, 200, 0.15); } },
  special() { noise(0.6, 400, 0.7, 0.35, 'bandpass', 0, 4000); tone(180, 0.5, 'sawtooth', 0.12, 900); tone(90, 0.4, 'sine', 0.4, 40, 0.05); },
  stun() { tone(880, 0.25, 'square', 0.06, 440); tone(1320, 0.2, 'square', 0.04, 660, 0.08); },
  click() { tone(660, 0.05, 'triangle', 0.15); },
  hover() { tone(990, 0.03, 'sine', 0.05); },
  text() { tone(700 + Math.random() * 200, 0.025, 'square', 0.025); },
  win() { [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.24, null, i * 0.12)); cheer(1.4); },
  lose() { [392, 349, 311, 262].forEach((f, i) => tone(f, 0.35, 'triangle', 0.18, null, i * 0.22)); },
  gong() { tone(110, 2.2, 'sine', 0.5, 95); tone(220, 1.6, 'sine', 0.2, 190); tone(331, 1.2, 'sine', 0.1); noise(0.3, 400, 1, 0.1); },
};
function cheer(level) { if (!ctx) return; const t = ctx.currentTime; crowdGain.gain.cancelScheduledValues(t); crowdGain.gain.setValueAtTime(crowdGain.gain.value, t); crowdGain.gain.linearRampToValueAtTime(0.12 * level, t + 0.15); crowdGain.gain.linearRampToValueAtTime(0.018, t + 1.8); }
function crowdIdle(on) { if (!ctx) return; crowdGain.gain.setTargetAtTime(on ? 0.018 : 0, ctx.currentTime, 0.4); }

// nhạc nền: điệu ngũ cung vui, kiểu nhạc phố
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
const SONGS = {
  menu:  { bpm: 96,  root: 57, lead: [0, 2, 4, 2, 5, 4, 2, -1, 3, 4, 2, 0, 1, 2, 0, -1], bass: [0, 0, 5, 5, 3, 3, 4, 4], wave: 'triangle' },
  match: { bpm: 128, root: 55, lead: [5, -1, 4, 5, 7, 5, 4, 2, 4, -1, 2, 4, 5, 4, 2, 0], bass: [0, 0, 3, 3, 5, 5, 4, 4], wave: 'square' },
  story: { bpm: 80,  root: 52, lead: [4, -1, 2, -1, 3, 2, 0, -1, 2, -1, 1, -1, 0, -1, -1, -1], bass: [0, 0, 5, 5, 3, 3, 4, 4], wave: 'sine' },
  final: { bpm: 140, root: 53, lead: [7, 5, 7, 8, 7, 5, 4, 5, 4, 2, 4, 5, 7, -1, 7, 9], bass: [0, 0, 5, 5, 3, 3, 4, 2], wave: 'sawtooth' },
};
let song = null;
function music(name) {
  song = SONGS[name] || null; step = 0; musicOn = !!song;
}
function tick(dt) {
  if (!ctx || !musicOn || !song || vol.music <= 0.001) return;
  musicTimer -= dt;
  const spb = 60 / song.bpm / 2;
  while (musicTimer <= 0) {
    musicTimer += spb;
    const L = song.lead[step % song.lead.length];
    const mf = n => 440 * Math.pow(2, (n - 69) / 12);
    if (L >= 0) tone(mf(song.root + 12 + SCALE[L % SCALE.length]), spb * 1.6, song.wave, song.wave === 'square' || song.wave === 'sawtooth' ? 0.05 : 0.1, null, 0, musBus);
    if (step % 2 === 0) { const B = song.bass[(step >> 1) % song.bass.length]; tone(mf(song.root - 12 + SCALE[B]), spb * 1.8, 'triangle', 0.16, null, 0, musBus); }
    if (song.bpm >= 120) { if (step % 4 === 0) { tone(70, 0.12, 'sine', 0.25, 40, 0, musBus); } if (step % 4 === 2) { noise(0.06, 6000, 0.7, 0.05, 'highpass'); } }
    else if (step % 8 === 4) noise(0.04, 3000, 1, 0.04, 'bandpass');
    step++;
  }
}
root.AUD = { init, S, cheer, crowdIdle, music, tick, setVol, vol, get ready() { return !!ctx; } };
})(window);
