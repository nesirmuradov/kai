// Stage 2 test lab: a flat grey-box yard with one of every new engine and combat piece, so each
// can be checked on its own. Open with index.html?area=lab (add &boss to start in the Leung arena).
// Map numbers as the area answers use them: x = E, z = -N, y = H. The camera looks north.
//
//   start (0, 0)         props: stool and clay pot; vault box (tag 'vault') to the west
//   crane  N 10-13       side-to-side platform, R3's numbers: 12 m at 2 m/s, 2 s holds (16 s cycle)
//   lift   E 14-18       up-and-down platform, T3's numbers: 4.5 m at 1.5 m/s, 2 s holds (10 s cycle)
//   planks E -14..-10    launch block, 3 collapsing boards (E2-E4 style), landing block
//   pier   E -30..-16    timber at H 0, open water at H -2.2 to the north (Red Fist on the pier)
//   roof   E -12..-4     3 m roof with a ring-out edge to the east (Enforcer on the roof)
//   yard   (10, 4)       Iron Vest Bruiser
//   arena  N 50-64       Master Leung's court behind a door (20 x 14 m clear)
import { THREE } from '../../setup.js';
import { WorldBuilder } from '../builder.js';
import { KINDS, ensureMats } from '../../game/breakables.js';

export const LAB = {
  spawn: { x: 0, y: 0, z: 0, yaw: Math.PI },
  bossSpawn: { x: 0, y: 0, z: -52, yaw: Math.PI },
  crane: { deckE: [25, 29], deckW: [3, 7], n: [10, 13], top: 1.0, start: 22, travel: -12 },
  lift: { e: [14, 18], low: [16, 19], car: [20.5, 24.5], high: [26, 30], bottom: 1.0, rise: 4.5 },
  planks: { e: [-13.5, -10.5], launch: [10, 13], boards: [[13, 15], [15, 17], [17, 19]], landing: [19, 22], top: 1.0 },
  pier: { e: [-30, -16], n: [24, 34], water: [34, 48], waterH: -2.2 },
  roof: { e: [-12, -4], n: [40, 46], top: 3.0 },
  vault: { e: [-8, -4], n: [4, 4.6], top: 1.0 },
  arena: { e: [-10, 10], n: [50, 64], door: [-2, 2] },
  // step 0: a test spot for scripted moments (plan 15's tool): run east along the lane, press Jump
  // on the yellow strip and Kai vaults the 1.8 m wall (too tall for a normal jump) in slow motion
  // plan 02: wall-run rigs, west of the start. Two runs side by side over a 6 m gap between 1.2 m
  // blocks: the north one's wall is tagged, the south one's isn't. Further north, two tagged walls
  // facing each other 3 m apart (Kai must not climb between them), and a 2.4 m tagged wall with a
  // ledge on top (the grab and the wall kick must still work on it).
  wallrun: { e: [-30, -16], gapE: [-26, -20], top: 1.2, tagged: { n: [-2.6, -1], wall: [-1, 0] }, plain: { n: [-7.6, -6], wall: [-6, -5] },
    facing: { e: [-30, -18], south: [6, 7], north: [2, 3], h: 6 }, ledge: { e: [-14, -11], n: [-9, -8], h: 2.4 } },
  moment: { lane: { e: [14, 21.2], n: [-6.5, -4.5] }, strip: { e: [20, 21.2] }, wall: { e: [22.5, 23.5], n: [-7, -3], top: 1.8 }, land: 26.5 },
};

