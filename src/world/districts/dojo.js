// Plan 28: the training dojo, open once the game is finished (index.html?area=dojo). The secret is out by
// then, so it's openly the film studio's stunt gym: one hall, 20 x 14 m, crash mats, pads on the walls, a
// crew member with a clipboard and the lion head on a shelf. Map numbers: x = E, z = -N, y = H; the camera
// looks north.
//
//   hall      E -10..10, N 0..14; a low padded rail along the south (1 m: the camera sees over it)
//   doors     west and east walls at N 7 (door entrances)
//   perches   two balconies at the north corners, H 2.8, each with a ladder (where the bottle throwers stand)
//   wall run  the west wall's middle, N 3.5..10.5, tagged
//   pole      a bar at E 5.5, N 9..12, H 2.4
//   mattress  a pile at E -6.5, N 3
//   rack      props along the east wall, N 2..6
//   dummies   four breakable training dummies along the north wall
import { WorldBuilder } from '../builder.js';

export const DOJO = {
  hall: { e: [-10, 10], n: [0, 14] },
  spawn: { x: 0, y: 0, z: -4, yaw: Math.PI },
  doors: [{ e: -9.6, n: 7, yaw: Math.PI / 2, out: [-7.5, 7] }, { e: 9.6, n: 7, yaw: Math.PI / 2, out: [7.5, 7] }],
  perches: [{ e: [-9.6, -6.6], n: [12, 14], h: 2.8, ladderE: -8.1 }, { e: [6.6, 9.6], n: [12, 14], h: 2.8, ladderE: 8.1 }],
  wallrun: { n: [3.5, 10.5] },
  pole: { e: 5.5, n: [9, 12], h: 2.4 },
  mattress: { e: -6.5, n: 3 },
  rack: [['stool', 8.6, 2.2], ['pole', 8.6, 3.2], ['wok', 8.6, 4.2], ['chair', 8.6, 5.2], ['bottle', 8.6, 6.0]],
  dummies: [[-4.5, 12.9], [-1.5, 12.9], [1.5, 12.9], [4.5, 12.9]],
  // where the waves come in: drops through the skylight, crates in the corners
  drops: [[-3, 8], [3, 8], [0, 10.5], [-5, 5.5], [5, 5.5]],
  crates: [[-8.6, 1.4], [8.6, 1.4]],
  practice: { kai: [0, 5], dummy: [0, 7] },
};

