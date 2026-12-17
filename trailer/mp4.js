/* Bộ đóng gói MP4 tối giản (H.264 + AAC, moov đặt trước để phát ngay khi tải). */
(function (root) {
'use strict';
const enc = new TextEncoder();
function u32(n) { return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]; }
function u16(n) { return [(n >> 8) & 255, n & 255]; }
function str(s) { return Array.from(enc.encode(s)); }
function cat(parts) { // parts: mảng số hoặc Uint8Array
  let n = 0; for (const p of parts) n += p.length;
  const out = new Uint8Array(n); let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}
function box(type, ...parts) {
  const body = cat(parts.map(p => (p instanceof Uint8Array ? p : new Uint8Array(p))));
  return cat([new Uint8Array([...u32(body.length + 8), ...str(type)]), body]);
}
function full(type, ver, flags, ...parts) { return box(type, [ver, (flags >> 16) & 255, (flags >> 8) & 255, flags & 255], ...parts); }
const MATRIX = [...u32(0x10000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x10000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x40000000)];

function stbl(entry, samples, chunkOffset, keyframes) {
  // stts gộp các khoảng thời lượng giống nhau
  const runs = [];
  for (const s of samples) { const r = runs[runs.length - 1]; if (r && r[1] === s.dur) r[0]++; else runs.push([1, s.dur]); }
  const parts = [
    full('stsd', 0, 0, u32(1), entry),
    full('stts', 0, 0, u32(runs.length), ...runs.map(r => [...u32(r[0]), ...u32(r[1])])),
  ];
  const cto = samples.some(s => s.cto);
  if (cto) parts.push(full('ctts', 0, 0, u32(samples.length), ...samples.map(s => [...u32(1), ...u32(s.cto || 0)])));
  if (keyframes) { const ks = []; samples.forEach((s, i) => { if (s.key) ks.push(i + 1); }); parts.push(full('stss', 0, 0, u32(ks.length), ...ks.map(u32))); }
  parts.push(full('stsc', 0, 0, u32(1), u32(1), u32(samples.length), u32(1)));
  parts.push(full('stsz', 0, 0, u32(0), u32(samples.length), ...samples.map(s => u32(s.data.length))));
  parts.push(full('stco', 0, 0, u32(1), u32(chunkOffset)));
  return box('stbl', ...parts);
}
function trak(id, kind, o, chunkOffset) {
  const durMovie = Math.round(o.duration * 1000);
  const tkhd = full('tkhd', 0, 3, u32(0), u32(0), u32(id), u32(0), u32(durMovie), u32(0), u32(0), u16(0), u16(0), u16(kind === 'soun' ? 0x100 : 0), u16(0), MATRIX,
    u32(kind === 'vide' ? o.width << 16 : 0), u32(kind === 'vide' ? o.height << 16 : 0));
  const total = o.samples.reduce((a, s) => a + s.dur, 0);
  const mdhd = full('mdhd', 0, 0, u32(0), u32(0), u32(o.timescale), u32(total), u16(0x55c4), u16(0));
  const hdlr = full('hdlr', 0, 0, u32(0), str(kind), u32(0), u32(0), u32(0), str(kind === 'vide' ? 'VideoHandler' : 'SoundHandler'), [0]);
  const head = kind === 'vide' ? full('vmhd', 0, 1, u16(0), u16(0), u16(0), u16(0)) : full('smhd', 0, 0, u16(0), u16(0));
  const dinf = box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1)));
  let entry;
  if (kind === 'vide') {
    const name = new Array(32).fill(0);
    entry = box('avc1', new Array(6).fill(0), u16(1), u16(0), u16(0), new Array(12).fill(0), u16(o.width), u16(o.height),
      u32(0x480000), u32(0x480000), u32(0), u16(1), name, u16(0x18), u16(0xffff), box('avcC', o.avcC));
  } else {
    const asc = Array.from(o.asc);
    const dsi = [5, asc.length, ...asc];
    const dcd = [4, 13 + dsi.length, 0x40, 0x15, 0, 0, 0, ...u32(o.bitrate), ...u32(o.bitrate), ...dsi];
    const esd = [3, 3 + dcd.length + 3, 0, 1, 0, ...dcd, 6, 1, 2];
    entry = box('mp4a', new Array(6).fill(0), u16(1), u32(0), u32(0), u16(o.channels), u16(16), u16(0), u16(0), u32(o.sampleRate << 16), full('esds', 0, 0, esd));
  }
  const minf = box('minf', head, dinf, stbl(entry, o.samples, chunkOffset, kind === 'vide'));
  return box('trak', tkhd, box('mdia', mdhd, hdlr, minf));
}
/** v: {width,height,timescale,avcC,samples:[{data,dur,key,cto}]}, a: {sampleRate,channels,asc,bitrate,timescale,samples:[{data,dur}]} */
function mux(v, a) {
  const duration = Math.max(v.samples.reduce((x, s) => x + s.dur, 0) / v.timescale, a ? a.samples.reduce((x, s) => x + s.dur, 0) / a.timescale : 0);
  v.duration = duration; if (a) a.duration = duration;
  const ftyp = box('ftyp', str('isom'), u32(512), str('isom'), str('iso2'), str('avc1'), str('mp41'));
  const vData = cat(v.samples.map(s => s.data)), aData = a ? cat(a.samples.map(s => s.data)) : new Uint8Array(0);
  const build = (vOff, aOff) => box('moov',
    full('mvhd', 0, 0, u32(0), u32(0), u32(1000), u32(Math.round(duration * 1000)), u32(0x10000), u16(0x100), u16(0), u32(0), u32(0), MATRIX, new Array(24).fill(0), u32(a ? 3 : 2)),
    trak(1, 'vide', v, vOff), ...(a ? [trak(2, 'soun', a, aOff)] : []));
  const moovSize = build(0, 0).length;
  const base = ftyp.length + moovSize + 8;
  const moov = build(base, base + vData.length);
  const mdat = cat([new Uint8Array([...u32(vData.length + aData.length + 8), ...str('mdat')]), vData, aData]);
  return new Blob([ftyp, moov, mdat], { type: 'video/mp4' });
}
root.MP4 = { mux };
})(window);
