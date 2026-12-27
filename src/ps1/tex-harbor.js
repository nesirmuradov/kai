// Area 2 textures (plan 02 section 2): drawn in code, then cut down to 16 colours with the same
// k-means + 15-bit palette + nearest-filter steps as src/ps1/textures.js (copied here, because
// that file keeps its helpers private and stays untouched).
//   kitchenTile  sea-green ceramic tiles with dark corner inlays
//   woodFloor    honey-brown dining floorboards with dark seams
//   stove        dark steel wok range with glowing burner grates
//   warehouseWall olive-slate riveted sheet steel over concrete
//   dockWood     weathered wet pier planks
//   oilDrum      rusty red ribbed drum (face-mapped round a cylinder)
//   dragonSign   the restaurant's own sign (flat colours, no system-font Chinese characters)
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

export function makeHarborTextures() {
  const T = {};

  T.kitchenTile = make(64, 64, (c, w, h, r) => {
    c.fillStyle = '#1e3a36'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const s = (r() - 0.5) * 18, X = x * 16, Y = y * 16;
      const mint = (x + y) % 2 === 0;
      c.fillStyle = mint ? rgb(132 + s, 196 + s, 176 + s) : rgb(88 + s, 158 + s, 142 + s);
      c.fillRect(X + 1, Y + 1, 14, 14);
      c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(X + 1, Y + 1, 14, 1);
      c.fillStyle = '#16302c'; c.fillRect(X, Y, 3, 3);   // dark corner inlay
    }
    grime(c, w, h, r, 26, '20,30,20');
    noise(c, w, h, r, 14);
  }, { seed: 21 });

  T.woodFloor = make(64, 64, (c, w, h, r) => {
    c.fillStyle = '#3a2210'; c.fillRect(0, 0, w, h);
    for (let row = 0; row < 8; row++) {
      let x = -Math.floor(r() * 24);
      while (x < w) {
        const len = 18 + Math.floor(r() * 22), s = (r() - 0.5) * 26;
        c.fillStyle = rgb(170 + s, 112 + s * 0.8, 58 + s * 0.5);
        c.fillRect(x + 1, row * 8 + 1, len - 1, 7);
        c.fillStyle = 'rgba(255,220,160,0.16)'; c.fillRect(x + 1, row * 8 + 1, len - 1, 1);
        for (let k = 0; k < 3; k++) { c.fillStyle = 'rgba(70,36,12,0.35)'; c.fillRect(x + 2 + r() * (len - 4), row * 8 + 3 + r() * 3, 3 + r() * 6, 1); }
        x += len;
      }
    }
    noise(c, w, h, r, 16);
  }, { seed: 22 });

  T.stove = make(64, 64, (c, w, h, r) => {
    c.fillStyle = '#26282c'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#3a3e44'; c.fillRect(0, 0, w, 6);
    for (const cx of [16, 48]) for (const cy of [24, 50]) {
      c.fillStyle = '#121214'; c.beginPath(); c.arc(cx, cy, 11, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#ff7a20'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, 7, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = '#ffd040'; c.lineWidth = 1; c.beginPath(); c.arc(cx, cy, 4, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#5a5e64'; c.fillRect(cx - 11, cy - 1, 22, 2); c.fillRect(cx - 1, cy - 11, 2, 22);
    }
    grime(c, w, h, r, 30);
    noise(c, w, h, r, 14);
  }, { seed: 23 });

  T.warehouseWall = make(64, 64, (c, w, h, r) => {
    c.fillStyle = '#3e4636'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) {
      const s = (r() - 0.5) * 16;
      c.fillStyle = rgb(92 + s, 102 + s, 80 + s); c.fillRect(x + 1, 0, 14, 44);
      c.fillStyle = 'rgba(255,255,230,0.12)'; c.fillRect(x + 1, 0, 2, 44);
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x + 13, 0, 2, 44);
      for (let y = 4; y < 44; y += 10) { c.fillStyle = '#c8c8a8'; c.fillRect(x + 3, y, 1, 1); c.fillRect(x + 12, y, 1, 1); }
    }
    // concrete footing
    c.fillStyle = '#6a6c66'; c.fillRect(0, 44, w, 20);
    c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(0, 44, w, 2);
    grime(c, w, h, r, 50, '30,24,10');
    noise(c, w, h, r, 22);
  }, { seed: 24 });

  T.dockWood = make(64, 64, (c, w, h, r) => {
    c.fillStyle = '#141414'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) {
      const s = (r() - 0.5) * 22;
      c.fillStyle = rgb(92 + s, 84 + s, 70 + s); c.fillRect(x + 1, 0, 6, h);
      for (let k = 0; k < 4; k++) { c.fillStyle = 'rgba(30,26,20,0.5)'; c.fillRect(x + 2 + r() * 3, r() * h, 1, 4 + r() * 10); }
      c.fillStyle = '#a8a8a0'; c.fillRect(x + 3, 10 + (x % 16), 1, 1); c.fillRect(x + 3, 42 + (x % 16), 1, 1);
    }
    // wet sheen
    for (let i = 0; i < 18; i++) { c.fillStyle = 'rgba(140,170,180,0.12)'; c.fillRect(r() * w, r() * h, 4 + r() * 8, 2); }
    noise(c, w, h, r, 18);
  }, { seed: 25 });

  T.oilDrum = make(64, 64, (c, w, h, r) => {
    c.fillStyle = '#7a2a1e'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) { const s = Math.sin(y / h * Math.PI * 6) * 18; c.fillStyle = rgb(150 + s, 54 + s * 0.4, 36); c.fillRect(0, y, w, 1); }
    for (const y of [4, 22, 42, 60]) { c.fillStyle = '#3a1810'; c.fillRect(0, y, w, 2); c.fillStyle = 'rgba(255,200,160,0.2)'; c.fillRect(0, y - 1, w, 1); }
    c.fillStyle = '#2a4a8a'; c.fillRect(18, 26, 28, 12);
    c.fillStyle = '#e8e0c8'; c.fillRect(22, 30, 20, 4);
    grime(c, w, h, r, 60, '60,30,10');
    noise(c, w, h, r, 18);
  }, { seed: 26 });

  // restaurant sign over the dining room's back wall (own name, flat colours)
  T.dragonSign = make(128, 32, (c, w, h) => {
    c.fillStyle = '#3a0a08'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#e8b030'; c.lineWidth = 2; c.strokeRect(2, 2, w - 4, h - 4);
    c.fillStyle = '#e8b030';
    for (const x of [10, w - 14]) { c.fillRect(x, 9, 4, 14); c.fillRect(x - 3, 13, 10, 6); }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#ffd860'; c.font = 'bold 15px monospace'; c.fillText('GOLDEN DRAGON', w / 2, 13);
    c.fillStyle = '#ff6a40'; c.font = 'bold 8px monospace'; c.fillText('DIM SUM  ·  SEAFOOD', w / 2, 25);
  }, { colors: 8, clamp: true, seed: 27 });

  // stencilled number board for the warehouse
  T.bayNo = make(64, 32, (c, w, h) => {
    c.fillStyle = '#c8a028'; c.fillRect(0, 0, w, h);
    for (let x = -32; x < w; x += 10) { c.fillStyle = '#1a1a1a'; c.beginPath(); c.moveTo(x, h); c.lineTo(x + 5, h); c.lineTo(x + 5 + 10, h - 6); c.lineTo(x + 10, h - 6); c.fill(); }
    c.fillStyle = '#1a1a1a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 17px monospace'; c.fillText('BAY 7', w / 2, 12);
  }, { colors: 4, clamp: true, seed: 28 });

  return T;
}