export function buildDojo(scene, tex) {
  const W = new WorldBuilder(tex);
  const D = W.defineMat.bind(W);
  D('floor', { color: 0x7a5a3c });
  D('court', { color: 0x2a4a9a });
  D('concrete', { map: 'concrete', scale: 3 });
  D('brick', { map: 'brick', scale: 2.2 });
  D('metal', { map: 'metal', scale: 1.0 });
  D('crate', { map: 'crate', uvMode: 'face' });
  D('door', { map: 'door' });
  D('redwood', { map: 'redwood', scale: 1.0 });
  D('padRed', { color: 0xb8302a });
  D('padBlue', { color: 0x2a4ab0 });
  D('mat', { color: 0x3a6ad0 });
  D('matEdge', { color: 0xe8e4d8 });
  D('paint', { color: 0xd8b040 });
  D('shelf', { color: 0x5a3a1c });
  D('glow', { color: 0xffe8b0, emissive: true });
  D('lion', { color: 0xd8302a });
  D('lionGold', { color: 0xf0c040 });
  D('awning', { color: 0x3a6ad0 });

  const B = (e0, e1, n0, n1, h0, h1, mat, o = {}) => W.box(e0, h0, -n1, e1, h1, -n0, mat, { ...o, faces: { nz: false, ...(o.faces || {}) } });
  const L = DOJO, H = L.hall;

  // the floor (a margin outside the walls for the door run-outs) and the painted court
  B(H.e[0] - 4, H.e[1] + 4, H.n[0] - 6, H.n[1] + 2, -0.6, 0, 'floor', { ledge: false });
  B(-8.5, 8.5, 1.2, 11.52, 0, 0.01, 'court', { collide: false });   // the blue mat court
  for (const [e0, e1, n0, n1] of [[-8.5, 8.5, 1.2, 1.32], [-8.5, 8.5, 11.4, 11.52], [-8.5, -8.38, 1.2, 11.52], [8.38, 8.5, 1.2, 11.52], [-0.06, 0.06, 1.32, 11.4]]) B(e0, e1, n0, n1, 0, 0.014, 'paint', { collide: false });
  // crash mats in the corners (flat, walked over)
  for (const [e0, e1, n0, n1] of [[-9.6, -7.2, 0.4, 2.6], [7.2, 9.6, 0.4, 2.6], [-2.4, 2.4, 0.4, 1.0]]) { B(e0, e1, n0, n1, 0, 0.06, 'mat', { collide: false }); B(e0, e1, n0, n0 + 0.08, 0, 0.065, 'matEdge', { collide: false }); }

  // walls: west and east 3.2 m with a door each, north 4 m, the south a low padded rail
  const dn = L.doors[0].n;
  B(H.e[0] - 0.4, H.e[0], H.n[0], L.wallrun.n[0], 0, 3.2, 'brick', { ledge: false });
  B(H.e[0] - 0.4, H.e[0], L.wallrun.n[0], dn - 0.7, 0, 3.2, 'padBlue', { ledge: false, wallrun: 'px' });
  B(H.e[0] - 0.4, H.e[0], dn + 0.7, L.wallrun.n[1], 0, 3.2, 'padBlue', { ledge: false, wallrun: 'px' });
  B(H.e[0] - 0.4, H.e[0], dn - 0.7, dn + 0.7, 2.3, 3.2, 'brick', { ledge: false });   // over the door
  B(H.e[0] - 0.4, H.e[0], L.wallrun.n[1], H.n[1], 0, 3.2, 'brick', { ledge: false });
  B(H.e[1], H.e[1] + 0.4, H.n[0], dn - 0.7, 0, 3.2, 'brick', { ledge: false });
  B(H.e[1], H.e[1] + 0.4, dn + 0.7, H.n[1], 0, 3.2, 'brick', { ledge: false });
  B(H.e[1], H.e[1] + 0.4, dn - 0.7, dn + 0.7, 2.3, 3.2, 'brick', { ledge: false });
  // the doorways themselves: a dark opening, closed off just outside (nobody leaves the hall)
  for (const s of [-1, 1]) B(s < 0 ? H.e[0] - 1.4 : H.e[1] + 1.0, s < 0 ? H.e[0] - 1.0 : H.e[1] + 1.4, dn - 1.0, dn + 1.0, 0, 3.2, 'brick', { ledge: false });
  for (const s of [-1, 1]) { B(s < 0 ? H.e[0] - 1.0 : H.e[1], s < 0 ? H.e[0] : H.e[1] + 1.0, dn - 1.0, dn - 0.7, 0, 3.2, 'brick', { ledge: false }); B(s < 0 ? H.e[0] - 1.0 : H.e[1], s < 0 ? H.e[0] : H.e[1] + 1.0, dn + 0.7, dn + 1.0, 0, 3.2, 'brick', { ledge: false }); }
  B(H.e[0] - 0.4, H.e[1] + 0.4, H.n[1], H.n[1] + 0.4, 0, 4, 'brick', { ledge: false });
  // pads along the north wall, red and blue
  for (let i = 0; i < 10; i++) { const e0 = H.e[0] + i * 2; B(e0 + 0.1, e0 + 1.9, H.n[1] - 0.08, H.n[1], 0.3, 2.2, i % 2 ? 'padRed' : 'padBlue', { collide: false }); }
  B(H.e[0] - 0.4, H.e[1] + 0.4, H.n[0] - 0.4, H.n[0], 0, 1.0, 'padRed', { ledge: false });
  // the lion head on a shelf over the middle of the north wall, and a lamp row along the top
  B(-1.4, 1.4, H.n[1] - 0.5, H.n[1], 2.6, 2.75, 'shelf', { collide: false });
  B(-0.5, 0.5, H.n[1] - 0.45, H.n[1] - 0.05, 2.75, 3.45, 'lion', { collide: false });
  B(-0.55, 0.55, H.n[1] - 0.5, H.n[1] - 0.3, 3.35, 3.6, 'lionGold', { collide: false });
  B(-0.32, -0.12, H.n[1] - 0.5, H.n[1] - 0.44, 3.1, 3.25, 'lionGold', { collide: false });
  B(0.12, 0.32, H.n[1] - 0.5, H.n[1] - 0.44, 3.1, 3.25, 'lionGold', { collide: false });
  for (let e = -8; e <= 8; e += 4) B(e - 0.6, e + 0.6, H.n[1] - 0.2, H.n[1], 3.75, 3.85, 'glow', { collide: false });

  // the perches: balconies in the north corners, a ladder up each
  for (const p of L.perches) {
    B(p.e[0], p.e[1], p.n[0], p.n[1], p.h - 0.25, p.h, 'redwood', { ledge: true });
    B(p.e[0], p.e[1], p.n[0], p.n[0] + 0.08, p.h, p.h + 0.9, 'metal', { collide: false });   // a low rail (seen, not walked into)
    const le = p.ladderE;
    W.ladder(le, -p.n[0], 0, 1, 0, p.h, { x: le, y: p.h, z: -(p.n[0] + 0.6) });
  }

  // the pole, the mattress pile, the prop rack
  W.pole(L.pole.e, L.pole.h, -L.pole.n[0], L.pole.e, -L.pole.n[1], { id: 'dojoPole' });
  B(L.pole.e - 0.06, L.pole.e + 0.06, L.pole.n[0] - 0.06, L.pole.n[0] + 0.06, 0, L.pole.h, 'metal', { collide: false });
  B(L.pole.e - 0.06, L.pole.e + 0.06, L.pole.n[1] - 0.06, L.pole.n[1] + 0.06, 0, L.pole.h, 'metal', { collide: false });
  W.bouncer('mattress', L.mattress.e, 0, -L.mattress.n, { n: 3, key: 'mat', tint: 0x3a6ad0 });
  B(9.2, 9.9, 1.6, 6.6, 0, 0.12, 'shelf', { ledge: false });
  B(9.6, 9.9, 1.6, 6.6, 0.12, 1.5, 'shelf', { collide: false });

  // the camera: the boss-court view over the whole hall
  W.zone(H.e[0] - 1, -(H.n[1] + 1), H.e[1] + 1, -(H.n[0] - 6), -1, 6, { dist: 10.5, pitch: 44 });

  W.finalize(scene);

  return {
    W,
    dojo: L,
    colliders: W.colliders,
    lights: W.lights,
    ladders: W.ladders,
    zones: W.zones,
    groups: W.groupMeshes,
    planks: W.planks,
    platforms: W.platforms,
    ringOuts: W.ringOuts,
    waters: W.waters,
    fallZones: W.fallZones,
    checkpoints: W.checkpoints,
    pickups: W.pickups,
    shortcuts: W.shortcuts,
    smashables: W.dynamic.filter((d) => d.kind === 'crate'),
    cutaways: [],
    spawn: L.spawn,
    thugs: [],
    dragons: [],
    fallY: -8,
    belts: W.belts || [],
    court: { x0: H.e[0] + 0.8, x1: H.e[1] - 0.8, z0: -H.n[1] + 0.8, z1: -H.n[0] - 0.8 },
  };
}
