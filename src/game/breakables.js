// Breakables everywhere (plan 03). Plans 04, 06, 19, 20, 21 and 23 feed this file; it owns anything that breaks.
// - 30 kinds, each a few small boxes (60 vertices or so), built by the builder before the light bake
//   (W.breakable), so they're lit like the rest of the street. ~110 per area.
// - Small things break in 1 hit; Kai shoves them aside when he runs into them (build step 28: only a hit
//   breaks things; a slide or an air kick counts as one). Big things (tables,
//   stalls, fish tanks, TV sets, display cases) block until broken and take 2 hits (the first dents).
//   A slide, a roll or a thug knocked into anything breaks it outright.
// - Drops: 60% nothing, 30% 1-3 coins, 8% a tea cup (+10 health), 2% a bun (+40).
// - A wreckage meter per area (the clear card shows it; the best % is saved).
// - At most 6 breaks are handled a step; the rest wait for the next one.
// - Placement (placeBreakables, called by each area before W.finalize): along the coin trails and in
//   the dead zones the audit found, each spot checked: a floor right under it, no wall or box in the
//   way, clear of ladders, gates, checkpoints, seals, buns and the start, and big things kept 1.6 m off
//   the main path so no checked route is ever blocked.
import { THREE } from '../setup.js';
import { ps1Material } from '../ps1/material.js';
import { TRAILS } from './trails.js';
import { loadSave, writeSave } from './save.js';
import { bunMesh } from './bun.js';
import { COMBAT } from '../config.js';
import { groundBelow } from './physics.js';
import { LOOKS, objectAtlas, lookMeshes, PICKUP_LOOKS } from './looks.js';

export const BREAK = { maxPerStep: 6, runThrough: 2.5, knockSpeed: 2.0, itemLife: 15, rollLife: 4, cupHeal: 10, bunHeal: 40 };

