// Comic hit marks (18 Dec 2026, the user: "I want each punch and kick to have these type of effects ... recreate in a way that it makes
// sense in this game and style", and the knockdown words on a comic star, "smaller than current size but in our game style").
// Everything is drawn as hard pixels at the HUD's own 240 lines, so it goes through the dither and the tape pass like the rest:
//  - a burst at the fist or foot: a fan of uneven spikes thrown the way the blow went, with a bite taken out of its back edge;
//    a kick adds curved claw streaks behind the foot; the blow that beats him is a full star
//  - a plate at the man who goes down: a small spiky star in gold with our red letters, a dotted shadow and a few rays
// Shapes are made once per kind, direction and frame, then kept.
import { drawText, textWidth } from './font.js';

const TAU = Math.PI * 2, cache = new Map();
const rng = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const COL = {
  punch: ['#2a0c06', '#f08a20', '#ffd848', '#fffbe0'],
  kick: ['#2a0608', '#e0401a', '#ffb030', '#fff6d0'],
  finish: ['#22060a', '#d02818', '#ffc83a', '#fffbe8'],
};
export const BURST = { life: 0.2, size: { punch: 18, kick: 22, finish: 30 } };   // seconds; pixels at 8 m

// fill a polygon with whole pixels (no soft edges)
function poly(g, W, H, pts, v) {
  for (let y = 0; y < H; y++) {
    const xs = [], yy = y + 0.5;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [x0, y0] = pts[j], [x1, y1] = pts[i]; if ((y0 <= yy) !== (y1 <= yy)) xs.push(x0 + (yy - y0) / (y1 - y0) * (x1 - x0)); }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.round(xs[k])); x < Math.min(W, Math.round(xs[k + 1])); x++) g[y * W + x] = v;
  }
}
// a dark edge one pixel wide round everything
function outline(g, W, H) { const s = g.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!s[y * W + x] && ((x && s[y * W + x - 1]) || (x < W - 1 && s[y * W + x + 1]) || (y && s[y * W - W + x]) || (y < H - 1 && s[y * W + W + x]))) g[y * W + x] = 1; }
function bake(g, W, H, colors) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  for (let i = 0; i < g.length; i++) if (g[i]) { x.fillStyle = colors[g[i] - 1]; x.fillRect(i % W, (i / W) | 0, 1, 1); }
  return c;
}

// a burst: kind, a way on the screen (0 = right, a quarter turn = down), frame 0..2, one of three shapes
function burst(kind, dir, frame, shape, R) {
  const key = [kind, dir, frame, shape, R].join(); let c = cache.get(key); if (c) return c;
  const r = rng(97 + shape * 131 + (kind === 'kick' ? 7 : kind === 'finish' ? 13 : 0)), S = R * 2 + 6, m = S / 2, g = new Uint8Array(S * S), a0 = dir / 16 * TAU;
  const full = kind === 'finish', open = full ? TAU : kind === 'kick' ? 2.7 : 2.3, n = full ? 13 : kind === 'kick' ? 9 : 7;
  const grow = [0.62, 1, 1.12][frame];
  // the fan: long and short spikes in turn, the longest near the middle of the blow's way
  const spikes = (len, inner) => {
    const q = rng(97 + shape * 131 + n), pts = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, a = a0 - open / 2 + open * u, mid = full ? 0.75 + 0.25 * Math.sin(i * 2.4) : 1 - Math.abs(u - 0.5) * 0.9;
      const L = R * len * grow * mid * (i % 2 ? 0.62 + q() * 0.3 : 0.8 + q() * 0.25);
      const w = open / n / 2 * 0.9;
      pts.push([m + Math.cos(a - w) * R * inner, m + Math.sin(a - w) * R * inner], [m + Math.cos(a + (q() - 0.5) * w) * L, m + Math.sin(a + (q() - 0.5) * w) * L]);
    }
    pts.push([m + Math.cos(a0 + open / 2 + 0.2) * R * inner, m + Math.sin(a0 + open / 2 + 0.2) * R * inner]);
    // the bite: the back edge runs in scallops round the fist
    if (!full) for (let k = 3; k >= 0; k--) { const a = a0 - open / 2 + open * (k / 3), b = R * (k % 2 ? 0.1 : 0.2); pts.push([m + Math.cos(a) * b, m + Math.sin(a) * b]); }
    return pts;
  };
  if (frame < 2) { poly(g, S, S, spikes(1, 0.46), 2); poly(g, S, S, spikes(0.8, 0.38), 3); if (frame === 0) poly(g, S, S, spikes(0.72, 0.34), 4); else poly(g, S, S, spikes(0.5, 0.26), 4); }
  else { // the last frame: only the tips fly on, the middle is gone
    poly(g, S, S, spikes(1, 0.5), 2); const hole = [], k = 18; for (let i = 0; i < k; i++) { const a = i / k * TAU, d = R * (i % 2 ? 0.62 : 0.74); hole.push([m + Math.cos(a) * d, m + Math.sin(a) * d]); } poly(g, S, S, hole, 0);
  }
  if (kind === 'kick') {   // claw streaks: thin curved blades that trail the foot
    for (let k = 0; k < 3; k++) {
      const side = (k - 1) * 0.34, pts = [], back = [], L = R * (0.95 - k * 0.12) * grow;
      for (let i = 0; i <= 6; i++) { const u = i / 6, a = a0 + Math.PI + side + (u - 0.2) * 0.75, d = L * (0.2 + 0.8 * u), w = R * 0.085 * Math.sin(Math.PI * Math.min(1, u + 0.12)) * (frame === 2 ? 0.6 : 1); pts.push([m + Math.cos(a) * d - Math.sin(a) * w, m + Math.sin(a) * d + Math.cos(a) * w]); back.unshift([m + Math.cos(a) * d + Math.sin(a) * w, m + Math.sin(a) * d - Math.cos(a) * w]); }
      poly(g, S, S, [...pts, ...back], frame ? 3 : 4);
    }
  }
  void r; outline(g, S, S); c = bake(g, S, S, COL[kind]); cache.set(key, c); return c;
}
export function drawBurst(ctx, b) {
  const u = 1 - b.t / BURST.life, frame = u < 0.2 ? 0 : u < 0.62 ? 1 : 2, R = Math.max(7, Math.min(44, Math.round(BURST.size[b.kind] * b.k / 2) * 2));
  const c = burst(b.kind, ((Math.round(b.dir / TAU * 16) % 16) + 16) % 16, frame, b.shape, R);
  ctx.drawImage(c, Math.round(b.x - c.width / 2), Math.round(b.y - c.height / 2));
}

