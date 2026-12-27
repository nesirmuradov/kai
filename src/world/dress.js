// Build step 29, stage 2 of the visual overhaul: buildings. Runs once when an area finishes its build
// (WorldBuilder.finalize), before the light bake. It looks at every tall, visible wall and dresses the faces
// the camera sees (south, east, west) with:
//   - windows in rows from 3 m up (lit warm, lit cool, dark, shuttered or barred), each with a frame and a sill
//   - air-conditioner boxes under some windows (still above 2.4 m)
//   - one drain pipe per long face
//   - posters at street level (flat on the wall)
//   - the odd vertical neon sign on tall street walls (from 3.2 m up, standing out from the wall)
// None of it has a collider. Everything is flat on a wall or above head height, so routes, ledges, the camera
// rule and every check stand. Walls in a cutaway group (they hide when Kai walks behind them), wall-run faces,
// bouncy or platform boxes and hidden faces are left alone. Placement is fixed (hashed from the position),
// so the same area always looks the same. ?oldlook (looks.js) skips it.
import { box, tube, cyl } from '../game/looks.js';
import { TRAILS } from '../game/trails.js';

const hash = (a, b, c = 0) => { let h = Math.imul(Math.round(a * 10) | 0, 73856093) ^ Math.imul(Math.round(b * 10) | 0, 19349663) ^ Math.imul(Math.round(c * 10) | 0, 83492791); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// a window, local metres, facing +z (the wall's face at z = 0)
function windowLook(kind, h, flat = false) {
  const tile = ['winLit', 'winLit2', 'winDark', 'winShut', 'winBars'][kind];
  const glow = kind <= 1;
  return [
    box(-0.58, -0.06, 0, 0.58, 1.3, 0.05, 'woodDark', h < 0.5 ? 0x8a8e96 : 0x6a4a32, { skip: ['py'] }),
    box(-0.5, 0.02, 0.04, 0.5, 1.22, 0.06, tile, 0xffffff, { glow }),
    ...(flat ? [] : [box(-0.64, -0.1, 0, 0.64, -0.02, 0.16, 'noise', 0x9a9a9a)]),   // (no sill on side walls: flat there)
  ];
}
const acLook = () => [box(-0.36, 0, 0, 0.36, 0.46, 0.38, 'metal', 0xc8ccd0, { front: 'ac' }), box(-0.3, -0.06, 0.02, -0.24, 0, 0.3, 'metal', 0x5a5e66), box(0.24, -0.06, 0.02, 0.3, 0, 0.3, 'metal', 0x5a5e66)];
const posterLook = (k) => [box(-0.32, 0, 0, 0.32, 0.88, 0.015, ['poster1', 'poster2', 'poster3'][k], 0xffffff)];
const signLook = (k) => [
  box(-0.07, 0, 0.05, 0.07, 2.2, 0.75, 'metal', 0x3a3a42, { front: ['signV1', 'signV2'][k], side: ['signV1', 'signV2'][k], glow: true }),
  box(-0.03, 2.2, 0, 0.03, 2.26, 0.8, 'metal', 0x5a5e66), box(-0.03, -0.06, 0, 0.03, 0, 0.8, 'metal', 0x5a5e66),
];
// ground floor: a roller shutter, a lit shop window under a little awning, or a door (flat on the wall)
const shutterLook = () => [box(-1.1, 0, 0, 1.1, 2.3, 0.04, 'shutter', 0xffffff), box(-1.18, 2.3, 0, 1.18, 2.5, 0.12, 'metal', 0x5a5e66)];
const shopLook = (k) => [
  box(-1.05, 0.0, 0, 1.05, 0.6, 0.05, 'woodDark', 0x8a5a3a), box(-1.0, 0.6, 0.01, 1.0, 2.0, 0.05, k ? 'goods' : 'winLit2', 0xffffff, { glow: true }),
  box(-1.05, 2.0, 0, 1.05, 2.1, 0.06, 'woodDark', 0x6a4a32), box(-1.15, 2.1, 0, 1.15, 2.25, 0.45, 'awning', 0xffffff, { top: 'awning' }),
];
const doorLook = () => [box(-0.62, 0, 0, 0.62, 2.25, 0.05, 'woodDark', 0x5a3a24), box(-0.5, 0, 0.01, 0.5, 2.1, 0.06, 'cabinet', 0xffffff), box(-0.7, 2.25, 0, 0.7, 2.4, 0.18, 'metal', 0x4a4e56)];
const edgeLook = (w, d) => [box(-w / 2, 0, -d / 2, w / 2, 0.012, -d / 2 + 0.1, 'noise', 0xa8a498, { skip: ['px', 'nx', 'pz', 'nz'] }), box(-w / 2, 0, d / 2 - 0.1, w / 2, 0.012, d / 2, 'noise', 0xa8a498, { skip: ['px', 'nx', 'pz', 'nz'] }), box(-w / 2, 0, -d / 2, -w / 2 + 0.1, 0.012, d / 2, 'noise', 0xa8a498, { skip: ['px', 'nx', 'pz', 'nz'] }), box(w / 2 - 0.1, 0, -d / 2, w / 2, 0.012, d / 2, 'noise', 0xa8a498, { skip: ['px', 'nx', 'pz', 'nz'] })];
const pipeLook = (h) => [tube([0, 0, 0.09], [0, h, 0.09], 0.055, 'metal', 0x7a8088, { seg: 6 }), ...Array.from({ length: Math.max(1, Math.floor(h / 2.5)) }, (_, i) => box(-0.08, 1.2 + i * 2.5, 0, 0.08, 1.26 + i * 2.5, 0.12, 'metal', 0x5a5e66))];

// roof clutter, all under 0.9 m (no camera trouble): an air-conditioner, a vent hood, a skylight, a thin antenna
const roofAc = () => [box(-0.45, 0, -0.32, 0.45, 0.62, 0.32, 'metal', 0xc0c4c8, { front: 'ac', top: 'vent' }), box(-0.5, 0, -0.36, 0.5, 0.06, 0.36, 'metal', 0x5a5e66)];
const roofVent = () => [box(-0.3, 0, -0.3, 0.3, 0.35, 0.3, 'vent', 0xffffff, { top: 'metal' }), box(-0.38, 0.35, -0.38, 0.38, 0.45, 0.38, 'metal', 0x7a8088)];
const skylight = () => [box(-0.7, 0, -0.5, 0.7, 0.18, 0.5, 'metal', 0x6a6e76, { top: 'glass' })];
const antenna = () => [tube([0, 0, 0], [0, 2.4, 0], 0.025, 'metal', 0x8a8e96), tube([-0.45, 1.9, 0], [0.45, 1.9, 0], 0.012, 'metal', 0x8a8e96), tube([-0.32, 2.2, 0], [0.32, 2.2, 0], 0.012, 'metal', 0x8a8e96), cyl(0, 0, 0, 0.06, 0.12, 'metal', 0x5a5e66)];

export function dressWalls(W) {
  const cols = W.colliders;
  // the main path (map numbers [E, N, H] -> x, z, y) as segments; with none (the lab, the dojo) everything is near
  const segs = [];
  for (const line of TRAILS[W.areaKey] || []) for (let i = 0; i < line.length - 1; i++) segs.push([line[i][0], -line[i][1], line[i][2], line[i + 1][0], -line[i + 1][1], line[i + 1][2]]);
  const nearPath = (x, y, z, R = 16, below = 2, above = 10) => {
    if (!segs.length) return true;
    for (const [ax, az, ah, bx, bz, bh] of segs) {
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, u = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
      const d = Math.hypot(x - ax - dx * u, z - az - dz * u), h = ah + (bh - ah) * u;
      if (d < R && y > h - below && y < h + above) return true;
    }
    return false;
  };
  // a roof Kai walks on (the path runs over it, or near it at its height)
  const walked = (c) => segs.some(([ax, az, ah, bx, bz, bh]) => { for (let k = 0; k <= 8; k++) { const t = k / 8, x = ax + (bx - ax) * t, z = az + (bz - az) * t, h = ah + (bh - ah) * t; if (x > c.minX - 2.5 && x < c.maxX + 2.5 && z > c.minZ - 2.5 && z < c.maxZ + 2.5 && Math.abs(h - c.maxY) < 3.2) return true; } return false; });
  if (!W.areaKey) return;   // only Areas 1 to 3 (the lab and the old test street stay as they were)
  // gates and doors that open, and anything else that moves, are not walls (their decoration would float once they go)
  const moving = new Set();
  for (const d of W.dynamic || []) if (d.collider) moving.add(d.collider);
  for (const sc of Object.values(W.shortcuts || {})) { if (sc && sc.collider) moving.add(sc.collider); if (sc && sc.entry && sc.entry.collider) moving.add(sc.entry.collider); }
  const solid = cols.filter((c) => c.active !== false && c.tag === 'solid' && c.occluder !== false && !c.bounce && !c.group && !moving.has(c));
  // is this point inside any collider (with a small margin)?
  const blocked = (x, y, z, m = 0.02) => {
    for (const c of cols) { if (c.active === false) continue; if (x > c.minX + m && x < c.maxX - m && y > c.minY + m && y < c.maxY - m && z > c.minZ + m && z < c.maxZ - m) return true; }
    return false;
  };
  // the face sees open air at this point (0.3 m out from it, and up to 0.9 m for things that stand out)
  const open = (fx, fz, nx, nz, y, out = 0.3) => !blocked(fx + nx * out, y, fz + nz * out) && !blocked(fx + nx * 0.06, y, fz + nz * 0.06);
  const FACES = [['pz', 0, 1, 0], ['px', 1, 0, 1], ['nx', -1, 0, 3]];
  let windows = 0, acs = 0, signs = 0, posters = 0, pipes = 0, fronts = 0, edges = 0;
  for (const c of solid) {
    const H = c.maxY - c.minY;
    if (H < 2.6) continue;
    for (const [f, nx, nz, q] of FACES) {
      if (c.faces && !c.faces[f]) continue;                            // a hidden face
      if (c.wallrun && c.wallrun.includes(f)) continue;               // a wall-run face stays plain
      const runFace = !!(c.autoRun && c.autoRun.includes(f));         // (15 Dec) a face every wall can be run on: nothing that stands out below 3.4 m
      const along = nz ? [c.minX, c.maxX] : [c.minZ, c.maxZ];
      const L = along[1] - along[0];
      if (L < 1.6) continue;
      const fixed = nz ? c.maxZ : nx > 0 ? c.maxX : c.minX;            // the face's plane
      const at = (u) => (nz ? [u, fixed] : [fixed, u]);                 // a point on the face: u along it
      const y0 = c.minY, y1 = c.maxY;
      // windows: from 3 m above the wall's foot, every 2.7 m up; every 2.4 m along
      if (H >= 4.2) {
        const n = Math.floor((L - 0.8) / 2.4);
        for (let i = 0; i < n; i++) {
          const u = along[0] + (L - (n - 1) * 2.4) / 2 + i * 2.4;
          for (let y = y0 + 3.0, row = 0; y + 1.4 <= y1 - 0.3 && row < 3; y += 2.7, row++) {
            const [x, z] = at(u);
            if (!nearPath(x, y, z)) continue;
            const r = hash(x, y, z);
            if (r < 0.12) continue;                                      // a gap now and then
            const corners = [[-0.6, 0], [0.6, 0], [-0.6, 1.3], [0.6, 1.3]].map(([du, dy]) => (nz ? [x + du, y + dy, z] : [x, y + dy, z + du * (nx > 0 ? -1 : 1)]));
            if (!corners.every(([px, py, pz]) => open(px, pz, nx, nz, py))) continue;
            const kind = r < 0.36 ? 0 : r < 0.46 ? 1 : r < 0.78 ? 2 : r < 0.9 ? 3 : 4;
            W.addLook(W.parts, windowLook(kind, hash(z, x), !nz), x + nx * 0.005, y, z + nz * 0.005, q, true);
            windows++;
            // an air-conditioner under some windows (still above head height)
            if (nz && hash(y, x, z) < 0.22 && y - 0.75 >= (runFace ? 3.4 : 2.4) && open(x, z, nx, nz, y - 0.5, 0.6)) { W.addLook(W.parts, acLook(), x + nx * 0.005, y - 0.72, z + nz * 0.005, q, true); acs++; }
          }
        }
      }
      // the ground floor beside the path: shutters, lit shop windows, doors (flat on the wall, nothing to bump into)
      if (H >= 2.6 && L >= 2.6) {
        const n = Math.floor((L - 0.4) / 3);
        for (let i = 0; i < n; i++) {
          const u = along[0] + (L - (n - 1) * 3) / 2 + i * 3;
          const [x, z] = at(u);
          if (!nearPath(x, y0 + 1, z, 9, 1.0, 1.6)) continue;
          const r = hash(x, z, 11);
          if (r < 0.15) continue;
          const half = r < 0.5 ? 1.2 : r < 0.8 ? 1.2 : 0.75;
          const pts = [-half, 0, half].flatMap((du) => [0.4, 1.8].map((dy) => (nz ? [x + du, y0 + dy, z] : [x, y0 + dy, z + du])));
          if (!pts.every(([px, py, pz]) => open(px, pz, nx, nz, py, 0.35))) continue;
          const look = (r < 0.5 ? shutterLook() : r < 0.8 ? shopLook(hash(z, x, 2) < 0.5 ? 1 : 0) : doorLook()).filter((p) => (nz && !runFace) || p.p[5] <= 0.07);   // (side walls: only the flat parts)
          W.addLook(W.parts, look, x + nx * 0.005, y0, z + nz * 0.005, q, true);
          fronts++;
        }
      }
      // a drain pipe near one end of a long face
      if (nz && !runFace && L >= 6 && H >= 4) {   // (pipes only on south faces: on side walls they'd stick out where Kai walks)
        const u = hash(c.minX, c.minZ) < 0.5 ? along[0] + 0.45 : along[1] - 0.45;
        const [x, z] = at(u);
        if (nearPath(x, y0 + 2, z, 18, 4, 12) && open(x, z, nx, nz, y0 + 1, 0.2) && open(x, z, nx, nz, y1 - 0.5, 0.2)) { W.addLook(W.parts, pipeLook(H - 0.2), x, y0, z, q, true); pipes++; }
      }
      // street level (the wall's foot near a floor Kai walks on): posters, and the odd vertical sign on tall walls
      if (f === 'pz' && y0 <= 3.2 && L >= 3) {
        const np = Math.min(2, Math.floor(L / 5));
        for (let i = 0; i < np; i++) {
          const u = along[0] + L * (0.3 + i * 0.4) + (hash(c.minX, i) - 0.5) * 0.6;
          const [x, z] = at(u), y = y0 + 1.15;
          if (hash(x, z, 7) < 0.55 && open(x, z, nx, nz, y + 0.4, 0.15) && open(x - 0.35, z, nx, nz, y + 0.8, 0.15) && open(x + 0.35, z, nx, nz, y, 0.15)) { W.addLook(W.parts, posterLook(Math.floor(hash(x, y) * 3)), x, y, z + 0.004, 0, true); posters++; }
        }
        if (H >= 7 && hash(c.maxX, c.maxZ, 3) < 0.45) {
          const u = along[0] + L * (0.2 + hash(c.minZ, c.maxX) * 0.6);
          const [x, z] = at(u), y = y0 + 3.4;
          if ([0, 1.1, 2.2].every((dy) => open(x, z, nx, nz, y + dy, 0.85))) { W.addLook(W.parts, signLook(Math.floor(hash(x, z, 9) * 2)), x, y, z, 0, true); signs++; }
        }
      }
    }
  }
  // roofs the camera looks down on and Kai never walks on: a few low things on each
  let roofs = 0;
  if (segs.length) for (const c of solid) {
    const w = c.maxX - c.minX, d = c.maxZ - c.minZ, H = c.maxY - c.minY;
    if (H < 2.6 || w < 2.2 || d < 2.2 || w * d < 8) continue;
    if (c.faces && !c.faces.py) continue;
    const cx = (c.minX + c.maxX) / 2, cz = (c.minZ + c.maxZ) / 2;
    if (!nearPath(cx, c.maxY, cz, 18, 6, 14) || walked(c)) continue;
    const n = Math.min(3, Math.floor((w * d) / 10) + 1);
    for (let i = 0; i < n; i++) {
      const r = hash(cx, cz, i), x = c.minX + 0.9 + (w - 1.8) * hash(cz, cx, i + 3), z = c.minZ + 0.9 + (d - 1.8) * hash(cx + i, cz, 5);
      if (blocked(x, c.maxY + 0.3, z) || blocked(x, c.maxY + 0.8, z)) continue;   // something stands on it already
      const look = r < 0.45 ? roofAc() : r < 0.75 ? roofVent() : r < 0.9 ? skylight() : antenna();
      W.addLook(W.parts, look, x, c.maxY, z, Math.floor(hash(x, z) * 4), true);
      roofs++;
    }
  }
  // a light painted edge round the tops of walls and roofs, so buildings read from above
  for (const c of solid) {
    const w = c.maxX - c.minX, d = c.maxZ - c.minZ, H = c.maxY - c.minY;
    if (H < 2.6 || w < 1.2 || d < 1.2 || (c.faces && !c.faces.py)) continue;
    const cx = (c.minX + c.maxX) / 2, cz = (c.minZ + c.maxZ) / 2;
    if (!nearPath(cx, c.maxY, cz, 22, 8, 14) || blocked(cx, c.maxY + 0.05, cz)) continue;
    W.addLook(W.parts, edgeLook(w, d), cx, c.maxY + 0.004, cz, 0, true);
    edges++;
  }
  W.dressStats = { windows, acs, signs, posters, pipes, roofs, fronts, edges };
}