// ---------- the 30 kinds ----------
// boxes: [x0, y0, z0, x1, y1, z1, material, tint] in local metres; materials: bkWood (crate texture),
// bkBarrel (barrel texture), bkPlain (tinted), bkGlow (tinted, not lit: glass, neon, screens)
const b = (x0, y0, z0, x1, y1, z1, m, t) => [x0, y0, z0, x1, y1, z1, m, t];
const P = 'bkPlain', G = 'bkGlow', WD = 'bkWood';
export const KINDS = {
  // street
  crate: { boxes: [b(-0.33, 0, -0.33, 0.33, 0.66, 0.33, WD, 0xc8a878)], sound: 'wood', chips: [0x8a6a3a, 0xb08a50] },
  // plan 28: a wooden training dummy (base, post, two arms, a padded head)
  dummy: { boxes: [b(-0.3, 0, -0.3, 0.3, 0.12, 0.3, P, 0x5a3a1c), b(-0.09, 0.12, -0.09, 0.09, 1.5, 0.09, P, 0x8a5a2a), b(-0.38, 0.95, -0.05, 0.38, 1.05, 0.05, P, 0x7a4a22), b(-0.32, 1.25, -0.05, 0.32, 1.33, 0.05, P, 0x7a4a22), b(-0.16, 1.5, -0.16, 0.16, 1.8, 0.16, P, 0xb8302a)], sound: 'wood', chips: [0x8a5a2a, 0xb8302a], solid: true, hits: 3, dojo: true },
  boxes: { boxes: [b(-0.4, 0, -0.3, 0.1, 0.45, 0.2, P, 0xb89060), b(0.05, 0, -0.25, 0.45, 0.35, 0.25, P, 0xa88050), b(-0.25, 0.45, -0.2, 0.15, 0.75, 0.15, P, 0xc8a070)], sound: 'squelch', chips: [0xb89060, 0x8a6a40] },
  pot: { boxes: [b(-0.2, 0, -0.2, 0.2, 0.4, 0.2, P, 0xb0582c), b(-0.14, 0.4, -0.14, 0.14, 0.48, 0.14, P, 0x8a4020)], sound: 'clay', chips: [0xb0582c, 0x7a3818] },
  plantPot: { boxes: [b(-0.22, 0, -0.22, 0.22, 0.38, 0.22, P, 0xa05030), b(-0.3, 0.38, -0.3, 0.3, 0.8, 0.3, P, 0x3a7a3a)], sound: 'clay', chips: [0xa05030, 0x3a7a3a] },
  barrel: { boxes: [b(-0.3, 0, -0.3, 0.3, 0.9, 0.3, 'bkBarrel', 0xffffff)], sound: 'metal', chips: [0x5a4a3a, 0x8a3a2a] },
  bags: { boxes: [b(-0.4, 0, -0.3, 0.05, 0.4, 0.15, P, 0x2a3a2a), b(-0.05, 0, -0.2, 0.4, 0.32, 0.25, P, 0x1e2a24), b(-0.2, 0.3, -0.15, 0.15, 0.55, 0.15, P, 0x34463a)], sound: 'squelch', chips: [0x2a3a2a, 0x6a6a4a] },
  bicycle: { boxes: [b(-0.75, 0, -0.04, -0.25, 0.5, 0.04, P, 0x202428), b(0.25, 0, -0.04, 0.75, 0.5, 0.04, P, 0x202428), b(-0.5, 0.4, -0.03, 0.5, 0.48, 0.03, P, 0xc03028), b(-0.3, 0.45, -0.03, -0.22, 0.85, 0.03, P, 0xc03028), b(0.4, 0.45, -0.12, 0.46, 0.95, 0.12, P, 0x808890)], sound: 'metal', chips: [0xc03028, 0x808890], bell: true },
  lantern: { boxes: [b(-0.18, 0, -0.18, 0.18, 0.08, 0.18, P, 0x302020), b(-0.04, 0.08, -0.04, 0.04, 0.55, 0.04, P, 0x302020), b(-0.2, 0.55, -0.2, 0.2, 1.0, 0.2, G, 0xe04030)], sound: 'squelch', chips: [0xe04030, 0xf0c060] },
  signboard: { boxes: [b(-0.35, 0, -0.12, 0.35, 0.85, 0.12, P, 0xe8d8b0), b(-0.37, 0.7, -0.13, 0.37, 0.86, 0.13, P, 0xb02a20)], sound: 'wood', chips: [0xe8d8b0, 0xb02a20] },
  display: { boxes: [b(-0.55, 0, -0.3, 0.55, 0.5, 0.3, P, 0x6a4a30), b(-0.5, 0.5, -0.25, 0.5, 0.95, 0.25, G, 0x7ab0c0)], sound: 'glass', chips: [0xa8d8e8, 0x6a4a30], solid: true, hits: 2 },
  birdcage: { boxes: [b(-0.2, 0, -0.2, 0.2, 0.05, 0.2, P, 0xc8a040), b(-0.18, 0.05, -0.18, 0.18, 0.5, 0.18, P, 0xe0c060), b(-0.05, 0.5, -0.05, 0.05, 0.62, 0.05, P, 0xc8a040)], sound: 'metal', chips: [0xe0c060] },
  // market
  melons: { boxes: [b(-0.45, 0, -0.3, 0.45, 0.25, 0.3, P, 0x3a7a2a), b(-0.3, 0.25, -0.2, 0.3, 0.45, 0.2, P, 0x4a8a32), b(-0.12, 0.45, -0.1, 0.12, 0.6, 0.1, P, 0x2e6a22)], sound: 'squelch', chips: [0x3a7a2a, 0xe04848], roll: 0x3a7a2a },
  oranges: { boxes: [b(-0.33, 0, -0.25, 0.33, 0.4, 0.25, WD, 0xc8a878), b(-0.3, 0.4, -0.22, 0.3, 0.52, 0.22, P, 0xf08a20)], sound: 'wood', chips: [0xf08a20, 0x8a6a3a], roll: 0xf08a20 },
  steamers: { boxes: [b(-0.25, 0, -0.25, 0.25, 0.2, 0.25, P, 0xc8a060), b(-0.25, 0.2, -0.25, 0.25, 0.4, 0.25, P, 0xb89050), b(-0.25, 0.4, -0.25, 0.25, 0.6, 0.25, P, 0xc8a060), b(-0.27, 0.6, -0.27, 0.27, 0.66, 0.27, P, 0xa88040)], sound: 'wood', chips: [0xc8a060] },
  bottles: { boxes: [b(-0.42, 0, -0.16, -0.36, 0.9, 0.16, P, 0x5a3a24), b(0.36, 0, -0.16, 0.42, 0.9, 0.16, P, 0x5a3a24), b(-0.42, 0.4, -0.16, 0.42, 0.45, 0.16, P, 0x5a3a24), b(-0.32, 0.45, -0.06, 0.3, 0.75, 0.06, G, 0x3a8a4a), b(-0.32, 0, -0.06, 0.3, 0.32, 0.06, G, 0x8a5a2a)], sound: 'glass', chips: [0x3a8a4a, 0x8a5a2a] },
  noodleTable: { boxes: [b(-0.6, 0.62, -0.4, 0.6, 0.7, 0.4, P, 0x8a4a2a), b(-0.55, 0, -0.35, -0.47, 0.62, 0.35, P, 0x6a3a20), b(0.47, 0, -0.35, 0.55, 0.62, 0.35, P, 0x6a3a20), b(-0.4, 0.7, -0.15, -0.1, 0.82, 0.15, P, 0xe8e8e0), b(0.1, 0.7, -0.15, 0.4, 0.82, 0.15, P, 0xe8e8e0)], sound: 'wood', chips: [0x8a4a2a, 0xe8e8e0], solid: true, hits: 2 },
  fruitStall: { boxes: [b(-0.8, 0, -0.45, 0.8, 0.7, 0.45, WD, 0xb08a60), b(-0.75, 0.7, -0.4, 0.75, 0.85, 0.4, P, 0xd8a030), b(-0.8, 0.85, -0.45, -0.7, 1.15, -0.35, P, 0x6a4a30), b(0.7, 0.85, -0.45, 0.8, 1.15, -0.35, P, 0x6a4a30)], sound: 'wood', chips: [0xd8a030, 0xe04848, 0xb08a60], solid: true, hits: 2, roll: 0xd8a030 },
  fishTank: { boxes: [b(-0.5, 0, -0.3, 0.5, 0.45, 0.3, P, 0x3a3a40), b(-0.48, 0.45, -0.28, 0.48, 1.05, 0.28, G, 0x4a8ab0), b(-0.1, 0.7, -0.05, 0.1, 0.8, 0.05, G, 0xf08030)], sound: 'glass', chips: [0xa8d8e8, 0xf08030], solid: true, hits: 2, splash: true },
  mahjong: { boxes: [b(-0.5, 0.6, -0.5, 0.5, 0.68, 0.5, P, 0x2a6a3a), b(-0.45, 0, -0.45, -0.38, 0.6, 0.45, P, 0x5a3a20), b(0.38, 0, -0.45, 0.45, 0.6, 0.45, P, 0x5a3a20), b(-0.3, 0.68, -0.3, 0.3, 0.73, 0.3, P, 0xe8e0c8)], sound: 'wood', chips: [0xe8e0c8, 0x2a6a3a], solid: true, hits: 2 },
  // indoors
  chair: { boxes: [b(-0.22, 0.42, -0.22, 0.22, 0.47, 0.22, P, 0x7a4a2a), b(-0.2, 0, -0.2, -0.15, 0.42, 0.2, P, 0x6a3a20), b(0.15, 0, -0.2, 0.2, 0.42, 0.2, P, 0x6a3a20), b(-0.22, 0.47, 0.17, 0.22, 0.95, 0.22, P, 0x7a4a2a)], sound: 'wood', chips: [0x7a4a2a] },
  table: { boxes: [b(-0.7, 0.7, -0.45, 0.7, 0.78, 0.45, P, 0x8a5a32), b(-0.65, 0, -0.4, -0.58, 0.7, 0.4, P, 0x6a4022), b(0.58, 0, -0.4, 0.65, 0.7, 0.4, P, 0x6a4022)], sound: 'wood', chips: [0x8a5a32], solid: true, hits: 2 },
  vase: { boxes: [b(-0.14, 0, -0.14, 0.14, 0.45, 0.14, P, 0x3a5aa0), b(-0.09, 0.45, -0.09, 0.09, 0.6, 0.09, P, 0xe0e0e8)], sound: 'clay', chips: [0x3a5aa0, 0xe0e0e8] },
  plates: { boxes: [b(-0.18, 0, -0.18, 0.18, 0.25, 0.18, P, 0xf0f0e8), b(-0.2, 0.25, -0.2, 0.2, 0.28, 0.2, P, 0x6a8ac8)], sound: 'clay', chips: [0xf0f0e8, 0x6a8ac8] },
  tv: { boxes: [b(-0.35, 0, -0.3, 0.35, 0.5, 0.3, P, 0x5a4a3a), b(-0.32, 0.5, -0.28, 0.32, 0.98, 0.28, P, 0x3a3a40), b(-0.26, 0.56, 0.281, 0.22, 0.92, 0.29, G, 0x8ab8d0)], sound: 'glass', chips: [0x3a3a40, 0x8ab8d0], solid: true, hits: 2, flash: true },
  pane: { boxes: [b(-0.5, 0, -0.1, 0.5, 0.06, 0.1, P, 0x5a4a3a), b(-0.46, 0.06, -0.03, 0.46, 1.1, 0.03, G, 0x9ac8d8)], sound: 'glass', chips: [0xa8d8e8] },
  // roofs
  neonTube: { boxes: [b(-0.6, 0, -0.08, 0.6, 0.08, 0.08, P, 0x303038), b(-0.55, 0.08, -0.03, 0.55, 0.16, 0.03, G, 0xff40a0), b(-0.55, 0.16, -0.03, -0.48, 0.6, 0.03, G, 0xff40a0)], sound: 'glass', chips: [0xff40a0, 0xffffff], flash: true },
  bamboo: { boxes: [b(-0.6, 0, -0.15, 0.6, 0.12, -0.03, P, 0xa8a040), b(-0.6, 0, 0.0, 0.6, 0.12, 0.12, P, 0x98903a), b(-0.6, 0.12, -0.08, 0.6, 0.24, 0.06, P, 0xb0a848)], sound: 'wood', chips: [0xa8a040] },
  washing: { boxes: [b(-0.6, 0, -0.04, -0.56, 1.1, 0.04, P, 0x707880), b(0.56, 0, -0.04, 0.6, 1.1, 0.04, P, 0x707880), b(-0.56, 1.02, -0.02, 0.56, 1.06, 0.02, P, 0xd0d0d0), b(-0.5, 0.5, -0.02, -0.1, 1.02, 0.02, P, 0x4a7ab0), b(0.05, 0.6, -0.02, 0.45, 1.02, 0.02, P, 0xe0d0b0)], sound: 'squelch', chips: [0x4a7ab0, 0xe0d0b0] },
  dish: { boxes: [b(-0.08, 0, -0.08, 0.08, 0.5, 0.08, P, 0x707880), b(-0.35, 0.5, -0.06, 0.35, 0.95, 0.06, P, 0xd8d8d0)], sound: 'metal', chips: [0xd8d8d0] },
  bucket: { boxes: [b(-0.18, 0, -0.18, 0.18, 0.35, 0.18, P, 0x6a7a8a), b(-0.15, 0.3, -0.15, 0.15, 0.34, 0.15, G, 0x4a7aa0)], sound: 'metal', chips: [0x6a7a8a], splash: true },
  // plan 19: a fireworks crate (hit it: a fuse burns 1.2 s, then it pops; hazards.js)
  fireworks: { boxes: [b(-0.32, 0, -0.32, 0.32, 0.6, 0.32, P, 0xc02820), b(-0.34, 0.6, -0.34, 0.34, 0.66, 0.34, P, 0xe8c040), b(-0.03, 0.66, -0.03, 0.03, 0.85, 0.03, P, 0x302018)], sound: 'wood', chips: [0xc02820, 0xe8c040], fireworks: true },
};
for (const [k, v] of Object.entries(KINDS)) { v.name = k; v.hits = v.hits || 1; v.h = Math.max(...v.boxes.map((q) => q[4])); }
// build step 28: each kind's new look (looks.js); ?oldlook keeps the plain boxes (for before-and-after pictures)
let OLD_LOOK = false;
try { OLD_LOOK = new URLSearchParams(location.search).has('oldlook'); } catch { /* node */ }
if (!OLD_LOOK) for (const [k, v] of Object.entries(KINDS)) if (LOOKS[k]) v.look = LOOKS[k];

