// Area 3: Neon Rooftops & Construction Tower (Worker C, plan 03). Built from plans/maps/03-rooftops/answer.md.
// Map numbers become game numbers as x = E, z = -N, y = H. The camera looks north (-z).
//
// Zones, south to north and upward: the low tenement roofs (A, H 0-4.2), the east scaffold and
// wall-kick tower (E, H 4.2-12), the west hotel and water tower (W, H 4.2-12), the gauntlet terrace
// T1 (H 12), the crane lift T3 and the summit deck D1 (H 16.5) where Master Leung waits.
//
// Rules used throughout:
// - Every roof is a building: col() draws a roof slab and a coarse body down to the street far below
//   (H -24, out of reach), with one collider from the street to the roof top. So nothing can pass
//   under a roof, and the gaps between buildings are open drops.
// - Floating pieces (the alley cloth, the duct, boards, bridges, catwalks, the lift) keep the answer's
//   real bottoms.
// - Faces that point north are never seen by this fixed camera, so boxes skip them.
// - Boxes can't be grabbed unless the answer marks a lip ("ledge S/E/W") or a kick wall.
// - Falls: every open gap gets a stage 2 fall zone at "the lower neighbouring support minus 0.6 m",
//   worked out on a 0.5 m grid from the support list (fallZonesFromSupports at the bottom). Ring-out boxes sit beyond the answer's ring-out edges.
// - Named cutaway groups for everything the answer's camera section names; the hide rules are in
//   `cutaways` at the bottom. The surface Kai stands on is never hidden.
import { edgeFence } from '../edges.js';
import { THREE } from '../../setup.js';
import { registerDistrict, normalizeBuiltDistrict } from '../district-api.js';
import { makeRooftopTextures } from '../../ps1/tex-rooftops.js';
import { placeBreakables, KINDS as BKINDS, ensureMats } from '../../game/breakables.js';
import { buildSpots } from '../../game/spots/defs.js';

const STREET = -24;

