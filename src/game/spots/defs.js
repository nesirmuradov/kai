// Plan 15: the daredevil spots of each area. buildSpots(W, area) dresses each spot (run-up chevrons, the
// pieces it needs) inside the area's build, before finalize; spotDefs(area, refs) gives the runtime
// (src/game/spots.js) each spot's lane, strip and moment. Positions in map numbers (E, N, H) unless "world".
import { THREE } from '../../setup.js';
import { ps1Material } from '../../ps1/material.js';
import { KINDS, ensureMats } from '../breakables.js';

const D = (n) => ({ E: { x: 1, z: 0 }, W: { x: -1, z: 0 }, N: { x: 0, z: -1 }, S: { x: 0, z: 1 } })[n];
// a lane or strip in map numbers -> a world box
const box = (e0, e1, n0, n1) => ({ x0: Math.min(e0, e1), x1: Math.max(e0, e1), z0: -Math.max(n0, n1), z1: -Math.min(n0, n1) });
const P = (t, e, n, h) => ({ t, x: e, y: h, z: -n });

// breakable shapes used by the spots (they hang in walls and roofs, so they are marked as hanging)
const SHAPES = {
  paperX: { boxes: [[-0.02, 0, -0.75, 0.02, 1.2, 0.75, 'bkPlain', 0xf0e2b8], [-0.03, 0.58, -0.75, 0.03, 0.62, 0.75, 'bkWood', 0x6a4a2a], [-0.03, 0, -0.02, 0.03, 1.2, 0.02, 'bkWood', 0x6a4a2a]], sound: 'wood', chips: [0xf0e2b8, 0x6a4a2a] },
  canvasTop: { boxes: [[-1.1, 0, -1.9, 1.1, 0.06, 1.9, 'bkPlain', 0x8a9a6a]], sound: 'squelch', chips: [0x8a9a6a], solid: true },
};
function hangBreak(W, kind, shape, e, h, n) { const k = W.breakable(kind, shape, e, h, -n, { drop: 'none' }); k.hanging = true; k.spot = true; return k; }

// chevrons along the lane (yellow and black, flat on the ground) and the strip painted brighter
function chevrons(W, lane, strip, dir, y, group) {
  const key = W.mats.hazard ? 'hazard' : 'metal';
  const len = Math.abs(dir.x) ? lane.x1 - lane.x0 : lane.z1 - lane.z0;
  const top = { px: false, nx: false, pz: false, nz: false }, g = group ? { group } : {};   // decals: the top face only (vertex guide)
  for (let s = 0.4; s < len - 0.2; s += 1.2) {
    const x = Math.abs(dir.x) ? lane.x0 + s : (lane.x0 + lane.x1) / 2, z = Math.abs(dir.z) ? lane.z0 + s : (lane.z0 + lane.z1) / 2;
    const hx = Math.abs(dir.x) ? 0.15 : 0.45, hz = Math.abs(dir.z) ? 0.15 : 0.45;
    W.box(x - hx, y + 0.005, z - hz, x + hx, y + 0.014, z + hz, key, { collide: false, faces: top, ...g });
  }
  W.box(strip.x0, y + 0.006, strip.z0, strip.x1, y + 0.016, strip.z1, key, { collide: false, tint: 0xffe070, faces: top, ...g });
}