// which kinds each area uses, and how often (small things far more than big ones)
const MIX = {
  street: ['crate', 'crate', 'boxes', 'pot', 'plantPot', 'barrel', 'bags', 'bags', 'bicycle', 'lantern', 'signboard', 'birdcage', 'display'],
  market: ['melons', 'oranges', 'steamers', 'bottles', 'crate', 'boxes', 'noodleTable', 'fruitStall', 'fishTank', 'mahjong', 'bags'],
  indoor: ['chair', 'chair', 'vase', 'plates', 'steamers', 'bottles', 'pane', 'crate', 'boxes', 'table', 'tv', 'noodleTable', 'fishTank', 'mahjong'],
  pier: ['crate', 'crate', 'barrel', 'barrel', 'boxes', 'bucket', 'bags', 'bamboo'],
  roof: ['neonTube', 'bamboo', 'washing', 'dish', 'bucket', 'plantPot', 'pot', 'crate', 'bags', 'birdcage', 'lantern', 'signboard'],
};
// per area: which mix along each trail line (by index), and clusters in the audit's dead zones
// cluster: { rect: [e0, e1, n0, n1], h, n, mix }
export const PLACE = {
  '1': { target: 112, lines: ['street', 'roof', 'market', 'street', 'roof', 'roof', 'roof', 'roof', 'roof', 'street'],
    clusters: [
      { rect: [8, 38, -9, -3], h: 0, n: 14, mix: 'street' },          // the east half of the street
      { rect: [18, 38, 31, 52], h: 0, n: 16, mix: 'street' },         // the east and north of the yard
      { rect: [-8, 12, 47, 53], h: 0, n: 8, mix: 'street' },          // the north of the yard
      { rect: [26, 38, 15, 25], h: 0.15, n: 8, mix: 'market' },       // the market
    ] },
  '2': { target: 112, lines: ['indoor', 'indoor', 'pier', 'pier', null, 'pier', 'pier'],   // none on the cargo tower top: they hid Kai on the floor behind it
    clusters: [
      { rect: [-19, -10, -9, 7], h: 0.15, n: 12, mix: 'indoor' },     // the dining room's west end
      { rect: [11, 29, -9, 7], h: 0.15, n: 10, mix: 'indoor' },       // the kitchen
      { rect: [-28, -16, 9, 32], h: 0.15, n: 12, mix: 'pier' },       // the warehouse's west side
      { rect: [-19, 1, 35, 46], h: 0.15, n: 14, mix: 'pier' },        // the west pier
      { rect: [6, 20, 35, 46], h: 0.15, n: 8, mix: 'pier' },          // the east pier
    ] },
  '3': { target: 108, lines: ['roof', 'roof', 'roof', 'roof', 'roof', 'roof', 'roof', 'roof'],
    clusters: [
      { rect: [-17, -7, 9, 15], h: 3, n: 10, mix: 'roof' },           // the west tenements
      { rect: [-6, 12, 0, 6], h: 3, n: 8, mix: 'roof' },              // the low tenement's south part
      { rect: [-20, -10, 38, 40], h: 12, n: 6, mix: 'roof' },         // the high bridge (west)
      { rect: [12, 30, 24, 33], h: 6.8, n: 10, mix: 'roof' },         // the scaffold roof
      { rect: [3, 26, 37.2, 40.8], h: 12, n: 8, mix: 'roof' },        // the terrace's north edge
      { rect: [24, 33, 4, 13], h: 3, n: 8, mix: 'roof' },             // the balcony roof
      { rect: [-26, -18, 17, 25], h: 7, n: 6, mix: 'roof' },          // the hotel roof
    ] },
};

// a small seeded random, so placements are the same every load
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

export function ensureMats(W) {
  if (W.mats.bkPlain) return;
  W.defineMat('bkWood', { map: 'crate', uvMode: 'face' });
  W.defineMat('bkBarrel', { map: 'barrel', uvMode: 'face' });
  W.defineMat('bkPlain', { color: 0xffffff });
  W.defineMat('bkGlow', { color: 0xffffff, emissive: true });
  // build step 28: the object atlas, lit and glowing
  if (!W.tex.objAtlas) W.tex.objAtlas = objectAtlas();
  W.defineMat('bkAtlas', { map: 'objAtlas', uvMode: 'face' });
  W.defineMat('bkAtlasGlow', { map: 'objAtlas', uvMode: 'face', emissive: true });
}

const distSeg = (px, pz, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const u = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
  return Math.hypot(px - ax - dx * u, pz - az - dz * u);
};

