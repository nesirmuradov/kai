// Area 2: Dim Sum Kitchen & Harbor Warehouse (Worker B, plan 02). Built from plans/maps/02-harbor/answer.md.
// Map numbers become game numbers as x = E, z = -N, y = H. The camera looks north (-z).
//
// Rooms, south to north: the Golden Dragon dining room (D), its kitchen (K), the cold store (C),
// the loading bay (B), the cargo warehouse (W) with the rafters and the crane R3 (R), and the
// harbour pier (P) over the water at H -2.2.
//
// Rules used throughout:
// - Faces that point north are never seen by this fixed camera, so boxes skip them, and faces on
//   the map's outer shell skip their outside face.
// - Boxes can't be grabbed unless the answer marks a lip ("ledge S/E"): B() defaults to ledge: false.
// - Every room's south wall and lid is a named cutaway group (dining, kitchen, coldFront, coldLid,
//   bay, hall, hallNorth, bayNorth). Anything drawn on a cutaway wall sits in the same group.
//   The hide rules are in `cutaways` at the bottom.
// - Lids are real ceilings (colliders), so they also keep the moon out of the rooms in the bake.
import { edgeFence } from '../edges.js';
import { outskirts } from '../outskirts.js';
import { THREE } from '../../setup.js';
import { registerDistrict, normalizeBuiltDistrict } from '../district-api.js';
import { makeHarborTextures } from '../../ps1/tex-harbor.js';
import { placeBreakables } from '../../game/breakables.js';
import { buildSpots } from '../../game/spots/defs.js';
import { OLD_LOOK, box as lkBox, cyl as lkCyl } from '../../game/looks.js';   // (build step 29)

