// Area 3 textures (plan 03 section 2): drawn in code, then cut down to 16 colours with the same
// k-means + 15-bit palette + nearest-filter steps as src/ps1/textures.js (copied here, as
// tex-harbor.js does, because that file keeps its helpers private and stays untouched).
//   scaffoldWood  tied timber scaffold planks with rope lashings
//   craneSteel    riveted yellow-ochre crane lattice steel
//   waterTower    weathered cedar tank slats with dark iron bands
//   acDuct        ribbed galvanised rooftop ducting
//   roofTar       tar-paper roof with gravel and patched seams
//   billboard1    the hotel's crimson and gold rooftop sign (our own name)
//   billboard2    the cinema's teal and amber sign (our own name)
//   marquee       the summit cinema marquee, warm bulbs round the film's title
import { T as filmT, TITLE } from '../game/strings.js';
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

export function makeRooftopTextures() {
  const T = {};

  // tied timber planks running across, rope lashings at the poles
  T.scaffoldWood = make(64, 64, (c, w, h, r) => {
    c.fillStyle = '#2a1a0e'; c.fillRect(0, 0, w, h);
    for (let row = 0; row < 4; row++) {
      const s = (r() - 0.5) * 26, Y = row * 16;
      c.fillStyle = rgb(156 + s, 112 + s * 0.8, 64 + s * 0.5); c.fillRect(0, Y + 1, w, 14);
      c.fillStyle = 'rgba(255,230,170,0.18)'; c.fillRect(0, Y + 1, w, 1);
      c.fillStyle = 'rgba(40,20,8,0.45)'; c.fillRect(0, Y + 13, w, 2);
      for (let k = 0; k < 5; k++) { c.fillStyle = 'rgba(80,46,18,0.4)'; c.fillRect(r() * w, Y + 4 + r() * 8, 4 + r() * 10, 1); }
      // a knot per plank
      c.fillStyle = '#5a3818'; c.fillRect(8 + r() * 40, Y + 6, 3, 3);
    }
    // (18 Dec: the rope marks read as stray letters on a floor; a soft joint between two planks instead)
    for (let row = 0; row < 4; row++) { const x = [22, 50, 8, 36][row]; c.fillStyle = 'rgba(30,16,6,0.55)'; c.fillRect(x, row * 16 + 1, 1, 13); }
    noise(c, w, h, r, 16);
  }, { seed: 31 });

  // riveted ochre steel with a lattice of diagonal braces
  T.craneSteel = make(64, 64, (c, w, h, r) => {
    c.fillStyle = '#4a3410'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#c8962a'; c.fillRect(0, 0, w, 8); c.fillRect(0, 56, w, 8); c.fillRect(0, 0, 8, h); c.fillRect(56, 0, 8, h);
    c.strokeStyle = '#b8882a'; c.lineWidth = 5;
    c.beginPath(); c.moveTo(6, 6); c.lineTo(58, 58); c.moveTo(58, 6); c.lineTo(6, 58); c.stroke();
    c.fillStyle = 'rgba(255,240,180,0.25)'; c.fillRect(0, 0, w, 2); c.fillRect(0, 56, w, 1);
    c.fillStyle = 'rgba(0,0,0,0.4)'; c.fillRect(0, 7, w, 1); c.fillRect(0, 63, w, 1);
    for (let x = 4; x < w; x += 8) { c.fillStyle = '#ffe090'; c.fillRect(x, 3, 1, 1); c.fillRect(x, 59, 1, 1); c.fillRect(3, x, 1, 1); c.fillRect(59, x, 1, 1); }
    grime(c, w, h, r, 40, '60,30,10');
    noise(c, w, h, r, 18);
  }, { seed: 32 });

  // cedar slats with dark iron hoops
  T.waterTower = make(64, 64, (c, w, h, r) => {
    c.fillStyle = '#2e1c10'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) {
      const s = (r() - 0.5) * 28;
      c.fillStyle = rgb(128 + s, 82 + s * 0.7, 48 + s * 0.4); c.fillRect(x + 1, 0, 7, h);
      c.fillStyle = 'rgba(255,220,170,0.12)'; c.fillRect(x + 1, 0, 1, h);
      for (let k = 0; k < 3; k++) { c.fillStyle = 'rgba(40,24,10,0.45)'; c.fillRect(x + 2 + r() * 4, r() * h, 1, 6 + r() * 12); }
    }
    for (const y of [10, 34, 56]) {
      c.fillStyle = '#1a1a1e'; c.fillRect(0, y, w, 3);
      c.fillStyle = 'rgba(160,170,180,0.25)'; c.fillRect(0, y, w, 1);
      c.fillStyle = '#6a5040'; for (let x = 4; x < w; x += 16) c.fillRect(x, y + 1, 2, 1);
    }
    // water stains running down
    for (let i = 0; i < 10; i++) { c.fillStyle = 'rgba(20,30,30,0.2)'; c.fillRect(r() * w, 0, 2, 20 + r() * 40); }
    noise(c, w, h, r, 16);
  }, { seed: 33 });

  // ribbed galvanised ducting
  T.acDuct = make(64, 32, (c, w, h, r) => {
    c.fillStyle = '#5a646c'; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) {
      c.fillStyle = '#9aa6ae'; c.fillRect(x, 0, 3, h);
      c.fillStyle = '#c8d0d4'; c.fillRect(x + 1, 0, 1, h);
      c.fillStyle = '#3e464c'; c.fillRect(x + 6, 0, 2, h);
    }
    c.fillStyle = '#2e343a'; c.fillRect(0, 0, w, 2); c.fillRect(0, h - 2, w, 2);
    for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(120,80,40,0.2)'; c.fillRect(r() * w, r() * h, 2 + r() * 5, 1 + r() * 3); }
    noise(c, w, h, r, 14);
  }, { seed: 34 });

  // tar paper with gravel and patched seams
  T.roofTar = make(64, 64, (c, w, h, r) => {
    c.fillStyle = '#34343c'; c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(0, y, w, 2);
      c.fillStyle = 'rgba(200,200,220,0.08)'; c.fillRect(0, y + 2, w, 1);
    }
    for (let i = 0; i < 260; i++) { const v = 70 + r() * 70; c.fillStyle = rgb(v, v, v + 8); c.fillRect(r() * w, r() * h, 1, 1); }
    for (let i = 0; i < 4; i++) { c.fillStyle = 'rgba(16,16,22,0.5)'; c.fillRect(r() * w, r() * h, 8 + r() * 14, 6 + r() * 8); }
    grime(c, w, h, r, 20, '10,10,20');
    noise(c, w, h, r, 14);
  }, { seed: 35 });

  // the hotel's rooftop sign: crimson board, gold border and bulbs, our own name
  T.billboard1 = make(128, 64, (c, w, h) => {
    c.fillStyle = '#5a0a0c'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#7a1410'; c.fillRect(4, 4, w - 8, h - 8);
    c.strokeStyle = '#e8b030'; c.lineWidth = 3; c.strokeRect(3, 3, w - 6, h - 6);
    for (let x = 8; x < w - 4; x += 8) { c.fillStyle = '#ffe080'; c.fillRect(x, 1, 2, 2); c.fillRect(x, h - 3, 2, 2); }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#ffd860'; c.font = 'bold 22px monospace'; c.fillText('JADE MOON', w / 2, 24);
    c.fillStyle = '#ff9a50'; c.font = 'bold 13px monospace'; c.fillText('HOTEL', w / 2, 46);
    c.fillStyle = '#e8b030'; c.fillRect(14, 40, 22, 3); c.fillRect(w - 36, 40, 22, 3);
  }, { colors: 8, clamp: true, seed: 36 });

  // the cinema's sign: teal board, amber letters
  T.billboard2 = make(128, 64, (c, w, h) => {
    c.fillStyle = '#0a3a3c'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#10524e'; c.fillRect(5, 5, w - 10, h - 10);
    c.strokeStyle = '#f0a030'; c.lineWidth = 3; c.strokeRect(3, 3, w - 6, h - 6);
    for (let y = 8; y < h - 4; y += 8) { c.fillStyle = '#ffd070'; c.fillRect(1, y, 2, 2); c.fillRect(w - 3, y, 2, 2); }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#ffb840'; c.font = 'bold 24px monospace'; c.fillText('PALACE', w / 2, 23);
    c.fillStyle = '#7ef0d8'; c.font = 'bold 13px monospace'; c.fillText('CINEMA  ·  1999', w / 2, 46);
  }, { colors: 8, clamp: true, seed: 37 });

  // the summit marquee: warm bulbs round the film's own title
  T.marquee = make(128, 32, (c, w, h) => {
    c.fillStyle = '#1a0e08'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f0e0b0'; c.fillRect(4, 5, w - 8, h - 10);
    for (let x = 3; x < w - 2; x += 5) { c.fillStyle = '#ffe070'; c.fillRect(x, 1, 2, 2); c.fillRect(x, h - 3, 2, 2); }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#a01810'; c.font = 'bold 13px monospace'; c.fillText(filmT('KAI · ' + TITLE.cover, 'KAI · MIDNIGHT STUNT'), w / 2, 13);
    c.fillStyle = '#2a2018'; c.font = 'bold 7px monospace'; c.fillText(filmT('LAST SHOW TONIGHT', 'LAST TAKE TONIGHT'), w / 2, 23);
  }, { colors: 8, clamp: true, seed: 38 });

  return T;
}