export const DISTRICT = registerDistrict({
  id: 'rooftops',
  title: 'NEON ROOFTOPS AND CONSTRUCTION TOWER',
  subtitle: 'AREA 3',
  musicKey: 'rooftops',
  mood: { fogColor: 0x1e2236, skyTop: 0x090c18, skyHorizon: 0x423850, skyGlow: 0x9c563a, dawnFog: 0x3c2c3e },
  // A: the Harbor lift hatch, facing north
  spawn: { x: 4.5, y: 0.05, z: 4, yaw: Math.PI },
  fallY: -8,
  missions: [
    { id: 'generators', title: 'SMASH THE GENERATORS', kind: 'trigger', targetCount: 2,
      radioOnDone: { speaker: 'DIRECTOR', text: 'POWER IS ON. THE GAUNTLET IS AWAKE ON THE TERRACE.' } },
    { id: 'gauntlet', title: 'BEAT THE GAUNTLET', kind: 'ambush', targetCount: 2,
      radioOnDone: { speaker: 'DIRECTOR', text: 'LIFT IS LIVE. RIDE IT UP TO THE CRANE DECK.' } },
    { id: 'lift', title: 'RIDE THE CRANE LIFT', kind: 'trigger', targetCount: 1 },
    { id: 'leung', title: 'BEAT MASTER LEUNG', kind: 'boss', targetCount: 1,
      radioOnDone: { speaker: 'DIRECTOR', text: 'CUT! PRINT IT! TAKE THAT REEL, KID.' } },
    { id: 'reel', title: 'TAKE FILM REEL 3', kind: 'reel', targetCount: 1 },
  ],

  build(W, tex, scene) {
    W.tex = { ...W.tex, ...makeRooftopTextures() };
    // plan 03 section 1
    W.setLighting({ sky: [0.22, 0.24, 0.38], ground: [0.09, 0.07, 0.11], moon: [0.24, 0.26, 0.42], lampBoost: 1.9, falloff: 1.45 });
    const D = W.defineMat.bind(W);
    D('concrete', { map: 'concrete', scale: 3 });
    D('plaster', { map: 'plaster', scale: 2.5 });
    D('brick', { map: 'brick', scale: 2.2 });
    D('brickRed', { map: 'brickRed', scale: 2.2 });
    D('tin', { map: 'tin', scale: 1.0 });
    D('metal', { map: 'metal', scale: 1.0 });
    D('grate', { map: 'grate', scale: 0.8 });
    D('crate', { map: 'crate', uvMode: 'face' });
    D('tiles', { map: 'tiles', scale: 0.8 });
    D('awning', { map: 'awning', scale: 1.6 });
    D('fence', { map: 'fence', scale: 1.0, alphaTest: 0.5, side: THREE.DoubleSide });
    D('hazard', { map: 'hazard', scale: 1 });
    D('door', { map: 'door' });
    D('ac', { map: 'ac', uvMode: 'face' });
    D('winLit', { map: 'winLit', emissive: true });
    D('winDark', { map: 'winDark' });
    D('lantern', { map: 'lantern', emissive: true });
    D('glow', { color: 0xffd890, emissive: true });
    D('lampRed', { color: 0xff4a30, emissive: true });
    D('lampGreen', { color: 0x60ffb0, emissive: true });
    D('lampOff', { color: 0x3a2a28 });
    D('neonRed', { color: 0xff3a48, emissive: true });
    D('neonTeal', { color: 0x40f0d8, emissive: true });
    D('neonGold', { color: 0xffc040, emissive: true });
    D('dark', { color: 0x1c1e26 });
    D('street', { color: 0x14161e, emissive: true });
    D('skyline', { map: 'skyline', scale: 6, emissive: true, color: 0x6a6a88 });
    // Area 3 textures (src/ps1/tex-rooftops.js)
    D('scaffold', { map: 'scaffoldWood', scale: 2.0 });
    D('steel', { map: 'craneSteel', scale: 1.6 });
    D('cedar', { map: 'waterTower', scale: 2.0 });
    D('duct', { map: 'acDuct', scale: 1.4 });
    D('tar', { map: 'roofTar', scale: 3.0 });
    D('hotelSign', { map: 'billboard1', emissive: true });
    D('cinemaSign', { map: 'billboard2', emissive: true });
    D('marquee', { map: 'marquee', emissive: true });

    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const M4 = () => new THREE.Matrix4();
    // map box: E e0..e1, N n0..n1, H h0..h1 -> W.box(e0, h0, -n1, e1, h1, -n0); north faces off, no grabs
    const B = (e0, e1, n0, n1, h0, h1, mat, o = {}) => W.box(e0, h0, -n1, e1, h1, -n0, mat, { ledge: false, ...o, faces: { nz: false, ...(o.faces || {}) } });
    const coarse = (seg, fn) => { const keep = W.seg; W.seg = seg; const r = fn(); W.seg = keep; return r; };
    const tgt = (name) => W.groupTarget(name);
    const edge = { occluder: false, ledge: false };       // invisible stops
    const lamp = (e, n, h, col, power, range, shadow = true) => W.light(e, h, -n, col, power, range, shadow);
    const WORK = [1.0, 0.72, 0.32], RED = [1.0, 0.32, 0.26], TEAL = [0.35, 0.95, 0.85], AMBER = [1.0, 0.66, 0.28], DAWN = [1.0, 0.62, 0.4];

    // walkable surfaces for the fall-zone grid: { e0, e1, n0, n1, top, column }
    const supports = [];
    // a building: roof slab + coarse body down to the street, one collider street..top
    const col = (e0, e1, n0, n1, top, o = {}) => {
      const lip = o.lip ?? 0.5, wall = o.wall || 'concrete', roof = o.roof || 'tar';
      const faces = { nz: false, ...(o.faces || {}) };
      B(e0, e1, n0, n1, top - lip, top, wall, { collide: false, tint: o.tint, group: o.group, faces: { ...faces, py: roof } });
      coarse(4, () => B(e0, e1, n0, n1, STREET, top - lip, wall, { collide: false, tint: o.bodyTint ?? o.tint ?? 0xb8b8c0, group: o.bodyGroup ?? o.group, faces: { ...faces, py: false } }));
      const c = W.collider(e0, STREET, -n1, e1, top, -n0, { ledge: !!o.ledge });
      if (o.walk !== false) supports.push({ e0, e1, n0, n1, top, column: true });
      return c;
    };
    // a floating walk surface (keeps its real bottom)
    const deck = (e0, e1, n0, n1, h0, h1, mat, o = {}) => {
      const c = B(e0, e1, n0, n1, h0, h1, mat, o);
      if (o.walk !== false && o.collide !== false) supports.push({ e0, e1, n0, n1, top: h1, column: false });
      return c;
    };
    // windows and neon on a south face at N n (quads nudged off the wall)
    const winS = (e, n, h, w = 1.4, hh = 1.2, mat = 'winLit', tint = 0xffffff, group) => W.quad(V(e, h, -n + 0.03), V(w, 0, 0), V(0, hh, 0), mat, tint, group ? tgt(group) : W.parts);
    const winRow = (e0, e1, n, h, step = 3, lit = 0.5, seed = 1) => {
      let s = seed;
      for (let e = e0 + 0.8; e + 1.4 < e1 - 0.4; e += step) { s = (s * 9301 + 49297) % 233280; winS(e, n, h, 1.4, 1.2, s / 233280 < lit ? 'winLit' : 'winDark'); }
    };

    // =====================================================================================
    // THE CITY BELOW AND AROUND (no colliders, coarse)
    // =====================================================================================
    coarse(12, () => B(-70, 70, -40, 90, STREET - 0.5, STREET, 'street', { collide: false, faces: { px: false, nx: false, pz: false } }));
    // (17 Dec: the street runs on further, so the summit's view down past the city's edge isn't empty)
    coarse(16, () => B(-170, 170, -120, 240, STREET - 0.6, STREET - 0.06, 'street', { collide: false, faces: { px: false, nx: false, pz: false, nz: false, ny: false } }));
    coarse(8, () => {
      // background blocks beyond the map: south faces (and the inner side faces) only
      const far = [[-80, -62, -60, 4, 16], [-80, -62, 10, 40, 22], [-80, -60, 46, 80, 26], [60, 80, -60, 2, 12], [62, 80, 8, 44, 20], [60, 80, 50, 84, 28],
        [-55, -38, 72, 90, 34], [-30, -10, 74, 92, 30], [16, 36, 74, 90, 36], [42, 58, 70, 88, 24], [-40, -20, -50, -30, 6], [20, 44, -52, -32, 8]];
      for (const [e0, e1, n0, n1, h0] of far) { const h = Math.min(h0, 14); B(e0, e1, n0, n1, STREET, h, 'skyline', { collide: false, faces: { py: false, px: e0 > 0 ? false : true, nx: e1 < 0 ? false : true } }); }   // (plan 24: none above 14 m)
      // lower neighbours that frame the playable roofs (no walking: well below and away)
      const near = [[-40, -36, -8, 30, -6], [36, 44, -8, 30, -4], [-12, 14, -20, -12, -8], [-40, -34, 34, 60, 2], [38, 46, 36, 62, 6], [-30, -18, 44, 62, 4], [18, 32, 46, 62, 8]];
      for (const [e0, e1, n0, n1, h] of near) B(e0, e1, n0, n1, STREET, h, 'concrete', { collide: false, tint: 0x6a6a80, faces: { py: 'tar' } });
    });
    // lit windows on those near blocks
    for (const [e0, e1, n, h] of [[-12, 14, -20, -11], [-12, 14, -20, -15], [-30, -18, 44, 0], [18, 32, 46, 4], [18, 32, 46, 0]]) winRow(e0, e1, n, h, 3.2, 0.55, e0 + n);

    // =====================================================================================
    // 01 LOW TENEMENTS (A1-A9)
    // =====================================================================================
    col(-5, 12, -8, 0, 0, { wall: 'plaster', tint: 0x9a8a80 });                                     // A1 lift hut roof
    // flush arrival hatch at A (decal) and the lift motor housing
    B(3.4, 5.6, -5.1, -2.9, 0, 0.02, 'metal', { collide: false, tint: 0x8a9298, faces: { px: false, nx: false, pz: false } });
    B(3.4, 5.6, -2.95, -2.9, 0.02, 0.03, 'hazard', { collide: false, faces: { px: false, nx: false, pz: false } });
    B(7.5, 11, -7.4, -4.6, 0, 2.2, 'tin', { tint: 0x8a8a90, faces: { py: 'metal' } });               // motor housing (off the route)
    B(9.6, 10.4, -4.62, -4.6, 1.4, 1.8, 'lampGreen', { collide: false, faces: { px: false, nx: false, py: false } });
    B(-4, -2, -2, 0, 0, 2.2, 'brick', { group: 'flue', tint: 0x9a7a6a, faces: { py: 'dark' } });     // A9 flue
    supports.push({ e0: -4, e1: -2, n0: -2, n1: 0, top: 2.2, column: true });
    winRow(-5, 12, -8, -2.2, 3, 0.6, 3);
    winRow(-5, 12, -8, -5.4, 3, 0.4, 7);
    // A2 alley cloth (bounce) on two poles and ropes to the walls
    B(2, 7, 0, 1.6, 0.85, 1, 'awning', { group: 'cloth', tag: 'awning', bounce: true, faces: { ny: 'awning' } });
    supports.push({ e0: 2, e1: 7, n0: 0, n1: 1.6, top: 1, column: false });
    for (const e of [2.05, 6.95]) B(e - 0.04, e + 0.04, 0.02, 0.1, -3, 1, 'metal', { group: 'cloth', collide: false });
    for (const e of [2.1, 6.9]) B(e - 0.02, e + 0.02, 1.55, 2.6, 0.98, 1.0, 'dark', { group: 'cloth', collide: false });
    // the alley itself: a lantern string across it (no collider) and a red neon down the tenement
    for (let e = -3; e < 12; e += 2.5) W.geom(new THREE.CylinderGeometry(0.18, 0.18, 0.3, 6, 1), 'lantern', M4().makeTranslation(e, 1.9, -1.3));
    B(-5, 12, 1.28, 1.32, 2.05, 2.08, 'dark', { collide: false, faces: { px: false, nx: false } });
    B(-1, -0.2, 2.56, 2.6, -2.5, 2.4, 'neonRed', { collide: false, faces: { px: false, nx: false, py: false } });
    B(9.5, 11.5, 2.56, 2.6, 0.2, 1.4, 'neonTeal', { collide: false, faces: { px: false, nx: false, py: false } });

    col(-6, 12, 2.6, 16, 3, { wall: 'brick', tint: 0xb89080 });                                     // A3 tenement
    winRow(-6, 12, 2.6, -1.5, 3, 0.55, 11);
    winRow(-6, 12, 2.6, -4.8, 3, 0.45, 13);
    // A4 AC duct (slide gap 1.2 from A3), on end legs, with its threshold stripe painted on the roof
    B(-6, 12, 6.5, 7.3, 4.2, 6.8, 'duct', { group: 'duct', faces: { ny: 'duct', py: 'metal' } });
    for (const e of [-5.9, 11.9]) B(e - 0.08, e + 0.08, 6.6, 7.2, 3, 4.2, 'metal', { group: 'duct', collide: false });
    B(-6, 12, 6.2, 6.5, 3, 3.012, 'hazard', { collide: false, faces: { px: false, nx: false, pz: false } });
    B(-6, 12, 7.3, 7.6, 3, 3.012, 'hazard', { collide: false, faces: { px: false, nx: false, pz: false } });
    // tenement roof furniture, off the fight floor (E -6..5, N 7.8..16) and the walk line E 4.5
    B(8.5, 11, 3.2, 5, 3, 4.1, 'ac', { faces: { py: 'metal' } });
    B(9.2, 10.2, 13.6, 14.6, 3, 4.6, 'brick', { tint: 0x8a6a5a, faces: { py: 'dark' } });
    B(-5.6, -4.6, 3.1, 4.4, 3, 4.4, 'brick', { tint: 0x8a6a5a, faces: { py: 'dark' } });

    col(12, 20, 8, 16, 3, { wall: 'plaster', tint: 0xa89888 });                                     // A5 east runup
    winRow(12, 20, 8, -1, 3, 0.5, 17);
    col(-18, -6, 8, 13, 3, { wall: 'plaster', tint: 0x9aa098 });                                    // A6 west runup
    winRow(-18, -6, 8, -1, 3, 0.5, 19);
    deck(20, 24, 9, 10.4, 2.8, 3, 'scaffold', { faces: { ny: 'scaffold' } });                       // A7 balcony board (fixed)
    col(24, 34, 3, 14, 3, { wall: 'brickRed', tint: 0xa88a7a });                                    // A8 balcony
    winRow(24, 34, 3, -1.2, 3, 0.6, 23);
    // balcony dressing: washing line posts on the east rim, a plant box
    for (const n of [5, 12]) B(33.6, 33.8, n, n + 0.2, 3, 4.8, 'metal', { collide: false });
    B(33.68, 33.72, 5.1, 12.1, 4.6, 4.62, 'dark', { collide: false, faces: { px: false, nx: false } });
    for (let n = 6; n < 12; n += 1.4) B(33.66, 33.74, n, n + 0.8, 3.9, 4.6, 'awning', { collide: false, tint: n % 2 ? 0xd8d0c8 : 0x8ab0d0 });
    B(25, 26.6, 3.4, 4.2, 3, 3.5, 'crate', { uvMode: 'face' });
    B(28, 31, 2.56, 2.6, 0.4, 1.6, 'neonGold', { collide: false, faces: { px: false, nx: false, py: false } });

    // =====================================================================================
    // 02 SCAFFOLD AND WALL-KICK TOWER (E1-E15)
    // =====================================================================================
    B(12, 20, 13, 16, 3, 4.2, 'scaffold', { faces: { py: 'scaffold' } });                         // E1 launch (on A5)
    supports.push({ e0: 12, e1: 20, n0: 13, n1: 16, top: 4.2, column: true });
    // (18 Dec, the user: "This part of the map needs a good overhaul. It directs me to that direction but I cannot jump to this
    // area") the way up used to be a 1.2 m hop at the very edge of his jump, three boards that fell if he stood still, and a bare
    // 2.6 m wall to grab. Now one bamboo stairway, 4 m wide, runs from the roof to the scaffold: he just runs up.
    const ST = { e0: 14.5, e1: 18.5 };
    const flight = (n0, n1, h0, h1, floating) => {
      const k = Math.round((h1 - h0) / 0.2);
      for (let i = 0; i < k; i++) {
        const a = n0 + (n1 - n0) * i / k, b = n0 + (n1 - n0) * (i + 1) / k, top = h0 + (h1 - h0) * (i + 1) / k;
        const solid = !floating || a >= 21.9;   // (over the landing the steps are solid down to it: no room to lose him under them)
        B(ST.e0, ST.e1, a, b + (floating ? 0.12 : 0), solid ? h0 : top - 0.34, top, 'scaffold', { tint: i % 2 ? 0xe8d8b8 : 0xc8b490, faces: { nz: false, ny: solid ? false : 'scaffold', pz: 'scaffold' } });
        B(ST.e0, ST.e1, a - 0.012, a, top - 0.06, top, 'paint3', { collide: false, faces: { px: false, nx: false, ny: false } });   // the edge of each step
        supports.push({ e0: ST.e0, e1: ST.e1, n0: a, n1: b, top, column: !floating });
      }
    };
    D('paint3', { color: 0xf0c850 });
    flight(11.2, 13, 3, 4.2, false);                                                                // roof -> E1
    deck(ST.e0, ST.e1, 16, 19, 4, 4.2, 'scaffold', { faces: { nz: false, ny: 'scaffold' } });      // the walkway
    flight(19, 24, 4.2, 6.8, true);                                                                 // the walkway -> the scaffold roof
    // the frame: bamboo poles, two rails each side (a low curb stops him running off; he can still jump it), lanterns on the poles
    const BAM = { collide: false, tint: 0xc8b060 };
    const up = (n) => (n <= 19 ? 4.2 : Math.min(6.8, 4.2 + (n - 19) / 5 * 2.6));
    for (const e of [ST.e0 - 0.12, ST.e1 + 0.12]) {
      for (const n of [16.1, 17.6, 19.1, 20.7, 22.3, 23.9]) { B(e - 0.06, e + 0.06, n - 0.06, n + 0.06, STREET + 14, up(n) + 1.15, 'metal', BAM); if (Math.round(n * 10) % 2 === 0) W.geom(new THREE.SphereGeometry(0.17, 7, 5), 'lantern', M4().makeTranslation(e, up(n) + 1.32, -n), 0xffffff); }
      for (let n = 16.1; n < 23.8; n += 0.8) for (const h of [0.5, 0.95]) { const h0 = up(n + 0.4) + h; B(e - 0.035, e + 0.035, n, n + 0.82, h0 - 0.035, h0 + 0.035, 'metal', BAM); }
      for (let n = 16; n < 24; n += 1) W.collider(e - 0.06, up(n), -(n + 1), e + 0.06, up(n + 1) + 0.75, -n, { ledge: false, occluder: false });
    }
    // painted arrows on the launch deck and the walkway: this way up
    for (const n of [13.9, 15.1, 17.4]) for (const sx of [-1, 1]) W.geom(new THREE.BoxGeometry(0.95, 0.012, 0.2), 'paint3', M4().makeRotationY(-sx * 0.62).setPosition(16.5 + sx * 0.36, 4.208, -n), 0xffffff);
    W.light(16.5, 8.4, -21.6, [1.0, 0.72, 0.42], 1.2, 8);
    col(12, 20, 22, 24, 4.2, { wall: 'scaffold', roof: 'scaffold', tint: 0xb8a890, bodyTint: 0x8a8070 });   // E5 landing
    col(12, 30, 24, 33, 6.8, { wall: 'concrete', roof: 'scaffold', tint: 0xa8a090, ledge: true });         // E6 scaffold roof (ledge S)
    // scaffold poles and a hazard lip on E6's south face, so the grab edge reads
    B(12, 20, 23.96, 24, 6.55, 6.8, 'hazard', { collide: false, faces: { px: false, nx: false, py: false } });
    for (let e = 12.3; e < 30; e += 2.9) B(e - 0.06, e + 0.06, 23.9, 24.02, 0.8, 7.6, 'metal', { collide: false, tint: 0x8a7a5a });
    for (const h of [2.2, 4.6]) B(12, 30, 23.88, 23.94, h, h + 0.1, 'metal', { collide: false, tint: 0x8a7a5a, faces: { py: false } });
    winRow(12, 30, 22, -2, 3.2, 0.5, 29);
    // E7 return gallery (floating, on posts), L1 hangs on its west face
    deck(20, 23, 14, 24, 6.5, 6.8, 'grate', { group: 'gallery', faces: { ny: 'grate', py: 'scaffold' } });
    for (const n of [14.2, 19, 23.8]) for (const e of [20.15, 22.85]) B(e - 0.06, e + 0.06, n - 0.06, n + 0.06, STREET + 14, 6.5, 'metal', { group: 'gallery', collide: false, tint: 0x8a7a5a });
    B(22.9, 23, 14, 24, 6.8, 7.8, 'metal', { group: 'gallery', collide: false, tint: 0x8a7a5a, faces: { py: false, nx: false } });   // east rail (visual)
    // the brick shaft: E8 and E9 (kick walls, lips grabbable), E10 floor, E11 crown, E15 escape lip
    const KICK = { wall: 'brick', roof: 'tar', tint: 0xb07868, ledge: true };
    col(14, 18, 33, 37, 12, KICK).wallrun = ['pz'];                                                 // E8 brick W (plan 02: wall run from E6)
    col(20.6, 24, 33, 37, 12, KICK).wallrun = ['pz'];                                               // E9 brick E (plan 02: wall run from E6)
    col(18, 20.6, 33, 37, 6.8, { wall: 'brick', roof: 'tar', tint: 0x8a6a5a });                     // E10 shaft floor
    B(17.95, 18, 33.2, 36.8, 7.2, 11.6, 'hazard', { collide: false, faces: { nx: false, pz: false, py: false } });
    B(20.6, 20.65, 33.2, 36.8, 7.2, 11.6, 'hazard', { collide: false, faces: { px: false, pz: false, py: false } });
    col(12, 26, 37, 41, 12, { wall: 'concrete', roof: 'tar', tint: 0x9a98a0 });                     // E11 crown
    col(24, 26, 33, 37, 12, { wall: 'brick', roof: 'tar', tint: 0x9a7068 });                        // E15 escape lip (L3 on its south face)
    B(24, 26, 32.96, 33, 11.6, 12, 'hazard', { collide: false, faces: { px: false, nx: false, py: false } });
    winRow(14, 24, 33, 2, 3.2, 0.5, 31);
    // E12 cinema board (floating, on two legs) and E13 sign walk behind it
    B(26, 34, 36.5, 37, 11.5, 15.5, 'metal', { group: 'cinemaBoard', tint: 0x2a3a3a, faces: { pz: 'cinemaSign', py: 'metal' }, uvMode: 'face' });
    for (const e of [27, 33]) B(e - 0.1, e + 0.1, 36.6, 36.9, STREET + 20, 11.5, 'metal', { group: 'cinemaBoard', collide: false, tint: 0x5a5a60 });
    deck(26, 34, 37, 38.4, 11.8, 12, 'grate', { group: 'signWalk', faces: { ny: 'grate' } });
    B(26, 34, 38.36, 38.4, 12, 13, 'metal', { group: 'signWalk', collide: false, tint: 0x6a6a70, faces: { py: false, px: false, nx: false } });
    deck(9, 12, 38, 39.6, 11.75, 12, 'scaffold', { faces: { ny: 'scaffold' } });                     // E14 east bridge (fixed)

    // =====================================================================================
    // 03 HOTEL AND WATER TOWER (W1-W10)
    // =====================================================================================
    col(-18, -10, 13, 16, 4.2, { wall: 'plaster', tint: 0xb0a090 });                                // W1 hotel step
    col(-27, -12, 16, 26, 7, { wall: 'plaster', tint: 0xc0a088, ledge: true });                     // W2 hotel roof (ledge S)
    B(-18, -12, 15.96, 16, 6.75, 7, 'hazard', { collide: false, faces: { px: false, nx: false, py: false } });
    winRow(-27, -12, 16, 2.5, 3, 0.55, 37);
    winRow(-27, -12, 16, -0.8, 3, 0.65, 39);
    winRow(-18, -10, 13, 0.6, 2.6, 0.6, 41);
    // vertical hotel neon down the south face
    B(-26.6, -25.8, 15.96, 16, -6, 5.6, 'neonRed', { collide: false, faces: { px: false, nx: false, py: false } });
    col(-21, -15, 26, 32, 12, { wall: 'cedar', roof: 'tar', tint: 0xc8a888, bodyTint: 0x8a8a90 });    // W3 cedar tank
    W.ladder(-18, -26 + 0.08, 0, 1, 7, 12, V(-18, 12, -26.7));                                      // L2 (permanent)
    col(-21, -17, 32, 40, 12, { wall: 'concrete', roof: 'tar', tint: 0x9a98a0 });                   // W4 tank walk
    deck(-17, -9, 38, 39.6, 11.75, 12, 'scaffold', { faces: { ny: 'scaffold' } });                   // W5 west bridge (fixed)
    // W6 hotel board on W2's north rim
    B(-26, -22, 25.5, 26, 7, 11, 'metal', { group: 'hotelSign', tint: 0x3a1a1a, faces: { pz: 'hotelSign', py: 'metal' }, uvMode: 'face' });
    // W7 canvas (bounce) on poles, W8 lone pier, W9 catch shelf, W10 return plank
    B(-29, -27, 20, 24, 7.85, 8, 'awning', { group: 'canvas', tag: 'awning', bounce: true, tint: 0xd8c0a0, faces: { ny: 'awning' } });
    supports.push({ e0: -29, e1: -27, n0: 20, n1: 24, top: 8, column: false });
    for (const n of [20.1, 23.9]) B(-28.95 - 0.04, -28.95 + 0.04, n - 0.04, n + 0.04, STREET + 18, 7.85, 'metal', { group: 'canvas', collide: false });
    col(-33, -30, 20, 24, 10, { wall: 'brick', roof: 'tar', tint: 0x9a8070 });                      // W8 lone pier
    col(-33, -30, 16, 19, 7, { wall: 'concrete', roof: 'tar', tint: 0x8a8a90 });                    // W9 catch shelf
    deck(-30, -27, 17, 18.5, 6.8, 7, 'scaffold', { faces: { ny: 'scaffold' } });                     // W10 return plank (fixed)
    // hotel roof chairs and a satellite dish (off the fight floor E -27..-17, N 16.5..25)
    B(-15.6, -14.6, 17, 18, 7, 7.5, 'crate', { uvMode: 'face' });
    B(-13.2, -12.4, 17.2, 18, 7, 8.4, 'metal', { tint: 0x8a9098 });

    // =====================================================================================
    // GAUNTLET TERRACE (T1, T2) and the crane lift T3
    // =====================================================================================
    col(-9, 9, 29, 40, 12, { wall: 'concrete', roof: 'tiles', tint: 0xa0a0a8 });                    // T1 terrace
    B(5, 8, 30, 33, 12, 13.1, 'ac', { group: 'acBox', faces: { py: 'metal' } });                     // T2 AC box
    supports.push({ e0: 5, e1: 8, n0: 30, n1: 33, top: 13.1, column: true });
    winRow(-9, 9, 29, 6, 3, 0.55, 43);
    winRow(-9, 9, 29, 2.6, 3, 0.45, 47);
    B(-7, 7, 28.96, 29, 7.4, 9.0, 'neonTeal', { collide: false, faces: { px: false, nx: false, py: false } });
    // the lift's guide masts (either side of the shaft, clear of the 1.5 m hand-offs), and the
    // indicator: two halves, one lit per broken generator
    for (const e of [-2.6, 2.4]) B(e, e + 0.2, 41.6, 45.4, STREET + 26, 20.2, 'steel', { collide: false, tint: 0xd8b048 });   // (no crossbar: it hid the rider)
    B(2.7, 3.3, 39.6, 39.9, 12, 13.4, 'metal', { tint: 0x5a5e66 });                                  // indicator post
    B(2.62, 3.38, 39.56, 39.6, 13.4, 14.2, 'dark', { collide: false, faces: { px: false, nx: false } });
    B(2.66, 2.98, 39.52, 39.56, 13.5, 14.1, 'lampOff', { collide: false, faces: { px: false, nx: false, py: false } });
    B(3.02, 3.34, 39.52, 39.56, 13.5, 14.1, 'lampOff', { collide: false, faces: { px: false, nx: false, py: false } });
    B(2.66, 2.98, 39.5, 39.52, 13.5, 14.1, 'lampGreen', { group: 'indG1', collide: false, faces: { px: false, nx: false, py: false } });
    B(3.02, 3.34, 39.5, 39.52, 13.5, 14.1, 'lampGreen', { group: 'indG2', collide: false, faces: { px: false, nx: false, py: false } });
    B(-2, 2, 39.96, 40, 11.88, 12, 'hazard', { collide: false, faces: { px: false, nx: false, py: false } });
    const lift = makeLift(W);
    supports.push({ e0: -2, e1: 2, n0: 41.5, n1: 45.5, top: 12, column: false });
    // (17 Dec, review 2: the 1.5 m gaps onto and off the lift read as a walk, and a missed jump fell 24 m back to C5)
    // steel lips close them to 0.2 m (the lift still rises between them), hazard-striped at their ends
    B(-2, 2, 40, 41.3, 11.7, 12, 'grate', { tint: 0x8a8a90, faces: { py: 'grate' } });
    B(-2, 2, 45.7, 47, 16.2, 16.5, 'grate', { tint: 0x8a8a90, faces: { py: 'grate' } });
    B(-2, 2, 41.26, 41.3, 11.95, 12.02, 'hazard', { collide: false, faces: { px: false, nx: false, py: false } });
    supports.push({ e0: -2, e1: 2, n0: 40, n1: 41.3, top: 12, column: false }, { e0: -2, e1: 2, n0: 45.7, n1: 47, top: 16.5, column: false });

    // =====================================================================================
    // 04 CRANE SUMMIT (D1-D18)
    // =====================================================================================
    col(-14, 14, 47, 65, 16.5, { wall: 'concrete', roof: 'grate', tint: 0x9a9aa0, lip: 0.5 });       // D1 steel deck
    B(-14, 14, 46.96, 47, 15.6, 16.5, 'steel', { collide: false, tint: 0xd8b048, faces: { px: false, nx: false, py: false } });
    // kerbs (0.3 m) with invisible stops above them, so Kai and his knockback stay on the deck
    const kerb = (e0, e1, n0, n1) => {
      B(e0, e1, n0, n1, 16.5, 16.8, 'steel', { tint: 0xe0b848 });
      W.collider(e0, 16.8, -n1, e1, 18.4, -n0, edge);
      // (15 Dec) a see-through fence on the south kerbs (the side the camera looks over), so the stop shows
      if (n1 - n0 < 0.5 && n0 < 50) edgeFence(W, e0, e1, -n0, 16.8, 1.5);
    };
    kerb(-14, -13.7, 47, 65);   // D2
    kerb(-13.7, -2, 47, 47.3);  // D3
    kerb(2, 13.7, 47, 47.3);    // D18
    kerb(-13.7, 13.7, 64.7, 65); // D4
    kerb(13.7, 14, 47, 53);     // D5
    kerb(13.7, 14, 57, 65);     // D6
    // the boarding notch (E -2..2): open, except during the duel (knockback clamp)
    const notch = W.collider(-2, 16.4, -47.3, 2, 18.4, -46.9, { ...edge, active: false });
    // painted court lines (20 x 14) and the notch stripe
    for (const [e0, e1, n0, n1] of [[-10, 10, 48, 48.15], [-10, 10, 61.85, 62], [-10, -9.85, 48, 62], [9.85, 10, 48, 62]]) {
      B(e0, e1, n0, n1, 16.5, 16.512, 'neonGold', { collide: false, faces: { px: false, nx: false, pz: false } });
    }
    B(-2, 2, 47.05, 47.4, 16.5, 16.512, 'hazard', { collide: false, faces: { px: false, nx: false, pz: false } });
    // D11/D12 beams, D13 header, D14 marquee, D15/D16 lamps (the north service strip)
    B(-9, -8, 63, 64, 16.5, 19.3, 'steel', { group: 'beams', tint: 0xd8b048 });                      // D11
    B(8, 9, 63, 64, 16.5, 19.3, 'steel', { group: 'beams', tint: 0xd8b048 });                        // D12
    B(-9, 9, 63, 64, 19.3, 19.65, 'steel', { group: 'header', tint: 0xd8b048 });                     // D13
    B(-6, 6, 62.7, 63, 17.1, 19.3, 'metal', { group: 'marquee', tint: 0x3a2a20, faces: { pz: 'marquee' }, uvMode: 'face' });   // D14
    B(-10, -9, 63, 64, 18.5, 19.25, 'glow', { group: 'marquee', faces: { ny: 'glow' } });            // D15
    B(9, 10, 63, 64, 18.5, 19.25, 'glow', { group: 'marquee', faces: { ny: 'glow' } });              // D16
    // D17 crane cab (ledge W) on its mast, with a jib reaching east over the city
    col(14, 19, 53, 57, 18.9, { wall: 'steel', roof: 'metal', tint: 0xd8b048, lip: 2.4, ledge: true, bodyTint: 0xa88838, group: 'cab' });
    W.quad(V(14.6, 17.2, -52.97), V(3.8, 0, 0), V(0, 1.2, 0), 'winLit', 0xffd8a0, tgt('cab'));
    coarse(4, () => B(19, 40, 54.2, 55.8, 19.4, 20.4, 'steel', { collide: false, tint: 0xd8b048 }));
    B(36, 37, 54.6, 55.4, 12, 19.4, 'dark', { collide: false });
    winRow(-14, 14, 47, 9, 3.2, 0.5, 53);
    winRow(-14, 14, 47, 5, 3.2, 0.5, 59);

    // =====================================================================================
    // BREAKABLES (the four summit cases), GENERATORS G1 and G2
    // =====================================================================================
    const crate = (e0, e1, n0, n1, h0, h1, tint = 0xffffff) => B(e0, e1, n0, n1, h0, h1, 'crate', { dynamic: true, kind: 'crate', ledge: false, tint });
    const caseSW = crate(-13, -11, 48, 50, 16.5, 17.7, 0xf0d8a0);   // D7 (bun H4)
    const caseSE = crate(11, 13, 48, 50, 16.5, 17.7, 0xd8c8b0);     // D8
    const caseNW = crate(-13, -11, 62, 64, 16.5, 17.7, 0xd8c8b0);   // D9
    const caseNE = crate(11, 13, 62, 64, 16.5, 17.7, 0xf0d8a0);     // D10 (bun H5)
    // generators: hit triggers, not solid (nonblocking actors); a status lamp each
    const gen = (e, n, h, id) => {
      const g = W.box(e - 0.6, h, -n - 0.5, e + 0.6, h + 1.3, -n + 0.5, 'metal', { dynamic: true, kind: 'generator', tint: 0x7a9a6a, ledge: false });
      g.collider.active = false;
      g.id = id;
      B(e - 0.15, e + 0.15, n - 0.54, n - 0.5, h + 0.9, h + 1.15, 'lampRed', { group: id + 'Lamp', collide: false, faces: { px: false, nx: false, py: false } });
      B(e - 0.5, e + 0.5, n - 0.54, n - 0.5, h + 0.2, h + 0.3, 'hazard', { collide: false, faces: { px: false, nx: false, py: false } });
      return g;
    };
    const G1 = gen(14, 31, 6.8, 'g1');
    const G2 = gen(-14, 24, 7, 'g2');

    // kick-down ladders: K1 (= L1) on E7's west face, auto on G1; K3 (= L3) on E15's south face, used from E15
    const K1 = W.shortcutLadder(20 - 0.08, -15, -1, 0, 4.2, 6.8, V(20.7, 6.8, -15), 'K1');
    const K3 = W.shortcutLadder(25, -33 + 0.08, 0, 1, 6.8, 12, V(25, 12, -33.7), 'K3');

    // =====================================================================================
    // LIGHTS (baked): work lamps, sign glows, summit floodlights
    // =====================================================================================
    lamp(4.5, -4, 3.2, WORK, 1.1, 9);                       // lift hatch
    lamp(4.5, 1.4, 1.8, RED, 1.2, 7, false);                // alley neon
    lamp(-1, 12, 5.6, WORK, 1.3, 10);                       // tenement
    lamp(8, 13.5, 5.6, WORK, 1.1, 9);
    lamp(-13, 10.5, 5.2, WORK, 1.0, 8);                     // west runup
    lamp(16.5, 15, 6.6, WORK, 1.3, 9);                      // C2 launch
    lamp(29, 8.5, 5.4, TEAL, 1.1, 9);                       // balcony
    lamp(17, 22.5, 7.6, WORK, 1.2, 9);                      // landing / boards
    lamp(17.5, 28.5, 9.4, WORK, 1.3, 11);                   // scaffold roof
    lamp(26.5, 29, 9.4, WORK, 1.2, 10);
    lamp(19.3, 35, 10.5, TEAL, 1.1, 8, false);              // shaft
    lamp(19, 39, 14.6, WORK, 1.2, 11);                      // crown
    lamp(30, 35.8, 13.5, AMBER, 1.2, 8, false);             // cinema board glow
    lamp(-16, 19, 9.6, WORK, 1.2, 10);                      // hotel
    lamp(-23.5, 21.5, 9.6, WORK, 1.1, 10);
    lamp(-24, 24.8, 9.2, RED, 1.1, 7, false);               // hotel sign glow
    lamp(-31.5, 21, 12.2, AMBER, 0.9, 6);                   // lone pier
    lamp(-19, 34.5, 14.6, WORK, 1.2, 11);                   // tank walk
    lamp(-4, 33.5, 14.8, WORK, 1.3, 12);                    // terrace
    lamp(4, 37, 14.8, WORK, 1.1, 10);
    lamp(0, 43.5, 14.4, [0.5, 1.0, 0.75], 0.9, 6, false);   // lift
    lamp(-9, 51, 21.5, DAWN, 1.5, 15);                      // summit floodlights
    lamp(9, 51, 21.5, DAWN, 1.5, 15);
    lamp(0, 61.5, 18.8, DAWN, 1.4, 12);                     // marquee
    lamp(16.5, 55, 21, WORK, 1.0, 8);                       // cab

    // =====================================================================================
    // CAMERA ZONES
    // =====================================================================================
    W.zone(-40, -70, 40, 12, -30, 40, { dist: 9.2, pitch: 38 });            // everywhere
    W.zone(-7, -16.5, 12.5, -6, 2, 6, { dist: 8.8, pitch: 40 });           // tenement fight floor
    W.zone(17, -37.2, 21.6, -32.4, 6.3, 12.6, { dist: 9.4, pitch: 32 });   // the wall-kick shaft
    W.zone(-3.5, -47.2, 3.5, -39.5, 11, 17.4, { dist: 9.8, pitch: 36 });   // the lift
    W.zone(-15, -66, 20, -46.8, 15.5, 22, { dist: 11.0, pitch: 42 });      // summit deck

    // plan 23: the cage over generator two (Hook's crane drops its hook on it) and the crane's mast
    // (see-through mesh: Kai can walk behind it on the roof's north strip and stay in view)
    const g2cage = W.box(-14.95, 7, -24.95, -13.05, 8.8, -23.05, 'fence', { dynamic: true, kind: 'cage', ledge: false, occluder: false });
    // (on the roof's north edge: anything that tall south of where Kai walks would hide him from the camera)
    W.box(-27.7, 7, -26.9, -27.1, 13.3, -26.3, 'metal', { tint: 0x8a7a5a, ledge: false });            // the mast
    W.box(-28.1, 11.0, -27.4, -26.7, 12.4, -25.8, 'metal', { tint: 0xd8a830, ledge: false, collide: false });   // the cab (Hook sits in it)
    if (!W.mats.plain) W.defineMat('plain', { color: 0xffffff });   // plan 18: tinted model parts
    // ---------- plan 18: the laundry trolley, a cart on a cable from the low tenement to the balcony ----------
    // starts when Kai stands on it, 3 m/s, waits 2 s at the far end and comes back
    const TROLLEY = W.platform(12.2, 2.75, -5.6, 13.6, 3.0, -4.4, 'metal', { axis: 'x', travel: 10.2, speed: 3, hold: 1, holdEnd: 2, startOnBoard: true });
    W.platformDecor(TROLLEY, [
      [12.2, 3.0, -5.6, 13.6, 3.25, -5.5, 'metal', 0x8a7a5a], [12.2, 3.0, -4.5, 13.6, 3.25, -4.4, 'metal', 0x8a7a5a],   // side rails
      [12.85, 3.0, -5.05, 12.95, 5.1, -4.95, 'metal', 0x606870],                                                           // hanger
      [12.4, 3.0, -5.4, 13.4, 3.6, -4.6, 'plain', 0xe0d8c8],                                                               // a laundry bundle
    ]);
    B(12, 24, 4.95, 5.05, 5.1, 5.18, 'metal', { tint: 0x404850, collide: false, faces: { py: false } });   // the cable

    // ---------- plan 16: the bamboo scaffold on the central block's south face (N 29): from the scaffold roof
    // (E6, 6.8) west to above the hotel roof's north-east corner, where a jump south lands on the hotel roof.
    // A low annexe roof (3 m) under it with crash mattresses catches a fall, and a ladder takes Kai back up to
    // E6; backing walls fill the face east and west of the block ----------
    B(9, 12, 29, 29.4, 3, 11.5, 'brick', { tint: 0x9a7068, ledge: false });
    B(-15, -9, 29, 29.4, 3, 11.5, 'brick', { tint: 0x9a7068, ledge: false });
    const SC = W.scaffold(12, -14, -29, 6.8, { id: 'bambooRun', floorY: 3, key: 'scaffold', gaps: [7], bars: [4], buckets: [10], depth: 1.1 });
    // the corner bay at the end turns south to the hotel roof's edge (a 0.2 m step up onto it; it falls about a
    // second after the last bay: the turn takes time)
    SC.corner = W.plank(-13.98, 6.68, -27.88, -12.02, 6.8, -26.06, 'scaffold', { chain: 'bambooRun', order: 14, collapseDelay: 0.15, tint: 0xc8b070 });
    for (const [e, n] of [[-13.94, 26.12], [-12.06, 26.12]]) B(e - 0.04, e + 0.04, n - 0.04, n + 0.04, 3, 10.6, 'metal', { collide: false, tint: 0xb8a060 });
    col(-15, 12, 26, 29, 3, { wall: 'concrete', roof: 'tar', tint: 0x8a8a90 });   // the annexe roof
    W.ladder(12 - 0.08, -26.5, -1, 0, 3, 6.8, V(12.7, 6.8, -26.5));                  // up E6's west face
    for (const [e, n] of [[6, 27], [0, 27], [-6, 27]]) W.bouncer('mattress', e, 3, -n, { stack: 2 });
    ensureMats(W);
    for (const s of SC.buckets) { const bk = W.breakable('bucket', BKINDS.bucket, s.x, s.y, s.z, { drop: 'none' }); bk.scaffoldBay = SC.bays[s.bay]; }

    // ---------- plan 15: daredevil spots (src/game/spots/defs.js) ----------
    const spotRefs = buildSpots(W, '3');
    // plan 20: toys: vending machines on the tenement roof and the hotel roof, a trolley on the long tenement roof
    W.toy('vending', 4.5, 3, 15.6); W.toy('vending', -15.9, 7, 25.6); W.toy('trolley', -4, 3, 11);
    // plan 27: side jobs: four fallen lanterns for four hooks along the tenement roof; three gongs on three roofs
    W.giver('lantern', 3.0, 3, 15.4, { look: 'lanternLady' }); W.giver('gong', -5.4, 3, 15.4, { look: 'gongKeeper' });
    W.jobSpots = { lanterns: [[-4, 9, 3], [1, 10, 3], [5, 8.5, 3], [9, 11, 3]], hooks: [[-4.5, 15.75, 3], [-1.5, 15.75, 3], [1.5, 15.75, 3], [7.5, 15.75, 3]] };
    W.toy('gong', 10.5, 3, 15.75, { jobGong: true }); W.toy('gong', 30, 3, 13.6, { jobGong: true }); W.toy('gong', 15.5, 6.8, 32.75, { jobGong: true });   // (against the E14-18 block: clear of the old route to the E10 shaft)

    // ---------- plan 12: two festival drums on the hotel roof (north part, well away from Hook's clamps
    // over N 20) ----------
    W.bouncer('drum', -22.5, 7, -24.2);
    W.bouncer('drum', -20, 7, -24.2, { tint: 0xd8b048 });

    // ---------- plan 14: a zip line from the hotel roof's south edge east-south-east down to the low
    // tenements (A-roof, 3): the fast way round from the dead west side ----------
    W.zip(-24, 9.4, -15.6, -13, 5.5, -10.4, { id: 'hotelZip', washing: 3 });
    B(-13.1, -12.9, 10.3, 10.5, 3, 5.8, 'metal', { collide: false, tint: 0x5a5e66 });
    B(-24.1, -23.9, 15.95, 16.15, 7, 9.7, 'metal', { collide: false, tint: 0x5a5e66 });

    // ---------- plan 13: two bars along the high west bridge (W5): a swing line above it, the bridge
    // below as the safe spot for a bad let-go ----------
    for (const e of [-14.6, -10.6]) {
      W.pole(e, 14.4, -37.6, e, -40.0, { id: `bridgeBar${e}` });
      B(e - 0.06, e + 0.06, 39.9, 40.02, 12, 14.4, 'metal', { collide: false, tint: 0x8a7a5a });   // an upright on the north side
    }

    // (plan 31, 15 Dec: every wall can be climbed and run, src/world/wallruns.js; the user: "open everything", so no walls are closed)
    W.areaKey = '3';   // (build step 29: the wall dresser dresses what the play camera sees near this area's main path)
    W.finalize(scene);
    // K1 and K3 stay out of the ladder list until they are kicked down
    for (const sc of [K1, K3]) W.ladders.splice(W.ladders.indexOf(sc.ladder), 1);

    // =====================================================================================
    // FALLS AND RING-OUTS
    // =====================================================================================
    const zones = fallZonesFromSupports(supports);
    for (const z of zones) W.fallZone(z.e0, -z.n1, z.e1, -z.n0, z.thr);
    // ring-out edges (answer section 2): thugs knocked off here are out
    const ring = (e0, e1, n0, n1, yMax) => W.ringOut(e0, -n1, e1, -n0, yMax);
    ring(-10, -6.1, 13.1, 16.5, 2.4);     // A3 west, above N 13
    ring(34.1, 38, 3, 14, 2.4);           // A8 east
    ring(30.1, 34, 24, 32.6, 6.2);        // E6 east
    ring(-31, -27.1, 16, 26, 6.4);        // W2 west
    ring(-9, 9, 25, 28.9, 11.4);          // T1 south

    // =====================================================================================
    // CUTAWAYS: named groups hidden while Kai is where they would block the view
    // =====================================================================================
    const GM = W.groupMeshes;
    const N = (p) => -p.z;
    const inR = (p, e0, e1, n0, n1) => p.x >= e0 && p.x <= e1 && N(p) >= n0 && N(p) <= n1;
    const cutaways = [
      { group: GM.cloth, hide: (p) => inR(p, 1.5, 7.5, -0.2, 2.6) && p.y < -0.3 },          // only from below
      { group: GM.girderCrane, hide: (p) => inR(p, 26, 33, 30.6, 34) && p.y < 15 },         // plan 15: the girder crane's mast
      { group: GM.flue, hide: (p) => inR(p, -5, -1, 0, 3) && p.y < 3 },
      // the duct: from the slide entry until the camera clears its north edge (its stripes stay)
      { group: GM.duct, hide: (p) => inR(p, -6.6, 12.6, 5.6, 13.2) && p.y < 5 },
      // E7 beside the L1 climb
      { group: GM.gallery, hide: (p) => (inR(p, 18.4, 20.4, 13, 16.6) && p.y > 3.9 && p.y < 6.6) || (inR(p, 19, 24, 12, 24.5) && p.y < 6.4) },
      { group: GM.cinemaBoard, hide: (p) => inR(p, 25.4, 35, 36.9, 39.5) && p.y > 11 },
      { group: GM.signWalk, hide: (p) => inR(p, 25, 35, 36, 38.6) && p.y < 11.6 },        // only from below
      { group: GM.hotelSign, hide: (p) => (spotRefs.sign && spotRefs.sign.smashed) || (inR(p, -27.6, -20.4, 25.9, 29) && p.y < 11) },     // behind the sign (plan 15: and gone once smashed)
      { group: GM.canvas, hide: (p) => inR(p, -30, -26, 19.4, 24.6) && p.y < 6.4 },         // only from below
      { group: GM.acBox, hide: (p) => inR(p, 4, 9, 33, 37) && p.y < 13 },
      { group: GM.marquee, hide: (p) => inR(p, -11, 11, 62.6, 65.5) && p.y > 15.5 },
      { group: GM.header, hide: (p) => inR(p, -10, 10, 62.6, 65.5) && p.y > 15.5 },
      { group: GM.beams, hide: (p) => inR(p, -10.5, 10.5, 62.4, 65.5) && p.y > 15.5 },
      // the corner cases: hidden while Kai is just north of one
      ...[caseSW, caseSE, caseNW, caseNE].map((c) => ({ group: c.mesh, hide: (p) => c.broken || p.x > c.collider.minX - 1 && p.x < c.collider.maxX + 1 && N(p) > -c.collider.minZ && N(p) < -c.collider.minZ + 2.6 && p.y > 15.5 && p.y < 17.6 })),
    ];

    // =====================================================================================
    // POINTS (answer.md section 5), in game numbers
    // =====================================================================================
    const P = (e, n, h) => ({ x: e, y: h, z: -n });
    // checkpoints: main saves C1, C3, C5; the other five are local retry points.
    // lane: entering it saves that checkpoint again (answer: "save again on entering the approach lane")
    const cp = (id, e, n, h, label, main, lane) => Object.assign(W.checkpoint(id, e, h, -n, Math.PI, label), { main, lane });
    const cps = [
      cp('C1', 4.5, -4, 0, 'LIFT HATCH', true, { e0: -5, e1: 12, n0: -8, n1: -0.4, h: 0 }),
      cp('C6', 10, 10, 3, 'TENEMENT FORK', false, { e0: -6, e1: -4.5, n0: 8, n1: 13, h: 3 }),
      cp('C2', 16.5, 14.5, 4.2, 'SCAFFOLD STAIRS', false, { e0: 15, e1: 18, n0: 15, n1: 16, h: 4.2 }),
      cp('C3', 16, 25, 6.8, 'SCAFFOLD ROOF', true, { e0: 18, e1: 20.6, n0: 32, n1: 33.4, h: 6.8 }),
      cp('C4', -16, 17, 7, 'HOTEL ROOF', false, { e0: -27, e1: -25, n0: 20, n1: 24, h: 7 }),
      cp('C7', 22, 39, 12, 'CINEMA CROWN', false, { e0: 24.5, e1: 26, n0: 37, n1: 38.4, h: 12 }),
      cp('C8', -19, 36, 12, 'TANK WALK', false, { e0: -17.5, e1: -16, n0: 38, n1: 39.6, h: 12 }),
      cp('C5', 0, 39, 12, 'CRANE LIFT', true, { e0: -2, e1: 2, n0: 38.4, n1: 40, h: 12 }),
    ];
    // seals: H is foot level, except S1 and S3 whose H is the seal's centre (airborne, swept test)
    const sealDefs = [
      ['S1', 4.5, 2, 3.55, 'ALLEY ARC', 0.8],
      ['S2', 32, 12, 3, 'BALCONY'],
      ['S3', 19.3, 35, 9.5, 'BRICK SHAFT', 1.15],
      ['S4', 33, 37.7, 12, 'CINEMA CATWALK'],
      ['S5', -20, 31, 12, 'TANK RIM'],
      ['S6', -31.5, 22, 10, 'LONE PIER'],
      ['S7', 6.5, 31.5, 13.1, 'TERRACE AC'],
      ['S8', 18, 55, 18.9, 'CRANE CAB'],
    ];
    const seals = sealDefs.map(([id, e, n, h, label, radius]) => (radius
      ? W.pickup('seal', e, h - 0.45, -n, { id, label, radius, cy: h })
      : W.pickup('seal', e, h + 0.75, -n, { id, label })));
    const buns = [
      W.pickup('bun', 8, 3, -15, { id: 'H1' }),
      W.pickup('bun', 27, 6.8, -32, { id: 'H2' }),
      W.pickup('bun', -19, 12, -34, { id: 'H3' }),
      W.pickup('bun', -12, 16.5, -49, { id: 'H4', hidden: true, crate: caseSW }),
      W.pickup('bun', 12, 16.5, -63, { id: 'H5', hidden: true, crate: caseNE }),
    ];
    const T = (style, e, n, h, group, o = {}) => ({ style, x: e, y: h, z: -n, patrol: [e - 1.2, e + 1.2], axis: 'x', group, ...o });
    const DROP = (e, h, n, se, sn) => W.entrance('drop', e, h, n, { noWarn: true, spare: { e: se, n: sn, kind: 'drop' } });   // plan 10
    const thugs = [
      // plan 10: each drops onto his roof after the area's own warning ("!" and the dust), with a spare spot
      T('thugRed', -3, 13, 3, 'tenement', { entrance: DROP(-3, 3, 13, 0, 12) }), T('thugSuit', 3, 14, 3, 'tenement', { entrance: DROP(3, 3, 14, 0, 12) }),     // F1, F2
      T('thugRed', 29, 8, 3, 'balcony', { entrance: DROP(29, 3, 8, 27, 9) }),                                                                                 // F3
      T('thugSuit', 23, 30, 6.8, 'scaffold', { entrance: DROP(23, 6.8, 30, 25.5, 28.5) }), T('thugRed', 28, 27, 6.8, 'scaffold', { entrance: DROP(28, 6.8, 27, 25.5, 28.5) }),  // F4, F5
      T('thugRed', -24, 22, 7, 'hotel', { entrance: DROP(-24, 7, 22, -21.5, 20.5) }), T('thugSuit', -19, 19, 7, 'hotel', { entrance: DROP(-19, 7, 19, -21.5, 20.5) }),          // F6, F7
      T('thugBruiser', -5, 33, 12, 'terrace', { name: 'IRON VEST', entrance: DROP(-5, 12, 33, -1.5, 34.5) }), T('thugSuit', 2, 36, 12, 'terrace', { entrance: DROP(2, 12, 36, -1.5, 34.5) }),   // F8, F9
    ];
    // each group's home roof (map numbers): where it is active, and where Kai counts as "on it"
    const roofs = {
      tenement: { e0: -6, e1: 12, n0: 7.4, n1: 16, h: 3 },
      balcony: { e0: 24, e1: 34, n0: 3, n1: 14, h: 3 },
      scaffold: { e0: 12, e1: 30, n0: 24, n1: 33, h: 6.8 },
      hotel: { e0: -27, e1: -12, n0: 16, n1: 26, h: 7 },
      terrace: { e0: -9, e1: 9, n0: 29, n1: 40, h: 12 },
      summit: { e0: -14, e1: 14, n0: 47, n1: 65, h: 16.5 },
    };

    const level = normalizeBuiltDistrict(this, W, {
      thugs,
      seals,
      smashables: [...W.dynamic.filter((d) => d.kind === 'crate'), G1, G2],
      exitGate: null,
      spawn: this.spawn,
    });
    // plan 03: ~110 breakables, placed once the checkpoints, seals and buns exist (each spot checked), then baked
    W.keepOut = [[-14, -23.2, 2.4], [14, -30.2, 2.4]];
    placeBreakables(W, '3', this.spawn);
    W.finalizeLate();
    return Object.assign(level, {
      spotRefs,
      g2cage,
      airCoins: [[[20.8, 32.62, 8.4], [23.6, 32.62, 8.2]], [[14.2, 32.62, 8.4], [17.6, 32.62, 8.2]],   // plan 02
        [[-14.6, 38.8, 13.3], [-12.6, 38.8, 13.9], [-10.6, 38.8, 13.3], [-8.6, 38.8, 13.6]]],   // plan 13: the bridge bars
      W,
      fallZones: W.fallZones,
      cutaways,
      roofs,
      checkpoints: cps,
      buns,
      boards: [],
      lift,
      notch,
      generators: { g1: G1, g2: G2 },
      genLamps: { g1: GM.g1Lamp, g2: GM.g2Lamp },
      indicator: { g1: GM.indG1, g2: GM.indG2 },
      ladders2: { K1, K3 },
      cases: [caseSW, caseSE, caseNW, caseNE],
      leung: { x: 0, y: 16.5, z: -56, court: { x0: -10, x1: 10, z0: -62, z1: -48 }, helpers: [P(-7, 59, 16.5), P(7, 59, 16.5)] },
      k3Spot: { e: 25, n: 33.6, h: 12 },
      guide: {
        g1: P(14, 31, 8.1), g2: P(-14, 24, 8.3), tenement: P(4.5, 6, 3), launch: P(16.5, 14.5, 4.2), shaft: P(19.3, 33, 6.8),
        terrace: P(0, 34, 12), lift: P(0, 43.5, 12), leung: P(0, 56, 16.5), west: P(-15, 12, 3), hotel: P(-16, 17, 7),
      },
    });
  },
});