// Call before W.finalize(scene). spawn: { x, z } of the area start. Returns the entries placed.
export function placeBreakablesScatter(W, areaKey, spawn) {
  const plan = PLACE[areaKey];
  if (!plan) return [];
  ensureMats(W);
  const R = rng(1000 + Number(areaKey) * 77);
  const trails = TRAILS[areaKey] || [];
  const segs = [];
  for (const line of trails) for (let i = 0; i < line.length - 1; i++) segs.push([line[i][0], -line[i][1], line[i + 1][0], -line[i + 1][1], Math.min(line[i][2], line[i + 1][2]) - 0.5, Math.max(line[i][2], line[i + 1][2]) + 2.5]);
  const nearPath = (x, z, y, d) => segs.some(([ax, az, bx, bz, y0, y1]) => y >= y0 && y <= y1 && distSeg(x, z, ax, az, bx, bz) < d);
  const placed = [];
  const cols = W.colliders;
  const floorAt = (x, z, h) => {
    let best = -Infinity, bc = null;
    // never on a moving platform or a belt (it would hang in the air once they move), nor a falling plank (plan 16)
    for (const c of cols) { if (!c.active || c.tag === 'breakable' || c.tag === 'platform' || c.tag === 'belt' || c.tag === 'plank') continue; if (x < c.minX || x > c.maxX || z < c.minZ || z > c.maxZ) continue; if (c.maxY <= h + 0.5 && c.maxY > best) { best = c.maxY; bc = c; } }
    return { y: best, c: bc };
  };
  const ok = (kind, x, z, h, yaw) => {
    const K = KINDS[kind];
    const f = floorAt(x, z, h);
    if (!(Math.abs(f.y - h) <= 0.3)) return null;
    const y = f.y;
    // footprint after the quarter turn
    let hx = 0, hz = 0;
    for (const q of K.boxes) { hx = Math.max(hx, Math.abs(q[0]), Math.abs(q[3])); hz = Math.max(hz, Math.abs(q[2]), Math.abs(q[5])); }
    if ((Math.round(yaw / (Math.PI / 2)) & 1) === 1) [hx, hz] = [hz, hx];
    // the floor must hold all four corners at the same height (no overhang off an edge)
    for (const [cx, cz] of [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]]) if (Math.abs(floorAt(x + cx, z + cz, h).y - y) > 0.04) return null;
    // nothing in the way (a margin of 0.12 m), and a 0.5 m ring free of walls for big things
    const m = K.solid ? 0.5 : 0.12;
    for (const c of cols) {
      if (!c.active || c.maxY <= y + 0.03 || c.minY >= y + K.h + 0.3) continue;
      if (x + hx + m > c.minX && x - hx - m < c.maxX && z + hz + m > c.minZ && z - hz - m < c.maxZ) return null;
    }
    // clear of ladders, gates, checkpoints, pickups, the start, other breakables, water
    for (const L of W.ladders) if (Math.hypot(L.x - x, L.z - z) < 1.6) return null;
    for (const sc of Object.values(W.shortcuts || {})) { const c = sc.collider || sc.entry?.collider; if (c && x > c.minX - 1.6 && x < c.maxX + 1.6 && z > c.minZ - 1.6 && z < c.maxZ + 1.6) return null; if (sc.ladder && Math.hypot(sc.ladder.x - x, sc.ladder.z - z) < 1.8) return null; }
    for (const cp of W.checkpoints) if (Math.hypot(cp.x - x, cp.z - z) < 1.8) return null;
    for (const p of W.pickups) if (Math.hypot(p.x - x, p.z - z) < 1.5) return null;
    if (spawn && Math.hypot(spawn.x - x, spawn.z - z) < 3) return null;
    for (const w of W.waters || []) if (x > Math.min(w.x0, w.x1) - 1 && x < Math.max(w.x0, w.x1) + 1 && z > Math.min(w.z0, w.z1) - 1 && z < Math.max(w.z0, w.z1) + 1) return null;
    for (const e of placed) if (Math.hypot(e.center.x - x, e.center.z - z) < 1.1) return null;
    // plan 18: never in a mover's lane (its whole sweep, plus 0.8 m)
    for (const pl of W.platforms || []) {
      const B = pl.baseBounds, m = pl.motion;
      const o0 = m.travel != null ? Math.min(0, m.travel) : -Math.abs(m.amp || 0), o1 = m.travel != null ? Math.max(0, m.travel) : Math.abs(m.amp || 0);
      const sx = m.axis === 'x', sy = m.axis === 'y', sz = m.axis === 'z';
      if (x > B.minX + (sx ? o0 : 0) - 0.8 && x < B.maxX + (sx ? o1 : 0) + 0.8 && z > B.minZ + (sz ? o0 : 0) - 0.8 && z < B.maxZ + (sz ? o1 : 0) + 0.8
        && y + 1.2 > B.minY + (sy ? o0 : 0) - 0.5 && y < B.maxY + (sy ? o1 : 0) + 0.5) return null;
    }
    // the camera looks down at 39 degrees from the south: a thing near the north edge of a raised floor
    // would hide the lower floor behind it, so keep it back from such edges
    for (let d = 0.6; d <= 5.4; d += 0.6) {
      const lower = floorAt(x, z - d, y - 0.9).y;
      if (lower > -50 && lower < y - 0.9 && d < (K.h + (y - lower)) / 0.81 + 0.4) return null;
    }
    // big things stay 1.6 m off the main path; small ones may sit right by it (Kai runs through them)
    if (K.solid && nearPath(x, z, y, 1.6)) return null;
    if (!K.solid && nearPath(x, z, y, 0.55)) return null;
    return y;
  };
  const tryPut = (kind, x, z, h) => {
    const yaw = Math.floor(R() * 4) * (Math.PI / 2);
    const y = ok(kind, x, z, h, yaw);
    if (y == null) return false;
    placed.push(W.breakable(kind, KINDS[kind], x, y, z, { yaw }));
    return true;
  };
  const pick = (mix) => { const list = MIX[mix]; return list[Math.floor(R() * list.length)]; };
  // clusters first (the dead zones), then along the trails until the target
  for (const cl of plan.clusters) {
    let put = 0;
    for (let t = 0; t < cl.n * 12 && put < cl.n; t++) {
      const e = cl.rect[0] + R() * (cl.rect[1] - cl.rect[0]), n = cl.rect[2] + R() * (cl.rect[3] - cl.rect[2]);
      if (tryPut(pick(cl.mix), e, -n, cl.h)) put++;
    }
  }
  for (let pass = 0; pass < 6 && placed.length < plan.target; pass++) {
    trails.forEach((line, li) => {
      const mix = plan.lines[li];
      if (!mix) return;
      for (let i = 0; i < line.length - 1 && placed.length < plan.target; i++) {
        const [e0, n0, h0] = line[i], [e1, n1, h1] = line[i + 1];
        const len = Math.hypot(e1 - e0, n1 - n0), steps = Math.max(1, Math.floor(len / 2.6));
        const nx = -(n1 - n0) / (len || 1), ne = (e1 - e0) / (len || 1);   // the side direction (map numbers)
        for (let s = 0; s < steps && placed.length < plan.target; s++) {
          const u = (s + 0.5 + (R() - 0.5) * 0.6) / steps, side = (R() < 0.5 ? -1 : 1) * (0.9 + R() * 1.6 + pass * 0.3);
          const e = e0 + (e1 - e0) * u + nx * side * -1, n = n0 + (n1 - n0) * u + ne * side;
          tryPut(pick(mix), e, -n, h0 + (h1 - h0) * u);
        }
      }
    });
  }
  return placed;
}

// ---------- plan 32 (15 Dec, the user: "the items on the map are scattered randomly and dont really make sense") ----------
// Set dressing instead of scatter. Same safety rules as the scatter above, same count, but every thing now has a reason:
// - Small scenes ("sets") of 1 to 3 things side by side against a real wall, backs to the wall, fronts facing out
//   (a back door's bin bags, a shop front's signboard and plant pots, a stall's fruit, a pier's drums, a roof's washing).
// - The set's kind comes from where it stands: the area's zone rectangles (PLACE clusters), else the nearest trail line's mix.
// - Big (solid) things never stand against a wall Kai can run up (it would block the run): there a set drops them.
//   Indoors, tables stand in tidy rows with a chair each side instead.
// - North faces get nothing (from the camera, a thing there stands behind its wall, and the two together hide Kai).
// Two scatter rules are relaxed for set members on purpose: a big thing may stand flush to a wall (the old 0.5 m ring),
// and members may stand side by side (the old 1.1 m gap between any two things); they still never overlap.
// ?scatter brings the old random placement back (to compare).
const SETS = {
  street: [['bags', 'bags', 'crate'], ['crate', 'crate', 'boxes'], ['plantPot', 'signboard', 'plantPot'], ['bicycle', 'plantPot'],
    ['birdcage', 'crate', 'birdcage'], ['barrel', 'barrel'], ['display', 'signboard'], ['lantern', 'pot', 'lantern'], ['bags', 'boxes']],
  market: [['oranges', 'melons', 'oranges'], ['fruitStall', 'oranges'], ['steamers', 'steamers', 'bottles'], ['noodleTable', 'steamers'],
    ['fishTank', 'bucket'], ['mahjong', 'chair'], ['melons', 'crate', 'melons'], ['bottles', 'crate', 'bags']],
  indoor: [['bottles', 'plates', 'vase'], ['steamers', 'steamers', 'crate'], ['tv', 'chair'], ['pane', 'plates'], ['fishTank', 'vase'],
    ['boxes', 'crate'], ['bottles', 'bottles'], ['chair', 'plates', 'chair']],
  pier: [['crate', 'crate', 'barrel'], ['barrel', 'barrel', 'barrel'], ['bucket', 'bags', 'bamboo'], ['boxes', 'crate'], ['crate', 'barrel', 'bucket']],
  roof: [['washing', 'bucket'], ['dish', 'plantPot'], ['plantPot', 'plantPot', 'pot'], ['bamboo', 'bamboo'], ['neonTube', 'signboard'],
    ['lantern', 'birdcage'], ['crate', 'bags'], ['washing', 'plantPot']],
};
const NORM = { pz: [0, 1], nz: [0, -1], px: [1, 0], nx: [-1, 0] };
const QOF = { pz: 0, px: 1, nz: 2, nx: 3 };   // the quarter turn that points a thing's front (+z) along the wall's normal