export function buildLab(scene, tex, { boss = false } = {}) {
  const W = new WorldBuilder(tex);
  const D = W.defineMat.bind(W);
  D('concrete', { map: 'concrete', scale: 3 });
  D('flag', { map: 'flag', scale: 1.6 });
  D('metal', { map: 'metal', scale: 1.0 });
  D('grate', { map: 'grate', scale: 0.8 });
  D('brick', { map: 'brick', scale: 2.2 });
  D('tin', { map: 'tin', scale: 1.0 });
  D('redwood', { map: 'redwood', scale: 1.0 });
  D('hazard', { map: 'hazard', scale: 1 });
  D('crate', { map: 'crate', uvMode: 'face' });
  D('container', { map: 'container', scale: 2.4 });
  D('door', { map: 'door' });
  D('paint', { color: 0xd8b040 });
  D('dark', { color: 0x262a30 });
  D('glow', { color: 0xffd890, emissive: true });

  // map box: E e0..e1, N n0..n1, H h0..h1 -> a builder box (north faces are never seen)
  const B = (e0, e1, n0, n1, h0, h1, mat, o = {}) => W.box(e0, h0, -n1, e1, h1, -n0, mat, { ...o, faces: { nz: false, ...(o.faces || {}) } });
  const L = LAB;

  // ---------- floor (the water bay is left open) ----------
  B(-32, 32, -10, 24, -0.6, 0, 'concrete', { ledge: false });
  B(-16, 32, 24, 39, -0.6, 0, 'concrete', { ledge: false });
  B(-16, -4, 39, 47, -0.6, 0, 'concrete', { ledge: false });   // the pit under the roof edge is E -4..-1
  B(-1, 32, 39, 47, -0.6, 0, 'concrete', { ledge: false });
  B(-16, 32, 47, 48, -0.6, 0, 'concrete', { ledge: false });
  B(-4, -1, 39, 47, -4, -3.6, 'dark', { collide: false });     // pit floor, seen from above
  B(-32, 32, 48, 66, -0.6, 0, 'concrete', { ledge: false });
  B(-32, -30, 24, 48, -0.6, 0, 'concrete', { ledge: false });
  // painted lanes so the test spots read from the camera
  for (const [e0, e1, n0, n1] of [[-1, 1, 2.5, 8], [10, 12, 0, 8], [-12, -10, 6, 9], [-21, -19, 18, 23], [-1, 1, 40, 48]]) B(e0, e1, n0, n1, 0, 0.012, 'paint', { collide: false });

  // ---------- crane (side to side, R3) ----------
  const C = L.crane;
  B(C.deckE[0], C.deckE[1], C.n[0], C.n[1], 0, C.top, 'container', { faces: { py: 'grate' } });
  B(C.deckW[0], C.deckW[1], C.n[0], C.n[1], 0, C.top, 'container', { faces: { py: 'grate' } });
  B(C.deckE[0] - 0.4, C.deckE[0], C.n[0], C.n[0] + 0.3, C.top, C.top + 0.05, 'hazard', { collide: false });
  B(C.deckW[1], C.deckW[1] + 0.4, C.n[0], C.n[0] + 0.3, C.top, C.top + 0.05, 'hazard', { collide: false });
  const crane = W.platform(C.start - 1.5, C.top - 0.3, -C.n[1], C.start + 1.5, C.top, -C.n[0], 'metal', { axis: 'x', travel: C.travel, speed: 2, hold: 2 });

  // ---------- lift (up and down, T3) ----------
  const LI = L.lift;
  B(LI.e[0], LI.e[1], LI.low[0], LI.low[1], 0, LI.bottom, 'container', { faces: { py: 'grate' } });
  B(LI.e[0], LI.e[1], LI.high[0], LI.high[1], 0, LI.bottom + LI.rise, 'brick', { faces: { py: 'concrete' } });
  const lift = W.platform(LI.e[0], LI.bottom - 0.35, -LI.car[1], LI.e[1], LI.bottom, -LI.car[0], 'metal', { axis: 'y', travel: LI.rise, speed: 1.5, hold: 2 });
  // guide posts either side of the lift shaft
  for (const e of [LI.e[0] - 0.5, LI.e[1] + 0.1]) B(e, e + 0.4, LI.car[0] + 1.8, LI.car[0] + 2.2, 0, LI.bottom + LI.rise + 1.5, 'metal', { ledge: false });

  // ---------- collapsing planks ----------
  const P = L.planks;
  B(P.e[0], P.e[1], P.launch[0], P.launch[1], 0, P.top, 'container', { faces: { py: 'grate' } });
  B(P.e[0], P.e[1], P.landing[0], P.landing[1], 0, P.top, 'container', { faces: { py: 'grate' } });
  const planks = P.boards.map(([n0, n1]) => W.plank(P.e[0], P.top - 0.2, -n1, P.e[1], P.top, -n0, 'redwood'));

  // ---------- pier and water ----------
  const PI = L.pier;
  B(PI.e[0], PI.e[1], PI.n[0], PI.n[1], -0.35, 0, 'redwood', { ledge: false });
  for (const e of [PI.e[0] + 0.5, PI.e[1] - 1.5]) B(e, e + 1, PI.n[1] - 1.2, PI.n[1] - 0.2, 0, 0.9, 'redwood', { ledge: false });
  B(PI.e[0], PI.e[1], PI.water[0], PI.water[1], -6, -4, 'dark', { collide: false });   // sea bed, seen through the water
  W.water(PI.e[0], -PI.water[1], PI.e[1], -PI.water[0], PI.waterH);

  // ---------- roof with a ring-out edge (east) ----------
  const R = L.roof;
  B(R.e[0], R.e[1], R.n[0], R.n[1], 0, R.top, 'brick', { faces: { py: 'concrete' } });
  W.ladder(-8, -R.n[0] + 0.05, 0, 1, 0, R.top, { x: -8, y: R.top, z: -R.n[0] - 0.7 });
  // the pit beside the roof (E -4..-1, N 39..47): a thug knocked in is out below H 2.4;
  // Kai falling in goes back to the checkpoint below H -0.6 (the floor height minus 0.6, as the answer asks)
  W.ringOut(R.e[1], -47, R.e[1] + 3, -39, R.top - 0.6);
  W.fallZone(R.e[1], -47, R.e[1] + 3, -39, -0.6);
  B(R.e[1] - 0.3, R.e[1], R.n[0], R.n[1], R.top, R.top + 0.03, 'hazard', { collide: false });

  // ---------- vault box (opt-in tag) ----------
  const V = L.vault;
  B(V.e[0], V.e[1], V.n[0], V.n[1], 0, V.top, 'crate', { tag: 'vault', ledge: false, uvMode: 'world' });

  // ---------- a couple of crates to smash ----------
  const crate = (e, n, s = 1) => W.box(e - s / 2, 0, -n - s / 2, e + s / 2, s, -n + s / 2, 'crate', { dynamic: true, kind: 'crate', ledge: false });
  crate(5, -3); crate(6.1, -3.2, 0.9);

  // ---------- plan 02: the wall-run rigs ----------
  const WR = L.wallrun;
  for (const [k, tag] of [['tagged', true], ['plain', false]]) {
    const r = WR[k];
    B(WR.e[0], WR.gapE[0], r.n[0], r.n[1], 0, WR.top, 'concrete', { ledge: false });          // run-up block
    B(WR.gapE[1], WR.e[1], r.n[0], r.n[1], 0, WR.top, 'concrete', { ledge: false });          // landing block
    B(WR.e[0], WR.e[1], r.wall[0], r.wall[1], 0, 5, tag ? 'brick' : 'concrete', { ledge: false, wallrun: tag ? 'pz' : undefined });
  }
  B(WR.facing.e[0], WR.facing.e[1], WR.facing.south[0], WR.facing.south[1], 0, WR.facing.h, 'brick', { ledge: false, wallrun: 'pz' });
  B(WR.facing.e[0], WR.facing.e[1], WR.facing.north[0], WR.facing.north[1], 0, WR.facing.h, 'brick', { ledge: false, wallrun: 'nz', faces: { nz: true } });
  B(WR.ledge.e[0], WR.ledge.e[1], WR.ledge.n[0], WR.ledge.n[1], 0, WR.ledge.h, 'brick', { wallrun: 'pz' });

  // ---------- plan 03: a test field of breakables south of the start (new floor N -30..-10) ----------
  // three copies of all 30 kinds (one to punch, one to slide into, one to throw a thug into), no drops
  B(-32, 32, -30, -10, -0.6, 0, 'concrete', { ledge: false });
  ensureMats(W);
  const kinds = Object.keys(KINDS).filter((k) => !KINDS[k].fireworks && !KINDS[k].dojo);   // the 30 street kinds (fireworks crates belong to plan 19, the training dummy to plan 28)
  const breakField = [];
  for (let copy = 0; copy < 3; copy++) kinds.forEach((k, i) => {
    const e = -10.5 + (i % 15) * 1.6, n = -12 - (copy * 2 + Math.floor(i / 15)) * 2.6;
    breakField.push(W.breakable(k, KINDS[k], e, 0, -n, { drop: 'none' }));
  });

  // ---------- plan 18: movers (south-east, on the new floor) ----------
  // a pusher (forklift numbers) driving east at a wall; a pusher in a 1.3 m corridor with a dead end;
  // a tricycle that hurts (4 m/s, bell 1.5 s before it leaves); a belt carrying east at 2 m/s
  const MV = {};
  MV.pusher = W.platform(18, 0, 13, 19.2, 1.2, 14.2, 'metal', { axis: 'x', travel: 8.2, speed: 2.5, hold: 2, holdEnd: 2, push: true });
  W.platformDecor(MV.pusher, [[18.1, 1.2, 13.1, 19.1, 2.0, 14.1, 'metal', 0xd8a830]]);
  B(28, 28.5, -14.1, -13.1, 0, 2, 'brick', { ledge: false });   // a 1 m wall at the pusher's end: Kai must slide out sideways
  B(17, 30, -27.3, -27.0, 0, 1.6, 'brick', { ledge: false });
  B(17, 30, -26.0, -25.7, 0, 1.6, 'brick', { ledge: false });
  B(29.5, 30, -27.0, -26.0, 0, 1.6, 'brick', { ledge: false });
  MV.corridor = W.platform(18, 0, 26.1, 19.0, 1.0, 26.9, 'metal', { axis: 'x', travel: 9.9, speed: 2.5, hold: 2, holdEnd: 2, push: true });
  MV.trike = W.platform(18, 0, 18, 19.6, 1.1, 18.9, 'metal', { axis: 'x', travel: 9, speed: 4, hold: 3, holdEnd: 3, hurt: 10, bell: 1.5 });
  W.platformDecor(MV.trike, [[17.6, 0, 18.1, 18.0, 0.5, 18.8, 'metal', 0x202428], [19.3, 1.1, 18.3, 19.6, 1.5, 18.6, 'metal', 0xc03028]]);
  MV.belt = W.belt(18, 22, 28, 23.5, 0, 2, 0);

  // ---------- plan 09: a 3 m perch for the bottle thrower (south-east) ----------
  B(26, 29, -29.8, -27.8, 0, 3, 'concrete', { ledge: true });

  // ---------- step 0: the scripted-moment test spot ----------
  const MO = L.moment;
  B(MO.wall.e[0], MO.wall.e[1], MO.wall.n[0], MO.wall.n[1], 0, MO.wall.top, 'brick', { ledge: false });
  for (let e = MO.lane.e[0]; e < MO.strip.e[0] - 0.5; e += 1.2) B(e, e + 0.6, -5.7, -5.3, 0, 0.012, 'paint', { collide: false });   // run-up chevrons
  B(MO.strip.e[0], MO.strip.e[1], MO.lane.n[0], MO.lane.n[1], 0, 0.014, 'hazard', { collide: false });                              // the launch strip

  // ---------- Leung arena behind a door ----------
  const A = L.arena;
  // the south wall is a cutaway (hidden while Kai is in the arena), as stage 1 does for walls
  B(A.e[0] - 0.4, A.door[0], A.n[0] - 0.4, A.n[0], 0, 3.2, 'brick', { ledge: false, group: 'arenaFront' });
  B(A.door[1], A.e[1] + 0.4, A.n[0] - 0.4, A.n[0], 0, 3.2, 'brick', { ledge: false, group: 'arenaFront' });
  B(A.e[0] - 0.4, A.e[0], A.n[0], A.n[1], 0, 1.2, 'brick', { ledge: false });
  B(A.e[1], A.e[1] + 0.4, A.n[0], A.n[1], 0, 1.2, 'brick', { ledge: false });
  B(A.e[0] - 0.4, A.e[1] + 0.4, A.n[1], A.n[1] + 0.4, 0, 3.2, 'brick', { ledge: false });
  const door = W.shortcutGate(A.door[0], 0, -A.n[0], A.door[1], 3.2, -A.n[0] + 0.3, 'door', 'arenaDoor', { uvMode: 'face' });
  for (const [e0, e1, n0, n1] of [[-8, 8, 52, 52.15], [-8, 8, 62, 62.15], [-8, -7.85, 52, 62.15], [7.85, 8, 52, 62.15]]) B(e0, e1, n0, n1, 0, 0.012, 'paint', { collide: false });

  // ---------- plan 13: swing rigs (south, N -52..-30, over a pit at H -3); every path runs east or north ----------
  // 1) a pole over a 4 m gap (floors at the same height); 2) a rope over a 6 m gap; 3) a rope over flat
  // floor (a thug in its path: the swing kick); 4) a pole beside a ledge (the ledge grab still works); 5) two poles over 8 m
  const SW = {
    pole: { take: [-30, -20], land: [-16, -8], n: [-36, -33], barE: -19.4, barH: 2.4 },
    rope: { take: [-4, 4], land: [10, 18], n: [-42, -39], e: 6.0, nn: -40.5, top: 6.0, len: 4.4 },
    floorRope: { floor: [18, 30, -50, -44], e: 24, nn: -47, top: 6.5, len: 4.3 },
    chain: { take: [-30, -20], land: [-12, -6], n: [-40.5, -37.5], bars: [-19.4, -15.4], barH: 2.4 },
    ledge: { floor: [-30, -8, -50, -44], wall: [-28, -22, -44, -42], wallTop: 2.0, pole: [-21, -16], poleN: -44.6, barH: 2.4, land: [-21, -15, -41, -37] },
  };
  B(-32, 32, -52, -30, -3.6, -3, 'concrete', { ledge: false });   // the pit
  B(-32, 32, -30.4, -30, -3, -0.6, 'concrete', { ledge: false });  // its north wall (under the breakables floor)
  W.ladder(-13, 30.4, 0, 1, -3, 0, { x: -13, y: 0, z: 29.4 });      // out of the pit, up the breakables floor's south face (clear of plan 19's hazard strip)
  B(SW.pole.take[0], SW.pole.take[1], SW.pole.n[0], SW.pole.n[1], -3, 0, 'concrete', { ledge: false });
  B(SW.pole.land[0], SW.pole.land[1], SW.pole.n[0], SW.pole.n[1], -3, 0, 'concrete', { ledge: false });
  W.pole(SW.pole.barE, SW.pole.barH, -SW.pole.n[0] + 0.5, SW.pole.barE, -SW.pole.n[1] - 0.5, { id: 'labPole' });
  B(SW.chain.take[0], SW.chain.take[1], SW.chain.n[0], SW.chain.n[1], -3, 0, 'concrete', { ledge: false });   // 5) pole to pole over 8 m
  B(SW.chain.land[0], SW.chain.land[1], SW.chain.n[0], SW.chain.n[1], -3, 0, 'concrete', { ledge: false });
  SW.chain.bars.forEach((e, i) => W.pole(e, SW.chain.barH, -SW.chain.n[0] + 0.5, e, -SW.chain.n[1] - 0.5, { id: 'labChain' + i }));
  B(SW.rope.take[0], SW.rope.take[1], SW.rope.n[0], SW.rope.n[1], -3, 0, 'concrete', { ledge: false });
  B(SW.rope.land[0], SW.rope.land[1], SW.rope.n[0], SW.rope.n[1], -3, 0, 'concrete', { ledge: false });
  B(SW.rope.e - 3, SW.rope.e + 3, SW.rope.nn - 0.12, SW.rope.nn + 0.12, SW.rope.top + 0.2, SW.rope.top + 0.4, 'redwood', { collide: false });   // a beam to hang it from
  W.rope(SW.rope.e, SW.rope.top, -SW.rope.nn, SW.rope.len, { id: 'labRope' });
  B(SW.floorRope.floor[0], SW.floorRope.floor[1], SW.floorRope.floor[2], SW.floorRope.floor[3], -3, 0, 'concrete', { ledge: false });
  B(SW.floorRope.e - 3, SW.floorRope.e + 3, SW.floorRope.nn - 0.12, SW.floorRope.nn + 0.12, SW.floorRope.top + 0.2, SW.floorRope.top + 0.4, 'redwood', { collide: false });
  W.rope(SW.floorRope.e, SW.floorRope.top, -SW.floorRope.nn, SW.floorRope.len, { id: 'labFloorRope' });
  B(SW.ledge.floor[0], SW.ledge.floor[1], SW.ledge.floor[2], SW.ledge.floor[3], -3, 0, 'concrete', { ledge: false });
  B(SW.ledge.wall[0], SW.ledge.wall[1], SW.ledge.wall[2], SW.ledge.wall[3], -3, SW.ledge.wallTop, 'brick', { ledge: true });
  W.pole(SW.ledge.pole[0], SW.ledge.barH, -SW.ledge.poleN, SW.ledge.pole[1], -SW.ledge.poleN, { id: 'labLedgePole' });
  B(SW.ledge.land[0], SW.ledge.land[1], SW.ledge.land[2], SW.ledge.land[3], -3, 0, 'concrete', { ledge: false });
  // ---------- plan 14: a 25 m zip line (south, N -70..-52): from an 8 m tower east down to a post ----------
  const ZL = { floor: [-32, 32, -70, -52], tower: [-32, -28, -64, -60], top: 8 };
  B(ZL.floor[0], ZL.floor[1], ZL.floor[2], ZL.floor[3], -0.6, 0, 'concrete', { ledge: false });
  B(ZL.tower[0], ZL.tower[1], ZL.tower[2], ZL.tower[3], 0, ZL.top, 'brick', { ledge: true });
  W.ladder(-30, 64 + 0.08, 0, 1, 0, ZL.top, { x: -30, y: ZL.top, z: 63.4 });
  ZL.line = W.zip(-27.6, 10.4, 62, -3.2, 2.5, 62, { id: 'labZip', washing: 4 });
  B(-3.3, -3.1, -62.1, -61.9, 0, 2.8, 'metal', { collide: false, tint: 0x5a5e66 });   // the low post
  B(-28.1, -27.9, -62.1, -61.9, ZL.top, 10.7, 'metal', { collide: false, tint: 0x5a5e66 });   // the high post
  SW.zip = ZL;
  // ---------- plan 12: one of each bouncer in a row (N -58), and an awning to compare ----------
  SW.bounce = {
    umbrella: W.bouncer('umbrella', 4, 0, 58),
    mattress: W.bouncer('mattress', 9, 0, 58, { stack: 2 }),
    car: W.bouncer('car', 14.5, 0, 58),
    dumpster: W.bouncer('dumpster', 20, 0, 58),
    drum: W.bouncer('drum', 24.5, 0, 58),
  };
  // ---------- plan 16: a 24 m bamboo scaffold on a new south-facing wall (N -53), run east to west at 3 m,
  // a cross-bar (bay 4), a missing bay (7) and a bucket (9); mattresses under it; an end block 1.8 m on ----------
  W.box(-3, 0, 52.4, 28.5, 9, 53, 'brick', { ledge: false });
  SW.scaffold = W.scaffold(26, 2, 53, 3, { id: 'labScaffold', floorY: 0, gaps: [7], bars: [4], buckets: [9] });
  W.box(26, 0, 52.95, 28.5, 3, 54.1, 'concrete', { ledge: true });                 // the start platform
  W.ladder(27.25, 54.1 + 0.08, 0, 1, 0, 3, { x: 27.25, y: 3, z: 53.5 });
  W.box(-2.2, 0, 52.4, 0.2, 3, 55, 'concrete', { ledge: true });                   // the end block
  for (const s of SW.scaffold.buckets) { const bk = W.breakable('bucket', KINDS.bucket, s.x, s.y, s.z, { drop: 'none' }); bk.scaffoldBay = SW.scaffold.bays[s.bay]; }
  SW.scaffoldMats = [W.bouncer('mattress', 20, 0, 53.7, { stack: 1 }), W.bouncer('mattress', 14, 0, 53.7, { stack: 1 }), W.bouncer('mattress', 8, 0, 53.7, { stack: 1 })];
  // ---------- plan 17: a neon sign over a 6 m gap (N -67, run east from a 3 m block), an awning below ----------
  W.box(-4, 0, 66, 0, 3, 68, 'concrete', { ledge: true });                        // the start roof
  W.box(6, 0, 66, 10, 3, 68, 'concrete', { ledge: true });                        // the far roof
  W.box(0.3, 1.0, 66.2, 5.7, 1.2, 67.8, 'metal', { ledge: false, tag: 'awning', bounce: true, tint: 0xd84a3a });
  for (const x of [0.4, 5.6]) for (const z of [66.3, 67.7]) W.box(x - 0.04, 0, z - 0.04, x + 0.04, 1.0, z + 0.04, 'metal', { collide: false });
  SW.sign = W.neonSign(3, 3 + 2.0 + 4.5 * Math.cos(34 * Math.PI / 180), 67, { id: 'labSign', dir: 1, pole: [2.4, 5.4, 66, 2.4, 68], groundY: 0 });
  SW.bounce.awning = { col: W.box(27.5, 0.95, 57, 29.5, 1.15, 59, 'metal', { ledge: false, tag: 'awning', bounce: true, tint: 0xd8c0a0 }), top: 1.15, x: 28.5, z: 58 };
  for (const x of [27.6, 29.4]) for (const z of [57.1, 58.9]) W.box(x - 0.04, 0, z - 0.04, x + 0.04, 0.95, z + 0.04, 'metal', { collide: false });
  W.light(-14, 8, 62, [1, 0.85, 0.6], 1.0, 18);
  W.light(-4, 7, 40, [1, 0.85, 0.6], 1.0, 16);
  W.light(20, 7, 46, [0.8, 0.9, 1], 0.9, 12);

  // ---------- lights ----------
  W.light(0, 4, -2, [1, 0.85, 0.6], 1.0, 12);
  W.light(16, 5, -12, [0.8, 0.9, 1], 1.0, 14);
  W.light(16, 8, -24, [0.8, 0.9, 1], 0.9, 12);
  W.light(-12, 4, -16, [1, 0.8, 0.55], 1.0, 10);
  W.light(-23, 4, -30, [0.7, 0.85, 1], 1.0, 12);
  W.light(-8, 6, -43, [1, 0.8, 0.5], 0.9, 10);
  W.light(0, 6, -57, [1, 0.75, 0.45], 1.2, 14);
  W.light(10, 3, -4, [1, 0.8, 0.6], 0.8, 8);

  // ---------- checkpoints (touch to save; the lab runtime keeps the last one) ----------
  W.checkpoint('C1', 0, 0, 1.5, Math.PI, 'START');
  W.checkpoint('C2', -12, P.top, -11.5, Math.PI, 'PLANKS');
  W.checkpoint('C3', -20, 0, -26, Math.PI, 'PIER');
  W.checkpoint('C4', -8, R.top, -43, Math.PI, 'ROOF');
  W.checkpoint('C5', 0, 0, -46, Math.PI, 'ARENA DOOR');
  W.checkpoint('C6', -26, 0, 34.5, Math.PI, 'SWINGS');
  W.checkpoint('C7', -30, 8, 62, Math.PI, 'ZIP');

  // ---------- props ----------
  W.pickup('prop', 2.2, 0, -2.2, { type: 'stool' });
  W.pickup('prop', -2.2, 0, -2.4, { type: 'pot' });

  W.finalize(scene);

  const T = (style, e, n, h, o = {}) => ({ style, x: e, y: h, z: -n, patrol: [e - 1.2, e + 1.2], axis: 'x', ...o });
  const thugs = [
    T('thugRed', -23, 31, 0, { name: 'RED FIST', lab: 'red' }),
    T('thugSuit', -6.5, 43, R.top, { name: 'ENFORCER', lab: 'suit', patrol: [-7.5, -5.5] }),
    T('thugBruiser', 12, 4, 0, { name: 'IRON VEST', lab: 'bruiser' }),
  ];
  return {
    W,
    lab: L,
    bossMode: boss,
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
    cutaways: [{ group: W.groupMeshes.arenaFront, hide: (p) => -p.z > A.n[0] - 0.2 && p.x > A.e[0] - 1 && p.x < A.e[1] + 1 }],
    spawn: boss ? L.bossSpawn : L.spawn,
    thugs,
    dragons: [],
    fallY: -8,
    crane, lift, planksList: planks, door, breakField, movers: MV,
    belts: W.belts || [],
    swingRigs: SW,
    court: { x0: A.e[0] + 1, x1: A.e[1] - 1, z0: -A.n[1] + 1, z1: -A.n[0] - 1 },
  };
}
void THREE;
