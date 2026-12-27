// Small textures drawn in code, then cut down to 16 colours each (like 4-bit PS1 CLUT textures).
// Nearest filtering, no mipmaps: they shimmer a little in the distance, as they did.
import { THREE } from '../setup.js';

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// k-means down to n colours (alpha kept as cut-out).
function quantize(ctx, w, h, n = 16) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const px = [];
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 127) px.push(i);
  if (!px.length) return;
  const cents = [];
  for (let k = 0; k < n; k++) {
    const i = px[Math.floor((k + 0.5) / n * px.length)];
    cents.push([d[i], d[i + 1], d[i + 2]]);
  }
  const assign = new Int32Array(d.length / 4);
  for (let it = 0; it < 7; it++) {
    const sum = cents.map(() => [0, 0, 0, 0]);
    for (const i of px) {
      let best = 0, bd = 1e9;
      for (let k = 0; k < n; k++) {
        const c = cents[k];
        const e = (d[i] - c[0]) ** 2 + (d[i + 1] - c[1]) ** 2 + (d[i + 2] - c[2]) ** 2;
        if (e < bd) { bd = e; best = k; }
      }
      assign[i / 4] = best;
      const s = sum[best];
      s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; s[3]++;
    }
    for (let k = 0; k < n; k++) if (sum[k][3]) cents[k] = [sum[k][0] / sum[k][3], sum[k][1] / sum[k][3], sum[k][2] / sum[k][3]];
  }
  for (const i of px) {
    const c = cents[assign[i / 4]];
    // 15-bit palette entries
    d[i] = Math.round(c[0] / 8) * 8; d[i + 1] = Math.round(c[1] / 8) * 8; d[i + 2] = Math.round(c[2] / 8) * 8; d[i + 3] = 255;
  }
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] <= 127) d[i + 3] = 0;
  ctx.putImageData(img, 0, 0);
}

function make(w, h, draw, { colors = 16, clamp = false, seed = 1 } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  draw(ctx, w, h, rng(seed));
  if (colors) quantize(ctx, w, h, colors);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.wrapS = t.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  t.colorSpace = THREE.NoColorSpace;
  t.userData.canvas = c;
  return t;
}

const rgb = (r, g, b) => `rgb(${r | 0},${g | 0},${b | 0})`;
function noise(ctx, w, h, r, amt, size = 1) {
  for (let y = 0; y < h; y += size) for (let x = 0; x < w; x += size) {
    const v = (r() - 0.5) * amt;
    ctx.fillStyle = v > 0 ? `rgba(255,255,255,${v / 255})` : `rgba(0,0,0,${-v / 255})`;
    ctx.fillRect(x, y, size, size);
  }
}
function grime(ctx, w, h, r, n, col = '0,0,0') {
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h;
    ctx.fillStyle = `rgba(${col},${0.04 + r() * 0.1})`;
    ctx.fillRect(x, y, 1 + r() * 4, 2 + r() * 10);
  }
}

