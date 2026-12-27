// Extra drawn textures for Area 1 (Backstreets & Tea Market): the cinema marquee and the
// market sign. Same rules as src/ps1/textures.js: drawn in code, nearest filtering, and every
// pixel snapped to a small fixed palette so the sign stays a hard-edged PS1 texture.
import { THREE } from '../../setup.js';

const hex = (h) => [(h >> 16) & 255, (h >> 8) & 255, h & 255];

function flat(w, h, palette, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  // snap every pixel (text edges included) to the nearest palette colour: at most palette.length colours
  const pal = palette.map(hex);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    let best = 0, bd = Infinity;
    for (let k = 0; k < pal.length; k++) {
      const dr = d[i] - pal[k][0], dg = d[i + 1] - pal[k][1], db = d[i + 2] - pal[k][2];
      const dist = dr * dr + dg * dg + db * db;
      if (dist < bd) { bd = dist; best = k; }
    }
    d[i] = pal[best][0]; d[i + 1] = pal[best][1]; d[i + 2] = pal[best][2]; d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.colorSpace = THREE.NoColorSpace;
  t.userData.canvas = c;
  return t;
}

export function makeBackstreetsTextures() {
  const T = {};
  // cinema marquee: bulbs round the edge, our own name for the picture house
  T.cinema = flat(128, 40, [0x2a0a10, 0x8a1c14, 0xe0b040, 0xfff0b0, 0x58e0e8, 0xff5aa8], (c, w, h) => {
    c.fillStyle = '#2a0a10'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#8a1c14'; c.fillRect(3, 3, w - 6, h - 6);
    for (let x = 4; x < w - 2; x += 6) { c.fillStyle = (x / 6) % 2 ? '#fff0b0' : '#e0b040'; c.fillRect(x, 1, 2, 2); c.fillRect(x, h - 3, 2, 2); }
    for (let y = 6; y < h - 4; y += 6) { c.fillStyle = '#fff0b0'; c.fillRect(1, y, 2, 2); c.fillRect(w - 3, y, 2, 2); }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#58e0e8'; c.font = 'bold 17px monospace'; c.fillText('LUCKY STAR', w / 2, 14);
    c.fillStyle = '#ff5aa8'; c.font = 'bold 11px monospace'; c.fillText('PICTURE HOUSE', w / 2, 30);
  });
  // night-market sign over the stalls
  T.market = flat(96, 24, [0x100810, 0xe0b040, 0xff5a3a, 0xfff0b0], (c, w, h) => {
    c.fillStyle = '#100810'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#e0b040'; c.lineWidth = 2; c.strokeRect(1, 1, w - 2, h - 2);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#ff5a3a'; c.font = 'bold 12px monospace'; c.fillText('TEA MARKET', w / 2, 12);
  });
  return T;
}