// ======================================================================= Area 1
const STALL_E = 29.4, STALL_D = 2.3, STALL_N = 31;   // the stall row: first stall's centre, the spacing, and the row's N
const A1 = {
  // 1. Window crash: off the tall container, in through a shack's paper window, out the far one onto its awning
  window: {
    title: 'WINDOW CRASH', lane: box(13.3, 18.6, 40, 41.4), strip: box(17.4, 18.6, 40, 41.4), dir: 'E', y: 5.2,
    build(W, B) {
      const sh = { e0: 19.4, e1: 22.6, n0: 39.2, n1: 42.0 };
      // walls with a window gap high on the west and east faces (H 3.6..4.8), the upper room's floor, the roof
      // (faces hidden in the corners, under the roof or in the closed ground room are left out: the vertex guide)
      const ends = { px: false, nx: false, py: false }, sides = { pz: false }, jamb = { group: 'spotShack' };
      B(sh.e0, sh.e1, sh.n0, sh.n0 + 0.2, 0, 5.4, 'brick', { group: 'spotShack', faces: ends }); B(sh.e0, sh.e1, sh.n1 - 0.2, sh.n1, 0, 5.4, 'brick', { group: 'spotShack', faces: ends });
      for (const e of [sh.e0, sh.e1 - 0.2]) { B(e, e + 0.2, sh.n0, sh.n1, 0, 3.6, 'brick', { group: 'spotShack', faces: sides }); B(e, e + 0.2, sh.n0, sh.n1, 4.8, 5.4, 'brick', { group: 'spotShack', faces: { pz: false, py: false } }); B(e, e + 0.2, sh.n0, 39.9, 3.6, 4.8, 'brick', jamb); B(e, e + 0.2, 41.5, sh.n1, 3.6, 4.8, 'brick', jamb); }
      B(sh.e0 + 0.2, sh.e1 - 0.2, sh.n0 + 0.2, sh.n1 - 0.2, 3.4, 3.6, 'plaster', { group: 'spotShack', ledge: false, faces: { px: false, nx: false, pz: false } });
      B(sh.e0 - 0.1, sh.e1 + 0.1, sh.n0 - 0.1, sh.n1 + 0.1, 5.4, 5.6, 'tin', { group: 'spotShack' });
      B(22.6, 24.0, 39.6, 41.6, 2.4, 2.6, 'awning', { ledge: false, tag: 'awning', bounce: true, tint: 0xd84a3a });
      for (const n of [39.7, 41.5]) B(23.9, 23.96, n - 0.03, n + 0.03, 0, 2.4, 'metal', { collide: false });
      return { panes: [hangBreak(W, 'paperWindow', SHAPES.paperX, sh.e0 + 0.1, 3.6, 40.7), hangBreak(W, 'paperWindow', SHAPES.paperX, sh.e1 - 0.1, 3.6, 40.7)] };
    },
    breaks: (r) => r.panes,
    script(at, g, sp) {
      const n = -at.z, x = at.x, r = sp.refs;
      return { id: 'a1window', duration: 2.1,
        path: [P(0, x, n, 5.2), P(0.32, 19.3, n, 4.6), P(0.6, 20.4, 40.7, 3.6), P(0.95, 21.9, 40.7, 3.6), P(1.2, 22.9, 40.7, 3.9), P(1.4, 23.3, 40.6, 2.6), P(1.72, 23.5, 39.4, 3.7), P(2.1, 23.4, 37.4, 0.15)],
        anim: [{ t: 0, move: 'jumpAir' }, { t: 0.55, move: 'land', rate: 1.6 }, { t: 0.62, move: 'run' }, { t: 1.12, move: 'jumpAir' }, { t: 1.42, move: 'flip', rate: 1.2 }],
        cam: [{ t: 0.05, pos: [16, 8.5, -45], look: [19.2, 5.0, -40.7], fov: 50 }, { t: 1.1, pos: [23, 4, -32.5], look: [23.3, 3.2, -40.2], fov: 50 }],
        slow: [[0, 1], [0.24, 0.5], [0.44, 0.5], [0.6, 1], [1.08, 1], [1.16, 0.5], [1.36, 0.5], [1.5, 1]],
        sounds: [[0, 'jump'], [0.32, 'brk_wood'], [1.18, 'brk_wood'], [1.4, 'bounce']],
        breaks: [[0.3, r.panes[0]], [1.16, r.panes[1]]],
        end: { vx: 0, vz: 3 } };
    },
  },
  // 2. Truck slide: slide under the delivery lorry as it reverses (plan 18's deferred lorry)
  truck: {
    title: 'TRUCK SLIDE', lane: box(7.5, 13.0, 46.9, 48.1), strip: box(11.8, 13.0, 46.9, 48.1), dir: 'E', y: 0,
    build(W, B) {
      // the lorry: its bed 1.0 m up (a slide fits under), reversing 2.6 m south and back
      const lorry = W.platform(14, 1.0, -51, 16.4, 2.8, -44.6, 'metal', { axis: 'z', travel: 2.6, speed: 1.3, hold: 3, holdEnd: 2, push: true });
      W.platformDecor(lorry, [[14, 2.8, -51, 16.4, 3.7, -49.6, 'metal', 0xc8b040], [13.95, 3.0, -50.95, 16.45, 3.5, -50.6, 'dark', 0x202428],
        ...[[-50.4], [-47.8], [-45.3]].flatMap(([z]) => [[13.8, 0, z - 0.45, 14.2, 0.95, z + 0.45, 'dark', 0x1a1a1a], [16.2, 0, z - 0.45, 16.6, 0.95, z + 0.45, 'dark', 0x1a1a1a]])]);
      return { lorry };
    },
    script(at, g, sp) {
      const n = -at.z, x = at.x;
      return { id: 'a1truck', duration: 1.2,
        path: [P(0, x, n, 0), P(0.25, 14.0, n, 0), P(0.75, 16.6, n, 0), P(1.2, 18.6, n, 0)],
        anim: [{ t: 0, move: 'slide', rate: 0.75 }, { t: 0.95, move: 'run' }],
        cam: [{ t: 0.1, pos: [19.5, 1.0, -43.5], look: [15.2, 0.8, -47.5], fov: 50 }],
        slow: [[0, 1], [0.2, 0.5], [0.8, 0.5], [1.0, 1]],
        sounds: [[0, 'whoosh'], [0.5, 'horn']] };
    },
  },
  // 3. Stall hop: across five stall roofs as each collapses behind him (a chain of planks, plan 16)
  stalls: {
    // (in the open east side of the yard, just north of the market gate: clear of the main path, the wharf store's
    // wall run, the lorry and the containers)
    title: 'STALL HOP', lane: box(23, 26.6, 30.4, 31.6), strip: box(25.4, 26.6, 30.4, 31.6), dir: 'E', y: 0,
    build(W, B) {
      const roofs = [];
      for (let i = 0; i < 5; i++) {
        const e = STALL_E + i * STALL_D;
        for (const de of [-0.9, 0.9]) for (const dn of [-0.9, 0.9]) B(e + de - 0.04, e + de + 0.04, STALL_N + dn - 0.04, STALL_N + dn + 0.04, 0, 2.1, 'metal', { collide: false, faces: { py: false } });   // posts (their tops are under the roof)
        roofs.push(W.plank(e - 1, 2.1, -(STALL_N + 1), e + 1, 2.2, -(STALL_N - 1), W.mats.awning ? 'awning' : 'metal', { chain: 'stallHop', order: i, collapseDelay: 0.15, tint: [0xd84a3a, 0x3a8ac0, 0xe0b040, 0x5aa04a, 0xd87a3a][i] }));
        B(e - 0.8, e + 0.8, STALL_N - 0.7, STALL_N + 0.7, 0, 0.8, 'crate', { ledge: false });   // the stall's counter
      }
      return { roofs };
    },
    script(at, g, sp) {
      const n = STALL_N, e0 = STALL_E, D = STALL_D, x = at.x, pts = [P(0, x, n, 0), P(0.38, e0, n, 2.2)];
      for (let i = 1; i < 5; i++) { pts.push(P(0.38 + i * 0.42 - 0.21, e0 + i * D - D / 2, n, 3.0)); pts.push(P(0.38 + i * 0.42, e0 + i * D, n, 2.2)); }
      pts.push(P(2.35, e0 + 4 * D + 0.2, n + 1.6, 2.6), P(2.75, e0 + 4 * D + 0.2, n + 2.8, 0));   // off the last roof, north onto the yard
      return { id: 'a1stalls', duration: 2.75, path: pts,
        anim: [{ t: 0, move: 'jumpAir' }, ...[0.38, 0.8, 1.22, 1.64, 2.06].map((t) => ({ t, move: 'jumpAir', rate: 1.4 }))],
        cam: [{ t: 0.1, pos: [STALL_E + 8.4, 5.0, -(STALL_N + 7.5)], look: [STALL_E + 4.2, 2.6, -STALL_N], fov: 54 }],
        slow: [[0, 1], [1.1, 1], [1.2, 0.5], [1.7, 0.5], [1.8, 1]],
        sounds: [[0, 'jump'], [0.38, 'land'], [0.8, 'land'], [1.22, 'land'], [1.64, 'land'], [2.06, 'land']],
        tick: (t, dt, gg) => { if (t > 0.6 && !sp.chainOn) { sp.chainOn = true; gg.dyn.startChain('stallHop'); } },
        onStart: () => { sp.chainOn = false; } };
    },
    pass: (r) => r.roofs.map((k) => k.collider),
  },
  // 4. Lantern line: the shop sign (plan 17). No run-up: a let-go in the middle 0.2 s of the sign's window plays
  // as a slow-motion moment (src/game/spots.js signRelease)
  sign: { title: 'LANTERN LINE', signId: 'shopSign', marker: [20.6, 7, 2.45] },
  // 5. Container drop: off the tall container's north end, through a van's canvas roof
  container: {
    title: 'CONTAINER DROP', lane: box(30.4, 32.6, 38.6, 43.6), strip: box(30.4, 32.6, 43.2, 44.4), dir: 'N', y: 7.2,
    build(W, B) {
      const v = { e0: 30.4, e1: 32.6, n0: 45.6, n1: 49.4 };
      const vw = { tint: 0xe8e0d0, faces: { px: false, nx: false } }, vs = { tint: 0xe8e0d0, faces: { pz: false } };   // (ends hidden in the corners)
      B(v.e0, v.e1, v.n0, v.n0 + 0.1, 0.3, 2.2, 'metal', vw); B(v.e0, v.e1, v.n1 - 0.1, v.n1, 0.3, 2.2, 'metal', vw);
      B(v.e0, v.e0 + 0.1, v.n0, v.n1, 0.3, 2.2, 'metal', vs); B(v.e1 - 0.1, v.e1, v.n0, v.n1, 0.3, 2.2, 'metal', vs);
      B(v.e0, v.e1, v.n0, v.n1, 0, 0.4, 'metal', { tint: 0x5a5e66, ledge: false });   // the floor inside
      for (const n of [46.2, 48.8]) for (const e of [30.3, 32.7]) B(e - 0.2, e + 0.2, n - 0.4, n + 0.4, 0, 0.6, 'dark', { collide: false });
      return { canvas: [hangBreak(W, 'vanCanvas', SHAPES.canvasTop, 31.5, 2.2, 47.5)] };
    },
    breaks: (r) => r.canvas,
    fade: (p) => p.x > 29.6 && p.x < 33.4 && -p.z > 44.8 && -p.z < 51.6 && p.y < 2.2,
    script(at, g, sp) {
      const x = at.x, n = -at.z, r = sp.refs;
      return { id: 'a1container', duration: 1.9,
        path: [P(0, x, n, 7.2), P(0.3, 31.4, 45.4, 7.9), P(0.62, 31.5, 46.8, 4.6), P(0.82, 31.5, 47.4, 2.2), P(1.05, 31.5, 47.6, 0.4), P(1.45, 31.5, 48.9, 2.0), P(1.9, 31.5, 51.0, 0)],
        anim: [{ t: 0, move: 'jumpAir' }, { t: 0.3, move: 'fall' }, { t: 1.0, move: 'land', rate: 1.6 }, { t: 1.1, move: 'jumpAir' }],
        cam: [{ t: 0.1, pos: [37.5, 5.8, -42.5], look: [31.5, 3.6, -47], fov: 50 }],
        slow: [[0, 1], [0.6, 1], [0.7, 0.5], [0.95, 0.5], [1.05, 1]],
        sounds: [[0, 'jump'], [0.8, 'brk_squelch'], [1.05, 'landHard']],
        breaks: [[0.8, r.canvas[0]]],
        end: { vx: 0, vz: -4 } };
    },
  },
};