export function placeBreakables(W, areaKey, spawn) {
  let scatter = false;
  try { scatter = new URLSearchParams(location.search).has('scatter'); } catch { /* node */ }
  if (scatter) return placeBreakablesScatter(W, areaKey, spawn);
  const plan = PLACE[areaKey];
  if (!plan) return [];
  const target = plan.target - 6;   // (the daredevil spots add 6 to 9 of their own; the check wants 100 to 120 in all)
  ensureMats(W);
  const R = rng(3200 + Number(areaKey) * 77);
  const trails = TRAILS[areaKey] || [];
  const segs = [];
  trails.forEach((line, li) => { for (let i = 0; i < line.length - 1; i++) segs.push([line[i][0], -line[i][1], line[i + 1][0], -line[i + 1][1], Math.min(line[i][2], line[i + 1][2]) - 0.5, Math.max(line[i][2], line[i + 1][2]) + 2.5, li]); });
  const pathDist = (x, z, y) => { let d = 1e9, li = -1; for (const [ax, az, bx, bz, y0, y1, l] of segs) { if (y < y0 || y > y1) continue; const q = distSeg(x, z, ax, az, bx, bz); if (q < d) { d = q; li = l; } } return { d, li }; };
  const placed = [];
  const cols = W.colliders;
  const unseen = (c) => !c.mat && c.occluder === false;   // the invisible stops (the rooftops' buildings have no material name but are drawn)
  const skipTag = (c) => !c.active || c.tag === 'breakable' || c.tag === 'platform' || c.tag === 'belt' || c.tag === 'plank';
  const floorAt = (x, z, h) => {
    let best = -Infinity;
    for (const c of cols) { if (skipTag(c)) continue; if (x < c.minX || x > c.maxX || z < c.minZ || z > c.maxZ) continue; if (c.maxY <= h + 0.5 && c.maxY > best) best = c.maxY; }
    return best;
  };
  // the faces Kai can wall-run (the same rule as world/wallruns.js, which runs later, in finalize)
  const moving = new Set();
  for (const d of W.dynamic || []) if (d.collider) moving.add(d.collider);
  for (const sc of Object.values(W.shortcuts || {})) { if (sc && sc.collider) moving.add(sc.collider); if (sc && sc.entry && sc.entry.collider) moving.add(sc.entry.collider); }
  const runnable = (c, f) => (c.wallrun && c.wallrun.includes(f)) || (f !== 'nz' && c.tag === 'solid' && c.occluder !== false && !c.bounce && !moving.has(c)
    && !(c.group && /^shortcut/.test(c.group)) && c.maxY - c.minY >= 1.5 && (f === 'pz' ? c.maxX - c.minX : c.maxZ - c.minZ) >= 1);
  const footprint = (K, q) => {
    let hx = 0, hz = 0;
    for (const b of K.boxes) { hx = Math.max(hx, Math.abs(b[0]), Math.abs(b[3])); hz = Math.max(hz, Math.abs(b[2]), Math.abs(b[5])); }
    return (q & 1) ? [hz, hx] : [hx, hz];
  };
  // the scatter's checks, with the two set rules relaxed (see the top)
  const ok = (kind, x, z, h, q, inSet) => {
    const K = KINDS[kind];
    const y = floorAt(x, z, h);
    if (!(Math.abs(y - h) <= 0.3)) return null;
    const [hx, hz] = footprint(K, q);
    for (const [cx, cz] of [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]]) if (Math.abs(floorAt(x + cx, z + cz, h) - y) > 0.04) return null;
    const m = inSet ? 0.04 : (K.solid ? 0.5 : 0.12);
    for (const c of cols) {
      if (!c.active || c.maxY <= y + 0.03 || c.minY >= y + K.h + 0.3) continue;
      if (x + hx + m > c.minX && x - hx - m < c.maxX && z + hz + m > c.minZ && z - hz - m < c.maxZ) return null;
    }
    for (const L of W.ladders) if (Math.hypot(L.x - x, L.z - z) < 1.6) return null;
    for (const sc of Object.values(W.shortcuts || {})) { const c = sc.collider || sc.entry?.collider; if (c && x > c.minX - 1.6 && x < c.maxX + 1.6 && z > c.minZ - 1.6 && z < c.maxZ + 1.6) return null; if (sc.ladder && Math.hypot(sc.ladder.x - x, sc.ladder.z - z) < 1.8) return null; }
    for (const q of W.keepOut || []) if (Math.hypot(q[0] - x, q[1] - z) < q[2]) return null;   // (18 Dec: nothing in front of a generator)
    for (const cp of W.checkpoints) if (Math.hypot(cp.x - x, cp.z - z) < 1.8) return null;
    for (const p of W.pickups) if (Math.hypot(p.x - x, p.z - z) < 1.5) return null;
    if (spawn && Math.hypot(spawn.x - x, spawn.z - z) < 3) return null;
    for (const w of W.waters || []) if (x > Math.min(w.x0, w.x1) - 1 && x < Math.max(w.x0, w.x1) + 1 && z > Math.min(w.z0, w.z1) - 1 && z < Math.max(w.z0, w.z1) + 1) return null;
    // nothing under an overhang, a canopy or a hanging thing (a person standing there is already half hidden; plan 32)
    for (const c of cols) if (c.active && !unseen(c) && c.minY > y + 1.0 && c.minY < y + 4.5 && x + hx + 1 > c.minX && x - hx - 1 < c.maxX && z + hz + 1 > c.minZ && z - hz - 1 < c.maxZ) return null;
    for (const e of W.breakables || []) { const c = e.collider; if (!placed.includes(e) && c.minY > y + 0.9 && c.minY < y + 4.5 && x + hx + 1 > c.minX && x - hx - 1 < c.maxX && z + hz + 1 > c.minZ && z - hz - 1 < c.maxZ) return null; }
    // never overlapping another thing (a set's members stand side by side; separate things keep the old 1.1 m)
    for (const e of placed) {
      const c = e.collider;
      if (x + hx + 0.04 > c.minX && x - hx - 0.04 < c.maxX && z + hz + 0.04 > c.minZ && z - hz - 0.04 < c.maxZ) return null;
      if (!inSet && Math.hypot(e.center.x - x, e.center.z - z) < 1.1) return null;
    }
    for (const pl of W.platforms || []) {
      const B = pl.baseBounds, mo = pl.motion;
      const o0 = mo.travel != null ? Math.min(0, mo.travel) : -Math.abs(mo.amp || 0), o1 = mo.travel != null ? Math.max(0, mo.travel) : Math.abs(mo.amp || 0);
      const sx = mo.axis === 'x', sy = mo.axis === 'y', sz = mo.axis === 'z';
      if (x > B.minX + (sx ? o0 : 0) - 0.8 && x < B.maxX + (sx ? o1 : 0) + 0.8 && z > B.minZ + (sz ? o0 : 0) - 0.8 && z < B.maxZ + (sz ? o1 : 0) + 0.8
        && y + 1.2 > B.minY + (sy ? o0 : 0) - 0.5 && y < B.maxY + (sy ? o1 : 0) + 0.5) return null;
    }
    // (plan 32: the scan stops at a wall rising from this floor: what lies behind it is hidden by the wall already,
    // and the ground under a building isn't a floor anyone sees)
    for (let d = 0.6; d <= 5.4; d += 0.6) {
      if (cols.some((c) => !skipTag(c) && !unseen(c) && x > c.minX && x < c.maxX && z - d > c.minZ && z - d < c.maxZ && c.minY <= y + 0.05 && c.maxY > y + 0.6)) break;
      const lower = floorAt(x, z - d, y - 0.9);
      if (lower > -50 && lower < y - 0.9 && d < (K.h + (y - lower)) / 0.81 + 0.4) return null;
    }
    const pd = pathDist(x, z, y).d;
    if (K.solid && pd < 1.6) return null;
    if (!K.solid && pd < 0.55) return null;
    return y;
  };
  const zoneMix = (x, z, y) => {
    for (const cl of plan.clusters) if (x >= cl.rect[0] && x <= cl.rect[1] && -z >= cl.rect[2] && -z <= cl.rect[3] && Math.abs(y - cl.h) < 1.5) return { mix: cl.mix, cl: true };
    const p = pathDist(x, z, y);
    if (p.d > 8 || p.li < 0) return null;
    const mix = plan.lines[p.li];
    return mix ? { mix, cl: false, d: p.d } : null;
  };
  // 1. wall slots: every 1 m along each wall face, on the floor at its foot
  const slots = [];
  cols.forEach((c, ci) => {
    if (skipTag(c) || c.tag === 'water' || unseen(c)) return;   // only drawn boxes (not the invisible stops)
    for (const f of ['pz', 'px', 'nx', 'nz']) {
      if (c.faces && c.faces[f] === false) continue;
      const [nx, nz] = NORM[f];
      const alongX = f === 'pz' || f === 'nz';
      const a0 = alongX ? c.minX : c.minZ, a1 = alongX ? c.maxX : c.maxZ;
      if (a1 - a0 < 1.2) continue;
      const run = runnable(c, f);
      for (let a = a0 + 0.6; a <= a1 - 0.6 + 1e-6; a += 1.0) {
        const px = alongX ? a : (nx > 0 ? c.maxX : c.minX) + nx * 0.3;
        const pz = alongX ? (nz > 0 ? c.maxZ : c.minZ) + nz * 0.3 : a;
        const y = floorAt(px, pz, c.maxY - 0.5);
        if (y < c.minY - 0.05 || c.maxY - y < 0.6 || y < -5) continue;   // the wall must reach down to this floor and stand above it
        if (f === 'nz') continue;   // a north face: what stands there is behind the wall from the camera, and with the wall it hides Kai
        const z = zoneMix(px, pz, y);
        if (!z) continue;
        slots.push({ ci, f, a, x: px, z: pz, y, nx, nz, run, mix: z.mix, cl: z.cl, d: z.d ?? 0 });
      }
    }
  });
  // roofs and piers: also along the rim of a raised floor (where it drops away), things with their backs to the drop
  cols.forEach((c, ci) => {
    if (skipTag(c) || c.tag !== 'solid' || unseen(c) || c.maxX - c.minX < 2 || c.maxZ - c.minZ < 2) return;
    const y = c.maxY;
    for (const [f, side] of [['nz', 'S'], ['nx', 'E'], ['px', 'W'], ['pz', 'N']]) {   // f: the way the things face (inward)
      const [nx, nz] = NORM[f];
      const alongX = side === 'S' || side === 'N';
      const a0 = alongX ? c.minX : c.minZ, a1 = alongX ? c.maxX : c.maxZ;
      for (let a = a0 + 0.8; a <= a1 - 0.8 + 1e-6; a += 1.0) {
        const ex = alongX ? a : (side === 'E' ? c.maxX : c.minX), ez = alongX ? (side === 'S' ? c.maxZ : c.minZ) : a;
        const px = ex + nx * 0.3, pz = ez + nz * 0.3;
        if (Math.abs(floorAt(px, pz, y) - y) > 0.02) continue;              // this box is the floor here
        if (floorAt(ex - nx * 0.4, ez - nz * 0.4, y) > y - 0.8) continue;    // it must drop away past the rim
        const z = zoneMix(px, pz, y);
        if (!z || (z.mix !== 'roof' && z.mix !== 'pier')) continue;
        slots.push({ ci: ci + 'rim', f, a, x: px, z: pz, y, nx, nz, run: false, mix: z.mix, cl: z.cl, d: z.d ?? 0 });
      }
    }
  });
  // zone slots first (the dead zones), then the closest to the routes; a little shuffle so equal ones vary
  slots.forEach((s) => { s.k = (s.cl ? 0 : 10 + s.d) + R() * 3; });
  slots.sort((p, q) => p.k - q.k);
  const used = new Map();   // per wall face: the stretches already dressed
  const setCentres = [];
  const counter = {};
  const putSet = (s, gapSets) => {
    const key = s.ci + s.f;
    if ((used.get(key) || []).some(([a0, a1]) => s.a > a0 - 1.2 && s.a < a1 + 1.2)) return 0;
    if (setCentres.some((p) => Math.hypot(p[0] - s.x, p[1] - s.z) < gapSets && Math.abs(p[2] - s.y) < 1.5)) return 0;
    const list = SETS[s.mix];
    const i0 = counter[s.mix] = ((counter[s.mix] ?? Math.floor(R() * list.length)) + 1) % list.length;
    for (let t = 0; t < list.length; t++) {
      let kinds = list[(i0 + t) % list.length];
      // a big thing against a wall Kai can run up would block the run: in markets and indoors the whole set stands
      // forward, leaving a 0.9 m lane behind it (a stall row facing the aisle); anywhere else the big things are left out
      let lane = 0;
      if (s.run && kinds.some((k) => KINDS[k].solid)) { if (s.mix === 'market' || s.mix === 'indoor') lane = 0.9; else kinds = kinds.filter((k) => !KINDS[k].solid); }
      if (!kinds.length) continue;
      const q = QOF[s.f];
      const alongX = s.f === 'pz' || s.f === 'nz';
      const widths = kinds.map((k) => footprint(KINDS[k], q));
      const total = widths.reduce((sum, [hx, hz]) => sum + 2 * (alongX ? hx : hz) + 0.08, -0.08);
      let a = s.a - total / 2;
      const got = [];
      for (let i = 0; i < kinds.length; i++) {
        const [hx, hz] = widths[i], half = alongX ? hx : hz, depth = alongX ? hz : hx;
        const ca = a + half;
        a += 2 * half + 0.08;
        const off = depth + 0.06 + lane;
        const x = alongX ? ca : s.x - s.nx * 0.3 + s.nx * off, z = alongX ? s.z - s.nz * 0.3 + s.nz * off : ca;
        const y = ok(kinds[i], x, z, s.y, q, true);
        if (y == null) continue;
        got.push(W.breakable(kinds[i], KINDS[kinds[i]], x, y, z, { yaw: q * Math.PI / 2 }));
        got[got.length - 1].dressed = { set: setCentres.length, by: String(s.ci).endsWith('rim') ? 'rim' : 'wall', mix: s.mix, lane, wallX: s.x - s.nx * 0.3, wallZ: s.z - s.nz * 0.3, face: s.f };
        placed.push(got[got.length - 1]);
        if (placed.length >= target) break;
      }
      if (!got.length) continue;
      used.set(key, (used.get(key) || []).concat([[s.a - total / 2, s.a + total / 2]]));
      setCentres.push([s.x, s.z, s.y]);
      return got.length;
    }
    return 0;
  };
  // tables in tidy rows indoors (a chair each side), in the indoor zones only
  for (const cl of plan.clusters) {
    if (cl.mix !== 'indoor') continue;
    let tables = 0;
    for (let n = cl.rect[2] + 1.6; n <= cl.rect[3] - 1.6 && tables < 4; n += 3.4) {
      for (let e = cl.rect[0] + 1.6; e <= cl.rect[1] - 1.6 && tables < 4; e += 3.0) {
        const y = ok('table', e, -n, cl.h, 0, false);
        if (y == null) continue;
        const ys = ok('chair', e, -n + 0.85, cl.h, 0, true), yn = ok('chair', e, -n - 0.85, cl.h, 2, true);
        const tag = { set: 'table' + tables, by: 'table', mix: 'indoor' };
        placed.push(Object.assign(W.breakable('table', KINDS.table, e, y, -n, { yaw: 0 }), { dressed: tag })); tables++;
        if (ys != null) placed.push(Object.assign(W.breakable('chair', KINDS.chair, e, ys, -n + 0.85, { yaw: 0 }), { dressed: tag }));
        if (yn != null) placed.push(Object.assign(W.breakable('chair', KINDS.chair, e, yn, -n - 0.85, { yaw: Math.PI }), { dressed: tag }));
      }
    }
  }
  // sets: wide apart first, then closer until the area has its count
  for (const gap of [7, 5, 3.6, 2.6]) {
    for (const s of slots) { if (placed.length >= target) break; putSet(s, gap); }
    if (placed.length >= target) break;
  }
  W.dressStats = { slots: slots.length, sets: setCentres.length, placed: placed.length };
  return placed;
}