// T3 (answer section 4): a 4 x 4 x 0.35 m steel platform, top centre from (0, 43.5, 12) up to
// (0, 43.5, 16.5) at 1.5 m/s, 2 s holds at both stops (a 10 s cycle). Locked at the low stop until
// both generators and the gauntlet are done; then the first hold starts when Kai boards.
function makeLift(W) {
  const p = W.platform(-2, 11.65, -45.5, 2, 12, -41.5, 'steel', { axis: 'y', travel: 4.5, speed: 1.5, hold: 2, holdEnd: 2, startOnBoard: true, locked: true });
  const M = () => new THREE.Matrix4();
  W.geom(new THREE.BoxGeometry(4, 0.12, 0.04), 'hazard', M().makeTranslation(0, 11.9, -41.48), 0xffffff, p.parts);
  for (const x of [-1.9, 1.9]) W.geom(new THREE.BoxGeometry(0.06, 8.2, 0.06), 'dark', M().makeTranslation(x, 16.2, -45.4), 0xffffff, p.parts);
  return p;
}

// Fall zones from the support list (answer section 5, "Recovery"): on a 0.5 m grid, a cell is
// safe when it lies on a building column. Every other cell is an open gap: its fall height is the
// lowest walk surface within 2.5 m (columns and floating decks), minus 0.6. That is always at least
// 0.6 m below any lip next to the gap, so Kai standing at a roof's very edge is never reset.
// Cells in a row with the same height are joined, then equal runs in the next rows are joined.
function fallZonesFromSupports(supports) {
  const C = 0.5, E0 = -42, E1 = 42, N0 = -14, N1 = 72, R = 2.5;
  const nx = Math.round((E1 - E0) / C), ny = Math.round((N1 - N0) / C);
  const height = new Float32Array(nx * ny).fill(NaN);
  const safe = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const e = E0 + (i + 0.5) * C, n = N0 + (j + 0.5) * C;
    let h = NaN;
    for (const s of supports) {
      if (s.column && e > s.e0 && e < s.e1 && n > s.n0 && n < s.n1) safe[j * nx + i] = 1;
      if (e >= s.e0 && e <= s.e1 && n >= s.n0 && n <= s.n1 && !(h >= s.top)) h = s.top;
    }
    height[j * nx + i] = h;
  }
  const rc = Math.round(R / C);
  const thr = new Float32Array(nx * ny).fill(NaN);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (safe[j * nx + i]) continue;
    let lo = Infinity;
    for (let rr = rc; lo === Infinity && rr <= rc * 4; rr += rc) {
      for (let b = Math.max(0, j - rr); b <= Math.min(ny - 1, j + rr); b++) for (let a = Math.max(0, i - rr); a <= Math.min(nx - 1, i + rr); a++) {
        const h = height[b * nx + a];
        if (h < lo) lo = h;
      }
    }
    thr[j * nx + i] = lo === Infinity ? -0.6 : Math.round((lo - 0.6) * 20) / 20;
  }
  // row runs, then merge identical runs downwards
  const out = [];
  let open = new Map();   // key "i0,i1,thr" -> rect
  for (let j = 0; j < ny; j++) {
    const next = new Map();
    let i = 0;
    while (i < nx) {
      const t = thr[j * nx + i];
      if (Number.isNaN(t)) { i++; continue; }
      let k = i + 1;
      while (k < nx && thr[j * nx + k] === t) k++;
      const key = `${i},${k},${t}`;
      const r = open.get(key);
      if (r) { r.n1 = N0 + (j + 1) * C; next.set(key, r); open.delete(key); }
      else { const nr = { e0: E0 + i * C, e1: E0 + k * C, n0: N0 + j * C, n1: N0 + (j + 1) * C, thr: t }; out.push(nr); next.set(key, nr); }
      i = k;
    }
    open = next;
  }
  return out;
}