// the word on its star: `big` for a knockout
function plate(word, big, shape) {
  const key = ['p', word, big, shape].join(); let c = cache.get(key); if (c) return c;
  const tw = textWidth(word, 1), rx = Math.round(tw / 2 + (big ? 17 : 13)), ry = big ? 17 : 13, pad = 9, W = (rx + pad) * 2, H = (ry + pad) * 2, g = new Uint8Array(W * H), q = rng(31 + shape * 57 + word.length * 11), n = big ? 16 : 13;
  const star = (grow, dx = 0, dy = 0) => { const p = rng(31 + shape * 57 + word.length * 11), pts = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU + 0.1, tip = i % 2 === 0, k = tip ? 0.98 + p() * 0.34 : 0.74 + p() * 0.08; pts.push([W / 2 + dx + Math.cos(a) * rx * k * grow, H / 2 + dy + Math.sin(a) * ry * k * grow]); } return pts; };
  // a dotted shadow low on the left, the dark plate behind, then the star in two golds
  const dots = new Uint8Array(W * H); poly(dots, W, H, star(1.16, -4, 4), 1); for (let i = 0; i < g.length; i++) if (dots[i] && (i % W) % 3 === 0 && ((i / W) | 0) % 3 === 0) g[i] = 1;
  poly(g, W, H, star(1.1, 1, 2), 1); poly(g, W, H, star(1), 2);
  const lo = new Uint8Array(W * H); poly(lo, W, H, star(0.97), 1); for (let i = 0; i < g.length; i++) { const y = (i / W) | 0, x = i % W; if (lo[i] && (y > H * 0.6 || (y > H * 0.5 && (x + y) % 2))) g[i] = 3; }
  c = bake(g, W, H, ['#1c0806', '#ffd848', '#f0a024']); const x = c.getContext('2d');
  // a few rays off the points
  for (let i = 0; i < (big ? 10 : 7); i++) { const a = i / (big ? 10 : 7) * TAU + q() * 0.4, d0 = 1.28, d1 = 1.5 + q() * 0.25; x.fillStyle = i % 2 ? '#1c0806' : '#fff2b0'; for (let s = 0; s < 5; s++) { const d = d0 + (d1 - d0) * s / 4; x.fillRect(Math.round(W / 2 + Math.cos(a) * rx * d), Math.round(H / 2 + Math.sin(a) * ry * d), 1, 1); } }
  drawText(x, word, Math.round(W / 2), Math.round(H / 2) - 3, { align: 'center', color: '#f0341e', color2: '#c01c10', outline: '#2a0806' });
  cache.set(key, c); return c;
}
export const PLATE = { life: 0.75 };
export function drawPlate(ctx, p, W, H) {
  const u = PLATE.life - p.t, c = plate(p.word, p.big, p.shape);
  // it jumps out a little too big, settles, and blinks away at the end
  const k = u < 0.07 ? 1.25 : 1; if (p.t < 0.12 && Math.floor(p.t * 40) % 2) return;
  const w = Math.round(c.width * k), h = Math.round(c.height * k), x = Math.round(Math.max(4, Math.min(W - w - 4, p.x - w / 2))), y = Math.round(Math.max(46, Math.min(H - h - 34, p.y - h / 2 - u * 8)));
  const was = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(c, x, y, w, h); ctx.imageSmoothingEnabled = was;
}