// ---------- in play ----------
let CUP = null;
let CUP_LOOK = null;
function cupMesh() {
  if (!OLD_LOOK) return lookMeshes(PICKUP_LOOKS.cup, 0, () => CUP_LOOK || (CUP_LOOK = ps1Material({ map: objectAtlas(), baked: true, lit: true })), false);   // build step 29
  if (!CUP) CUP = { body: new THREE.CylinderGeometry(0.12, 0.09, 0.16, 8), m: ps1Material({ color: 0xf0ece0 }), tea: ps1Material({ color: 0x8a5a20 }) };
  const g = new THREE.Group();
  const body = new THREE.Mesh(CUP.body, CUP.m); body.position.y = 0.1;
  const tea = new THREE.Mesh(new THREE.CircleGeometry(0.1, 8).rotateX(-Math.PI / 2), CUP.tea); tea.position.y = 0.175;
  g.add(body, tea);
  return g;
}

export class BreakableSystem {
  constructor(game, level, scene) {
    this.g = game;
    this.L = level;
    this.scene = scene;
    this.list = (level.W && level.W.breakables) || [];
    this.total = this.list.length;
    this.broken = 0;
    this.queue = [];
    this.wobbling = [];   // shoved things still wobbling
    this.thisStep = 0;
    this.items = [];     // dropped tea cups and buns
    this.rollers = [];   // melons and oranges rolling away (for show)
    this.mats = {};
    this.stats = { coins: 0, cups: 0, buns: 0, none: 0 };
    // the attacks find them through the smashables list
    for (const s of this.list) if (!level.smashables.includes(s)) level.smashables.push(s);
  }