export function makeTextures() {
  const T = {};

  T.brick = make(64, 64, (c, w, h, r) => {
    c.fillStyle = '#4a4440'; c.fillRect(0, 0, w, h);
    for (let row = 0; row < 16; row++) {
      const off = (row % 2) * 5;
      for (let col = -1; col < 7; col++) {
        const t = r();
        const base = t < 0.4 ? [132, 112, 98] : t < 0.75 ? [118, 110, 104] : [138, 94, 80];
        const s = (r() - 0.5) * 22;
        c.fillStyle = rgb(base[0] + s, base[1] + s, base[2] + s);
        c.fillRect(col * 10 + off, row * 4, 9, 3);
        c.fillStyle = 'rgba(255,240,220,0.12)'; c.fillRect(col * 10 + off, row * 4, 9, 1);
      }
    }
    grime(c, w, h, r, 40);
    noise(c, w, h, r, 26);
  }, { seed: 3 });

  T.brickRed = make(64, 64, (c, w, h, r) => {
    c.fillStyle = '#3a2a26'; c.fillRect(0, 0, w, h);
    for (let row = 0; row < 16; row++) {
      const off = (row % 2) * 5;
      for (let col = -1; col < 7; col++) {
        const s = (r() - 0.5) * 26;
        c.fillStyle = rgb(124 + s, 62 + s * 0.6, 50 + s * 0.5);
        c.fillRect(col * 10 + off, row * 4, 9, 3);
      }
    }
    grime(c, w, h, r, 50);
    noise(c, w, h, r, 22);
  }, { seed: 4 });

  T.flag = make(64, 64, (c, w, h, r) => {
    c.fillStyle = '#262c35'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
      const s = (r() - 0.5) * 16;
      const X = x * 32, Y = y * 32;
      c.fillStyle = rgb(98 + s, 106 + s, 118 + s); c.fillRect(X + 1, Y + 1, 30, 30);
      c.fillStyle = 'rgba(200,210,225,0.28)'; c.fillRect(X + 1, Y + 1, 30, 2); c.fillRect(X + 1, Y + 1, 2, 30);
      c.fillStyle = 'rgba(10,14,20,0.45)'; c.fillRect(X + 1, Y + 29, 30, 2); c.fillRect(X + 29, Y + 1, 2, 30);
      if (r() < 0.6) { c.fillStyle = 'rgba(20,24,30,0.5)'; c.fillRect(X + 6 + r() * 16, Y + 6 + r() * 16, 1, 6 + r() * 8); }
    }
    noise(c, w, h, r, 20);
  }, { seed: 5 });

  T.asphalt = make(64, 64, (c, w, h, r) => {
    c.fillStyle = '#3d434d'; c.fillRect(0, 0, w, h);
    noise(c, w, h, r, 40);
    for (let i = 0; i < 6; i++) {
      c.strokeStyle = 'rgba(16,18,24,0.6)'; c.lineWidth = 1; c.beginPath();
      let x = r() * w, y = r() * h; c.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += (r() - 0.5) * 12; y += (r() - 0.5) * 12; c.lineTo(x, y); }
      c.stroke();
    }
    grime(c, w, h, r, 20, '200,205,215');
  }, { seed: 6 });

  T.concrete = make(64, 64, (c, w, h, r) => {
    c.fillStyle = '#5c636c'; c.fillRect(0, 0, w, h);
    noise(c, w, h, r, 30, 2);
    c.fillStyle = 'rgba(20,24,30,0.4)'; c.fillRect(0, 31, w, 1); c.fillRect(31, 0, 1, h);
    grime(c, w, h, r, 30);
  }, { seed: 7 });

  T.plaster = make(64, 64, (c, w, h, r) => {
    c.fillStyle = '#7a8478'; c.fillRect(0, 0, w, h);
    noise(c, w, h, r, 24, 2);
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(30,30,25,0.35)'); g.addColorStop(0.3, 'rgba(30,30,25,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    grime(c, w, h, r, 60);
  }, { seed: 8 });

  T.tin = make(32, 64, (c, w, h, r) => {
    for (let x = 0; x < w; x += 4) {
      c.fillStyle = '#5d6b78'; c.fillRect(x, 0, 2, h);
      c.fillStyle = '#3a444e'; c.fillRect(x + 2, 0, 1, h);
      c.fillStyle = '#88949f'; c.fillRect(x + 3, 0, 1, h);
    }
    c.fillStyle = 'rgba(120,70,40,0.35)'; c.fillRect(0, 40 + r() * 10, w, 24);
    grime(c, w, h, r, 30, '110,60,30');
  }, { seed: 9 });

  T.metal = make(32, 32, (c, w, h, r) => {
    c.fillStyle = '#2e343c'; c.fillRect(0, 0, w, h);
    noise(c, w, h, r, 22);
    c.fillStyle = 'rgba(160,170,185,0.18)'; c.fillRect(0, 0, w, 1);
  }, { seed: 10, colors: 8 });

  T.grate = make(32, 32, (c, w, h) => {
    c.fillStyle = '#1a1e24'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) {
      c.fillStyle = '#3b434e'; c.fillRect(x, y, 3, 1); c.fillRect(x, y, 1, 3);
    }
  }, { colors: 4 });

  T.crate = make(64, 64, (c, w, h, r) => {
    c.fillStyle = '#5f5a38'; c.fillRect(0, 0, w, h);
    for (let x = 6; x < 58; x += 7) {
      const s = (r() - 0.5) * 20;
      c.fillStyle = rgb(112 + s, 106 + s, 64 + s); c.fillRect(x, 6, 6, 52);
      c.fillStyle = 'rgba(30,28,12,0.6)'; c.fillRect(x + 6, 6, 1, 52);
    }
    c.fillStyle = '#8e8656'; c.fillRect(0, 0, w, 6); c.fillRect(0, 58, w, 6); c.fillRect(0, 0, 6, h); c.fillRect(58, 0, 6, h);
    c.strokeStyle = '#8e8656'; c.lineWidth = 5; c.beginPath(); c.moveTo(4, 4); c.lineTo(60, 60); c.stroke();
    c.strokeStyle = '#2e2a16'; c.lineWidth = 1; c.strokeRect(0.5, 0.5, 63, 63); c.strokeRect(6.5, 6.5, 51, 51);
    c.fillStyle = '#2a2614'; c.font = 'bold 7px monospace'; c.fillText('FRAGILE', 12, 34);
    noise(c, w, h, r, 18);
  }, { seed: 11 });

  T.barrel = make(64, 64, (c, w, h, r) => {
    for (let x = 0; x < w; x += 8) {
      const s = (r() - 0.5) * 24;
      c.fillStyle = rgb(130 + s, 78 + s * 0.7, 38 + s * 0.4); c.fillRect(x, 0, 7, h);
      c.fillStyle = '#3c220e'; c.fillRect(x + 7, 0, 1, h);
    }
    for (const y of [8, 52]) {
      c.fillStyle = '#2c2a2a'; c.fillRect(0, y, w, 5);
      c.fillStyle = '#6a6460'; c.fillRect(0, y, w, 1);
    }
    noise(c, w, h, r, 18);
  }, { seed: 12 });

  T.redwood = make(32, 64, (c, w, h, r) => {
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#5a1812'); g.addColorStop(0.5, '#9a2a1c'); g.addColorStop(1, '#5a1812');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) { c.fillStyle = r() < 0.5 ? 'rgba(255,170,120,0.07)' : 'rgba(20,4,2,0.12)'; c.fillRect(0, y, w, 1); }
    c.fillStyle = '#d6a43a'; c.fillRect(0, 2, w, 2); c.fillRect(0, h - 4, w, 2);
  }, { seed: 13, colors: 12 });

  T.tiles = make(32, 32, (c, w, h) => {
    c.fillStyle = '#1f3d2c'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 4) {
      c.fillStyle = '#3d7a52'; c.fillRect(x, 0, 2, h);
      c.fillStyle = '#5e9c6c'; c.fillRect(x, 0, 1, h);
    }
    for (let y = 0; y < h; y += 8) { c.fillStyle = '#16301f'; c.fillRect(0, y, w, 1); }
  }, { colors: 6 });

  T.container = make(64, 64, (c, w, h, r) => {
    c.fillStyle = '#4e5a3a'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 6) {
      c.fillStyle = '#65744a'; c.fillRect(x, 0, 3, h);
      c.fillStyle = '#323b25'; c.fillRect(x + 3, 0, 1, h);
    }
    grime(c, w, h, r, 70, '120,60,30');
    c.fillStyle = 'rgba(230,230,220,0.75)'; c.font = 'bold 8px monospace'; c.fillText('KWX 4127', 8, 14);
    noise(c, w, h, r, 16);
  }, { seed: 14 });

  T.awning = make(64, 32, (c, w, h, r) => {
    for (let x = 0; x < w; x += 8) {
      c.fillStyle = (x / 8) % 2 ? '#d8ccb0' : '#a42a22'; c.fillRect(x, 0, 8, h);
    }
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,240,210,0.15)'); g.addColorStop(1, 'rgba(20,10,10,0.35)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    noise(c, w, h, r, 14);
  }, { seed: 15, colors: 8 });

  T.winLit = make(32, 32, (c, w, h, r) => {
    c.fillStyle = '#8d8478'; c.fillRect(0, 0, w, h);
    const g = c.createRadialGradient(16, 18, 2, 16, 16, 18);
    g.addColorStop(0, '#ffe2a0'); g.addColorStop(0.6, '#e8a050'); g.addColorStop(1, '#8a4a20');
    c.fillStyle = g; c.fillRect(3, 3, 26, 26);
    c.fillStyle = '#b8452e'; c.fillRect(3, 3, 6, 26); c.fillRect(23, 3, 6, 26);   // curtains
    c.fillStyle = '#3a2416'; c.fillRect(15, 3, 2, 26); c.fillRect(3, 15, 26, 2);
    c.fillStyle = '#5a5048'; c.fillRect(0, 29, w, 3);
  }, { colors: 12, clamp: true });

  T.winDark = make(32, 32, (c, w, h) => {
    c.fillStyle = '#7a7f86'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#1a222e'; c.fillRect(3, 3, 26, 26);
    c.fillStyle = '#34465c'; c.fillRect(5, 5, 9, 8); c.fillRect(18, 18, 9, 8);
    c.fillStyle = '#0f141c'; c.fillRect(15, 3, 2, 26); c.fillRect(3, 15, 26, 2);
    c.fillStyle = '#4d5359'; c.fillRect(0, 29, w, 3);
  }, { colors: 8, clamp: true });

  T.shopWin = make(64, 32, (c, w, h, r) => {
    c.fillStyle = '#ffd890'; c.fillRect(0, 0, w, h);
    for (const y of [10, 21]) { c.fillStyle = '#6a4422'; c.fillRect(0, y, w, 2); }
    for (let i = 0; i < 26; i++) {
      const cols = ['#c83a22', '#e8b030', '#4a8a3a', '#e86a2a', '#8a2a4a'];
      c.fillStyle = cols[Math.floor(r() * cols.length)];
      const y = i < 13 ? 4 : 15;
      c.fillRect((i % 13) * 5 + 1, y, 3, 6);
    }
    c.fillStyle = '#2a1a10'; c.fillRect(0, 0, w, 2); c.fillRect(0, h - 2, w, 2); c.fillRect(31, 0, 2, h);
  }, { seed: 16, colors: 14, clamp: true });

  T.sign = make(128, 32, (c, w, h) => {
    c.fillStyle = '#8a1c14'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#e0b040'; c.lineWidth = 2; c.strokeRect(2, 2, w - 4, h - 4);
    c.fillStyle = '#f0c850';
    c.font = 'bold 22px "PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC",serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('金龍茶室', 64, 17);
  }, { colors: 6, clamp: true });

  T.neon = make(64, 16, (c, w, h) => {
    c.fillStyle = '#100810'; c.fillRect(0, 0, w, h);
    c.font = 'bold 11px monospace'; c.textBaseline = 'middle';
    c.fillStyle = '#ff5aa8'; c.fillText('NOODLES', 4, 8);
    c.fillStyle = '#58e0e8'; c.fillRect(54, 3, 6, 10);
  }, { colors: 6, clamp: true });

  T.fence = make(32, 32, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = '#8ea0ae'; c.lineWidth = 1;
    for (let i = -32; i < 64; i += 6) {
      c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 32, 32); c.stroke();
      c.beginPath(); c.moveTo(i + 32, 0); c.lineTo(i, 32); c.stroke();
    }
  }, { colors: 3 });

  T.door = make(32, 64, (c, w, h, r) => {
    c.fillStyle = '#2f4a3e'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#3e5e50'; c.fillRect(3, 4, 26, 26); c.fillRect(3, 34, 26, 26);
    c.fillStyle = '#c8a040'; c.fillRect(24, 34, 2, 3);
    grime(c, w, h, r, 30);
  }, { seed: 17, colors: 8, clamp: true });

  T.skyline = make(64, 64, (c, w, h, r) => {
    c.fillStyle = '#151b26'; c.fillRect(0, 0, w, h);
    for (let y = 2; y < h; y += 6) for (let x = 2; x < w; x += 5) {
      const v = r();
      c.fillStyle = v < 0.1 ? '#e0a050' : v < 0.15 ? '#9ab8c8' : '#1c2433';
      c.fillRect(x, y, 3, 3);
    }
  }, { seed: 18, colors: 6 });

  T.lantern = make(32, 32, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#8a1408'); g.addColorStop(0.5, '#ff5a30'); g.addColorStop(1, '#8a1408');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f0c040'; c.fillRect(0, 0, w, 3); c.fillRect(0, h - 3, w, 3);
    c.fillStyle = 'rgba(60,0,0,0.4)'; for (let x = 0; x < w; x += 4) c.fillRect(x, 3, 1, h - 6);
  }, { colors: 8 });

  T.poster = make(32, 32, (c, w, h, r) => {
    c.fillStyle = '#d8cfb0'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#b02a20'; c.fillRect(2, 2, 28, 10);
    c.fillStyle = '#202020'; for (let i = 0; i < 5; i++) c.fillRect(4 + i * 5, 15 + r() * 3, 3, 10);
  }, { seed: 19, colors: 6, clamp: true });

  T.ac = make(32, 32, (c, w, h) => {
    c.fillStyle = '#9aa0a4'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#4a5054'; for (let y = 6; y < 28; y += 3) c.fillRect(4, y, 24, 1);
    c.strokeStyle = '#5a6064'; c.strokeRect(1.5, 1.5, 29, 29);
  }, { colors: 6, clamp: true });

  T.hazard = make(32, 8, (c, w, h) => {
    c.fillStyle = '#e0a020'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#1c1c20';
    for (let x = -8; x < w + 8; x += 8) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 4, 0); c.lineTo(x, h); c.lineTo(x - 4, h); c.fill(); }
  }, { colors: 4 });

  T.trash = make(32, 32, (c, w, h, r) => {
    c.fillStyle = '#16181c'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 20; i++) { c.fillStyle = 'rgba(120,130,150,0.25)'; c.fillRect(r() * w, r() * h, 1 + r() * 3, 1); }
  }, { seed: 20, colors: 4 });

  T.shadow = make(32, 32, (c, w, h) => {
    const g = c.createRadialGradient(16, 16, 2, 16, 16, 15);
    g.addColorStop(0, 'rgba(0,0,0,0.8)'); g.addColorStop(0.7, 'rgba(0,0,0,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  }, { colors: 0, clamp: true });

  T.white = make(4, 4, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); }, { colors: 0 });
  return T;
}