// ======================================================================= Area 2
const A2 = {
  // 6. Table run: up onto the long banquet table, along it through the dishes, and a dive through the kitchen doorway
  table: {
    // (it starts at E -1, clear of the main path north from A along E -3)
    title: 'TABLE RUN', lane: box(-7, -2.2, -2.7, -1.5), strip: box(-3.4, -2.2, -2.7, -1.5), dir: 'E', y: 0.15,
    build(W, B) {
      B(-1, 7.5, -2.6, -1.6, 0.15, 0.95, 'woodFloor', { ledge: false, tint: 0x8a4a2a });
      for (const e of [-0.6, 7.1]) for (const n of [-2.5, -1.7]) B(e - 0.05, e + 0.05, n - 0.05, n + 0.05, 0.15, 0.9, 'dark', { collide: false });
      return { dishes: [0.6, 2.4, 4.2, 6.0].map((e) => hangBreak(W, 'plates', KINDS.plates, e, 0.95, -2.1)) };
    },
    breaks: (r) => r.dishes,
    script(at, g, sp) {
      const x = at.x, r = sp.refs;
      return { id: 'a2table', duration: 2.2,
        path: [P(0, x, -2.1, 0.15), P(0.3, -0.3, -2.1, 1.3), P(0.45, 0.4, -2.1, 0.95), P(1.35, 6.6, -2.1, 0.95), P(1.65, 8.4, -2.0, 1.7), P(1.95, 10.4, -1.8, 0.7), P(2.2, 12.0, -1.4, 0.15)],
        anim: [{ t: 0, move: 'jumpAir' }, { t: 0.42, move: 'run' }, { t: 1.35, move: 'jumpAir' }, { t: 1.95, move: 'roll', rate: 1.5 }],
        cam: [{ t: 0.05, pos: [-1, 2.9, 7.0], look: [-0.5, 1.3, 2.1], fov: 56 }],
        slow: [[0, 1], [1.4, 1], [1.5, 0.5], [1.9, 0.5], [2.0, 1]],
        sounds: [[0, 'jump'], [0.48, 'brk_clay'], [0.74, 'brk_clay'], [1.0, 'brk_clay'], [1.26, 'brk_clay'], [1.4, 'whoosh']],
        breaks: [[0.48, r.dishes[0]], [0.74, r.dishes[1]], [1.0, r.dishes[2]], [1.26, r.dishes[3]]], end: { vx: 4, vz: 0 } };
    },
  },
  // 7. Forklift vault: onto the forks as they rise, and over onto the rack
  forklift: {
    title: 'FORKLIFT VAULT', lane: box(11.2, 12.4, 19.6, 22.6), strip: box(11.2, 12.4, 21.4, 22.6), dir: 'N', y: 0.15,
    build(W) { return { forks: (W.platforms || []).find((p) => p.motion && p.motion.axis === 'y' && p.motion.startOnBoard) }; },
    script(at, g, sp) {
      const n = -at.z, F = sp.refs.forks;
      return { id: 'a2forklift', duration: 2.3,
        path: [P(0, 11.8, n, 0.15), P(0.3, 11.8, 23.6, 0.3), P(1.5, 11.8, 23.6, 1.8), P(1.85, 10.6, 23.8, 3.5), P(2.3, 9.4, 24.0, 2.8)],
        anim: [{ t: 0, move: 'jumpAir' }, { t: 0.3, move: 'land', rate: 1.4 }, { t: 0.5, move: 'guard' }, { t: 1.5, move: 'jumpAir' }, { t: 1.6, move: 'flip', rate: 1.3 }],
        cam: [{ t: 0.05, pos: [15.5, 4.5, -20.0], look: [11.5, 3.6, -23.6], fov: 54 }],
        slow: [[0, 1], [1.45, 1], [1.55, 0.5], [2.0, 0.5], [2.1, 1]],
        sounds: [[0, 'jump'], [0.4, 'clack'], [1.55, 'whoosh']],
        onStart: (gg) => { if (F) { F.running = true; } }, end: { vx: -2, vz: 0 }, endSpeed: 2 };
    },
  },
  // 8. Hook ride: jump off the rafter to the hook under the crane as it leaves, ride it across, swing off onto the rescue deck
  hook: {
    title: 'HOOK RIDE', lane: box(-0.8, 4.6, 27.4, 28.6), strip: box(-0.8, 0.4, 27.4, 28.6), dir: 'W', y: 5.6, chevGroup: 'rafterR2',   // (hidden with R2's cutaway)
    build(W) {
      const crane = (W.platforms || []).find((p) => p.motion && p.motion.axis === 'x' && p.motion.travel === -12);
      if (crane) W.platformDecor(crane, [[-4.06, 3.3, -28.06, -3.94, 5.3, -27.94, 'dark', 0x3a3c40], [-4.25, 3.0, -28.15, -3.75, 3.3, -27.85, 'metal', 0xc8a040]]);
      return { crane };
    },
    blockedBy: (g, sp) => { const c = sp.refs.crane; if (!c) return true; const u = ((c.clock % c.period) + c.period) % c.period; return !(u > c.legs[0] - 0.8 && u < c.legs[0] - 0.05); },   // only as the crane is about to leave
    script(at, g, sp) {
      const c = sp.refs.crane, D2 = g.dyn, x = at.x;
      const off = (t) => (c ? D2.offsetAt(c, c.clock + t) : 0);   // the crane's offset in t seconds
      const hookX = (t) => -4 + off(t), pts = [P(0, x, 28, 5.6), P(0.45, hookX(0.45), 28, 3.0 - 2.1)];
      for (let t = 1; t <= 6.6; t += 0.5) pts.push(P(t + 0.45, hookX(t + 0.45), 28, 0.9));
      const tEnd = 6.6 + 0.45, hx = hookX(tEnd);
      pts.push(P(tEnd + 0.4, hx - 2.2, 28, 6.6), P(tEnd + 0.8, -20.5, 28, 5.6));
      return { id: 'a2hook', duration: tEnd + 0.8, path: pts,
        anim: [{ t: 0, move: 'jumpAir' }, { t: 0.45, move: 'hang' }, { t: tEnd, move: 'flip', rate: 1.2 }],
        cam: [{ t: 0.05, pos: [-9, 7.2, -18.5], look: [-9, 4.6, -28], fov: 62 }],
        slow: [[0, 1], [0.2, 0.5], [0.6, 0.5], [0.8, 1], [tEnd - 0.1, 1], [tEnd, 0.5], [tEnd + 0.6, 0.5], [tEnd + 0.8, 1]],
        sounds: [[0, 'jump'], [0.45, 'grab'], [tEnd, 'whoosh']], end: { vx: -2, vz: 0 }, endSpeed: 2 };
    },
  },
  // 9. Fish slide: down the wet fish ramp off the crane base, off the pier's end and onto the moored boat (plan 13)
  fish: {
    title: 'FISH SLIDE', lane: box(13.3, 16.8, 38.6, 39.8), strip: box(15.6, 16.8, 38.6, 39.8), dir: 'E', y: 2.65,
    build(W, B) {
      // the ramp: a wet board sloping from the base's edge down to the pier's end (for show; no collider)
      // (a cutaway group, `fishRamp`: Kai can walk into it, so it hides while he's in or behind it, except during the slide)
      B(17, 19, 38.6, 39.8, 0.15, 0.25, 'dockWood', { collide: false, tint: 0x5a6a6a });   // (the low board stays: it's what he stands on)
      for (let i = 0; i < 4; i++) { const e = 17 + i * 0.5; B(e, e + 0.5, 38.6, 39.8, 0.15, 2.55 - i * 0.4, 'dockWood', { collide: false, tint: 0x6a7a78, faces: { py: true }, group: 'fishRamp' }); }
      return { crates: [hangBreak(W, 'fishTank', KINDS.fishTank, 19.5, 0.15, 39.2)] };
    },
    breaks: (r) => r.crates,
    script(at, g, sp) {
      const x = at.x, r = sp.refs;
      return { id: 'a2fish', duration: 1.9,
        path: [P(0, x, 39.2, 2.65), P(0.2, 17.2, 39.2, 2.55), P(0.75, 20.1, 39.4, 0.55), P(1.05, 21.8, 41.0, 1.6), P(1.5, 24.6, 44.0, 1.0), P(1.9, 26.0, 45.4, 0.15)],
        anim: [{ t: 0, move: 'slide', rate: 0.7 }, { t: 0.75, move: 'jumpAir' }, { t: 0.85, move: 'flip', rate: 1.1 }],
        cam: [{ t: 0.05, pos: [22, 3.6, -34.6], look: [21.5, 1.0, -41], fov: 56 }],
        slow: [[0, 1], [0.7, 1], [0.8, 0.5], [1.4, 0.5], [1.5, 1]],
        sounds: [[0, 'whoosh'], [0.6, 'brk_glass'], [0.8, 'splash']], breaks: [[0.6, r.crates[0]]], end: { vx: 2, vz: -2 }, endSpeed: 3,
        onStart: () => { r.sliding = true; }, onEnd: () => { r.sliding = false; } };
    },
  },
  // (18 Dec: number 10, the rafter fall through three canvas sheets, is gone: the user: "remove this from area 2")
};