  get pct() { return this.total ? Math.round((this.broken / this.total) * 100) : 0; }

  debrisMat(hex) { return this.mats[hex] || (this.mats[hex] = ps1Material({ color: hex, fog: true })); }

  // o: { full } breaks outright (a slide, a roll, a thrown thug); otherwise one hit (big things take two)
  hit(s, o = {}) {
    if (s.broken) return;
    if (s.shape.fireworks && !o.explode && this.g.hazards) { this.g.hazards.lightFuse(s); return; }   // plan 19
    if (this.thisStep >= BREAK.maxPerStep) { if (!this.queue.some((q) => q[0] === s)) this.queue.push([s, o]); return; }
    this.thisStep++;
    s.hp -= o.full ? s.hp : 1;
    const g = this.g, c = s.center, K = s.shape;
    if (s.hp > 0) {
      // the first hit dents it (squashed about its own base: the mesh is built in world space)
      s.mesh.scale.y = 0.86;
      s.mesh.position.y = s.collider.minY * (1 - 0.86);
      g.fx.emit('chip', c.x, c.y + s.size.y * 0.3, c.z, 4, 3);
      g.audio.play('brk_' + K.sound);
      s.dented = true;
      return;
    }
    this.breakIt(s, o);
  }

  breakIt(s, o = {}) {
    const g = this.g, c = s.center, K = s.shape;
    s.broken = true;
    s.collider.active = false;
    if (K.solid) {
      // big things leave a flat broken version on the ground (squashed about its own base)
      s.mesh.scale.y = 0.16;
      s.mesh.position.y = s.collider.minY * (1 - 0.16);
    } else s.mesh.visible = false;
    for (const hex of K.chips) {
      const n = Math.max(2, Math.round(8 / K.chips.length));
      const before = g.fx.live.length;
      g.fx.emit('chip', c.x, c.y, c.z, n, 4);
      for (let i = before; i < g.fx.live.length; i++) g.fx.live[i].m.material = this.debrisMat(hex);
    }
    g.fx.dust(c.x, s.collider.minY + 0.1, c.z, 3);
    g.audio.play('brk_' + K.sound);
    if (K.bell) g.audio.play('bell');
    if (K.splash) { g.fx.splash(c.x, c.y, c.z, 12); g.audio.play('splash'); }
    if (K.flash) { g.fx.spark(c.x, c.y + 0.2, c.z, 12); g.audio.play('pop'); }
    if (K.roll) this.roll(c, K.roll);
    this.broken++;
    if (!o.silent) this.dropFor(s);
    if (this.onBreak) this.onBreak(s, o);   // plans 04, 06, 19, 20, 21, 23 hook in here
  }

  dropFor(s) {
    const r = Math.random(), c = s.center, y = s.collider.minY, f = s.drop;
    if (f === 'none') return;
    // a forced drop (s.drop) wins; otherwise 60% nothing, 30% coins, 8% a tea cup, 2% a bun
    const kind = f || (r < 0.6 ? 'nothing' : r < 0.9 ? 'coins' : r < 0.98 ? 'cup' : 'bun');
    if (kind === 'nothing') { this.stats.none++; return; }
    if (kind === 'coins') { this.stats.coins++; this.g.coins.drop(c.x, y + 0.3, c.z, 1 + Math.floor(Math.random() * 3)); return; }
    if (kind === 'cup') { this.stats.cups++; this.addItem('cup', c.x, y, c.z); return; }
    this.stats.buns++; this.addItem('bun', c.x, y, c.z);
  }

  addItem(kind, x, y, z) {
    const mesh = kind === 'cup' ? cupMesh() : bunMesh();
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.items.push({ kind, x, y, z, mesh, life: BREAK.itemLife });
  }