// Face + hair wrap textures for a character (48 x 32, plus a white block on the right).
export function makeCharacterAtlas(style) {
  return make(64, 32, (c) => {
    const skin = style.skinHex;
    c.fillStyle = skin; c.fillRect(0, 0, 48, 32);
    c.fillStyle = '#ffffff'; c.fillRect(48, 0, 16, 32);
    // u = 0.5 of the face strip is the front of the head (x = 24)
    const fx = 24;
    // hair at the back of the head
    c.fillStyle = style.hairHex;
    c.fillRect(0, 0, 10, 32); c.fillRect(38, 0, 10, 32);
    c.fillRect(0, 0, 48, style.cap ? 9 : 7);
    // brows
    c.fillStyle = '#1a1210';
    c.fillRect(fx - 7, 11, 5, 2); c.fillRect(fx + 2, 11, 5, 2);
    if (style.angry) { c.fillRect(fx - 3, 12, 2, 1); c.fillRect(fx + 1, 12, 2, 1); }
    // eyes
    if (style.shades) {
      c.fillStyle = '#0c0c10'; c.fillRect(fx - 8, 13, 16, 4);
      c.fillStyle = '#4a5a70'; c.fillRect(fx - 6, 14, 3, 1); c.fillRect(fx + 3, 14, 3, 1);
    } else {
      c.fillStyle = '#f2ece0'; c.fillRect(fx - 6, 14, 4, 2); c.fillRect(fx + 2, 14, 4, 2);
      c.fillStyle = '#1c120c'; c.fillRect(fx - 4, 14, 2, 2); c.fillRect(fx + 2, 14, 2, 2);
    }
    // nose shadow + mouth
    c.fillStyle = 'rgba(90,40,20,0.45)'; c.fillRect(fx - 1, 16, 2, 4); c.fillRect(fx + 1, 19, 1, 1);
    c.fillStyle = '#6a2a1c'; c.fillRect(fx - 3, 22, 6, 1);
    if (style.stubble) { c.fillStyle = 'rgba(40,30,30,0.35)'; c.fillRect(fx - 6, 21, 12, 6); }
    // cheek shading on the sides
    c.fillStyle = 'rgba(80,30,10,0.18)'; c.fillRect(fx - 12, 16, 3, 10); c.fillRect(fx + 9, 16, 3, 10);
    // ears
    c.fillStyle = 'rgba(120,50,30,0.35)'; c.fillRect(fx - 13, 14, 2, 5); c.fillRect(fx + 11, 14, 2, 5);
  }, { colors: 14, clamp: true });
}