// ======================================================================= Area 3
const glass = { boxes: [[-1.6, 0, -0.03, 1.6, 1.8, 0.03, 'bkGlow', 0xff4a6a]], sound: 'glass', chips: [0xff4a6a, 0xd8e8f0] };
const mesh = (scene, w, h, d, color, lit = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ps1Material({ color, lit })); scene.add(m); return m; };
const A3 = {
  // 11. Bamboo run (plan 16): a good press on the last bay plays the leap onto the hotel roof in slow motion
  bamboo: {
    title: 'BAMBOO RUN', lane: box(-8.6, -13.4, 28.0, 28.9), strip: box(-12.2, -13.4, 28.0, 28.9), dir: 'W', y: 6.8,
    script(at, g, sp) {
      const x = at.x;
      return { id: 'a3bamboo', duration: 1.5,
        path: [P(0, x, 28.45, 6.8), P(0.25, -13.4, 27.6, 7.3), P(0.55, -13.6, 26.4, 8.2), P(0.95, -14.0, 24.8, 8.3), P(1.5, -14.6, 23.2, 7.0)],
        anim: [{ t: 0, move: 'jumpAir' }, { t: 0.2, move: 'flip', rate: 1.1 }],
        cam: [{ t: 0.05, pos: [-6.5, 9.2, -21.5], look: [-13.6, 7.8, -26], fov: 50 }],
        slow: [[0, 1], [0.2, 0.5], [1.2, 0.5], [1.4, 1]], sounds: [[0, 'jump'], [0.3, 'clatter']], end: { vx: -1, vz: 3 }, endSpeed: 3 };
    },
  },
  // 12. Sign smash: off the cedar tank's west edge and through the hotel's neon board in a shower of glass
  sign: {
    title: 'SIGN SMASH', lane: box(-15.4, -20.6, 26.1, 27.1), strip: box(-19.6, -20.8, 26.1, 27.1), dir: 'W', y: 12,
    build(W) {
      const board = W.colliders.find((c) => c.minX === -26 && c.maxX === -22 && c.minY === 7 && c.maxY === 11);
      const pane = hangBreak(W, 'signGlass', glass, -24, 9.0, 25.42);
      return { board, panes: [pane], smashed: false };
    },
    breaks: (r) => r.panes,
    script(at, g, sp, dry) {
      const x = at.x, r = sp.refs;
      return { id: 'a3sign', duration: 1.6,
        path: [P(0, x, 26.6, 12), P(0.3, -21.9, 26.2, 12.6), P(0.62, -23.6, 25.7, 10.2), P(1.0, -25.0, 24.2, 8.6), P(1.6, -25.6, 22.4, 7.0)],
        anim: [{ t: 0, move: 'jumpAir' }, { t: 0.62, move: 'flip', rate: 1.2 }],
        cam: [{ t: 0.05, pos: [-18, 12.5, -19], look: [-23.6, 10.4, -24.8], fov: 54 }],
        slow: [[0, 1], [0.5, 0.5], [1.0, 0.5], [1.15, 1]], sounds: [[0, 'jump'], [0.62, 'brk_glass'], [0.64, 'crash']],
        breaks: [[0.6, r.panes[0]]],
        tick: (t, dt, gg) => { if (t > 0.6 && !r.smashed) { r.smashed = true; if (r.board) r.board.active = false; gg.fx.spark(-23.6, 10, -25.6, 30); gg.fx.chips(-23.6, 9.6, -25.6, 30); } },
        end: { vx: -1, vz: 3 }, endSpeed: 3 };
    },
  },
  // 13. Board bridge: kick the board standing at the roof's edge down across the alley, and run over it as it slides (a ladder until 16 Dec)
  board: {
    title: 'BOARD BRIDGE',   // (18 Dec: a metre south, beside the new stairs)
    lane: box(14.5, 19.6, 10.3, 11.15), strip: box(18.6, 19.8, 10.3, 11.15), dir: 'E', y: 3,
    setup(g, scene, sp) {
      // (16 Dec, the user: "there is a ladder that is not going anywhere and not climbeable") a tall scaffold board, not a
      // ladder: a free-standing ladder looked like a climb; a board reads as something to knock over into a bridge
      const lad = new THREE.Group();
      { const r = mesh(scene, 0.07, 4.4, 0.56, 0x9a7a4a); scene.remove(r); r.position.set(0, 2.2, 0); lad.add(r); }
      for (const y of [0.6, 2.2, 3.8]) { const r = mesh(scene, 0.1, 0.12, 0.6, 0x5a3a1e); scene.remove(r); r.position.set(-0.05, y, 0); lad.add(r); }
      for (const y of [4.1, 4.3]) { const r = mesh(scene, 0.08, 0.1, 0.57, y > 4.2 ? 0xd8d0c0 : 0xc03020); scene.remove(r); r.position.set(0, y, 0); lad.add(r); }   // a striped top, like site boards
      lad.position.set(19.9, 3, -10.8); scene.add(lad); sp.ladder = lad; sp.lad = { t: -1 };
    },
    idle(dt, g, sp) {   // the ladder: kicked over (0 to 0.5 s), lying across (to 1.8 s), sliding off and falling, back upright 6 s later
      const L = sp.ladder, s = sp.lad;
      if (s.t < 0) return;
      s.t += dt;
      if (s.t < 0.5) L.rotation.z = -(Math.PI / 2) * (s.t / 0.5) ** 2;
      else if (s.t < 1.8) L.rotation.z = -Math.PI / 2;
      else if (s.t < 3) { L.position.x = 19.9 + (s.t - 1.8) * 1.5; L.position.y = 3 - (s.t - 1.8) ** 2 * 4; }
      else if (s.t > 8) { L.rotation.z = 0; L.position.set(19.9, 3, -10.8); s.t = -1; }
    },
    script(at, g, sp) {
      const x = at.x;
      return { id: 'a3board', duration: 2.0,
        path: [P(0, x, 10.8, 3), P(0.5, 19.4, 10.8, 3), P(0.7, 20.0, 10.8, 3.1), P(1.45, 23.8, 10.9, 3.1), P(2.0, 26.2, 11.8, 3)],
        anim: [{ t: 0, move: 'kick', rate: 1.2 }, { t: 0.5, move: 'run' }],
        cam: [{ t: 0.05, pos: [22, 6, -4.5], look: [22, 3.6, -10.8], fov: 54 }],
        slow: [[0, 1], [0.1, 0.5], [0.5, 0.5], [0.6, 1]], sounds: [[0.15, 'clack'], [0.5, 'clatter']],
        onStart: () => { sp.lad.t = 0; }, end: { vx: 5, vz: 0 } };
    },
  },
  // 14. Tank burst: a wall run round the cedar water tank as it splits, onto the bamboo run's last bays
  tank: {
    title: 'TANK BURST', lane: box(-18.6, -17.4, 21.6, 25.6), strip: box(-18.6, -17.4, 24.4, 25.6), dir: 'N', y: 7,
    script(at, g, sp) {
      const n = -at.z;
      return { id: 'a3tank', duration: 2.2,
        path: [P(0, -18, n, 7), P(0.25, -17.6, 25.6, 8.0), P(0.7, -15.6, 25.6, 8.3), P(0.95, -14.6, 26.4, 8.3), P(1.45, -14.6, 28.4, 8.1), P(1.8, -13.2, 28.6, 7.7), P(2.2, -11.6, 28.45, 6.8)],
        anim: [{ t: 0, move: 'jumpAir' }, { t: 0.25, move: g.player.c.moves.wallRun ? 'wallRun' : 'run' }, { t: 1.45, move: 'jumpAir' }],
        cam: [{ t: 0.05, pos: [-9, 13, -20.5], look: [-15.6, 9.5, -25.2], fov: 56 }],
        slow: [[0, 1], [0.6, 1], [0.7, 0.5], [1.4, 0.5], [1.5, 1]], sounds: [[0.25, 'step'], [0.7, 'splash'], [1.0, 'splash'], [1.3, 'splash']],
        tick: (t, dt, gg) => { if (Math.floor(t * 8) !== Math.floor((t - dt) * 8) && t > 0.6) gg.fx.splash(-15.2 + Math.random(), 8 + Math.random() * 2, -26 - Math.random() * 3, 14); },
        end: { vx: 4, vz: 0 } };
    },
  },
  // 15. Girder walk: onto the girder on the scaffold roof as the small crane hoists and swings it over to the escape lip
  girder: {
    title: 'GIRDER WALK', lane: box(26.4, 27.6, 24.4, 27.4), strip: box(26.4, 27.6, 26.4, 27.6), dir: 'N', y: 6.8,
    build(W, B) {
      B(29.2, 29.6, 30.6, 31.0, 6.8, 15.2, 'steel', { tint: 0xd8b048, ledge: false, group: 'girderCrane' });   // the mast (a cutaway: rooftops.js)
      B(25.0, 29.6, 30.6, 31.0, 15.2, 15.5, 'steel', { tint: 0xd8b048, ledge: false, collide: false });  // the jib
      return {};
    },
    setup(g, scene, sp) {
      sp.beam = mesh(scene, 0.5, 0.25, 4.0, 0x9a3a2a); sp.cable = mesh(scene, 0.04, 1, 0.04, 0x2a2c30);
      sp.rest = { x: 27, y: 6.925, z: -29.8 }; sp.up = { x: 25.3, y: 12.1, z: -33.6 }; sp.gt = -1;
      sp.placeBeam = (u) => { const x = sp.rest.x + (sp.up.x - sp.rest.x) * u, y = sp.rest.y + (sp.up.y - sp.rest.y) * u, z = sp.rest.z + (sp.up.z - sp.rest.z) * u;
        sp.beam.position.set(x, y, z); sp.beam.rotation.y = u * 0.5; const top = 15.2; sp.cable.scale.y = top - y; sp.cable.position.set(x, (top + y) / 2, z); };
      sp.placeBeam(0);
    },
    idle(dt, g, sp) {   // after the walk, the crane lowers the girder back onto the roof over 3 s
      if (sp.gt < 0) return;
      sp.gt += dt; sp.placeBeam(Math.max(0, 1 - sp.gt / 3)); if (sp.gt >= 3) sp.gt = -1;
    },
    script(at, g, sp) {
      const n = -at.z, u = (t) => Math.min(1, Math.max(0, (t - 0.35) / 2.0)), on = (t, off) => ({ x: sp.rest.x + (sp.up.x - sp.rest.x) * u(t), y: sp.rest.y + 0.12 + (sp.up.y - sp.rest.y) * u(t), z: sp.rest.z + (sp.up.z - sp.rest.z) * u(t) + off });
      const pts = [P(0, 27, n, 6.8)];
      for (let t = 0.35; t <= 2.35; t += 0.4) { const q = on(t, 1.2 - (t - 0.35) * 0.9); pts.push({ t, x: q.x, y: q.y, z: q.z }); }
      pts.push(P(2.75, 25.0, 34.9, 12.6), P(3.1, 25.0, 35.4, 12));
      return { id: 'a3girder', duration: 3.1, path: pts,
        anim: [{ t: 0, move: 'run' }, { t: 2.35, move: 'jumpAir' }],
        cam: [{ t: 0.05, pos: [33.5, 10.5, -25.5], look: [26.2, 9.6, -31.8], fov: 56 }],
        slow: [[0, 1], [2.2, 1], [2.3, 0.5], [2.9, 0.5], [3.0, 1]], sounds: [[0.35, 'clack'], [0.6, 'creak'], [2.35, 'jump']],
        tick: (t) => { sp.placeBeam(u(t)); }, onEnd: () => { sp.gt = 0; }, end: { vx: 0, vz: -2 }, endSpeed: 2 };
    },
  },
};

