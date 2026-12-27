// Plan 22: on top of the train, a scene of its own between Area 2 and Area 3 (?area=train).
// The train stands still; the world moves (scroller.js). Game numbers: x east, z = -N, y up.
//
//   six cars along +x, 12 m long, 2.8 m wide, 1.5 m gaps: car 1 at x 0..12 (Kai starts at its west end),
//   car 4 is a flat wagon (floor 0.9 m below the roofs, crates as steps), car 6 is the engine (x 67.5..79.5).
//   Roofs at y 0. Off either side: a ring-out for thugs and a fall for Kai (back to the last checkpoint).
//   All tall scenery passes on the north side (the camera looks north from the south): the south side
//   shows only the low rail and far lamps.
import { THREE } from '../../setup.js';
import { WorldBuilder } from '../builder.js';
import { OLD_LOOK, box as lkBox } from '../../game/looks.js';   // (build step 29)


export const TRAIN = {
  cars: 6, len: 12, gap: 1.5, half: 1.4, roof: 0, wagon: 3, wagonFloor: -0.9, engine: 5,
  carX: (i) => i * 13.5,
  checkpoints: [2, 29, 56],                 // cars 1, 3 and 5
  hut: { x0: 81, x1: 86.5, top: 0 },        // the lift hut roof at the tower: Area 3's start
  train2Stop: 46.5,                         // where the second train stops (its middle car beside the wagon)
};