  roll(c, hex) {
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 4), this.debrisMat(hex));
      m.position.set(c.x, c.y, c.z);
      this.scene.add(m);
      const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 1.5;
      this.rollers.push({ m, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, y: Math.max(0, c.y - 0.2), life: BREAK.rollLife });
    }
  }

  // plan 19: a breakable made in play (a falling crate, a fireworks crate placed by the hazards), lit
  // per vertex like the characters instead of baked
  addRuntime(kind, x, y, z, o = {}) {
    const K = o.shape || KINDS[kind];   // plan 14: washing on a zip line brings its own shape
    let g = new THREE.Group();
    let mnX = Infinity, mnY = Infinity, mnZ = Infinity, mxX = -Infinity, mxY = -Infinity, mxZ = -Infinity;
    if (K.look) {   // build step 28: the new look, lit simply (made while playing, after the bake)
      g = lookMeshes(K.look, 0, (which) => this.mats['rtLook' + which] || (this.mats['rtLook' + which] = ps1Material({ map: objectAtlas(), baked: true })));
      for (const m of g.children) m.position.set(x, y, z);
    }
    for (const [x0, y0, z0, x1, y1, z1, mat, tint] of K.boxes) {
      if (K.look) { mnX = Math.min(mnX, x + x0); mxX = Math.max(mxX, x + x1); mnY = Math.min(mnY, y + y0); mxY = Math.max(mxY, y + y1); mnZ = Math.min(mnZ, z + z0); mxZ = Math.max(mxZ, z + z1); continue; }
      const key = mat + (tint ?? 0xffffff);
      const m = this.mats['rt' + key] || (this.mats['rt' + key] = ps1Material({ color: mat === 'bkWood' ? 0xc8a878 : mat === 'bkBarrel' ? 0x8a3a2a : (tint ?? 0xffffff), lit: mat !== 'bkGlow' }));
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
      mesh.position.set(x + (x0 + x1) / 2, y + (y0 + y1) / 2, z + (z0 + z1) / 2);
      g.add(mesh);
      mnX = Math.min(mnX, x + x0); mxX = Math.max(mxX, x + x1); mnY = Math.min(mnY, y + y0); mxY = Math.max(mxY, y + y1); mnZ = Math.min(mnZ, z + z0); mxZ = Math.max(mxZ, z + z1);
    }
    this.scene.add(g);
    const collider = { minX: mnX, maxX: mxX, minY: mnY, maxY: mxY, minZ: mnZ, maxZ: mxZ, ledge: false, occluder: false, active: true, tag: 'breakable' };
    if (K.solid) this.L.colliders.push(collider);
    const s = { parts: null, mesh: g, collider, kind: 'breakable', bkind: kind, shape: K, hp: K.hits || 1, drop: o.drop ?? null, runtime: true,
      center: new THREE.Vector3((mnX + mxX) / 2, (mnY + mxY) / 2, (mnZ + mxZ) / 2), size: new THREE.Vector3(mxX - mnX, mxY - mnY, mxZ - mnZ) };
    this.list.push(s);
    this.L.smashables.push(s);
    if (!o.noCount) this.total++;
    return s;
  }

  // ?broken (a test switch): every breakable starts broken, so the route checks can run without them
  breakAll() { for (const s of this.list) if (!s.broken) { s.hp = 0; this.breakIt(s, { silent: true }); } this.broken = this.total; }

  // a small thing Kai walks or runs into slides out of his way (staying on its floor, out of walls) and wobbles
  shove(s, b) {
    const c = s.collider, r = (b.r || 0.32) + 0.02;
    const cx = Math.max(c.minX, Math.min(b.x, c.maxX)), cz = Math.max(c.minZ, Math.min(b.z, c.maxZ));
    let dx = cx - b.x, dz = cz - b.z, l = Math.hypot(dx, dz);
    if (l < 1e-4) { dx = s.center.x - b.x; dz = s.center.z - b.z; l = Math.hypot(dx, dz) || 1; }
    const pen = r - Math.hypot(b.x - cx, b.z - cz);
    if (pen <= 0) return false;
    const step = Math.min(0.3, pen + 0.02), mx = (dx / l) * step, mz = (dz / l) * step;
    const x0 = c.minX + mx, x1 = c.maxX + mx, z0 = c.minZ + mz, z1 = c.maxZ + mz, nx = s.center.x + mx, nz = s.center.z + mz;
    for (const k of this.g.level.colliders) {
      if (k.active === false || k.tag === 'breakable' || k.tag === 'platform') continue;
      if (x1 > k.minX + 0.02 && x0 < k.maxX - 0.02 && z1 > k.minZ + 0.02 && z0 < k.maxZ - 0.02 && c.maxY > k.minY + 0.05 && c.minY < k.maxY - 0.05) return false;
    }
    const floor = groundBelow(nx, c.minY + 0.3, nz, this.g.level.colliders, 0.12);
    if (floor == null || Math.abs(floor - c.minY) > 0.08) return false;
    c.minX = x0; c.maxX = x1; c.minZ = z0; c.maxZ = z1; s.center.x = nx; s.center.z = nz;
    if (s.mesh) { s.mesh.position.x += mx; s.mesh.position.z += mz; if (s.baseY == null) s.baseY = s.mesh.position.y; }
    s.shoved = (s.shoved || 0) + step;
    if (!(s.wob > 0)) this.wobbling.push(s);
    s.wob = 0.5;
    if (this.g.time - (this.bumpAt || 0) > 0.25) { this.bumpAt = this.g.time; this.g.audio.play(s.shape.sound === 'metal' ? 'clatter' : 'clack'); }
    return true;
  }

  touches(body, s, pad = 0) {
    const c = s.collider;
    if (body.y > c.maxY || body.y + (body.h || 1.7) < c.minY) return false;
    const cx = Math.max(c.minX, Math.min(body.x, c.maxX)), cz = Math.max(c.minZ, Math.min(body.z, c.maxZ));
    return Math.hypot(body.x - cx, body.z - cz) < (body.r || 0.32) + pad;
  }

  update(dt) {
    const g = this.g, p = g.player;
    this.thisStep = 0;
    const waiting = this.queue.splice(0, BREAK.maxPerStep);
    for (const [s, o] of waiting) this.hit(s, o);
    if (p) {
      // (build step 28, the user's rule: only a hit breaks things.) A slide breaks what it meets and an air kick
      // breaks small things, as before; running, rolling or wall-running into a small thing shoves it aside
      // with a wobble instead of breaking it. Big things block, as before.
      const b = p.b, sp = Math.hypot(b.vx, b.vz);
      const sliding = p.state === 'slide', kicking = p.state === 'airKick';
      for (const s of this.list) {
        if (s.broken) continue;
        if (Math.abs(s.center.x - b.x) > 2 || Math.abs(s.center.z - b.z) > 2) continue;
        if (!s.shape.solid && (sliding || kicking) && this.touches(b, s, 0.05)) this.hit(s, { full: true });
        else if (s.shape.solid && sliding && this.touches(b, s, 0.08)) this.hit(s, { full: true });
        else if (!s.shape.solid && !s.hanging && sp > 0.4 && this.touches(b, s, 0.02)) this.shove(s, b);
      }
    }
    for (const s of this.wobbling) {
      s.wob = Math.max(0, s.wob - dt * 2.2);
      if (s.mesh) s.mesh.position.y = (s.baseY || 0) + Math.abs(Math.sin(s.wob * 30)) * 0.05 * s.wob;
    }
    if (this.wobbling.length) this.wobbling = this.wobbling.filter((s) => s.wob > 0 && !s.broken);
    // a thug knocked into anything smashes it and takes 1 more damage
    for (const t of g.thugs) {
      if (!t.alive || !['hit', 'down', 'ko', 'stagger'].includes(t.state)) continue;
      if (Math.hypot(t.b.vx, t.b.vz) < BREAK.knockSpeed) continue;
      for (const s of this.list) {
        if (s.broken || !this.touches(t.b, s, 0.1)) continue;
        this.hit(s, { full: true, byThug: t });
        if (t.state !== 'ko') {
          t.hp -= 1;
          if (t.hp <= 0) { t.setState('ko'); t.fallDown(true); g.onKO(t); }
        }
      }
    }
    // dropped tea cups and buns
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.life -= dt;
      it.mesh.rotation.y += dt * 2;
      if (it.life < 3) it.mesh.visible = Math.floor(it.life * 8) % 2 === 0;
      const b = p && p.b;
      if (b && Math.hypot(b.x - it.x, b.z - it.z) < 0.9 && Math.abs(b.y - it.y) < 1.2) {
        const heal = it.kind === 'cup' ? BREAK.cupHeal : BREAK.bunHeal;
        p.hp = Math.min(COMBAT.playerHp, p.hp + heal);
        g.fx.gold(it.x, it.y + 0.3, it.z, 6);
        g.audio.play(it.kind === 'cup' ? 'pickup' : 'bunEat');
        g.hud.popup(it.kind === 'cup' ? `TEA +${heal}` : `DIM SUM +${heal}`, '#fff2a0');
        it.life = 0;
      }
      if (it.life <= 0) { this.scene.remove(it.mesh); this.items.splice(i, 1); }
    }
    for (let i = this.rollers.length - 1; i >= 0; i--) {
      const r = this.rollers[i];
      r.life -= dt;
      r.vx *= 1 - dt * 0.8; r.vz *= 1 - dt * 0.8;
      r.m.position.x += r.vx * dt; r.m.position.z += r.vz * dt;
      r.m.position.y += (r.y + 0.11 - r.m.position.y) * Math.min(1, dt * 10);
      r.m.rotation.x += r.vz * dt * 9; r.m.rotation.z -= r.vx * dt * 9;
      if (r.life <= 0) { this.scene.remove(r.m); r.m.geometry.dispose(); this.rollers.splice(i, 1); }
    }
  }

  // the clear card: stamp the wreckage % and keep the best per area
  stampClear(clear, areaKey) {
    if (!clear || clear.wreck != null || !this.total) return;
    clear.wreck = this.pct;
    const s = loadSave();
    if (!s.wreck || typeof s.wreck !== 'object') s.wreck = {};
    if ((s.wreck[areaKey] ?? -1) < clear.wreck) { s.wreck[areaKey] = clear.wreck; writeSave(s); }
  }
}