const AREAS = { '1': A1, '2': A2, '3': A3 };

export function buildSpots(W, area) {
  const defs = AREAS[area];
  if (!defs) return {};
  ensureMats(W);
  const B = (e0, e1, n0, n1, h0, h1, key, o = {}) => W.box(e0, h0, -n1, e1, h1, -n0, W.mats[key] ? key : 'metal', { ...o, faces: { nz: false, ...(o.faces || {}) } });
  const refs = {};
  for (const [id, d] of Object.entries(defs)) {
    refs[id] = d.build ? d.build(W, B) : {};
    if (d.lane) chevrons(W, d.lane, d.strip, D(d.dir), d.y, d.chevGroup);
  }
  return refs;
}

export function spotDefs(area, refs) {
  const defs = AREAS[area];
  if (!defs || !refs || !Object.keys(refs).length) return [];
  return Object.entries(defs).filter(([, d]) => d.lane || d.signId).map(([id, d]) => ({
    id: `${area}:${id}`, title: d.title, lane: d.lane, strip: d.strip, dir: d.dir && D(d.dir), y: d.y, refs: refs[id], signId: d.signId, markerAt: d.marker,
    script: d.script ? (at, g, sp, dry) => d.script(at, g, sp, dry) : null,
    breaks: d.breaks ? () => d.breaks(refs[id]) : null,
    pass: d.pass ? () => d.pass(refs[id]) : null,
    blockedBy: d.blockedBy ? (g) => d.blockedBy(g, { refs: refs[id] }) : null,
    setup: d.setup || null, idle: d.idle || null, fade: d.fade || null,
  }));
}
void KINDS;