export function buildTrain(scene, tex) {
  const W = new WorldBuilder(tex);
  const D = W.defineMat.bind(W);
  D('tin', { map: 'tin', scale: 1.0 });
  D('metal', { map: 'metal', scale: 1.0 });
  D('concrete', { map: 'concrete', scale: 3 });
  D('brick', { map: 'brick', scale: 2.2 });
  D('grate', { map: 'grate', scale: 0.8 });
  D('hazard', { map: 'hazard', scale: 1 });
  D('container', { map: 'container', scale: 2.4 });
  D('crate', { map: 'crate', uvMode: 'face' });
  D('winLit', { map: 'winLit', emissive: true });
  D('winDark', { map: 'winDark' });
  D('glow', { color: 0xffd890, emissive: true });
  D('red', { color: 0xff3020, emissive: true });
  D('plain', { color: 0xffffff });
  D('dark', { color: 0x14161c });
  const T = TRAIN;
  const box = (x0, y0, z0, x1, y1, z1, mat, o = {}) => W.box(x0, y0, z0, x1, y1, z1, mat, { faces: { nz: false, ...(o.faces || {}) }, ...o });

  // ---------- the train ----------
  for (let i = 0; i < T.cars; i++) {
    const x0 = T.carX(i), x1 = x0 + T.len;
    if (i === T.wagon) {
      // the flat wagon: a low floor with side rails and crates to climb back up
      box(x0, -3.0, -T.half, x1, T.wagonFloor, T.half, 'tin', { tint: 0x6a5a48, ledge: true });
      box(x0, T.wagonFloor, T.half - 0.12, x1, T.wagonFloor + 0.35, T.half, 'metal', { tint: 0x5a5048, collide: false });
      box(x0, T.wagonFloor, -T.half, x1, T.wagonFloor + 0.35, -T.half + 0.12, 'metal', { tint: 0x5a5048, collide: false });
      box(x1 - 1.6, T.wagonFloor, -1.2, x1, 0, 1.2, 'crate', { tint: 0xc8a878, ledge: false });          // step crates up to car 5
      box(x1 - 2.6, T.wagonFloor, -1.2, x1 - 1.6, -0.45, 1.2, 'crate', { tint: 0xb89868, ledge: false });   // (17 Dec, review 2: a half-height step in front, so a tapped jump climbs out too)
      box(x0, T.wagonFloor, -1.2, x0 + 1.0, -0.45, 1.2, 'crate', { tint: 0xb89868, ledge: false });      // and a low one at the west end
    } else {
      const body = i === T.engine ? 0x3a3e46 : 0x3a5a48;
      box(x0, -3.0, -T.half, x1, 0, T.half, 'tin', { tint: body, ledge: true, faces: { py: 'grate' } });
      box(x0, -1.6, T.half, x1, -1.35, T.half + 0.01, 'plain', { tint: 0xd8c8a0, collide: false, faces: { py: false, px: false, nx: false } });   // cream stripe
      for (let w = x0 + 0.8; w < x1 - 1; w += 2.2) W.quad(new THREE.Vector3(w, -2.5, T.half + 0.02), new THREE.Vector3(1.4, 0, 0), new THREE.Vector3(0, 0.75, 0), i % 2 ? 'winLit' : 'winDark');
      // roof vents (low, not in the way)
      for (const v of [x0 + 3, x1 - 3]) box(v - 0.5, 0, -0.4, v + 0.5, 0.12, 0.4, 'metal', { tint: 0x5a5e66, collide: false });
      // build step 29: the roof Kai fights on: painted edges, ribs across, a hatch (all flat, nothing to trip on)
      if (!OLD_LOOK) {
        const L = x1 - x0, hw = T.half, flat = { skip: ['px', 'nx', 'pz', 'nz'] };
        const parts = [lkBox(-L / 2, 0, -hw, L / 2, 0.012, -hw + 0.12, 'noise', 0xd8c8a0, flat), lkBox(-L / 2, 0, hw - 0.12, L / 2, 0.012, hw, 'noise', 0xd8c8a0, flat)];
        for (let r = -L / 2 + 1.0; r < L / 2 - 0.8; r += 1.6) parts.push(lkBox(r - 0.05, 0, -hw + 0.12, r + 0.05, 0.01, hw - 0.12, 'noise', 0x2a2e34, flat));
        parts.push(lkBox(-0.45, 0, -0.35, 0.45, 0.03, 0.35, 'metal', 0x6a7078, { top: 'hatch' }));
        W.addLook(W.parts, parts, (x0 + x1) / 2, 0.004, 0, 0, true);
      }
    }
    // the bogies and wheels below (seen through the gaps)
    for (const v of [x0 + 2, x1 - 2]) box(v - 1.2, -3.6, -1.1, v + 1.2, -3.0, 1.1, 'metal', { tint: 0x22242a, collide: false });
    // couplers across the gap (visual)
    if (i < T.cars - 1) box(x1, -2.2, -0.15, x1 + T.gap, -1.9, 0.15, 'metal', { tint: 0x30343a, collide: false });
  }
  // the engine's cab and lamp
  const ex = T.carX(T.engine) + T.len;
  box(ex - 4, 0, -T.half, ex, 0.9, T.half, 'tin', { tint: 0x2e3238, ledge: false, faces: { py: 'grate' } });   // an easy hop up (Kai jumps from it to the hut)
  box(ex - 0.05, -1.4, -0.5, ex + 0.06, -0.8, 0.5, 'glow', { collide: false });
  W.light(ex + 1, -0.5, 0, [1.0, 0.92, 0.7], 1.0, 9);

  // ---------- below: the track and the street far down ----------
  box(-120, -3.75, -0.9, 200, -3.6, -0.75, 'metal', { tint: 0x707880, collide: false, faces: { px: false, nx: false } });
  box(-120, -3.75, 0.75, 200, -3.6, 0.9, 'metal', { tint: 0x707880, collide: false, faces: { px: false, nx: false } });
  box(-120, -9.2, -60, 200, -9.0, 30, 'dark', { collide: false, faces: { px: false, nx: false, pz: false } });
  // the south side: a low parapet only (camera rule)
  box(-120, -3.8, 3.0, 200, -3.2, 3.3, 'concrete', { tint: 0x5a5e66, collide: false, faces: { px: false, nx: false } });

  // ---------- lights along the train (two per car) ----------
  for (let i = 0; i < T.cars; i++) for (const f of [0.25, 0.75]) W.light(T.carX(i) + T.len * f, 2.6, 0.6, [1.0, 0.78, 0.5], 1.15, 7.5);

  // ---------- the scenery that slides past (north side), 8 building pieces ----------
  const pieces = [];
  for (let k = 0; k < 8; k++) {
    const name = 'sc' + k, G = { collide: false, group: name };
    const w = 9 + (k % 3) * 3, h = 9 + ((k * 5) % 7) * 2.2, z0 = -7 - (k % 2) * 3, d = 8;
    W.box(-w / 2, -9, z0 - d, w / 2, h, z0, k % 3 === 1 ? 'brick' : 'concrete', { ...G, tint: [0x8a8478, 0x7a6a62, 0x6a7078][k % 3], faces: { nz: false, py: false } });
    for (let fy = -6; fy < h - 1.5; fy += 2.4) for (let fx = -w / 2 + 0.8; fx < w / 2 - 1.2; fx += 2.0) W.quad(new THREE.Vector3(fx, fy, z0 + 0.02), new THREE.Vector3(1.1, 0, 0), new THREE.Vector3(0, 1.2, 0), (k + Math.round(fx * 3 + fy)) % 3 ? 'winDark' : 'winLit', 0xffffff, W.groupTarget(name));
    if (k % 4 === 2) W.box(-1.5, h, z0 - 2, 1.5, h + 1.6, z0 - 1.6, 'red', { ...G, faces: { nz: false } });   // a rooftop sign
    pieces.push(name);
  }
  // lamps far down on the south street (show the speed), on posts in one group
  for (let k = 0; k < 10; k++) W.box(k * 12 - 0.15, -9, 9, k * 12 + 0.15, -5.5, 9.3, 'glow', { collide: false, group: 'lamps' });

  // ---------- hazards (each a group built around x = 0, moved by the scroller) ----------
  // signal gantry: a bar 1.1..1.5 m over the roof (slide under it: the slide is 0.95 m high), on one north post
  for (let k = 0; k < 3; k++) {
    const G = { collide: false, group: 'gantry' + k };
    W.box(-0.15, -3.6, -3.4, 0.15, 2.0, -3.1, 'metal', { ...G, tint: 0x606870 });
    W.box(-0.2, 1.5, -3.4, 0.2, 2.0, 1.9, 'metal', { ...G, tint: 0x606870 });
    W.box(-0.18, 1.1, -1.9, 0.18, 1.5, 1.9, 'hazard', { ...G });
    W.box(-0.1, 1.5, -1.2, 0.1, 1.7, -0.9, 'red', { ...G });
  }
  // hanging sign: hangs low over the roof (0 .. 0.55 m): jump over it
  for (let k = 0; k < 2; k++) {
    const G = { collide: false, group: 'sign' + k };
    W.box(-0.06, 2.2, -3.4, 0.06, 2.35, 1.9, 'metal', { ...G, tint: 0x606870 });
    W.box(-0.04, 0.55, -0.6, 0.04, 2.2, -0.5, 'metal', { ...G, tint: 0x606870 });
    W.box(-0.04, 0.55, 0.5, 0.04, 2.2, 0.6, 'metal', { ...G, tint: 0x606870 });
    W.box(-0.12, 0.02, -1.6, 0.12, 0.55, 1.6, 'plain', { ...G, tint: 0xe8c040 });
  }
  // tunnel: a portal (its lintel is a gantry bar) and a dark shell 30 m long behind it
  {
    const G = { collide: false, group: 'tunnel' };
    W.box(-0.6, 1.1, -4, 0.6, 8, 3.2, 'concrete', { ...G, tint: 0x6a6460 });
    W.box(-0.6, -9, -9, 0.6, 8, -4, 'concrete', { ...G, tint: 0x6a6460 });
    W.box(0.6, 3.0, -4, 30, 3.3, 3.2, 'dark', { ...G, faces: { py: false } });
    W.box(0.6, -9, -4.3, 30, 3.0, -4, 'dark', { ...G });
  }
  // the second train on the north track (it pulls up level with ours and stops for 8 s)
  {
    const G = { collide: false, group: 'train2' };
    for (let i = 0; i < 3; i++) {
      const x0 = i * 13.5 - 20;
      W.box(x0, -3.0, -7.2, x0 + 12, 0, -4.4, 'tin', { ...G, tint: 0x5a3a3a, faces: { py: 'grate' } });
      for (let w = x0 + 0.8; w < x0 + 11; w += 2.2) W.quad(new THREE.Vector3(w, -2.5, -4.38), new THREE.Vector3(1.4, 0, 0), new THREE.Vector3(0, 0.75, 0), 'winLit', 0xffffff, W.groupTarget('train2'));
    }
    W.box(-8.6, 0, -6.2, -7.4, 0.3, -5.2, 'metal', { ...G, tint: 0x30343a });   // the roof hatch
  }
  // the construction tower and the lift hut (Area 3's start) the train stops beside
  {
    const G = { collide: false, group: 'tower' };
    W.box(0, -9, -6, 1, 30, -5, 'metal', { ...G, tint: 0x8a7a5a });
    W.box(8, -9, -6, 9, 30, -5, 'metal', { ...G, tint: 0x8a7a5a });
    for (let y = -6; y < 30; y += 4) W.box(0, y, -6, 9, y + 0.3, -5, 'metal', { ...G, tint: 0x8a7a5a });
    W.box(0, -9, -T.half, T.hut.x1 - T.hut.x0, T.hut.top, T.half, 'concrete', { ...G, tint: 0x7a7468, faces: { py: 'grate' } });   // the hut, its roof level with the train's
    W.box(1.5, 0, -0.6, 2.5, 0.012, 0.6, 'hazard', { ...G, faces: { py: true } });   // a marked landing
  }
  // plan 09: the second train's roof, solid only while it stands beside ours (its thrower stands on it)
  const t2Col = W.collider(T.train2Stop - 20, -3, -7.2, T.train2Stop + 20.5, 0, -4.4, { ledge: false, tag: 'solid' });
  t2Col.active = false;
  // the hut roof's collider waits at its stop (switched on once the tower has stopped there)
  const hutCol = W.collider(T.hut.x0, -9, -T.half, T.hut.x1, T.hut.top, T.half, { ledge: true, tag: 'solid' });
  hutCol.active = false;

  // ---------- fall and ring-outs ----------
  W.fallZone(-30, -30, 120, 30, -2.6);                                     // late enough to grab a car end from a gap
  W.ringOut(-30, T.half, 120, 30, 0);                                      // off the south side
  W.ringOut(-30, -30, 120, -T.half, 0);                                    // off the north side
  for (let i = 0; i < T.cars - 1; i++) W.ringOut(T.carX(i) + T.len, -T.half, T.carX(i + 1), T.half, -0.2);   // into a gap
  W.ringOut(-30, -T.half, -0.05, T.half, 0);                               // off the back

  // ---------- camera: side-on, a little further back ----------
  W.zone(-20, -20, 110, 20, -10, 20, { dist: 10, pitch: 36 });

  // ---------- checkpoints ----------
  T.checkpoints.forEach((x, i) => W.checkpoint('C' + (i + 1), x, 0, 0, Math.PI / 2, ['CAR 1', 'CAR 3', 'CAR 5'][i]));

  W.noDress = true;   // (build step 29: this scene's walls already carry their own windows)
  W.finalize(scene);
  for (const n of [...pieces, 'gantry0', 'gantry1', 'gantry2', 'sign0', 'sign1', 'tunnel', 'train2', 'tower']) W.groupMeshes[n].visible = n.startsWith('sc');
  return {
    W, train: T, pieces: pieces.map((n) => W.groupMeshes[n]), lamps: W.groupMeshes.lamps, hutCol, t2Col,
    colliders: W.colliders, lights: W.lights, ladders: W.ladders, zones: W.zones, groups: W.groupMeshes,
    planks: W.planks, platforms: W.platforms, ringOuts: W.ringOuts, waters: W.waters, fallZones: W.fallZones,
    checkpoints: W.checkpoints, pickups: W.pickups, shortcuts: W.shortcuts,
    smashables: W.dynamic.filter((d) => d.kind === 'crate'), cutaways: [],
    spawn: { x: 1.2, y: 0, z: 0, yaw: Math.PI / 2 }, thugs: [], dragons: [], fallY: -12,
  };
}