export const DISTRICT = registerDistrict({
  id: 'harbor',
  title: 'DIM SUM KITCHEN AND HARBOR WAREHOUSE',
  subtitle: 'AREA 2',
  musicKey: 'harbor',
  mood: { fogColor: 0x162426, skyTop: 0x091316, skyHorizon: 0x22383a, skyGlow: 0x4a5e52 },
  // A: just inside the Golden Dragon's alley door, facing north with Reel 1
  spawn: { x: 3, y: 0.15, z: 8, yaw: Math.PI },
  fallY: -8,
  missions: [
    { id: 'dining', title: 'BEAT THE DINING PAIR', kind: 'ambush', targetCount: 2,
      radioOnDone: { speaker: 'DIRECTOR', text: 'GOOD. THE KITCHEN IS THROUGH THE EAST OPENING.' } },
    { id: 'kitchen', title: 'BEAT THE KITCHEN PAIR', kind: 'ambush', targetCount: 2,
      radioOnDone: { speaker: 'DIRECTOR', text: 'THE HEAD CHEF! DODGE THE PLATES. HIT HIM WHEN HE RUNS OUT.' } },
    // plan 23: the mini-boss of Area 2, between the kitchen pair and the loading bay
    { id: 'headchef', title: 'BEAT THE HEAD CHEF', kind: 'boss', targetCount: 1,
      radioOnDone: { speaker: 'DIRECTOR', text: 'COLD STORE IS OPEN. SLIDE UNDER THE PIPES.' } },
    { id: 'bay', title: 'BEAT THE LOADING BAY TRIO', kind: 'ambush', targetCount: 3,
      radioOnDone: { speaker: 'DIRECTOR', text: 'NOW SMASH THE FUSE BOX ON THE NORTH WALL.' } },
    { id: 'fuse', title: 'SMASH THE FUSE BOX', kind: 'trigger', targetCount: 1,
      radioOnDone: { speaker: 'DIRECTOR', text: 'SHUTTER IS UP. WING IS CAGED IN THE WAREHOUSE RAFTERS.' } },
    { id: 'hall', title: 'CLEAR THE WAREHOUSE FLOOR', kind: 'ambush', targetCount: 2,
      radioOnDone: { speaker: 'DIRECTOR', text: 'CLIMB THE CARGO TOWER AND RIDE THE CRANE TO THE CAGE.' } },
    { id: 'cage', title: 'FREE WING FROM THE CAGE', kind: 'trigger', targetCount: 1,
      radioOnDone: { speaker: 'DIRECTOR', text: 'TWIN SUITS AND THE IRON VEST. GET DOWN THERE.' } },
    { id: 'boss', title: 'BEAT THE TWINS AND IRON VEST', kind: 'boss', targetCount: 3,
      radioOnDone: { speaker: 'DIRECTOR', text: 'GRAB THAT REEL. THE PIER GATE IS OPEN.' } },
    { id: 'reel', title: 'GRAB FILM REEL 2', kind: 'reel', targetCount: 1 },
    { id: 'exit', title: 'RIDE THE FREIGHT LIFT', kind: 'trigger', targetCount: 1 },
  ],

  build(W, tex, scene) {
    W.tex = { ...W.tex, ...makeHarborTextures() };
    W.setLighting({ sky: [0.16, 0.27, 0.26], ground: [0.06, 0.08, 0.08], moon: [0.14, 0.22, 0.26], lampBoost: 1.9, falloff: 1.45 });
    const D = W.defineMat.bind(W);
    D('asphalt', { map: 'asphalt', scale: 4 });
    D('concrete', { map: 'concrete', scale: 3 });
    D('plaster', { map: 'plaster', scale: 2.5 });
    D('brick', { map: 'brick', scale: 2.2 });
    D('brickRed', { map: 'brickRed', scale: 2.2 });
    D('tin', { map: 'tin', scale: 1.0 });
    D('metal', { map: 'metal', scale: 1.0 });
    D('grate', { map: 'grate', scale: 0.8 });
    D('crate', { map: 'crate', uvMode: 'face' });
    D('crateW', { map: 'crate', scale: 1.2 });
    D('barrel', { map: 'barrel', uvMode: 'face' });
    D('redwood', { map: 'redwood', scale: 1.0 });
    D('tiles', { map: 'tiles', scale: 0.8 });
    D('container', { map: 'container', scale: 2.4 });
    D('awning', { map: 'awning', scale: 1.6 });
    D('fence', { map: 'fence', scale: 1.0, alphaTest: 0.5, side: THREE.DoubleSide });
    D('hazard', { map: 'hazard', scale: 1 });
    D('door', { map: 'door' });
    D('winLit', { map: 'winLit', emissive: true });
    D('winDark', { map: 'winDark' });
    D('lantern', { map: 'lantern', emissive: true });
    D('glow', { color: 0xffd890, emissive: true });
    D('glowCold', { color: 0xb8e8ff, emissive: true });
    D('glowGreen', { color: 0xc8f0a0, emissive: true });
    D('lampRed', { color: 0xff4a30, emissive: true });
    D('dockLamp', { color: 0x60ffb0, emissive: true });
    D('dark', { color: 0x1c2226 });
    D('cloth', { color: 0xe8e0d0 });
    D('paint', { color: 0xd8b040 });
    D('skyline', { map: 'skyline', scale: 6, emissive: true, color: 0x7a9a98 });
    // Area 2 textures (src/ps1/tex-harbor.js)
    D('woodFloor', { map: 'woodFloor', scale: 2.5 });
    D('kitchenTile', { map: 'kitchenTile', scale: 2.0 });
    D('stove', { map: 'stove', scale: 1.6 });
    D('warehouseWall', { map: 'warehouseWall', scale: 5 });
    D('dockWood', { map: 'dockWood', scale: 2.5 });
    D('oilDrum', { map: 'oilDrum', uvMode: 'face' });
    D('dragonSign', { map: 'dragonSign', emissive: true });
    D('bayNo', { map: 'bayNo' });

    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const M4 = () => new THREE.Matrix4();
    // map box: E e0..e1, N n0..n1, H h0..h1 -> W.box(e0, h0, -n1, e1, h1, -n0); north faces off, no grabs
    const B = (e0, e1, n0, n1, h0, h1, mat, o = {}) => W.box(e0, h0, -n1, e1, h1, -n0, mat, { ledge: false, ...o, faces: { nz: false, ...(o.faces || {}) } });
    const coarse = (seg, fn) => { const keep = W.seg; W.seg = seg; fn(); W.seg = keep; };
    const G = (name, o = {}) => ({ ...o, group: name });
    const tgt = (name) => W.groupTarget(name);
    const edge = { occluder: false, ledge: false };       // invisible stops and thin posts
    const lamp = (e, n, h, col, power, range, shadow = true) => W.light(e, h, -n, col, power, range, shadow);
    const WARM = [1.0, 0.84, 0.56], STOVE = [1.0, 0.42, 0.14], PEND = [0.85, 0.92, 0.62], SODIUM = [1.0, 0.68, 0.34], COLD = [0.55, 0.8, 1.0];
    // a hanging pendant shade (emissive), optional group
    // lamps hanging in front of the lens: one cutaway group each, hidden while Kai is 0.25-6.5 m north of it
    const lampCuts = [];
    const lampGroup = (e, n, h) => { const name = `lamp${lampCuts.length}`; lampCuts.push({ name, e, n, h }); return name; };
    const pendant = (e, n, h, mat = 'glow', group) => {
      B(e - 0.04, e + 0.04, n - 0.04, n + 0.04, h + 0.25, h + 1.2, 'dark', { collide: false, group });
      B(e - 0.3, e + 0.3, n - 0.3, n + 0.3, h, h + 0.25, mat, { collide: false, group, faces: { ny: mat } });
    };

    // =====================================================================================
    // OUTSIDE: alley south of the restaurant, the closed lots between rooms, the city beyond
    // =====================================================================================
    coarse(2.5, () => {
      B(-40, 40, -22, -10, -0.6, 0, 'asphalt', { faces: { px: false, nx: false, pz: false } });
      B(-40, -30, -10, 34, -0.6, 0, 'asphalt', { faces: { nx: false, pz: false } });
      B(-30, -20, -10, 8, -0.6, 0, 'asphalt', { faces: { pz: false } });
      B(30, 40, -10, 34, -0.6, 0, 'asphalt', { faces: { px: false, pz: false } });
      B(6, 20, 8, 19, -0.6, 0, 'asphalt', { tint: 0x9a9a90 });       // closed service yard (no way in)
      B(26, 30, 8, 19, -0.6, 0, 'asphalt', { tint: 0x9a9a90 });
    });
    // alley clutter by the alley door (Area 1's harbor gate side)
    B(-3.5, -1.5, -13, -11.2, 0, 1.4, 'metal', { tint: 0x5a8a5a });
    B(8, 9, -12, -11, 0, 1, 'crate', { uvMode: 'face' });
    B(9.1, 9.9, -12, -11.2, 0, 0.8, 'crate', { uvMode: 'face' });
    B(2.9, 3.1, -14.2, -14, 0, 4.6, 'metal', { tint: 0x707880 });
    B(2.8, 3.2, -14, -13.4, 4.45, 4.6, 'glow', { collide: false });
    lamp(3, -13.5, 4.3, SODIUM, 1.2, 9);
    // service-yard dressing seen over the walls: drums and an AC block
    B(10, 13, 10, 12, 0, 1.6, 'metal', { tint: 0x7a8a8a });
    W.geom(new THREE.CylinderGeometry(0.45, 0.45, 1.1, 8), 'oilDrum', M4().makeTranslation(16, 0.55, -12));
    W.geom(new THREE.CylinderGeometry(0.45, 0.45, 1.1, 8), 'oilDrum', M4().makeTranslation(17.1, 0.55, -12.4));

    // =====================================================================================
    // 01 GOLDEN DRAGON: dining room (D1-D17)
    // =====================================================================================
    B(-20, 10, -10, 8, -0.2, 0.15, 'woodFloor', { faces: { px: false, nx: false, pz: false } });   // D1
    const DIN = G('dining');
    B(-20, 1, -10, -9.6, 0.15, 6, 'plaster', { ...DIN, tint: 0xa85a48, faces: { py: 'redwood', nx: false } });  // D2
    B(5, 10, -10, -9.6, 0.15, 6, 'plaster', { ...DIN, tint: 0xa85a48, faces: { py: 'redwood' } });             // D3
    // D4 alley door: shut behind Kai (part of the dining shell)
    B(1, 5, -10, -9.6, 0.15, 6, 'plaster', { ...DIN, tint: 0xa85a48, faces: { py: 'redwood', px: false, nx: false } });
    W.quad(V(1.6, 0.15, 10.02), V(2.8, 0, 0), V(0, 2.6, 0), 'door', 0xc89870, tgt('dining'));
    for (const e of [-15, -7, 7.5]) W.quad(V(e - 1, 1.2, 10.02), V(2, 0, 0), V(0, 1.6, 0), 'winLit', 0xffffff, tgt('dining'));
    B(-20, -19.6, -9.6, 7.6, 0.15, 6, 'plaster', { group: 'diningWest', tint: 0xa85a48, faces: { nx: false, py: 'redwood' } });      // D5 west
    coarse(2.5, () => B(-20, 10, -10, 7.6, 6, 6.3, 'tiles', { ...DIN, tint: 0x8a5040, faces: { px: false, nx: false } }));   // D6 lid
    const PART = G('partition');
    B(9.6, 10, -9.6, -3, 0.15, 6, 'plaster', { ...PART, tint: 0xa85a48, faces: { py: 'redwood' } });           // D7
    B(9.6, 10, 3, 7.6, 0.15, 6, 'plaster', { ...PART, tint: 0xa85a48, faces: { py: 'redwood' } });             // D8
    B(9.5, 10.1, -3.2, -3, 2.6, 6, 'redwood', { ...PART, collide: false });   // red door frame posts
    B(9.5, 10.1, 3, 3.2, 2.6, 6, 'redwood', { ...PART, collide: false });
    B(9.5, 10.1, -3, 3, 2.6, 3.0, 'redwood', { ...PART, collide: false });
    // tables with cloths
    for (const [e0, e1, n0, n1] of [[-14, -11, -6, -3], [-14, -11, 1, 4], [6, 9, 4, 6]]) {         // D9-D11
      if (OLD_LOOK) { B(e0, e1, n0, n1, 0.15, 1.05, 'redwood', { faces: { py: 'cloth' } }); continue; }
      // build step 29: a banquet table you can tell is one: a cloth to the floor with a red runner, a turntable, bowls and plates
      B(e0, e1, n0, n1, 0.15, 1.05, 'redwood', { faces: { px: false, nx: false, py: false, ny: false, pz: false, nz: false } });
      const w = e1 - e0, d = n1 - n0;
      W.decor([
        lkBox(-w / 2, 0, -d / 2, w / 2, 0.9, d / 2, 'tableCloth', 0xffffff, { top: 'cloth' }),
        lkCyl(0, 0, 0.9, 0.04, Math.min(w, d) * 0.28, 'woodDark', 0xffffff, { cap: 'cloth2', seg: 12 }),
        ...[[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32], [0, 0.42], [0, -0.42]].map(([u, v]) => lkCyl(u * w, v * d, 0.9, 0.06, 0.09, 'porcelain', 0xffffff, { r2: 0.14, cap: 'noodles', seg: 7 })),
        ...[[-0.4, 0], [0.4, 0]].map(([u, v]) => lkCyl(u * w, v * d, 0.9, 0.02, 0.17, 'plates', 0xffffff, { cap: 'plateTop', seg: 9 })),
        lkCyl(0, 0, 0.94, 0.16, 0.1, 'porcelain', 0xffffff, { r2: 0.07, cap: 'dark', seg: 7 }),
      ], (e0 + e1) / 2, 0.15, -(n0 + n1) / 2);
    }
    // D14 banquette and D15 screen (cutaway "alcove" while Kai is behind them)
    B(-19.6, -17, 3, 4, 0.15, 2.8, 'redwood', { ...G('alcove'), tint: 0xc04030, faces: { py: 'redwood' } });
    B(-15, -14.5, 3, 7.6, 0.15, 3, 'redwood', { ...G('alcove'), tint: 0xd8a040 });
    // the restaurant sign on the dining room's back wall (W4, so it lives in the hall group)
    W.quad(V(-4.6, 3.6, -7.58), V(6.4, 0, 0), V(0, 1.6, 0), 'dragonSign', 0xffffff, tgt('hall'));
    W.quad(V(-12, 0.9, -7.58), V(1.3, 0, 0), V(0, 2.2, 0), 'door', 0x9a6a50, tgt('hall'));
    // lanterns over the tables
    for (const [e, n] of [[-12.5, -4.5], [-12.5, 2.5], [-4, -1], [2, -1], [7.5, 5]]) {
      const lg = lampGroup(e, n, 3.95);
      W.geom(new THREE.CylinderGeometry(0.3, 0.3, 0.5, 8, 1), 'lantern', M4().makeTranslation(e, 4.2, -n), 0xffffff, tgt(lg));
      B(e - 0.02, e + 0.02, n - 0.02, n + 0.02, 4.45, 6, 'dark', { collide: false, group: lg });
    }
    lamp(-15, -4, 4.6, WARM, 1.0, 8);
    lamp(-15, 4.5, 4.6, WARM, 1.0, 7.5);
    lamp(-5, 0, 4.6, WARM, 1.1, 9);
    lamp(4, -5, 4.6, WARM, 1.0, 8);
    lamp(5, 4, 4.6, WARM, 1.0, 8);

    // =====================================================================================
    // KITCHEN (K1-K12)
    // =====================================================================================
    B(10, 30, -10, 8, -0.2, 0.15, 'kitchenTile', { tint: 0xc8d8d0, faces: { px: false, nx: false, pz: false } });   // K1
    const KIT = G('kitchen');
    B(10, 30, -10, -9.6, 0.15, 6, 'kitchenTile', { ...KIT, faces: { py: 'metal', px: false } });             // K2
    B(29.6, 30, -9.6, 7.6, 0.15, 6, 'kitchenTile', { faces: { px: false, py: 'metal' } });                   // K3 east
    coarse(2.5, () => B(10, 30, -10, 8, 6, 6.3, 'metal', { ...KIT, tint: 0x7a8a88, faces: { px: false, nx: false } }));   // K4 lid
    for (const e of [14, 24]) W.quad(V(e - 1, 1.6, 10.02), V(2, 0, 0), V(0, 1.4, 0), 'winDark', 0xffffff, tgt('kitchen'));
    B(12, 19, 3.5, 5.5, 0.15, 1, 'metal', { tint: 0xb8c4c8 });                                                // K5 steel prep
    B(12, 19, 5.5, 7.6, 0.15, 1, 'metal', { tint: 0x5a5e64, faces: { py: 'stove' } });                       // K6 stove line
    B(12, 19, 5.5, 7.6, 2.95, 3.35, 'metal', { ...G('hood'), tint: 0x9aa4a8, ledge: true });                  // K7 hood (ledge S)
    B(25, 29, 3.5, 5.5, 0.15, 1, 'metal', { tint: 0xb8c4c8 });                                                // K8 sink
    B(25.6, 28.4, 3.9, 5.1, 0.95, 1.0, 'dark', { collide: false });
    B(12, 18, -9, -7, 0.15, 1, 'metal', { tint: 0xa8b4b8 });                                                  // K9 wash
    const COLDF = G('coldFront');
    B(6, 20, 7.6, 8, 0.15, 6, 'kitchenTile', { ...COLDF, faces: { py: 'metal' } });                          // K10
    B(26, 30, 7.6, 8, 0.15, 6, 'kitchenTile', { ...COLDF, faces: { py: 'metal', px: false } });              // K12
    B(20, 26, 7.6, 8, 5, 6, 'kitchenTile', { ...COLDF, faces: { py: 'metal' } });                            // lintel over K11
    W.quad(V(21.2, 5.15, -7.58), V(3.6, 0, 0), V(0, 0.4, 0), 'hazard', 0xffffff, tgt('coldFront'));
    const coldGate = W.shortcutGate(20, 0.15, -8, 26, 5, -7.6, 'tin', 'cold_gate', { tint: 0xa8c0c8, faces: { nz: false } });   // K11
    lamp(15.5, 6.6, 1.7, STOVE, 1.3, 5.5, false);
    lamp(14, -4, 4.6, WARM, 1.0, 8.5);
    lamp(24, -3, 4.6, WARM, 1.0, 8.5);
    lamp(22, 4.5, 4.6, WARM, 0.9, 7);
    for (const [e, n] of [[14, -4], [24, -3], [22, 4.5]]) pendant(e, n, 4.7, 'glow', lampGroup(e, n, 4.7));

    // =====================================================================================
    // 02 COLD STORE (C1-C6)
    // =====================================================================================
    B(20, 26, 8, 19, -0.2, 0.15, 'concrete', { tint: 0xb8d0d8, faces: { px: false, nx: false, pz: false } });   // C1
    B(20, 20.4, 8, 19, 0.15, 5, 'plaster', { group: 'coldWalls', tint: 0xb0c8d0, faces: { py: 'metal' } });                         // C2 west
    B(25.6, 26, 8, 19, 0.15, 5, 'plaster', { group: 'coldWalls', tint: 0xb0c8d0, faces: { py: 'metal' } });                         // C3 east
    B(20.4, 25.6, 10, 10.8, 1.35, 5, 'metal', { ...G('pipeA'), tint: 0x9ab0b8, faces: { ny: 'metal' } });       // C4 pipe A
    B(20.4, 25.6, 15.5, 16.3, 1.35, 5, 'metal', { ...G('pipeB'), tint: 0x9ab0b8, faces: { ny: 'metal' } });     // C5 pipe B
    B(20.4, 25.6, 9.98, 10.02, 1.15, 1.35, 'hazard', { ...G('pipeA'), collide: false, faces: { px: false, nx: false, py: false } });
    B(20.4, 25.6, 15.48, 15.52, 1.15, 1.35, 'hazard', { ...G('pipeB'), collide: false, faces: { px: false, nx: false, py: false } });
    // floor stripes under each pipe: they mark the slide gap while the pipe itself is cut away
    for (const [n0, n1] of [[10, 10.8], [15.5, 16.3]]) B(20.4, 25.6, n0, n1, 0.15, 0.162, 'hazard', { collide: false, faces: { px: false, nx: false, pz: false } });
    coarse(2.5, () => B(20, 26, 8, 19, 5, 5.3, 'metal', { ...G('coldLid'), tint: 0x9ab0b8 }));                 // C6 lid
    lamp(23, 13.2, 4.3, COLD, 1.4, 8.5);
    lamp(23, 18.2, 4.3, COLD, 1.2, 7);
    B(22.7, 23.3, 13, 13.4, 4.75, 5, 'glowCold', { ...G('coldLid'), collide: false, faces: { ny: 'glowCold' } });

    // =====================================================================================
    // LOADING BAY (B1-B11)
    // =====================================================================================
    B(6, 30, 19, 34, -0.2, 0.15, 'concrete', { faces: { px: false, nx: false, pz: false } });                  // B1
    const BAY = G('bay');
    B(6, 20, 19, 19.4, 0.15, 9, 'warehouseWall', { ...BAY, faces: { py: 'concrete' } });                      // B2
    B(26, 30, 19, 19.4, 0.15, 9, 'warehouseWall', { ...BAY, faces: { py: 'concrete', px: false } });          // B3
    B(20, 26, 19, 19.4, 5.3, 9, 'warehouseWall', { ...BAY, faces: { py: 'concrete' } });                      // lintel over the cold-store opening
    B(29.6, 30, 19.4, 33.6, 0.15, 9, 'warehouseWall', { faces: { px: false, py: 'concrete' } });              // B4 east
    const BAYN = G('bayNorth');
    B(6, 30, 33.6, 34, 0.15, 9, 'warehouseWall', { ...BAYN, faces: { py: 'concrete', px: false } });          // B5 north
    W.quad(V(22, 5.5, -33.58), V(4, 0, 0), V(0, 2, 0), 'bayNo', 0xffffff, tgt('bayNorth'));
    W.quad(V(26.2, 0.15, -33.58), V(3, 0, 0), V(0, 3.6, 0), 'tin', 0x6a7078, tgt('bayNorth'));
    coarse(2.5, () => B(6, 30, 19, 34, 9, 9.3, 'tin', { ...BAY, tint: 0x6a7470, faces: { px: false, nx: false } }));   // B6 lid
    B(25, 28, 30, 32, 0.15, 0.75, 'dockWood', {});                                                            // B8 pallets
    B(7, 11, 22, 26, 0.15, 2.8, 'crateW', { ...G('sideStack'), ledge: true, tint: 0xc8b088 });                 // B9 (ledge E)
    const CAT = G('catwalk');
    // B10 (ledge S). Its south edge is a 0.95 m deep front beam (same 5.6 m top): a thin 0.3 m slab
    // would have Kai bump his head on its underside from B9 before his hands reach the lip.
    B(6, 11, 26, 26.7, 4.65, 5.6, 'metal', { ...CAT, ledge: true, tint: 0x8a8a70, faces: { py: 'grate', ny: 'metal' } });
    B(6, 11, 26.7, 30, 5.3, 5.6, 'grate', { ...CAT, ledge: true, faces: { ny: 'grate' } });
    B(6, 11, 25.98, 26, 4.65, 4.85, 'hazard', { ...CAT, collide: false, faces: { px: false, nx: false, py: false } });
    for (const n of [26.1, 29.9]) B(10.85, 10.95, n - 0.05, n + 0.05, 0.15, 5.3, 'metal', { ...CAT, ...edge, collide: false });
    B(12, 15, 31, 33, 0.15, 2.45, 'crateW', { group: 'spareCrates', tint: 0xa89070 });                                              // B11
    lamp(14, 24, 7.2, SODIUM, 1.5, 13);
    lamp(24, 25.5, 7.2, SODIUM, 1.5, 13);
    lamp(17, 32, 5.5, SODIUM, 1.2, 9);
    pendant(14, 24, 7.3, 'glow', 'bay'); pendant(24, 25.5, 7.3, 'glow', 'bay');
    B(16.6, 17.4, 33.3, 33.6, 5.6, 5.9, 'glow', { ...BAYN, collide: false });

    // =====================================================================================
    // 03 CARGO WAREHOUSE (W1-W21) and the rafters (R1-R9)
    // =====================================================================================
    B(-30, 6, 8, 34, -0.2, 0.15, 'concrete', { tint: 0xb0b0a0, faces: { px: false, nx: false, pz: false } });   // W1
    const HALL = G('hall');
    B(-30, -10, 7.6, 8, 0.15, 10, 'plaster', { ...HALL, tint: 0xa85a48, faces: { py: 'concrete', nx: false } }); // W2 (dining's back wall)
    B(-6, 6, 7.6, 8, 0.15, 10, 'plaster', { ...HALL, tint: 0xa85a48, faces: { py: 'concrete' } });             // W4
    B(-10, -6, 7.6, 8, 4.5, 10, 'plaster', { ...HALL, tint: 0xa85a48, faces: { py: 'concrete' } });            // lintel over W3
    // upper storey of the hall's south wall reads as warehouse steel from the dining room
    B(-30, 6, 7.58, 7.6, 6.3, 10, 'warehouseWall', { ...HALL, collide: false, faces: { px: false, nx: false, py: false } });
    const serviceGate = W.shortcutGate(-10, 0.15, -8, -6, 4.5, -7.6, 'tin', 'service_gate', { tint: 0x8a9298, faces: { nz: false } });   // W3
    B(-30, -29.6, 8, 33.6, 0.15, 10, 'warehouseWall', { faces: { nx: false, py: 'concrete' } });             // W5 west
    B(5.6, 6, 8, 20, 0.15, 10, 'warehouseWall', { group: 'hallEast', faces: { py: 'concrete' } });                               // W6 east S
    B(5.6, 6, 20, 31, 9, 10, 'warehouseWall', { group: 'hallEast', faces: { py: 'concrete' } });                                 // lintel over W7
    const freightGate = W.shortcutGate(5.6, 0.15, -31, 6, 9, -20, 'tin', 'freight_gate', { tint: 0x9aa4b0, faces: { nz: false } });   // W7
    B(5.6, 6, 31, 33.6, 0.15, 10, 'warehouseWall', { group: 'hallEast', faces: { py: 'concrete' } });                            // W8 east N
    const HN = G('hallNorth');
    B(-30, -14, 33.6, 34, 0.15, 10, 'warehouseWall', { ...HN, wallrun: 'pz', faces: { py: 'concrete', nx: false } });       // W9 (plan 02: wall run over the cargo)
    // plan 02: stacked cargo along the north wall, under the wall run (smashable crates)
    for (const e of [-24.0, -23.3, -21.9, -21.2, -19.8, -19.1, -17.6]) W.box(e - 0.32, 0.15, -33.5, e + 0.32, 0.7, -32.86, 'crate', { dynamic: true, kind: 'crate', ledge: false });   // low cargo (under 0.6 m)
    B(-8, 6, 33.6, 34, 0.15, 10, 'warehouseWall', { ...HN, faces: { py: 'concrete' } });                     // W11
    B(-14, -8, 33.6, 34, 5, 10, 'warehouseWall', { ...HN, faces: { py: 'concrete' } });                      // lintel over W10
    const pierGate = W.shortcutGate(-14, 0.15, -34, -8, 5, -33.6, 'tin', 'pier_gate', { tint: 0x8a9298, faces: { nz: false } });   // W10
    coarse(3, () => B(-30, 6, 8, 34, 10, 10.3, 'tin', { ...HALL, tint: 0x5a6460, faces: { px: false, nx: false } }));   // W12 lid
    B(-21, -20, 10, 11, 0.15, 10, 'metal', { ...G('colW13'), tint: 0x6a7a70 });                                // W13
    B(-2, -1, 10, 11, 0.15, 10, 'metal', { ...G('colW14'), tint: 0x6a7a70 });                                  // W14
    B(-6, 3, 32, 33.6, 0.15, 2.25, 'metal', { group: 'lockers', tint: 0x4a6a5a });                                               // W15 lockers
    for (let e = -5.5; e < 3; e += 1.5) B(e, e + 0.04, 31.97, 32, 0.4, 2.0, 'dark', { group: 'lockers', collide: false, faces: { py: false, px: false, nx: false } });
    const CARGO = G('cargo');
    B(0, 4, 14, 18, 0.15, 2.75, 'container', { ...CARGO, ledge: true, tint: 0x6a8ac8, faces: { py: 'metal' } });   // W16 (ledge S)
    B(0, 4, 18, 21, 0.15, 5.6, 'container', { ...CARGO, ledge: true, tint: 0xc86a48, faces: { py: 'metal' } });    // W17 (ledge S)
    const KICK = G('kickWalls');
    B(-29, -26, 11, 19, 0.15, 7, 'concrete', { ...KICK, ledge: true, tint: 0xa0a8a0 });                       // W18 kick W
    B(-23.4, -21, 11, 19, 0.15, 8, 'brick', { ...KICK, ledge: true, faces: { py: 'concrete' } });             // W19 kick E
    B(-26.05, -26, 11, 19, 0.3, 6.8, 'hazard', { ...KICK, collide: false, faces: { nx: false, pz: false, py: false } });
    B(-23.4, -23.35, 11, 19, 0.3, 7.8, 'hazard', { ...KICK, collide: false, faces: { px: false, pz: false, py: false } });
    B(-29, -21, 19, 21, 6.7, 7, 'metal', { ...G('beam'), tint: 0x8a7a5a, faces: { ny: 'metal' } });            // W20 high beam
    // rafters (grate) and their hangers
    B(0, 4, 21, 26, 5.3, 5.6, 'grate', { ...G('rafterR1'), faces: { ny: 'grate' } });                         // R1
    B(-1, 5.6, 26, 30, 5.3, 5.6, 'grate', { ...G('rafterR2'), faces: { ny: 'grate' } });                      // R2
    for (const [e, n] of [[0.2, 25.5], [3.8, 25.5], [-0.8, 29.8]]) B(e - 0.04, e + 0.04, n - 0.04, n + 0.04, 5.6, 10, 'metal', { group: 'hangers', collide: false });
    const DECK = G('deckR4');
    B(-26, -19, 26, 32, 5.3, 5.6, 'grate', { ...DECK, faces: { ny: 'grate' } });                              // R4 rescue deck
    for (const [e, n] of [[-25.8, 26.2], [-19.2, 31.8], [-25.8, 31.8]]) B(e - 0.05, e + 0.05, n - 0.05, n + 0.05, 5.6, 10, 'metal', { group: 'hangersR4', collide: false });
    // docking lamps at both crane stops (lit during each hold, blinking)
    B(-1.05, -0.95, 26.6, 29.4, 5.6, 5.7, 'dockLamp', { group: 'dockE', collide: false });
    B(-19.05, -18.95, 26.6, 29.4, 5.6, 5.7, 'dockLamp', { group: 'dockW', collide: false });
    B(-1.05, -0.95, 26.6, 29.4, 5.45, 5.6, 'hazard', { collide: false, faces: { py: false } });
    B(-19.05, -18.95, 26.6, 29.4, 5.45, 5.6, 'hazard', { collide: false, faces: { py: false } });
    // the cage (chain-link so Wing shows through) and its lid
    B(-25, -24.8, 27, 31, 5.6, 8.2, 'fence', { group: 'cageBack' });                                        // R5
    B(-24.8, -21, 30.8, 31, 5.6, 8.2, 'fence', { group: 'cageBack' });                                      // R6
    B(-24.8, -21, 27, 27.2, 5.6, 8.2, 'fence', { ...G('cageS') });                       // R7
    B(-25, -21, 27, 31, 8.2, 8.4, 'metal', { ...G('cageS'), tint: 0x6a6a60 });                                 // R9 lid
    const cageDoor = W.shortcutGate(-21.2, 5.6, -30.8, -21, 8.2, -27.2, 'fence', 'cage_door', { faces: { nz: false } });   // R8
    // the lock Q on R8's east face: a hit trigger, not solid
    // (a chunky padlock through the bars: Kai's fist reaches about 0.65 m past his front, into the panel)
    const lock = W.box(-21.45, 6.35, -29.3, -20.8, 6.95, -28.7, 'metal', { dynamic: true, kind: 'lock', tint: 0xd8a830, ledge: false });
    lock.collider.active = false;
    lock.collider.minX = -22.8;   // hit box only (inactive): a held stool or pot reaches about 1.5 m past Kai's front
    B(-20.8, -20.76, 28.85, 29.15, 6.5, 6.8, 'lampRed', { group: 'lockLamp', collide: false, faces: { nx: false, pz: false, py: false } });
    // L1: Wing's kick-down ladder on R4's south face (hidden and inactive until the lock breaks)
    const wingLadder = W.shortcutLadder(-20, -26 + 0.08, 0, 1, 0.15, 5.6, V(-20, 5.6, -26.7), 'wing_ladder');
    // W21 packing case (breakable) is with the smashables below
    lamp(-18.5, 13.5, 7, PEND, 1.5, 14);
    lamp(-10, 18.5, 7, PEND, 1.6, 15);
    lamp(-1.5, 23.5, 7, PEND, 1.4, 13);
    lamp(-23, 29, 9.6, PEND, 1.2, 9);
    lamp(-24.7, 15, 6, [0.35, 0.85, 0.9], 1.2, 9, false);      // teal glow down the kick shaft
    lamp(-11, 31, 7.5, PEND, 1.3, 12);
    lamp(2, 11.5, 7, PEND, 1.3, 12);
    for (const [e, n, h] of [[-18.5, 13.5, 7.1], [-10, 18.5, 7.1], [-1.5, 23.5, 7.1], [-11, 31, 7.6], [2, 11.5, 7.1]]) pendant(e, n, h, 'glowGreen', 'hall');
    pendant(-23, 29, 9.7, 'glowGreen', lampGroup(-23, 29, 9.7));
    // painted boss court (16 x 12) and a loading lane on the warehouse floor
    for (const [e0, e1, n0, n1] of [[-19, -3, 12, 12.15], [-19, -3, 23.85, 24], [-19, -18.85, 12, 24], [-3.15, -3, 12, 24]]) {
      B(e0, e1, n0, n1, 0.15, 0.162, 'paint', { collide: false, faces: { px: false, nx: false, pz: false } });
    }
    for (let n = 20.5; n < 30.5; n += 1.6) B(4.2, 5.4, n, n + 0.8, 0.15, 0.162, 'paint', { collide: false, tint: 0xc8c8c8, faces: { px: false, nx: false, pz: false } });

    // =====================================================================================
    // 04 HARBOUR PIER (P1-P22) over the water
    // =====================================================================================
    B(-35, 35, 34, 55, -4.6, -4.4, 'dark', { collide: false, faces: { px: false, nx: false, pz: false } });   // sea bed under P1
    W.water(-35, -55, 35, -34, -2.2);                                                                          // P1
    B(-20, 20, 34, 43, -0.35, 0.15, 'dockWood', {});                                                          // P2
    B(-20, 2, 43, 47, -0.35, 0.15, 'dockWood', {});                                                           // P21
    B(7, 20, 43, 47, -0.35, 0.15, 'dockWood', {});                                                            // P22
    B(2, 7, 43, 47, -0.1, 0.15, 'metal', { tint: 0x8a9a90 });                                                 // P16 lift pad
    // pilings under the timber edges (visual)
    for (const e of [-19.7, -10, 0, 10, 19.7]) B(e - 0.25, e + 0.25, 46.5, 47, -2.4, -0.35, 'redwood', { collide: false, tint: 0x5a4a38 });
    for (const n of [36, 40, 44]) for (const e of [-19.95, 19.45]) B(e, e + 0.5, n - 0.25, n + 0.25, -2.4, -0.35, 'redwood', { collide: false, tint: 0x5a4a38 });
    // P3-P5 mooring posts
    for (const [e0, n0] of [[-19, 35], [18, 35], [-19, 46]]) B(e0, e0 + 1, n0, n0 + 1, 0.15, 1, 'metal', { tint: 0x3a3e40, faces: { py: 'hazard' } });
    // P8 boat (fixed), its canvas P9 (bounce) and wheelhouse P10
    B(-27, -21, 36, 45, -2.6, 0.15, 'redwood', { tint: 0x8a4a3a, faces: { py: 'dockWood' } });
    B(-27.1, -20.9, 35.9, 36.2, -0.6, 0.45, 'redwood', { tint: 0x3a5a7a, collide: false });
    for (const [e, n] of [[-25.9, 39.1], [-22.1, 39.1], [-25.9, 40.9], [-22.1, 40.9]]) B(e - 0.05, e + 0.05, n - 0.05, n + 0.05, 0.15, 0.95, 'metal', { ...G('canvas'), collide: false });
    B(-26, -22, 39, 41, 0.95, 1.15, 'awning', { ...G('canvas'), tag: 'awning', bounce: true, faces: { ny: 'awning' } });   // P9
    B(-26, -22, 41.5, 44.5, 0.15, 3.15, 'plaster', { ...G('wheelhouse'), tint: 0xd8d8d0, faces: { py: 'metal' } });   // P10
    W.quad(V(-25.4, 1.6, -41.48), V(2.8, 0, 0), V(0, 1.0, 0), 'winLit', 0xb8e0e0, tgt('wheelhouse'));
    // P6 fish case and P7 drum are breakable (below)
    // the crane: P11 base (ledge S), P12 mast, P13 jib, L2 up the mast
    B(13, 17, 37, 41, 0.15, 2.65, 'container', { ...G('craneBase'), ledge: true, tint: 0xd8b048, faces: { py: 'metal' } });   // P11
    B(13, 17, 41, 45, 0.15, 7.65, 'metal', { ...G('mast'), tint: 0xc8a040, faces: { py: 'grate' } });         // P12
    B(17, 24, 42, 44, 7.3, 7.65, 'metal', { ...G('jib'), tint: 0xc8a040, faces: { py: 'grate', ny: 'metal' } });   // P13
    B(23.4, 23.8, 42.8, 43.2, 2.2, 7.3, 'dark', { ...G('jib'), collide: false });   // hook cable
    B(23.2, 24, 42.6, 43.4, 1.8, 2.2, 'metal', { ...G('jib'), collide: false, tint: 0x8a8a8a });
    B(16.4, 16.8, 44.6, 45, 7.65, 8.05, 'lampRed', { ...G('mast'), collide: false });
    W.ladder(15, -41 + 0.08, 0, 1, 2.65, 7.65, V(15, 7.65, -41.7));                                            // L2
    // P14 / P15 pilings (seal 8)
    B(-12, -9, 47, 50, -3, -0.8, 'concrete', { tint: 0x6a7470 });
    B(-12, -9, 50, 53, -3, -1.75, 'concrete', { tint: 0x5a6460 });
    // P17-P20 freight lift (open to the south)
    B(2, 7, 46.7, 47, 0.15, 4, 'metal', { tint: 0x6a7a70 });                                                  // P17
    B(2, 2.3, 43, 46.7, 0.15, 4, 'metal', { tint: 0x6a7a70 });                                                // P18
    B(6.7, 7, 43, 46.7, 0.15, 4, 'metal', { tint: 0x6a7a70 });                                                // P19
    B(2, 7, 43, 47, 4, 4.3, 'metal', { ...G('liftLid'), tint: 0x5a6a60 });                                    // P20
    B(2.3, 6.7, 46.68, 46.7, 0.6, 3.6, 'fence', { collide: false, faces: { px: false, nx: false, py: false } });
    B(2.6, 6.4, 43.0, 43.12, 0.16, 0.18, 'hazard', { collide: false, faces: { px: false, nx: false } });
    B(4.0, 5.0, 46.6, 46.68, 2.6, 3.0, 'dockLamp', { collide: false, faces: { px: false, nx: false, py: false } });
    // pier lamps
    // (posts kept off the answer's walking lines at N 38.5 and N 40)
    for (const [e, n] of [[-17, 41.5], [-4, 37], [10, 41.5]]) {
      const lg = lampGroup(e, n, 5.6);   // the post and lamp cut away while Kai is right behind them
      B(e - 0.08, e + 0.08, n - 0.08, n + 0.08, 0.15, 5, 'metal', { tint: 0x707880, ledge: false, group: lg });
      B(e - 0.2, e + 0.2, n - 0.2, n + 0.2, 4.8, 5.0, 'glow', { collide: false, faces: { ny: 'glow' }, group: lg });
    }
    lamp(-17, 41.5, 4.6, SODIUM, 1.25, 11);
    lamp(-4, 37, 4.6, SODIUM, 1.25, 11);
    lamp(10, 41.5, 4.6, SODIUM, 1.2, 11);
    lamp(4.5, 45, 3.5, [0.5, 1.0, 0.7], 1.0, 6, false);
    lamp(-24, 43.5, 3.7, [1.0, 0.72, 0.45], 0.9, 6);

    // ---------- the city across the water (unlit, south faces only, coarse) ----------
    coarse(6, () => {
      const far = [[-80, -100, -40, -72, 22], [-40, -104, -5, -74, 30], [-5, -100, 30, -72, 26], [30, -98, 80, -70, 18],
        [-70, -62, -42, -20, 14], [42, -62, 70, -20, 16], [-70, -20, -42, 22, 14], [42, -20, 70, 22, 12]];
      for (const [x0, z0, x1, z1, h] of far) W.box(x0, -1, z0, x1, h, z1, 'skyline', { collide: false, ledge: false, faces: { py: false, ny: false, nz: false, px: x0 > 0 ? false : true, nx: x0 < 0 ? false : true } });
    });

    // ---------- invisible map-edge stops ----------
    W.collider(-36, -6, -56, -35, 30, 22, edge);
    W.collider(35, -6, -56, 36, 30, 22, edge);
    W.collider(-36, -6, -56, 36, 30, -55, edge);
    W.collider(-36, -1, 21, 36, 30, 22, edge);
    // (15 Dec) the street used to end in nothing: a low kerb wall and a see-through fence in front of the stop
    B(-35, 35, -21.4, -21, 0, 0.6, 'concrete', { ledge: false });
    edgeFence(W, -35, 35, 21, 0.6);

    // =====================================================================================
    // BREAKABLES (crates, chairs, drums), the fuse box F
    // =====================================================================================
    const crate = (e0, e1, n0, n1, h1, mat = 'crate', tint = 0xffffff) => B(e0, e1, n0, n1, 0.15, h1, mat, { dynamic: true, kind: 'crate', ledge: false, tint });
    const drum = (e, n, h1) => {
      const parts = {};
      W.geom(new THREE.CylinderGeometry(0.48, 0.48, h1 - 0.15, 9), 'oilDrum', M4().makeTranslation(e, (h1 + 0.15) / 2, -n), 0xffffff, parts);
      const col = W.collider(e - 0.5, 0.15, -n - 0.5, e + 0.5, h1, -n + 0.5, { ledge: false, occluder: false });
      const ent = { parts, collider: col, kind: 'barrel', center: V(e, (h1 + 0.15) / 2, -n), size: V(1, h1 - 0.15, 1) };
      W.dynamic.push(ent);
      return ent;
    };
    crate(-17, -16, 3, 4, 1.25, 'redwood', 0xc8503a);    // D12 chair
    crate(-16, -15, 3, 4, 1.25, 'redwood', 0xc8503a);    // D13 chair
    crate(-12, -10, -9, -7, 1.4);                         // D16 tea crate
    const crateD17 = crate(6, 7, -8, -7, 1.15, 'crate', 0xf0d8a0);   // D17 bun crate
    const drumB7 = drum(27.5, 21.5, 1.35);                // B7 oil drum
    crate(-25, -23, 23, 25, 1.4, 'crate', 0xc8b890);     // W21 packing case
    const crateP6 = crate(-16, -14, 36, 38, 1.6, 'crate', 0x9ac0d0);   // P6 fish case
    drum(8.5, 35.5, 1.3);                                 // P7 drum
    // F: the fuse box on B5's south face (a hit trigger, not solid)
    const fuse = W.box(16.55, 0.95, -33.6, 17.45, 1.75, -33.3, 'metal', { dynamic: true, kind: 'fuse', tint: 0x8a9aa0, ledge: false });
    fuse.collider.active = false;
    // hit box only (inactive): it reaches into wall B5, so a lunge or a held prop that overshoots still lands
    fuse.collider.minZ = -35.0; fuse.collider.maxZ = -32.8;
    B(16.85, 17.15, 33.28, 33.3, 1.45, 1.6, 'lampRed', { group: 'fuseLamp', collide: false, faces: { px: false, nx: false, py: false } });

    // =====================================================================================
    // CAMERA ZONES
    // =====================================================================================
    W.zone(-20, -8, 10, 10, -1, 4, { dist: 8.0, pitch: 44 });            // dining
    W.zone(10, -8, 30, 10, -1, 4, { dist: 8.0, pitch: 44 });             // kitchen
    W.zone(10, -8, 20, -3.5, 0.9, 4, { dist: 7.6, pitch: 48 });          // stove and hood
    W.zone(20, -19, 26, -8, -1, 4, { dist: 7.0, pitch: 50 });            // cold store
    W.zone(6, -34, 30, -19, -1, 3.5, { dist: 8.6, pitch: 42 });          // loading bay floor
    W.zone(6, -34, 15, -19, 2.5, 8, { dist: 9.2, pitch: 40 });           // side stack and catwalk
    W.zone(-30, -34, 6, -8, -1, 3.5, { dist: 9.2, pitch: 42 });          // warehouse floor (boss court)
    W.zone(-30, -34, 6, -8, 3.5, 12, { dist: 9.6, pitch: 40 });          // rafters, crane, cage, cargo tower
    W.zone(-30, -21, -20.5, -9, -1, 9, { dist: 9.4, pitch: 33 });        // wall-kick shaft (wins over the rafters zone)
    W.zone(-35, -56, 35, -34, -4, 12, { dist: 9.0, pitch: 38 });         // pier

    // the crane R3: 3 x 3 x 0.30, east stop centred on E -4, 12 m west at 2 m/s, 2 s holds (16 s cycle)
    const crane = makeCrane(W);

    // plan 23: the kitchen's serving counter in front of the cold store door (vault it); it collapses
    // when the Head Chef falls, so the way to the door is clear after him
    // (build step 30: 0.55 m deep, was 0.8, so a punch across it reaches the Head Chef standing right behind it)
    const counter = W.box(19.2, 0.15, -5.15, 24.8, 1.15, -4.6, 'metal', { dynamic: true, kind: 'counter', tag: 'vault', ledge: false, tint: 0x9aa0a8 });
    if (!W.mats.plain) W.defineMat('plain', { color: 0xffffff });   // plan 18: tinted model parts
    // ---------- plan 18: movers ----------
    // forklift: drives the loading bay at 2.5 m/s and pushes (lane N 23.4..24.6, clear of CP2 at N 27)
    // camera rule: the whole truck stays under 1.2 m above the floor (a taller cab hid Kai behind it)
    const FORK = W.platform(13.2, 0.15, -24.6, 14.6, 1.0, -23.4, 'metal', { axis: 'x', travel: 9, speed: 2.5, hold: 2.5, holdEnd: 2.5, push: true });
    W.platformDecor(FORK, [
      [13.25, 0.15, -24.55, 14.55, 0.95, -23.45, 'plain', 0xd8a830],   // body (yellow)
      [13.35, 0.95, -24.3, 13.9, 1.3, -23.7, 'plain', 0x303438],       // open seat
      [14.55, 0.15, -24.5, 14.7, 1.3, -24.35, 'metal', 0x303438], [14.55, 0.15, -23.65, 14.7, 1.3, -23.5, 'metal', 0x303438],   // short mast
      [14.7, 0.2, -24.4, 15.6, 0.28, -24.2, 'metal', 0x9aa0a8], [14.7, 0.2, -23.8, 15.6, 0.28, -23.6, 'metal', 0x9aa0a8],         // forks
    ]);
    // the fork lift by the rack: stand on the forks and they lift 2.5 m to the side stack's top (2.8)
    const FORKS = W.platform(11.15, 0.15, -24.2, 12.45, 0.3, -23.0, 'metal', { axis: 'y', travel: 2.5, speed: 1.25, hold: 1.5, holdEnd: 2.5, startOnBoard: true });
    W.platformDecor(FORKS, [[12.45, 0.15, -24.2, 12.6, 0.75, -23.0, 'metal', 0x303438]]);   // a short back plate (it rises with him)
    // conveyor belt in the warehouse: carries whoever stands on it east at 2 m/s
    W.belt(-16, -30.5, -2, -29, 0.15, 2, 0);
    // sampan: drifts from the pier edge out to a buoy and back (16 s loop); rideable
    const SAMPAN = W.platform(9, -2.2, -49.6, 12, 0.15, -47.2, 'redwood', { axis: 'z', travel: -4.5, speed: 1.0, hold: 3.5, holdEnd: 3.5 });
    W.platformDecor(SAMPAN, [[9.0, 0.15, -49.6, 9.15, 0.6, -47.2, 'redwood', 0x6a4022], [11.85, 0.15, -49.6, 12.0, 0.6, -47.2, 'redwood', 0x6a4022], [10.1, 0.15, -49.4, 10.9, 1.1, -48.6, 'plain', 0xc8b890]]);
    B(10.2, 10.8, 54.5, 55.1, -2.2, 0.6, 'plain', { tint: 0xc03028, ledge: false });   // the buoy

    // ---------- plan 13: poles and ropes ----------
    // three chains hang from the warehouse roof in the strip between the boss court (N 12..24) and the
    // crane's path (N 26.6..29.4; under its deck when he swings that way), out of reach of Wing's cage door
    for (const e of [-12.5, -7.75, -3]) W.rope(e, 9.9, -25.2, 7.3, { id: `chain${e}`, anchor: false, hook: true, thick: 0.1, color: 0x8a8e92 });
    // ---------- plan 15: daredevil spots (src/game/spots/defs.js) ----------
    const spotRefs = buildSpots(W, '2');
    // plan 20: toys: vending machines in the dining room and the loading bay, the gong and the radio at the pier's
    // north edge, a payphone and a lucky cat in the dining room
    W.toy('vending', 1.5, 0.15, 7.2); W.toy('vending', 16.5, 0.15, 33.2); W.toy('gong', -9, 0.15, 46.4); W.toy('radio', -3.5, 0.15, 46.3);
    // plan 27: side jobs: the cook's thief on a loop through the dining room and the kitchen (vaulting the banquet
    // table), the boatman's ice crates at the pier's edge for the sampan
    W.giver('cook', 10.8, 0.15, 6.6, { look: 'cook' }); W.giver('boatman', 13.6, 0.15, 45.6, { look: 'boatman' });
    W.jobSpots = { thiefPath: [[-8, -7], [4, -7], [8.2, -4], [8.6, -1.0], [12, -1.4], [18, -6], [18, -0.5], [12, 0.6], [8.6, 0.6], [4, 0.8], [2, -4, 1]],
      ice: [[9.4, 46.0], [9.9, 46.0], [10.4, 46.0], [10.9, 46.0], [11.4, 46.0]] };
    W.toy('payphone', -8, 0.15, 7.46); W.toy('cat', 8.5, 1.05, 5.5);
    // plan 12: a crash mattress under the warehouse rafters (R1), and two festival drums on the pier
    W.bouncer('mattress', 2, 0.15, -23.5, { stack: 2, along: 'z' });
    W.bouncer('drum', -14, 0.15, -38.5);
    W.bouncer('drum', -11.8, 0.15, -38.5, { tint: 0xd8b048 });
    // plan 14: a zip line from the crane mast's top (7.65) west down to the pier
    // (its low post is a cutaway group: standing just north of it, Kai was hidden behind it)
    W.zip(12.6, 10.05, -43, -3, 2.65, -40, { id: 'mastZip', washing: 2 });
    B(-3.1, -2.9, 39.9, 40.1, 0.15, 2.95, 'redwood', { collide: false, tint: 0x5a4a38, group: 'zipPost' });
    // a mooring rope off the pier's east end: a small gantry over the water, a moored boat 4 m out, and a
    // float in the gap (a bad let-go lands on it; it steps back up to the deck)
    for (const n of [44, 47]) B(20.9, 21.1, n - 0.1, n + 0.1, -2.2, 6.6, 'redwood', { collide: false, tint: 0x5a4a38 });
    B(20.85, 21.15, 43.9, 47.1, 6.5, 6.8, 'redwood', { collide: false, tint: 0x5a4a38 });
    W.rope(21, 6.5, -45.5, 3.9, { id: 'mooringRope', anchor: false, lantern: false, color: 0x9a8a60 });
    B(20.0, 23.8, 44.5, 46.5, -0.45, -0.15, 'dockWood', { tint: 0x8a7a60 });                        // the float (0.3 m below the deck: he steps back up)
    B(24, 31, 43.5, 47.5, -1.6, 0.15, 'redwood', { tint: 0x7a4a3a, faces: { py: 'dockWood' } });   // the boat
    B(26.5, 30.5, 46, 47.5, 0.15, 2.4, 'plaster', { tint: 0xd8d0c0, faces: { py: 'metal' }, ledge: true });   // its cabin (north side)

    // (17 Dec) the city round the map, and the sea running on past the piers (src/world/outskirts.js)
    outskirts(W, { e: [-36, 36], n: [-22, 56], y: 0.15, ground: 'concrete', block: 'skyline', trim: 'concrete', gap: 2.5, sides: 'WE', sea: { y: -2.26, n0: 33.5 } });
    W.areaKey = '2';   // (build step 29: the wall dresser dresses what the play camera sees near this area's main path)
    W.finalize(scene);
    // L1 stays out of the ladder list until Wing kicks it down
    W.ladders.splice(W.ladders.indexOf(wingLadder.ladder), 1);

    // =====================================================================================
    // CUTAWAYS: named groups hidden while Kai is where they would block the view
    // =====================================================================================
    const GM = W.groupMeshes;
    const N = (p) => -p.z;
    const inR = (p, e0, e1, n0, n1) => p.x >= e0 && p.x <= e1 && N(p) >= n0 && N(p) <= n1;
    // rooms (map numbers): where Kai counts as inside, for shells and encounters
    const ROOMS = {
      dining: { e0: -20, e1: 10, n0: -10, n1: 7.8 },
      kitchen: { e0: 10, e1: 30, n0: -10, n1: 7.8 },
      cold: { e0: 20, e1: 26, n0: 7.8, n1: 19.2 },
      bay: { e0: 6, e1: 30, n0: 19.2, n1: 33.8 },
      hall: { e0: -30, e1: 5.8, n0: 7.8, n1: 33.8 },
      pier: { e0: -35, e1: 35, n0: 33.8, n1: 56 },
    };
    const inRoom = (p, k, pad = 0) => { const r = ROOMS[k]; return inR(p, r.e0 - pad, r.e1 + pad, r.n0 - pad, r.n1 + pad); };
    const gateHide = (sc, fn) => (p) => sc.gone || fn(p);
    const hideDining = (p) => inRoom(p, 'dining') || inR(p, 10, 14, -3.5, 3.5) || inR(p, -30, 6, 7.8, 17);   // + kitchen doorway, + hall south strip
    const hideKitchen = (p) => inRoom(p, 'kitchen') || inR(p, 6.5, 10, -3.5, 3.5) || inR(p, 16, 30, 7.8, 17);
    // pre-hiding through a doorway waits for its gate: a shut shutter and its wall stay in view
    const hideColdFront = (p) => inR(p, 19, 27, 7.8, 26) || (coldGate.unlocked && inRoom(p, 'kitchen') && N(p) > 4 && p.x > 18.5 && p.x < 27.5);
    const hideColdLid = (p) => inR(p, 19, 27, 7.8, 27) || (coldGate.unlocked && inR(p, 19, 27, 3.5, 7.8));
    const hideBay = (p) => inRoom(p, 'bay') || inR(p, 19.5, 26.5, 16, 19.2) || (freightGate.unlocked && inR(p, 1, 6, 19.5, 31.5));
    const hideHall = (p) => inRoom(p, 'hall') || (serviceGate.unlocked && inR(p, -10.5, -5.5, 4.5, 7.8)) || (freightGate.unlocked && inR(p, 5.8, 9, 19.5, 31.5)) || inR(p, -16, -6, 33.8, 38);
    // overhead decks (5.3 m up): from the floor the camera's line passes under them for about 5 m
    // north of their north edge, so they hide while Kai is below them or up to 6 m north of them.
    // Never just south of them: there they can't block him, and their lip stays in view for a grab
    // (B10 from B9) or a climb (L1 up to R4).
    const overhead = (e0, e1, n0, n1, bottom) => (p) => p.y < bottom - 0.3 && inR(p, e0 - 1, e1 + 1, n0, n1 + 6);
    const cutaways = [
      { group: GM.zipPost, hide: (p) => p.x > -4.2 && p.x < -1.8 && -p.z > 40.05 && -p.z < 43 },   // plan 14: the mast line's low post
      { group: GM.dining, hide: hideDining },
      { group: GM.partition, hide: (p) => inR(p, 6.5, 13.5, -10, 7.6) && p.y < 4 },
      { group: GM.alcove, hide: (p) => (inR(p, -19.6, -14.4, 3.8, 7.8) || inR(p, -20.5, -13.5, 7.6, 13)) && p.y < 3 },
      { group: GM.kitchen, hide: hideKitchen },
      { group: GM.hood, hide: (p) => inR(p, 11.6, 19.4, 5.3, 7.8) && p.y > 0.6 && p.y < 2.9 },
      { group: GM.coldFront, hide: hideColdFront },
      { group: coldGate.entry.mesh, hide: gateHide(coldGate, hideColdFront) },
      { group: GM.coldLid, hide: hideColdLid },
      // each pipe hides from just before it until Kai is clear of it on the north side
      { group: GM.pipeA, hide: (p) => inR(p, 19.5, 26.5, 9.9, 17.5) && p.y < 4 },
      { group: GM.pipeB, hide: (p) => inR(p, 19.5, 26.5, 15.4, 27) && p.y < 4.5 },
      { group: GM.bay, hide: hideBay },
      // lockers W15 and spare crates B11, seen from the pier just past the back walls
      { group: GM.lockers, hide: (p) => inR(p, -7, 4, 33.8, 38) && p.y < 2.5 },
      { group: GM.spareCrates, hide: (p) => inR(p, 11, 16, 33.8, 38) && p.y < 2.5 },
      { group: GM.bayNorth, hide: (p) => inR(p, 5, 31, 33.8, 44) },
      { group: GM.sideStack, hide: (p) => inR(p, 6, 12, 26, 32) && p.y < 2.6 },
      { group: GM.catwalk, hide: overhead(6, 11, 26, 30, 4.65) },
      { group: GM.hall, hide: hideHall },
      // walls seen edge-on from the next room, where the camera can line up behind them
      { group: GM.diningWest, hide: (p) => inR(p, -30, -14, 7.8, 17) },
      { group: GM.coldWalls, hide: (p) => inR(p, 17, 29, 19.2, 27.5) && p.y < 5 },
      { group: GM.hallEast, hide: (p) => inR(p, 3, 9, 19.5, 31.5) || (p.y > 3.5 && inR(p, 3, 12, 19.5, 34)) || inR(p, 3, 9, 33.8, 41) },
      { group: GM.hangers, hide: (p) => p.y > 4 && inR(p, -2, 6.5, 20, 33) },
      { group: GM.hangersR4, hide: (p) => p.y > 4 && inR(p, -27, -18, 25, 33) },
      { group: serviceGate.entry.mesh, hide: gateHide(serviceGate, hideHall) },
      { group: freightGate.entry.mesh, hide: (p) => freightGate.gone },
      { group: GM.hallNorth, hide: (p) => inR(p, -31, 7, 33.8, 44) },
      { group: pierGate.entry.mesh, hide: gateHide(pierGate, (p) => inR(p, -31, 7, 33.8, 44)) },
      { group: GM.colW13, hide: (p) => inR(p, -22.6, -18.4, 11, 18.5) && p.y < 9 },
      { group: GM.colW14, hide: (p) => inR(p, -3.6, 0.6, 11, 18.5) && p.y < 9 },
      { group: GM.kickWalls, hide: (p) => inR(p, -30, -20, 19, 28) && p.y < 6.5 },
      { group: GM.beam, hide: (p) => inR(p, -30, -20, 19, 28) && p.y < 6.5 },
      { group: GM.cargo, hide: (p) => inR(p, -1.5, 5.6, 21, 28) && p.y < 5.2 },
      { group: GM.rafterR1, hide: overhead(0, 4, 21, 26, 5.3) },
      { group: GM.fishRamp, hide: (p) => !(spotRefs.fish && spotRefs.fish.sliding) && inR(p, 16.3, 19.7, 38.3, 42) && p.y < 2.6 },   // plan 15: the fish ramp
      { group: GM.rafterR2, hide: overhead(-1, 5.6, 26, 30, 5.3) },
      { group: GM.deckR4, hide: overhead(-26, -19, 26, 32, 5.3) },
      // R7 and R9 (cage front and lid): at the cage, and from the floor below and north of it
      // R5 and R6 (cage back walls): while Kai is north of them, on R4's north strip, the floor, the pier or the boat
      { group: GM.cageBack, hide: (p) => inR(p, -27, -18, 30.6, 41) && p.y < 8.5 },
      { group: GM.cageS, hide: (p) => (inR(p, -27, -18, 25, 34) && p.y < 8) || overhead(-25, -21, 27, 31, 5.3)(p) },
      // the crane R3: hidden only while Kai is under it on the floor (never beneath a rider)
      // build/features: also while Kai is on the pier strip just north of the warehouse (N 33.6..39): the
      // camera then sits inside the warehouse at about N 29, right where the crane passes. Kai can't ride it
      // from there anyway. (Before, this showed up as a timing-only camera fail on the return loop.)
      { group: crane.mesh, hide: (p) => (p.y < 2.5 && overhead(crane.collider.minX, crane.collider.maxX, 26.5, 29.5, 5.3)(p)) || (-p.z > 33.6 && -p.z < 39 && p.y < 3) },
      // pier
      { group: GM.canvas, hide: (p) => inR(p, -27, -21, 38.6, 41.4) && p.y < 0.9 },
      { group: GM.wheelhouse, hide: (p) => inR(p, -27, -21, 44.5, 46) && p.y < 2.5 },
      { group: GM.craneBase, hide: (p) => inR(p, 12, 18, 41, 47) && p.y < 2.4 },
      { group: GM.mast, hide: (p) => inR(p, 12, 18, 45, 47.5) && p.y < 2.4 },
      { group: GM.jib, hide: (p) => inR(p, 16.5, 24.5, 41.5, 47) && p.y < 7 },
      ...lampCuts.map((l) => ({ group: GM[l.name], hide: (p) => p.y < l.h - 0.8 && inR(p, l.e - 1, l.e + 1, l.n + 0.25, l.n + 6.5) })),
      { group: GM.liftLid, hide: (p) => inR(p, 1, 8, 40, 47.5) && p.y < 3.8 },
    ];

    // =====================================================================================
    // POINTS (answer.md section 5), in game numbers
    // =====================================================================================
    const P = (e, n, h) => ({ x: e, y: h, z: -n });
    W.checkpoint('CP1', 3, 0.15, 8, Math.PI, 'GOLDEN DRAGON');
    W.checkpoint('CP2', 18, 0.15, -27, Math.PI, 'LOADING BAY');
    W.checkpoint('CP3', -3, 0.15, -23, Math.PI, 'WAREHOUSE');
    const sealDefs = [
      ['S1', -17, 6, 0.15, 'CHAIR ALCOVE'],
      ['S2', 14, 6.5, 3.35, 'EXHAUST HOOD'],
      ['S3', 10, 29, 5.6, 'LOADING CATWALK'],
      ['S4', 3, 19.5, 5.6, 'CARGO TOWER'],
      ['S5', -25, 20, 7, 'HIGH BEAM'],
      ['S6', -24, 43, 3.15, 'BOAT BOUNCE'],
      ['S7', 22.5, 43, 7.65, 'CRANE JIB'],
      ['S8', -10.5, 52, -1.75, 'PILINGS'],
    ];
    const seals = sealDefs.map(([id, e, n, h, label]) => W.pickup('seal', e, h + 0.75, -n, { id, label }));
    const buns = [
      W.pickup('bun', 6.5, 0.15, 7.5, { id: 'H1', hidden: true, crate: crateD17 }),
      W.pickup('bun', 27.5, 0.15, -21.5, { id: 'H2', hidden: true, crate: drumB7 }),
      W.pickup('bun', 1, 2.75, -16, { id: 'H3' }),
      W.pickup('bun', -15, 0.15, -37, { id: 'H4', hidden: true, crate: crateP6 }),
    ];
    W.pickup('prop', 5, 0.15, 4, { type: 'stool' });     // U1
    W.pickup('prop', 8, 0.15, -2, { type: 'pot' });      // U2
    const T = (style, e, n, group, o = {}) => ({ style, x: e, y: 0.15, z: -n, patrol: [e - 1.4, e + 1.4], axis: 'x', group, ...o });
    const thugs = [
      // plan 10: the dining pair kick tables over and stand up behind them
      T('thugRed', -6, 2, 'dining', { entrance: W.entrance('table', -6, 0.15, 2, { at: [-6, 1.0], yaw: 0, near: 15, spare: { e: -2, n: 2, kind: 'run' } }) }),   // (15 m: seen from the start)
      T('thugRed', 2, -2, 'dining', { entrance: W.entrance('table', 2, 0.15, -2, { at: [3.5, -0.3], stand: [3.5, 0.7], yaw: 0, spare: { e: -2, n: 2, kind: 'run' } }) }),
      T('thugRed', 15, 1, 'kitchen'), T('thugSuit', 21, -4, 'kitchen'),
      // plan 10: the bay trio run in along the forklift lane and from the east wall, one pops from a cargo crate
      // (no van here: the bay is walled in); the hall pair slide down the rack poles
      T('thugRed', 14, 25, 'bay', { entrance: W.entrance('run', 14, 0.15, 25, { from: [12, 32.6], spare: { e: 17, n: 24, kind: 'run' } }) }),
      T('thugSuit', 20, 29, 'bay', { entrance: W.entrance('crate', 20, 0.15, 29, { at: [20, 30.4], yaw: 0, spare: { e: 17, n: 24, kind: 'run' } }) }),
      T('thugRed', 22, 22, 'bay', { entrance: W.entrance('run', 22, 0.15, 22, { from: [29, 26.2], spare: { e: 17, n: 24, kind: 'run' } }) }),
      T('thugSuit', -15, 21, 'hall', { entrance: W.entrance('pole', -15, 0.15, 21, { at: [-15.5, 22.4], top: 5.2, spare: { e: -11, n: 18, kind: 'run' } }) }),
      T('thugRed', -7, 16, 'hall', { entrance: W.entrance('pole', -7, 0.15, 16, { at: [-7.5, 17.4], top: 5.2, spare: { e: -11, n: 18, kind: 'run' } }) }),
      T('thugSuit', -9, 44, 'pier'), T('thugRed', -3, 40, 'pier'),
    ];
    const bosses = {
      twins: [P(-16, 15, 0.15), P(-6, 21, 0.15)],                          // V1, V2
      bruiser: T('thugBruiser', -11, 18, 'boss', { boss: true, name: 'IRON VEST' }),   // V3
    };

    const level = normalizeBuiltDistrict(this, W, {
      thugs,
      seals,
      smashables: [...W.dynamic.filter((d) => d.kind === 'crate' || d.kind === 'barrel'), fuse, lock],
      exitGate: null,
      spawn: this.spawn,
    });
    // plan 03: ~110 breakables, placed once the checkpoints, seals and buns exist (each spot checked), then baked
    placeBreakables(W, '2', this.spawn);
    W.finalizeLate();
    return Object.assign(level, {
      spotRefs,
      counter,
      airCoins: [[[-25.5, 33.28, 1.8], [-19, 33.28, 1.55]], [[10.5, 52.5, 1.0], [10.5, 53.6, 1.0]],
        [[21.2, 45.5, 2.4], [23.0, 45.5, 3.0], [25.2, 45.5, 1.4]]],   // plan 13: over the mooring rope's swing   // plan 02: along the wall run over the cargo; plan 18: at the sampan's far stop
      W,
      waters: W.waters,
      cutaways,
      rooms: ROOMS,
      buns,
      bosses,
      fuse,
      lock,
      crane,
      wingLadder,
      wingSpot: P(-23, 29, 5.6),
      dockLamps: { east: GM.dockE, west: GM.dockW },
      lockLamp: GM.lockLamp,
      fuseLamp: GM.fuseLamp,
      gates: { cold: coldGate, service: serviceGate, freight: freightGate, pier: pierGate, cage: cageDoor },
      exit: { e0: 2.3, e1: 6.7, n0: 43.3, n1: 46.7 },
      court: { x0: -19, x1: -3, z0: -24, z1: -12 },
      guide: {
        dining: P(-3, 0, 0.15), kitchen: P(19, 0, 0.15), cold: P(23, 9.2, 0.15), bay: P(18, 25, 0.15), fuse: P(17, 33, 1.3),
        hallDoor: P(4.8, 23, 0.15), hall: P(-11, 18, 0.15), tower: P(2, 13, 0.15), crane: P(-0.5, 28, 5.6), cage: P(-20.5, 29, 5.6),
        pierGate: P(-11, 33, 0.15), exit: P(4.5, 45, 0.15),
      },
    });
  },
});

// R3 (answer section 4): a 3 x 3 x 0.30 m platform, top centre from (-4, 28, 5.6) west to (-16, 28, 5.6)
// at 2 m/s, 2 s holds at both stops. It goes through builder.platform(), so stage 2's dynamics move it
// and carry Kai. Its hazard edge and two hanging cables (on the north corners, clear of the rider)
// are part of the same moving mesh.
function makeCrane(W) {
  const p = W.platform(-5.5, 5.3, -29.5, -2.5, 5.6, -26.5, 'grate', { axis: 'x', travel: -12, speed: 2, hold: 2, holdEnd: 2 });
  const M = () => new THREE.Matrix4();
  W.geom(new THREE.BoxGeometry(3, 0.14, 0.04), 'hazard', M().makeTranslation(-4, 5.4, -26.48), 0xffffff, p.parts);
  for (const x of [-5.35, -2.65]) W.geom(new THREE.BoxGeometry(0.08, 4.4, 0.08), 'dark', M().makeTranslation(x, 7.8, -29.35), 0xffffff, p.parts);
  W.geom(new THREE.BoxGeometry(3.2, 0.3, 0.5), 'metal', M().makeTranslation(-4, 9.8, -29.35), 0xc8a040, p.parts);
  return p;
}
