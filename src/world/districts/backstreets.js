// Area 1: Backstreets & Tea Market (Worker A, plan 01). Built from plans/maps/01-backstreets/answer.md.
// Map numbers become game numbers as x = E, z = -N, y = H. The camera looks north (-z).
//
// The built street corner is copied line for line from src/world/level.js (level.js stays the
// default test street and is not edited). The only change to the old pieces is the back wall,
// split into X23 (E -15.5..12) and X24 (E 15..18) with the 3 m passage M22 between them.
// The old skyline boxes sat inside the new map, so the skyline is rebuilt outside the bounds.
//
// Faces that point north are never drawn by this fixed camera (it always looks north and down),
// so new boxes skip them. Faces on the map's outer edge are skipped too.
import { edgeFence } from '../edges.js';
import { outskirts } from '../outskirts.js';
import { THREE } from '../../setup.js';
import { registerDistrict, normalizeBuiltDistrict } from '../district-api.js';
import { makeBackstreetsTextures } from './backstreets-tex.js';
import { placeBreakables } from '../../game/breakables.js';
import { OLD_LOOK2 } from '../../game/area-look.js';
import { buildSpots } from '../../game/spots/defs.js';

// map box: E e0..e1, N n0..n1, H h0..h1  ->  W.box(e0, h0, -n1, e1, h1, -n0)
function mapBox(W) {
  return (e0, e1, n0, n1, h0, h1, mat, o = {}) => W.box(e0, h0, -n1, e1, h1, -n0, mat, { ...o, faces: { nz: false, ...(o.faces || {}) } });
}

export const DISTRICT = registerDistrict({
  id: 'backstreets',
  title: 'BACKSTREETS AND TEA MARKET',
  subtitle: 'AREA 1',
  musicKey: 'backstreets',
  mood: { fogColor: 0x232c3b, skyTop: 0x0b0f17, skyHorizon: 0x3a3e58, skyGlow: 0x6a4a4e },
  // step 0 (audit fix 3): the start moved from the tea shop corner (E -0.9, N -1.3) to the west end of
  // the street, facing east, with the plaza pair in view; so the path never runs back past the start
  spawn: { x: -36.5, y: 0, z: 5, yaw: Math.PI / 2 },
  fallY: -8,
  missions: [
    { id: 'plaza', title: 'BEAT THE PLAZA PAIR', kind: 'ambush', targetCount: 2,
      radioOnDone: { speaker: 'DIRECTOR', text: 'NICE TAKE. NOW THE MARKET: UP OVER THE TEA SHOP.' } },
    { id: 'market', title: 'BEAT THE MARKET TRIO', kind: 'ambush', targetCount: 3,
      radioOnDone: { speaker: 'DIRECTOR', text: 'A LION DANCE? WATCH ITS CHARGE. LURE IT INTO THE FIREWORKS!' } },
    // plan 23: the mini-boss of Area 1, between the market and the sentries
    { id: 'lion', title: 'BEAT THE LION', kind: 'boss', targetCount: 1,
      radioOnDone: { speaker: 'DIRECTOR', text: 'GATES ARE UP. THE YARD IS THROUGH THE NORTH SHUTTER.' } },
    { id: 'sentries', title: 'CLEAR THE YARD SENTRIES', kind: 'ambush', targetCount: 3,
      radioOnDone: { speaker: 'DIRECTOR', text: 'RELAY IS ON THE ROOFS. CLIMB THE CONTAINER BY THE WALL.' } },
    { id: 'relay', title: 'SMASH THE RELAY ON THE ROOFS', kind: 'trigger', targetCount: 1,
      radioOnDone: { speaker: 'DIRECTOR', text: 'HERE COMES THE BIG ONE. GET DOWN TO THE COURT.' } },
    { id: 'bruiser', title: 'BEAT THE IRON VEST BRUISER', kind: 'boss', targetCount: 1,
      radioOnDone: { speaker: 'DIRECTOR', text: 'GRAB THAT REEL. HARBOR GATE IS OPEN.' } },
    { id: 'reel', title: 'GRAB FILM REEL 1', kind: 'reel', targetCount: 1 },
    { id: 'exit', title: 'EXIT BY THE HARBOR GATE', kind: 'trigger', targetCount: 1 },
  ],

  // build(builder, tex, scene): builds, bakes (finalize) and returns the runtime level.
  build(W, tex, scene) {
    W.tex = { ...W.tex, ...makeBackstreetsTextures() };
    // plan 32: a warm red-lantern night (the old slate-blue default with ?oldlook2)
    if (!OLD_LOOK2) W.setLighting({ sky: [0.25, 0.2, 0.22], ground: [0.09, 0.065, 0.055], moon: [0.22, 0.2, 0.27] });
    const D = W.defineMat.bind(W);
    D('asphalt', { map: 'asphalt', scale: 4 });
    D('flag', { map: 'flag', scale: 1.6 });
    D('concrete', { map: 'concrete', scale: 3 });
    D('brick', { map: 'brick', scale: 2.2 });
    D('brickRed', { map: 'brickRed', scale: 2.2 });
    D('plaster', { map: 'plaster', scale: 2.5 });
    D('tin', { map: 'tin', scale: 1.0 });
    D('metal', { map: 'metal', scale: 1.0 });
    D('grate', { map: 'grate', scale: 0.8 });
    D('crate', { map: 'crate', uvMode: 'face' });
    D('barrel', { map: 'barrel', uvMode: 'face' });
    D('redwood', { map: 'redwood', scale: 1.0 });
    D('tiles', { map: 'tiles', scale: 0.8 });
    D('container', { map: 'container', scale: 2.4 });
    D('awning', { map: 'awning', scale: 1.6 });
    D('paint', { color: 0xd8b040 });
    D('dark', { color: 0x262a30 });
    D('plain', { color: 0xffffff });
    D('trash', { map: 'trash', scale: 1 });
    D('winLit', { map: 'winLit', emissive: true });
    D('winDark', { map: 'winDark' });
    D('shopWin', { map: 'shopWin', emissive: true });
    D('sign', { map: 'sign', emissive: true });
    D('neon', { map: 'neon', emissive: true });
    D('lantern', { map: 'lantern', emissive: true });
    D('glow', { color: 0xffd890, emissive: true });
    D('door', { map: 'door' });
    D('poster', { map: 'poster' });
    D('ac', { map: 'ac' });
    D('hazard', { map: 'hazard', scale: 1 });
    D('fence', { map: 'fence', scale: 1.2, alphaTest: 0.5, side: THREE.DoubleSide });
    D('skyline', { map: 'skyline', scale: 6, emissive: true, color: 0x9aa4b8 });
    // Area 1 extras
    D('cinema', { map: 'cinema', emissive: true });
    D('market', { map: 'market', emissive: true });
    D('lampRed', { color: 0xff4a30, emissive: true });

    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    const M4 = () => new THREE.Matrix4();
    const B = mapBox(W);
    const coarse = (seg, fn) => { const keep = W.seg; W.seg = seg; fn(); W.seg = keep; };

    // =====================================================================================
    // THE BUILT STREET CORNER (copied from src/world/level.js lines 47-255)
    // =====================================================================================
    // ---------------- ground ----------------
    W.box(-26, -0.6, 2.2, 26, 0, 10.5, 'asphalt', { ledge: false });
    W.box(-26, -0.6, -1, 26, 0.15, 2.2, 'flag', { ledge: false, faces: { pz: 'concrete' } });
    W.box(-3.5, -0.6, -23, 15, 0.15, -1, 'flag', { ledge: false });
    for (let x = -24; x < 24; x += 3.2) W.box(x, 0, 6.15, x + 1.6, 0.012, 6.27, 'paint', { collide: false });
    // far kerb + barrier along the south edge
    W.box(-26, 0, 10.5, 26, 0.9, 11.2, 'concrete', { ledge: false });

    // ---------------- tenement (west) ----------------
    const TEN = { x0: -15.5, x1: -3.5, z0: -13, z1: -1, top: 9.75 };
    W.box(TEN.x0, 0.15, TEN.z0, TEN.x1, TEN.top, TEN.z1, 'brick', { faces: { py: 'concrete' } });
    W.box(TEN.x0 - 0.1, TEN.top, TEN.z1 - 0.25, TEN.x1 + 0.1, TEN.top + 0.18, TEN.z1 + 0.08, 'concrete', { collide: false });
    // windows on the street face (z = -1), 3 floors
    const winRow = (y, xs, litSet) => xs.forEach((x, i) => {
      const lit = litSet.includes(i);
      W.quad(V(x - 0.7, y, TEN.z1 + 0.02), V(1.4, 0, 0), V(0, 1.5, 0), lit ? 'winLit' : 'winDark');
      W.box(x - 0.8, y - 0.12, TEN.z1, x + 0.8, y, TEN.z1 + 0.18, 'concrete', { collide: false });
    });
    winRow(4.3, [-13.6, -11.0, -8.4, -5.8], [1]);
    winRow(7.5, [-13.6, -11.0, -8.4, -5.8], [0, 3]);
    // ground floor: green door with a little canopy, posters, AC units
    W.quad(V(-10.4, 0.15, TEN.z1 + 0.02), V(1.3, 0, 0), V(0, 2.3, 0), 'door');
    W.box(-10.7, 2.5, TEN.z1, -8.8, 2.62, TEN.z1 + 0.8, 'metal', { collide: false });
    W.quad(V(-14.6, 1.0, TEN.z1 + 0.02), V(0.8, 0, 0), V(0, 1.0, 0), 'poster');
    W.quad(V(-7.0, 1.0, TEN.z1 + 0.02), V(0.8, 0, 0), V(0, 1.0, 0), 'poster');
    W.quad(V(-5.4, 0.9, TEN.z1 + 0.02), V(1.4, 0, 0), V(0, 1.3, 0), 'winLit');
    W.box(-11.6, 3.55, TEN.z1, -10.4, 4.1, TEN.z1 + 0.55, 'ac', { collide: false, uvMode: 'face' });
    W.box(-6.4, 6.75, TEN.z1, -5.2, 7.3, TEN.z1 + 0.55, 'ac', { collide: false, uvMode: 'face' });
    W.light(-9.6, 2.35, 0.1, [1.0, 0.78, 0.5], 0.9, 4.2);
    W.light(-11.0, 5.0, -0.3, [1.0, 0.7, 0.4], 0.8, 4.0);
    W.light(-4.7, 1.7, 0.1, [1.0, 0.72, 0.45], 1.0, 4.6);

    // fire escape: two grate platforms, railings, three ladders
    const FE = { x0: -13.2, x1: -6.4, z0: TEN.z1, z1: TEN.z1 + 1.35 };
    const P1 = 3.3, P2 = 6.5;
    W.box(FE.x0, P1 - 0.12, FE.z0, FE.x1, P1, FE.z1, 'grate', { ledge: true, faces: { ny: 'grate' } });
    // platform 2 has a hatch for ladder 2 at x -12.6 .. -11.6
    W.box(-11.6, P2 - 0.12, FE.z0, FE.x1, P2, FE.z1, 'grate', { ledge: true, faces: { ny: 'grate' } });
    W.box(FE.x0, P2 - 0.12, FE.z0 + 0.8, -11.6, P2, FE.z1, 'grate', { ledge: true, faces: { ny: 'grate' } });
    const rail = (y, x0, x1, z) => {
      W.box(x0, y + 0.95, z - 0.03, x1, y + 1.0, z + 0.03, 'metal', { collide: false });
      W.box(x0, y + 0.5, z - 0.02, x1, y + 0.53, z + 0.02, 'metal', { collide: false });
      for (let x = x0; x <= x1 + 0.01; x += 0.68) W.box(x - 0.02, y, z - 0.02, x + 0.02, y + 0.98, z + 0.02, 'metal', { collide: false });
      W.collider(x0, y, z - 0.06, x1, y + 0.95, z + 0.06, { ledge: false, occluder: false });
    };
    rail(P1, FE.x0, -7.7, FE.z1 - 0.03);   // gap at the top of ladder 1
    rail(P2, FE.x0, FE.x1, FE.z1 - 0.03);
    for (const y of [P1, P2]) {
      W.box(FE.x0 - 0.03, y, FE.z0, FE.x0 + 0.03, y + 0.98, FE.z1, 'metal', { collide: false });
      W.box(FE.x1 - 0.03, y, FE.z0, FE.x1 + 0.03, y + 0.98, FE.z1, 'metal', { collide: false });
      W.collider(FE.x0 - 0.06, y, FE.z0, FE.x0 + 0.06, y + 0.95, FE.z1, { ledge: false, occluder: false });
      W.collider(FE.x1 - 0.06, y, FE.z0, FE.x1 + 0.06, y + 0.95, FE.z1, { ledge: false, occluder: false });
    }
    // ladder 1: sidewalk -> platform 1, hanging off the front edge (climber faces north)
    W.ladder(-7.05, FE.z1 + 0.06, 0, 1, 0.15, P1, V(-7.05, P1, FE.z1 - 0.55));
    // ladder 2: platform 1 -> platform 2, against the wall, through the hatch
    W.ladder(-12.1, TEN.z1 + 0.08, 0, 1, P1, P2, V(-12.1, P2, TEN.z1 + 1.05));
    // ladder 3: platform 2 -> roof
    W.ladder(-8.0, TEN.z1 + 0.08, 0, 1, P2, TEN.top, V(-8.0, TEN.top, TEN.z1 - 0.7));
    // rooftop clutter
    W.box(-14.6, TEN.top, -12, -12.4, TEN.top + 1.6, -9.6, 'brick', { faces: { py: 'concrete' } });
    W.box(-8.5, TEN.top, -10, -7.1, TEN.top + 1.1, -8.7, 'metal');

    // ---------------- west back building (closes the yard) ----------------
    W.box(-15.5, 0.15, -23, -3.5, 6.2, -13, 'brickRed', { faces: { py: 'concrete' } });

    // ---------------- alley gate (paifang) ----------------
    const GZ = -1.7;
    for (const x of [-3.15, 1.15]) {
      W.box(x - 0.2, 0.15, GZ - 0.2, x + 0.2, 4.4, GZ + 0.2, 'redwood', { ledge: false });
      W.box(x - 0.32, 0.15, GZ - 0.32, x + 0.32, 0.5, GZ + 0.32, 'concrete', { collide: false });
    }
    // beams, sign and tiled roof are one cutaway group: hidden while Kai is in the alley behind them
    const GT = { collide: false, group: 'gateTop' };
    W.box(-3.7, 3.55, GZ - 0.16, 1.7, 3.8, GZ + 0.16, 'redwood', GT);
    W.box(-4.0, 4.25, GZ - 0.2, 2.0, 4.55, GZ + 0.2, 'redwood', GT);
    W.quad(V(-1.6, 3.82, GZ + 0.17), V(1.6, 0, 0), V(0, 0.42, 0), 'sign', 0xffffff, W.groupTarget('gateTop'));
    W.box(-4.5, 4.55, GZ - 0.65, 2.5, 4.75, GZ + 0.65, 'tiles', GT);
    W.box(-4.1, 4.75, GZ - 0.4, 2.1, 5.0, GZ + 0.4, 'tiles', GT);
    W.box(-4.7, 4.6, GZ - 0.1, -4.4, 5.1, GZ + 0.1, 'tiles', GT);
    W.box(2.4, 4.6, GZ - 0.1, 2.7, 5.1, GZ + 0.1, 'tiles', GT);
    W.light(-1.0, 3.2, GZ + 0.4, [1.0, 0.45, 0.22], 1.0, 5.5);

    // lantern strings across the alley
    const lanternGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.42, 8, 1);
    const capGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.06, 8);
    const lanternAt = (x, y, z) => {
      W.geom(lanternGeo.clone(), 'lantern', M4().makeTranslation(x, y, z));
      W.geom(capGeo.clone(), 'dark', M4().makeTranslation(x, y + 0.24, z));
      W.geom(capGeo.clone(), 'dark', M4().makeTranslation(x, y - 0.24, z));
    };
    for (const z of [-5.2, -9.4]) {
      W.box(-3.5, 4.55, z - 0.01, 1.5, 4.58, z + 0.01, 'dark', { collide: false });
      for (const x of [-2.5, -1.0, 0.5]) lanternAt(x, 4.25, z);
      W.light(-1.0, 4.0, z, [1.0, 0.42, 0.22], 1.15, 6.0);
    }
    lanternAt(-3.15, 3.3, GZ + 0.35);
    lanternAt(1.15, 3.3, GZ + 0.35);

    // alley clutter: dumpster, trash bags, crates against the shop wall
    W.box(-3.4, 0.15, -7.4, -2.0, 1.45, -5.8, 'metal', { tint: 0x5a8a5a });
    W.box(-3.45, 1.45, -7.45, -1.95, 1.55, -5.75, 'metal', { tint: 0x486e48, collide: false });
    for (const [x, z, s] of [[-2.9, -4.9, 0.55], [-2.3, -5.1, 0.45], [-3.0, -8.2, 0.5]]) {
      W.geom(new THREE.SphereGeometry(s, 6, 4), 'trash', M4().makeTranslation(x, 0.15 + s * 0.7, z).scale(V(1, 0.75, 1)));
    }

    // ---------------- tea shop (east): one storey, so the camera sees over it ----------------
    const SH = { x0: 1.5, x1: 13, z0: -7, z1: -1, top: 3.75 };
    W.box(SH.x0, 0.15, SH.z0, SH.x1, SH.top, SH.z1, 'plaster', { faces: { py: false } });
    W.box(SH.x0, SH.top - 0.01, SH.z0, SH.x1, SH.top, SH.z1, 'concrete', { collide: false, group: 'teaRoof', faces: { px: false, nx: false, pz: false, nz: false } });   // Area 1: roof drawn as a cutaway
    W.box(SH.x0 - 0.06, SH.top - 0.1, SH.z1, SH.x1 + 0.06, SH.top + 0.1, SH.z1 + 0.14, 'concrete', { collide: false });
    // storefront
    W.quad(V(2.8, 0.55, SH.z1 + 0.02), V(5.2, 0, 0), V(0, 1.75, 0), 'shopWin');
    W.quad(V(8.9, 0.15, SH.z1 + 0.02), V(1.3, 0, 0), V(0, 2.3, 0), 'door');
    W.quad(V(10.7, 0.9, SH.z1 + 0.02), V(1.4, 0, 0), V(0, 1.4, 0), 'winLit');
    W.quad(V(3.1, 2.68, SH.z1 + 0.03), V(4.6, 0, 0), V(0, 0.95, 0), 'sign');
    W.quad(V(10.4, 2.62, SH.z1 + 0.03), V(2.2, 0, 0), V(0, 0.55, 0), 'neon');
    // striped awning: the bounce pad (flat top, thin valance)
    const AW = { x0: 2.5, x1: 8.6, z0: SH.z1, z1: SH.z1 + 2.3, y: 2.3 };
    W.box(AW.x0, AW.y - 0.16, AW.z0, AW.x1, AW.y, AW.z1, 'awning', { tag: 'awning', bounce: true, ledge: false, group: 'teaCloth' });
    W.box(AW.x0, AW.y - 0.5, AW.z1 - 0.04, AW.x1, AW.y - 0.16, AW.z1, 'awning', { collide: false, group: 'teaCloth' });
    for (const x of [AW.x0 + 0.1, AW.x1 - 0.1]) W.box(x - 0.03, AW.y - 0.5, AW.z1 - 0.3, x + 0.03, AW.y - 0.1, AW.z1 - 0.24, 'metal', { collide: false, group: 'teaCloth' });
    // fruit stall under the awning's edge: the step up onto it
    W.box(3.0, 0.15, 1.35, 5.2, 1.45, 2.05, 'crate', { uvMode: 'face', ledge: false, tint: 0xd8c8a0 });
    for (const [x, col] of [[3.3, 0xe86a2a], [3.9, 0x4a9a3a], [4.5, 0xe8b030], [5.0, 0xc83a22]]) {
      W.geom(new THREE.SphereGeometry(0.22, 6, 4), 'plain', M4().makeTranslation(x, 1.52, 1.7).scale(V(1.2, 0.5, 1.4)), col);
    }
    W.light(6.9, 2.0, 0.7, [1.0, 0.76, 0.45], 1.25, 7.0);   // shop window spill, east of the stall
    W.light(5.4, 3.1, 0.4, [1.0, 0.3, 0.2], 0.5, 3.6, false);
    W.light(11.5, 2.9, -0.4, [1.0, 0.35, 0.65], 0.75, 4.2, false);
    // parapet on the east edge, roof furniture
    W.box(SH.x1 - 0.3, SH.top, SH.z0, SH.x1, SH.top + 0.55, SH.z1, 'concrete', { ledge: false, group: 'teaRoof' });
    W.box(2.4, SH.top, -6.6, 4.6, SH.top + 2.3, -4.6, 'brickRed', { faces: { py: 'concrete' }, group: 'teaRoof' });
    W.quad(V(2.9, SH.top, -4.58), V(1.1, 0, 0), V(0, 2.0, 0), 'door', 0xffffff, W.groupTarget('teaRoof'));
    W.light(3.5, SH.top + 2.5, -4.1, [1.0, 0.8, 0.5], 0.9, 5.0);
    W.box(7.0, SH.top, -6.4, 8.4, SH.top + 1.0, -5.2, 'ac', { uvMode: 'face', group: 'teaRoof' });
    for (const [x, z] of [[10.4, -6.2], [11.8, -6.2], [10.4, -4.8], [11.8, -4.8]]) W.box(x - 0.06, SH.top, z - 0.06, x + 0.06, SH.top + 1.4, z + 0.06, 'metal', { collide: false, group: 'teaRoof' });
    W.geom(new THREE.CylinderGeometry(0.95, 0.95, 1.5, 9), 'metal', M4().makeTranslation(11.1, SH.top + 2.15, -5.5), 0x9aa0a8, W.groupTarget('teaRoof'));
    W.collider(10.2, SH.top, -6.4, 12.0, SH.top + 2.9, -4.6);
    // taller corner building east of the shop frames the street
    // Area 1: X18 is a cutaway ("cornerX18") while Kai is behind it, on the M3 catwalk or the floor below
    W.box(13, 0.15, -9, 17, 8.4, -1, 'brick', { faces: { py: 'concrete' }, group: 'cornerX18' });
    W.quad(V(13.6, 4.4, -0.98), V(1.3, 0, 0), V(0, 1.4, 0), 'winLit', 0xffffff, W.groupTarget('cornerX18'));
    W.quad(V(15.5, 4.4, -0.98), V(1.3, 0, 0), V(0, 1.4, 0), 'winDark', 0xffffff, W.groupTarget('cornerX18'));

    // ---------------- back yard (north, open to the camera) ----------------
    // back wall: split into X23 / X24 around the M22 passage (built below, in the Area 1 additions)
    // lower annex: reached from the container top by a ledge grab
    const AX = { x0: 2.0, x1: 12.0, z0: -23, z1: -19.6, top: 5.0 };
    W.box(AX.x0, 0.15, AX.z0, AX.x1, AX.top, AX.z1, 'brickRed', { faces: { py: 'concrete' } });
    W.quad(V(4.0, 2.4, AX.z1 + 0.02), V(1.3, 0, 0), V(0, 1.4, 0), 'winDark');
    W.quad(V(8.6, 2.4, AX.z1 + 0.02), V(1.3, 0, 0), V(0, 1.4, 0), 'winLit');
    W.quad(V(6.4, 0.15, AX.z1 + 0.02), V(1.2, 0, 0), V(0, 2.1, 0), 'door');
    W.light(9.2, 3.0, AX.z1 + 0.5, [1.0, 0.72, 0.42], 0.8, 4.5);
    W.box(AX.x0 - 0.05, AX.top - 0.08, AX.z1 - 0.2, AX.x1 + 0.05, AX.top + 0.1, AX.z1 + 0.06, 'concrete', { collide: false });
    // shipping container in the open: its long side faces the camera
    W.box(3.4, 0.15, -18.2, 9.6, 2.75, -15.8, 'container', { faces: { py: 'metal' } });
    // tin shed
    W.box(-3.4, 0.15, -21.8, 0.6, 2.5, -18.2, 'tin', { faces: { py: false }, group: 'shed' });
    const roofGeo = new THREE.BoxGeometry(4.5, 0.12, 4.1);
    W.geom(roofGeo, 'tin', M4().makeTranslation(-1.4, 2.62, -20.0).multiply(M4().makeRotationX(0.14)), 0xffffff, W.groupTarget('shed'));
    W.collider(-3.4, 2.5, -21.8, 0.6, 2.62, -18.2);
    W.quad(V(-2.2, 0.15, -18.18), V(1.1, 0, 0), V(0, 2.0, 0), 'door', 0xffffff, W.groupTarget('shed'));   // Area 1: door and lamp hide with the shed
    W.box(-1.75, 2.15, -18.2, -1.55, 2.3, -17.9, 'glow', { collide: false, group: 'shed' });
    W.light(-1.65, 2.05, -17.6, [1.0, 0.82, 0.55], 1.0, 6.0);
    W.light(6.5, 4.6, -12.0, [1.0, 0.74, 0.45], 0.9, 8.0);
    // security fence + teal light behind it
    W.box(14.9, 0.15, -23, 15.0, 3.6, -9, 'fence', { ledge: false, occluder: false });
    W.box(14.85, 0.15, -23, 15.05, 3.7, -22.8, 'metal', { collide: false });
    W.box(14.85, 0.15, -16.1, 15.05, 3.7, -15.9, 'metal', { collide: false });
    W.box(14.85, 0.15, -9.2, 15.05, 3.7, -9.0, 'metal', { collide: false });
    W.light(16.2, 3.2, -15.5, [0.3, 0.85, 0.9], 1.25, 10, false);
    // road works on the street: barricade with amber lamps
    const barricade = (x, z) => {
      for (const s of [-0.9, 0.9]) {
        W.box(x + s - 0.06, 0, z - 0.25, x + s + 0.06, 1.0, z - 0.15, 'concrete', { collide: false, tint: 0x8a7a5a });
        W.box(x + s - 0.06, 0, z + 0.15, x + s + 0.06, 1.0, z + 0.25, 'concrete', { collide: false, tint: 0x8a7a5a });
        W.box(x + s - 0.11, 1.0, z - 0.09, x + s + 0.11, 1.18, z + 0.09, 'glow', { collide: false });
      }
      W.box(x - 1.15, 0.72, z - 0.04, x + 1.15, 0.94, z + 0.04, 'hazard', { collide: false });
      W.collider(x - 1.1, 0, z - 0.3, x + 1.1, 1.0, z + 0.3, { ledge: false, occluder: false });
      W.light(x, 1.25, z + 0.3, [1.0, 0.62, 0.18], 0.95, 4.2, false);
    };
    barricade(1.5, 7.2);
    barricade(-4.4, 8.4);
    // street lamps (sodium)
    for (const x of [-11.5, 11.0]) {
      W.box(x - 0.08, 0.15, 1.65, x + 0.08, 4.8, 1.81, 'metal', { tint: 0x707880 });
      W.box(x - 0.08, 4.65, 1.65, x + 0.08, 4.8, 2.6, 'metal', { tint: 0x707880, collide: false });
      W.box(x - 0.18, 4.5, 2.3, x + 0.18, 4.66, 2.75, 'glow', { collide: false });
      W.light(x, 4.4, 2.55, [1.0, 0.6, 0.28], 1.35, 10.5);
    }
    // fire hydrant + newspaper box for scale
    W.geom(new THREE.CylinderGeometry(0.13, 0.15, 0.7, 7), 'metal', M4().makeTranslation(-1.6, 0.5, 1.6), 0xb02a20);
    W.box(8.0, 0.15, 1.2, 8.55, 1.15, 1.7, 'metal', { tint: 0x2a5a9a });

    // ---------------- smashables ----------------
    const crate = (x, y, z, s = 1.0) => W.box(x - s / 2, y, z - s / 2, x + s / 2, y + s, z + s / 2, 'crate', { dynamic: true, kind: 'crate', ledge: false });
    const barrel = (x, y, z) => {
      const parts = {};
      W.geom(new THREE.CylinderGeometry(0.42, 0.42, 1.1, 9), 'barrel', M4().makeTranslation(x, y + 0.55, z), 0xffffff, parts);
      const col = W.collider(x - 0.4, y, z - 0.4, x + 0.4, y + 1.1, z + 0.4, { ledge: false, occluder: false });
      const e = { parts, collider: col, kind: 'barrel', center: V(x, y + 0.55, z), size: V(0.84, 1.1, 0.84) };
      W.dynamic.push(e);
      return e;
    };
    crate(-13.6, 0.15, 0.55); crate(-12.5, 0.15, 0.6); crate(-13.1, 1.15, 0.55, 0.95);
    barrel(-2.3, 0.15, 1.3);
    crate(0.95, 0.15, -5.6, 0.95); crate(0.95, 0.15, -4.55, 0.95); barrel(0.9, 0.15, -9.6);
    crate(11.6, 0.15, -18.2); crate(12.7, 0.15, -18.1); crate(12.2, 1.15, -18.15, 0.95); barrel(10.4, 0.15, -20.4);
    barrel(9.4, SH.top, -2.2);

    // =====================================================================================
    // AREA 1 ADDITIONS (answer.md section 2)
    // =====================================================================================
    const solid = { ledge: false };
    const edge = { occluder: false, ledge: false };   // invisible stops and thin posts: no bake shadows, no grabs

    // ---------- street, west and east (P1-P5) ----------
    B(-40, -26, -10.5, -2.2, -0.6, 0, 'asphalt', { ledge: false, faces: { px: false, nx: false, pz: false } });
    B(26, 40, -10.5, -2.2, -0.6, 0, 'asphalt', { ledge: false, faces: { px: false, nx: false, pz: false } });
    B(-40, -26, -2.2, 1, -0.6, 0.15, 'flag', { ledge: false, faces: { pz: 'concrete', px: false, nx: false } });
    B(26, 40, -2.2, 1, -0.6, 0.15, 'flag', { ledge: false, faces: { pz: 'concrete', px: false, nx: false } });
    for (let x = -38; x < -24; x += 3.2) W.box(x, 0, 6.15, x + 1.6, 0.012, 6.27, 'paint', { collide: false });
    for (let x = 27; x < 40; x += 3.2) W.box(x, 0, 6.15, x + 1.6, 0.012, 6.27, 'paint', { collide: false });
    // the far kerb continues the corner's kerb (0.9 m, as level.js) to the map edge
    B(-40, -26, -11.2, -10.5, 0, 0.9, 'concrete', { ledge: false, faces: { nx: false } });
    B(26, 40, -11.2, -10.5, 0, 0.9, 'concrete', { ledge: false, faces: { px: false } });

    // ---------- P6 cinema (only its street face can ever be seen) ----------
    // East face is against the tenement and back wall, north face never shows, top is above every camera
    // that can look at it, west face is the map edge.
    B(-40, -15.5, 1, 27, 0, 12, 'plaster', { tint: 0xc8a890, ledge: false, wallrun: 'pz', faces: { px: false, nx: false, py: false } });
    // plan 02: the wall-run teaching spot. The cinema front (tagged above) runs right beside the first
    // stretch from the start. Four crates sit under the run; missing it costs nothing (he lands in them).
    for (const e of [-28.6, -27.6, -26.6, -25.6]) crate(e, 0.15, -0.1, 0.55);   // low fruit crates (under 0.6 m, see WALLRUN.minHeight)
    // pillars and a dark lobby
    for (const e of [-34, -29.5, -25, -20.5]) B(e - 0.35, e + 0.35, 0.75, 1, 0.15, 3.6, 'redwood', { collide: false, faces: { nx: false, px: false } });
    W.quad(V(-33.6, 0.15, -0.98), V(12.8, 0, 0), V(0, 2.6, 0), 'shopWin', 0x9a7a60);
    for (const e of [-37.6, -17.6]) W.quad(V(e - 0.6, 0.9, -0.98), V(1.2, 0, 0), V(0, 1.7, 0), 'poster');
    // marquee canopy over the pavement (cutaway while Kai walks under it) and the big sign above
    const CAN = { collide: false, group: 'cinemaCanopy' };
    B(-34.5, -20, -1.4, 1, 3.6, 3.95, 'dark', { ...CAN, faces: { ny: 'dark' } });
    B(-34.5, -20, -1.45, -1.4, 3.5, 4.05, 'glow', CAN);
    W.collider(-34.5, 3.6, -1, -20, 3.95, 1.45, { ledge: true, occluder: false });   // (18 Dec, the user: "I should be able to jump here and stay on top") solid on top, from the ticket booth's roof
    W.quad(V(-33, 4.2, -0.97), V(11.5, 0, 0), V(0, 3.6, 0), 'cinema');
    for (let e = -32.5; e <= -21.5; e += 1.1) B(e - 0.07, e + 0.07, 0.9, 1, 7.9, 8.04, 'glow', { collide: false });
    for (const [e, lit] of [[-39.2, 1], [-36.6, 0], [-19.6, 1], [-17.4, 1]]) W.quad(V(e, 5.4, -0.98), V(1.3, 0, 0), V(0, 1.4, 0), lit ? 'winLit' : 'winDark');
    W.light(-27.2, 3.2, -1.9, [1.0, 0.72, 0.42], 1.35, 9.0);          // marquee pool on the pavement

    // ---------- P7 ticket booth (seal 1 on top) and P8 bun crate ----------
    B(-39, -36, -2, 1, 0.15, 2.4, 'redwood', { faces: { py: 'tiles' } });
    W.quad(V(-38.5, 0.9, 2.02), V(2.0, 0, 0), V(0, 0.9, 0), 'shopWin');
    B(-39.15, -35.85, -2.15, 1, 2.4, 2.48, 'redwood', { collide: false, faces: { nx: false } });
    // street lamps continuing the corner's sodium row
    for (const x of [-34.0, 31.0]) {
      W.box(x - 0.08, 0.15, 1.65, x + 0.08, 4.8, 1.81, 'metal', { tint: 0x707880 });
      W.box(x - 0.08, 4.65, 1.65, x + 0.08, 4.8, 2.6, 'metal', { tint: 0x707880, collide: false });
      W.box(x - 0.18, 4.5, 2.3, x + 0.18, 4.66, 2.75, 'glow', { collide: false });
      W.light(x, 4.4, 2.55, [1.0, 0.6, 0.28], 1.35, 10.5);
    }

    // ---------- step crate west of the fruit stall ----------
    // The stall top (1.45) is 1.30 m above the pavement, and Kai's real jump peak is about 1.27 m
    // (the same in the test street). A low fruit crate beside it makes the answer's "X02 -> X17
    // from west" step work as two short hops, without touching the corner's own pieces.
    B(2.15, 3.0, -2.0, -1.4, 0.15, 0.85, 'crate', { uvMode: 'face', tint: 0xc8b890, ledge: false });
    for (const [x, col] of [[2.4, 0xe8b030], [2.75, 0x4a9a3a]]) W.geom(new THREE.SphereGeometry(0.16, 6, 4), 'plain', M4().makeTranslation(x, 0.9, 1.7).scale(V(1.2, 0.5, 1.2)), col);

    // ---------- P9 east arcade ----------
    B(31, 40, 1, 6, 0.15, 7, 'brick', { wallrun: 'pz', faces: { py: 'concrete', px: false } });   // plan 02: wall run along the arcade
    W.quad(V(31.6, 0.55, -0.98), V(3.6, 0, 0), V(0, 1.7, 0), 'shopWin');
    W.quad(V(35.8, 0.15, -0.98), V(1.2, 0, 0), V(0, 2.2, 0), 'door');
    W.quad(V(37.4, 0.9, -0.98), V(1.4, 0, 0), V(0, 1.4, 0), 'winLit');
    for (const e of [32.2, 34.8, 37.4]) W.quad(V(e, 4.2, -0.98), V(1.3, 0, 0), V(0, 1.4, 0), e === 34.8 ? 'winDark' : 'winLit');
    W.quad(V(32.4, 2.7, -0.97), V(2.2, 0, 0), V(0, 0.55, 0), 'neon');

    // ---------- M1 market floor, M22 passage, Y1 yard floor ----------
    B(15, 40, 1, 27, -0.6, 0.15, 'flag', { ledge: false, faces: { px: false, nx: false, pz: false } });
    B(12, 15, 23, 27, -0.6, 0.15, 'flag', { ledge: false, faces: { px: false, nx: false, pz: false } });
    B(-40, 40, 27, 60, -0.6, 0, 'asphalt', { ledge: false, tint: 0xb8b4a8, faces: { px: false, nx: false, pz: false } });

    // ---------- X23 / X24: the back wall, split around the M22 passage (cutaway "backWall") ----------
    const BW = { group: 'backWall' };
    B(-15.5, 12, 23, 27, 0.15, 11, 'brick', { ...BW, faces: { py: 'concrete', nx: false }, ledge: false });
    B(15, 18, 23, 27, 0.15, 11, 'brick', { ...BW, faces: { py: 'concrete' }, ledge: false });
    W.quad(V(16.0, 4.6, -22.98), V(1.0, 0, 0), V(0, 1.4, 0), 'winDark', 0xffffff, W.groupTarget('backWall'));   // on X24, clear of the passage

    // ---------- Night Market Alley ----------
    // M2 + M3 catwalk from the tea-shop roof east over the fence (cutaway "catwalk" while Kai is under it)
    const CW = { group: 'catwalk' };
    B(6, 9, 7, 12, 3.6, 3.9, 'grate', { ...CW, ledge: false, faces: { ny: false } });
    B(9, 19, 9.5, 12, 3.75, 3.9, 'grate', { ...CW, ledge: false });
    B(6, 19, 11.94, 12, 4.82, 4.88, 'metal', { ...CW, collide: false });
    for (const e of [6.1, 8.9, 12, 16, 18.9]) B(e - 0.06, e + 0.06, 11.88, 12, 0.15, 3.75, 'metal', { ...CW, ...edge, faces: { nz: false } });
    for (const e of [6.1, 8.9, 12, 16, 18.9]) B(e - 0.03, e + 0.03, 11.94, 12, 3.9, 4.85, 'metal', { ...CW, collide: false });
    // M4 unloading deck (drop from the catwalk, then to the floor)
    B(19, 21, 9.5, 12, 0.15, 2.05, 'crate', { uvMode: 'face', tint: 0xa89070, faces: { py: 'tin' } });
    // stalls: M5 noodles, M6 tea, M7 fish, M8 stock
    const stall = (e0, e1, n0, n1, top, tint, signMat, group) => {
      const tgt = group ? W.groupTarget(group) : W.parts;
      B(e0, e1, n0, n1, 0.15, top, 'plaster', { tint, faces: { py: 'tin' }, group });
      B(e0 - 0.1, e1 + 0.1, n0 - 0.55, n0, top - 0.45, top - 0.3, 'awning', { collide: false, faces: { ny: 'awning' }, group });
      const w = Math.min(2.6, e1 - e0 - 0.6);
      W.quad(V((e0 + e1) / 2 - w / 2, 0.6, -n0 + 0.02), V(w, 0, 0), V(0, 1.2, 0), 'shopWin', 0xffffff, tgt);
      if (signMat) W.quad(V((e0 + e1) / 2 - 1.1, top - 0.28, -n0 + 0.56), V(2.2, 0, 0), V(0, 0.55, 0), signMat, 0xffffff, tgt);
    };
    stall(18, 22, 13, 16, 2.55, 0xb07a5a, 'neon', 'stallNoodles');
    stall(27, 31, 1, 10, 2.65, 0x7a9a8a, 'market');
    stall(17, 21, 3, 8, 2.45, 0x8a8aa8, null, 'stallFish');
    B(27, 30, 10, 11, 0.15, 2.6, 'crate', { uvMode: 'face', tint: 0xc8b088 });
    // M9 / M10 lantern strings (cheap box lanterns; cutaways)
    const lanternRow = (e0, e1, n, h, group) => {
      const G = { collide: false, group };
      B(e0, e1, n, n + 0.04, h + 0.4, h + 0.44, 'dark', G);
      for (let e = e0 + 0.7; e < e1 - 0.3; e += 1.3) {
        B(e - 0.18, e + 0.18, n - 0.16, n + 0.2, h, h + 0.4, 'lantern', { ...G, uvMode: 'face', faces: { nx: false } });
      }
    };
    lanternRow(21, 27, 5, 3.4, 'lanternsS');
    lanternRow(22, 27, 13, 3.6, 'lanternsN');
    W.light(24, 3.4, -5.1, [1.0, 0.42, 0.22], 1.2, 7.0);
    W.light(24.5, 3.6, -13.1, [1.0, 0.42, 0.22], 1.2, 7.0);
    W.light(23.5, 3.8, -20, [1.0, 0.72, 0.42], 1.2, 8.0);              // C2 work lamp over the trio fight
    B(23.3, 23.7, 19.8, 20.2, 3.8, 3.95, 'glow', { collide: false });
    // M14 duct over the slide gap (cutaway while Kai is at it)
    B(31, 33, 11, 14, 1.35, 4.8, 'metal', { tint: 0x8a96a0, ledge: false, group: 'duct' });
    B(30.9, 33.1, 10.9, 11.1, 1.25, 1.35, 'hazard', { collide: false, group: 'duct' });
    // M15 cold store, M16 ice house (roof is a cutaway for the slide nook), M17 end wall
    B(30, 40, 14, 26, 0.15, 6, 'plaster', { tint: 0xa8b4bc, ledge: false, faces: { py: false, px: false } });
    // its roof is a cutaway: from the yard strip just north of the gates the camera sits right above it
    B(30, 40, 14, 26, 5.99, 6, 'concrete', { collide: false, group: 'coldStoreRoof', faces: { px: false, nx: false, pz: false } });
    B(31, 40, 6, 11, 0.15, 5, 'plaster', { tint: 0xb8c4c8, ledge: false, faces: { py: false, px: false } });
    B(31, 40, 6, 11, 4.99, 5, 'concrete', { collide: false, group: 'iceHouse', faces: { px: false, nx: false, pz: false } });
    W.quad(V(33.5, 0.15, -5.98), V(1.6, 0, 0), V(0, 2.3, 0), 'door', 0xb8d8e0);
    B(39.5, 40, 11, 14, 0.15, 5, 'concrete', { ledge: false, faces: { px: false } });
    W.light(36, 1.9, -12.5, [0.35, 0.85, 0.9], 1.1, 6.5, false);       // teal glow in the slide nook
    // M18-M19 fixed gates either side of the market shutter (cutaway "backWall")
    B(18, 22, 26, 27, 0.15, 6, 'brick', { ...BW, ledge: false, faces: { py: 'concrete' } });
    B(27, 40, 26, 27, 0.15, 6, 'brick', { ...BW, ledge: false, faces: { py: 'concrete', px: false } });
    // market lamp on the gate post, seen from the lane
    W.quad(V(22.2, 6.05, -26.0), V(0.4, 0, 0), V(0, 0.3, 0), 'glow', 0xffffff, W.groupTarget('backWall'));

    // ---------- shutters (unlock in play) ----------
    const marketGate = W.shortcutGate(22, 0.15, -27, 27, 5, -26, 'tin', 'market_gate', { tint: 0x9aa4b0, faces: { nz: false } });
    const returnGate = W.shortcutGate(12, 0.15, -23.4, 15, 6, -23, 'tin', 'return_gate', { tint: 0x9aa4b0, faces: { nz: false } });
    // invisible stop above the return gate: from the annex roof (H 5) Kai could hop over the 6 m shutter
    // into the yard before the market is cleared (and be stuck there). It sits above head height when open.
    W.collider(12, 6, -23.5, 15, 11, -22.9, edge);
    const harborGate = W.shortcutGate(0, 0, -60, 6, 6, -59, 'tin', 'harbor_gate', { tint: 0x8a9298, faces: { nz: false } });

    // ---------- Container Yard ----------
    // Y2 entry container (ledge E) with L4 up to R1
    B(-19, -12, 30, 33, 0, 2.6, 'container', { tint: 0xc86a48, faces: { py: 'metal' } });
    // Y3 blue, Y4 gold (a double stack), Y5 / Y6 the wall-kick shaft
    B(13, 19, 36, 39, 0, 2.6, 'container', { tint: 0x6a8ac8, faces: { py: 'metal' }, group: 'yardStack' });
    B(13, 19, 39, 42, 0, 2.6, 'container', { tint: 0xd8b048, faces: { py: false }, group: 'yardStack', collide: false });
    B(13, 19, 39, 42, 2.6, 5.2, 'container', { tint: 0xe0c058, faces: { py: 'metal' }, group: 'yardStack', collide: false });
    W.collider(13, 0, -42, 19, 5.2, -39);
    B(24, 27, 38, 45, 0, 6, 'concrete', { tint: 0xa0a8b0, faces: { py: 'concrete' }, group: 'kickWalls' });
    B(29.6, 33, 38, 45, 0, 7.2, 'brick', { faces: { py: 'concrete' }, group: 'kickWalls' });
    B(26.95, 27.0, 38, 45, 0.2, 5.9, 'hazard', { collide: false, group: 'kickWalls', faces: { nx: false, pz: false, py: false } });
    B(29.6, 29.65, 38, 45, 0.2, 7.1, 'hazard', { collide: false, group: 'kickWalls', faces: { px: false, pz: false, py: false } });
    // Y8 / Y9 cover crates outside the boss court
    B(-10, -9, 43, 44, 0, 1.2, 'crate', { uvMode: 'face' });
    B(5, 6, 47, 48, 0, 1.2, 'crate', { uvMode: 'face' });
    // Y10 warehouse and Y11 wharf store close the north edge, with the harbor gate between them
    B(-10, 0, 54, 60, 0, 9, 'brickRed', { faces: { py: 'concrete' } });
    B(6, 40, 54, 60, 0, 8, 'plaster', { tint: 0x9aa0a8, wallrun: 'pz', faces: { py: 'concrete', px: false } });   // plan 02: wall run along the wharf store
    for (const e of [-8, -4]) W.quad(V(e, 4.6, -53.98), V(1.4, 0, 0), V(0, 1.5, 0), e === -8 ? 'winLit' : 'winDark');
    for (const e of [10, 16, 22, 30, 36]) W.quad(V(e, 0.15, -53.98), V(3.2, 0, 0), V(0, 3.4, 0), 'tin', 0x6a7078);
    for (const e of [13, 26, 33]) W.quad(V(e, 5.2, -53.98), V(1.4, 0, 0), V(0, 1.4, 0), 'winLit');
    B(-0.4, 6.4, 59, 59.6, 6.2, 6.5, 'glow', { collide: false, tint: 0x80ffb0 });
    W.quad(V(0, 0, -60.6), V(6, 0, 0), V(0, 6, 0), 'dark');
    // boss court floor marks (E -8..8, N 34..46)
    for (const [e0, e1, n0, n1] of [[-8, 8, 34, 34.15], [-8, 8, 45.85, 46], [-8, -7.85, 34, 46], [7.85, 8, 34, 46]]) {
      B(e0, e1, n0, n1, 0, 0.012, 'paint', { collide: false, faces: { px: false, nx: false, pz: false } });
    }
    // yard lights: gate flood (C3), court flood, container stack, shaft (teal), exit lane, entry container
    W.light(24.5, 5.2, -27.6, [1.0, 0.72, 0.42], 1.2, 9.0);
    B(24.2, 24.8, 26.9, 27.05, 5.5, 5.8, 'glow', { collide: false });
    W.light(0, 7.0, -40, [1.0, 0.7, 0.42], 1.35, 14.0);                 // court flood (the lamp itself is off-screen above)
    // wall lamps over the yard entry, on the back wall (they hide with it)
    for (const e of [-4, 7]) B(e - 0.3, e + 0.3, 27, 27.2, 4.9, 5.15, 'glow', { collide: false, group: 'backWall' });
    W.light(-4, 4.7, -27.7, [1.0, 0.72, 0.42], 1.1, 8.0);
    W.light(7, 4.7, -27.7, [1.0, 0.72, 0.42], 1.0, 7.5);
    W.light(16, 4.4, -34.6, [1.0, 0.72, 0.42], 0.9, 7.0);
    W.light(28.3, 4.0, -37.2, [0.35, 0.85, 0.9], 1.1, 9.0, false);
    W.light(3, 5.0, -56.5, [0.5, 1.0, 0.7], 1.0, 8.0, false);

    // ---------- Tenement Rooftop Ring (R1-R7) ----------
    B(-22, -12, 33, 39, 0, 6.4, 'brickRed', { faces: { py: 'concrete' }, group: 'roofR1' });
    B(-35, -24, 33, 40, 0, 6.4, 'brick', { faces: { py: 'concrete' }, group: 'roofR2' });
    // R3 dye cloth: a bounce pad strung between poles (cutaway from underneath)
    B(-33, -28, 40, 42, 6.9, 7.1, 'awning', { tag: 'awning', bounce: true, ledge: false, group: 'dyeCloth', faces: { ny: 'awning' } });
    for (const e of [-32.9, -28.1]) B(e - 0.06, e + 0.06, 41.86, 41.98, 0, 6.9, 'metal', { ...edge, group: 'dyeCloth' });
    B(-36, -26, 43, 54, 0, 9.1, 'brick', { faces: { py: 'concrete' } });
    B(-35, -32, 50, 53, 9.1, 11.6, 'brickRed', { faces: { py: 'concrete' }, group: 'liftR5' });   // cutaway for the R4 strip behind it
    B(-26, -12, 46, 54, 0, 11.3, 'plaster', { tint: 0x9a9088, faces: { py: 'concrete' } });
    B(-20, -12, 40.8, 44, 0, 10.4, 'brickRed', { faces: { py: 'concrete' }, group: 'roofR7' });
    // windows on the roof-ring blocks
    for (const [e, n, h, lit] of [[-20, 33, 3.4, 1], [-15, 33, 3.4, 0], [-32, 33, 3.4, 1], [-27, 33, 3.4, 1], [-18, 40.8, 6.8, 1], [-14.5, 40.8, 3.6, 0], [-33, 43, 6.0, 1], [-29, 43, 2.8, 0]]) {
      W.quad(V(e, h, -n + 0.02), V(1.3, 0, 0), V(0, 1.4, 0), lit ? 'winLit' : 'winDark', 0xffffff, e > -23 && n === 33 ? W.groupTarget('roofR1') : n === 33 ? W.groupTarget('roofR2') : n === 40.8 ? W.groupTarget('roofR7') : W.parts);
    }
    // radio mast on R6
    B(-15.1, -14.9, 50.9, 51.1, 11.3, 15.5, 'metal', { collide: false, tint: 0x8a8a90 });
    B(-15.2, -14.8, 50.8, 51.2, 15.5, 15.7, 'lampRed', { collide: false });
    W.light(-28, 10.6, -48, [1.0, 0.72, 0.42], 1.0, 8.0);              // R4 roof lamp (bun)
    W.light(-16, 12.2, -42.4, [1.0, 0.25, 0.18], 1.1, 7.0, false);      // the red relay

    // ---------- ladders ----------
    // L4: Y2 top -> R1, on R1's south face
    W.ladder(-16, -33 + 0.08, 0, 1, 2.6, 6.4, V(-16, 6.4, -33.7));
    // L5: kick-down ladder on R7's east face, hidden and inactive until the relay is smashed
    const relayLadder = W.shortcutLadder(-12 + 0.08, -42, 1, 0, 0, 10.4, V(-12.7, 10.4, -42), 'relay_ladder');

    // ---------- relay box Q (point actor: hit trigger, not solid) ----------
    const relay = W.box(-16.45, 10.4, -42.8, -15.55, 11.9, -42.2, 'metal', { dynamic: true, kind: 'relay', tint: 0xb83a2a, ledge: false });
    relay.collider.active = false;               // a hit trigger only: strikes still test its bounds
    B(-16.3, -15.7, 42.18, 42.2, 11.2, 11.6, 'lampRed', { collide: false, group: 'relayLamp', faces: { px: false, nx: false, py: false } });

    // ---------- breakable bun crates (P8, Y7) ----------
    const bunCrate = (e, n, h) => W.box(e - 0.5, h, -n - 0.5, e + 0.5, h + 1, -n + 0.5, 'crate', { dynamic: true, kind: 'crate', ledge: false, tint: 0xf0d8a0 });
    const crateP8 = bunCrate(-18.5, -3.5, 0);
    const crateY7 = bunCrate(10.5, 37.5, 0);
    // market barrels and crate (M11, M13 barrels, M12 crate) break like the corner's
    const barrelAt = (x, y, z) => {
      const parts = {};
      W.geom(new THREE.CylinderGeometry(0.42, 0.42, 1.0, 8), 'barrel', M4().makeTranslation(x, y + 0.5, z), 0xffffff, parts);
      const col = W.collider(x - 0.4, y, z - 0.4, x + 0.4, y + 1.0, z + 0.4, { ledge: false, occluder: false });
      const e = { parts, collider: col, kind: 'barrel', center: V(x, y + 0.5, z), size: V(0.84, 1.0, 0.84) };
      W.dynamic.push(e);
      return e;
    };
    barrelAt(26.4, 0.15, -7.4);
    barrelAt(18.4, 0.15, -17.4);
    W.box(21, 0.15, -5, 22, 1.25, -4, 'crate', { dynamic: true, kind: 'crate', ledge: false });

    // ---------- invisible map-edge stops ----------
    W.collider(-41, -1, -61, -40, 30, 12, edge);
    W.collider(40, -1, -61, 41, 30, 12, edge);
    W.collider(-41, -1, -61.2, 41, 30, -60.2, edge);
    W.collider(-41, 0.9, 11.2, 41, 30, 12, edge);
    edgeFence(W, -40, 40, 11.2, 0.9);   // (15 Dec) a see-through fence on the south kerb wall, in front of the stop

    // ---------- skyline beyond the map (south faces only, coarse tiles: it is unlit) ----------
    coarse(6, () => {
      const far = [[-62, -88, -30, -62, 26], [-30, -92, 0, -62, 32], [0, -90, 30, -62, 24], [30, -88, 62, -62, 28],
        [-70, -62, -44, -10, 20], [44, -62, 70, -10, 22], [-70, -10, -44, 14, 16], [44, -10, 70, 14, 18]];
      for (const [x0, z0, x1, z1, h] of far) W.box(x0, -1, z0, x1, h, z1, 'skyline', { collide: false, faces: { py: false, ny: false, nz: false, px: x0 > 0 ? false : true, nx: x0 < 0 ? false : true } });
    });

    // =====================================================================================
    // CAMERA ZONES (the corner's 7, unchanged, then Area 1's)
    // =====================================================================================
    W.zone(-3.5, -7, 1.5, -1.0, -1, 3.2, { dist: 6.6, pitch: 47 });
    W.zone(-16, -24, 15, -7, -1, 2.2, { dist: 7.6, pitch: 47 });
    W.zone(1.5, -24, 15, -15.8, 2.2, 5.0, { dist: 7.8, pitch: 44 });
    W.zone(1.5, -24, 15, -19.6, 5.0, 20, { dist: 8.6, pitch: 40 });
    W.zone(1.5, -7, 13, -1, 3.2, 20, { dist: 8.2, pitch: 40 });
    W.zone(-16, -2, -3.5, 2.5, 2.4, 20, { dist: 7.6, pitch: 35 });
    W.zone(-16, -13, -3.5, -1, 9, 30, { dist: 9.2, pitch: 38 });
    // market lane: a touch closer and steeper over the stalls
    W.zone(15, -26, 30, -1, -1, 2.3, { dist: 7.8, pitch: 44 });
    // catwalk
    W.zone(5.5, -12.5, 21.5, -7, 3.3, 6, { dist: 8.4, pitch: 42 });
    // slide nook and duct mouth: close and steep, over the ice house
    W.zone(29.5, -14.5, 40, -10.5, -1, 2.5, { dist: 6.2, pitch: 56 });
    // yard entry behind the back wall: steeper so the wall drops out of frame
    W.zone(-40, -35, 40, -27, -1, 6, { dist: 7.6, pitch: 48 });
    // boss court: pulled back to show three fighters
    W.zone(-10, -48, 10, -35, -1, 2, { dist: 9.4, pitch: 44 });
    // wall-kick shaft: further back and flatter to show the climb
    W.zone(26.5, -46, 30.2, -37, -1, 9, { dist: 9.4, pitch: 33 });
    // container stack
    W.zone(12, -43, 20, -35, 2.2, 7, { dist: 8.8, pitch: 41 });
    // roof ring
    W.zone(-37, -55, -11, -32, 5.5, 20, { dist: 9.2, pitch: 40 });

    // ---------- plan 18: the delivery tricycle on the east street (it hurts; bell 1.5 s before it leaves) ----------
    // the plan's tram couldn't fit (a 3 m tram would hide Kai on the south side), so its fallback: a 1.1 m
    // cargo tricycle looping the empty east street, in its own painted lane 2.4 m south of the main path
    const TRIKE = W.platform(9, 0, 7.75, 10.6, 1.1, 8.75, 'metal', { axis: 'x', travel: 26, speed: 4, hold: 3, holdEnd: 3, hurt: 10, bell: 1.5 });
    W.platformDecor(TRIKE, [
      [9.0, 0.35, 7.8, 10.6, 1.1, 8.7, 'plain', 0x3a7ab0],          // cargo box (blue)
      [10.6, 0, 8.15, 11.0, 0.45, 8.35, 'dark'],                      // front wheel
      [9.1, 0, 7.72, 9.5, 0.4, 7.82, 'dark'], [9.1, 0, 8.68, 9.5, 0.4, 8.78, 'dark'],   // back wheels
      [10.85, 0.45, 8.22, 10.95, 1.15, 8.28, 'metal', 0x808890],      // fork and bars
      [10.6, 1.05, 8.0, 10.95, 1.12, 8.5, 'metal', 0x808890],
      [10.62, 0.9, 8.1, 10.9, 1.5, 8.4, 'plain', 0xd8c8a8],           // rider
      [10.66, 1.5, 8.16, 10.86, 1.72, 8.34, 'plain', 0xe0b088],
      [10.62, 1.7, 8.12, 10.9, 1.78, 8.38, 'plain', 0xc03028],         // cap
    ]);
    for (let x = 9; x < 37; x += 1.6) W.box(x, 0, 7.15, x + 0.8, 0.012, 7.27, 'paint', { collide: false });   // lane line
    for (let x = 9; x < 37; x += 1.6) W.box(x, 0, 9.23, x + 0.8, 0.012, 9.35, 'paint', { collide: false });

    // ---------- plan 13: poles and ropes ----------
    // the first pole: low, over a 2 m gap between two crate stacks on the street's south side, a mattress
    // below and coins in an arc (Kai's lane from the start runs at N -5, clear of it)
    B(-23, -22, -8.6, -7.4, 0, 0.5, 'crate', { ledge: false });                         // step
    B(-22, -18.4, -9.6, -6.4, 0, 1.0, 'crate', { ledge: false });                       // take-off stack
    B(-16.4, -12.8, -9.6, -6.4, 0, 1.0, 'crate', { ledge: false });                     // landing stack
    B(-18.3, -16.5, -9.4, -6.6, 0, 0.35, 'awning', { ledge: false, tint: 0xd8d0c8 });  // the mattress
    W.pole(-17.8, 3.4, 9.8, -17.8, 6.2, { id: 'firstPole' });
    for (const n of [-9.8, -6.2]) B(-17.86, -17.74, n - 0.06, n + 0.06, 0, 3.4, 'metal', { collide: false, tint: 0x5a5e66 });   // its two uprights
    // three flagpoles: a high road over the empty east street, from the top of X18 (a new ladder on its
    // south face) to a new balcony on the arcade roof's west side. Bars run N-S across the path east.
    W.ladder(15, -1 + 0.08, 0, 1, 0.15, 8.4, { x: 15, y: 8.4, z: -1.7 });
    const FLAGS = [[17.6, 10.8], [21.8, 10.6], [26.0, 10.4]];
    for (const [e, h] of FLAGS) {
      W.pole(e, h, -0.6, e, -4.6, { id: `flag${e}` });
      B(e - 0.08, e + 0.08, 4.6, 4.76, 0.15, h + 0.6, 'metal', { collide: false, tint: 0x8a8e96 });   // the mast at the bar's north end
      B(e + 0.08, e + 1.3, 4.66, 4.7, h - 0.2, h + 0.55, 'plain', { collide: false, tint: [0xc03028, 0xe0b040, 0x3a8ac0][FLAGS.findIndex((f) => f[0] === e)] });
    }
    B(29, 31, 1, 5, 6.75, 7, 'grate', { ledge: true, tint: 0x8a8e96 });                 // the balcony (on two brackets)
    for (const n of [1.3, 4.7]) B(29.1, 31, n - 0.06, n + 0.06, 5.9, 6.75, 'metal', { collide: false, tint: 0x5a5e66 });
    // ---------- plan 12: bouncers ----------
    // two market umbrellas in the alley south of the court (kept 6.8 m from the 6 m roof by the market gate:
    // a bounce plus a ledge grab must not reach it); two parked cars against the east street's north kerb
    // (1.4 m tall: never south of a path); a dumpster in the alley strip against a wall; two crash mattresses
    // in the yard under the roof loop's drops (off R7's south edge and off R6's east edge)
    const umbrellas = [W.bouncer('umbrella', 22.8, 0.15, -11.3, { tint: 0xd84a3a }), W.bouncer('umbrella', 23.0, 0.15, -14.0, { tint: 0x3a8ac0 })];
    W.bouncer('car', 16, 0, 2.0, { tint: 0x3a6a9a });
    W.bouncer('car', 35, 0, 2.0, { tint: 0xa8302a });
    W.bouncer('dumpster', 5.5, 0.15, -18.9);
    W.bouncer('mattress', -17, 0, -39.9, { stack: 2 });
    W.bouncer('mattress', -10.5, 0, -49, { stack: 2, along: 'z' });

    // ---------- plan 17: a shop sign that breaks loose, over the 6 m alley between M7 (2.45) and M6 (2.65) at
    // N 7: grab its rail from M7's east edge, it swings across to M6; an awning below for a bad let-go; once it
    // falls, a pole in its place (the walk round, down to the alley and up, stays) ----------
    W.neonSign(24, 2.45 + 2.0 + 4.5 * Math.cos(34 * Math.PI / 180), -7, { id: 'shopSign', dir: 1, color: 0x3af0c0, pole: [23.4, 4.85, -8, 23.4, -6], groundY: 0.15, farY: 2.65 });
    // (no awning under it: the alley is the old way north to the market, and an awning there blocked it. A bad
    // let-go drops him onto the alley floor, a safe floor with no restart, and M7 is a ledge grab from it)

    // ---------- plan 15: daredevil spots (dressing and chevrons; src/game/spots/defs.js) ----------
    const spotRefs = buildSpots(W, '1');
    // plan 20: toys (src/game/toys.js): two vending machines by fight spaces, the east street's arcade and trolley,
    // a payphone off the plaza, a lucky cat on the market crate, chimes under the tea shop's eaves
    W.toy('vending', 27.7, 0.15, 0.6); W.toy('vending', 25.5, 0, 37.6); W.toy('arcade', 28.75, 0.15, 0.65);   // (clear of plan 02's arcade wall run, plan 13's X18 ladder and the S6 seal climb) W.toy('trolley', 21, 0, -4);
    // plan 27: side jobs (src/game/jobs.js): Auntie Fong's cat on the tea-shop roof, the noodle man's bowl for the
    // customer up there
    W.giver('fong', 12.2, 0.15, 0.55, { look: 'auntie' }); W.giver('noodle', 39.4, 0.15, 0.6, { look: 'noodleMan' });
    W.jobSpots = { cat: [9.2, 3.75, 3.0], customer: [4.5, 3.75, 3.0] };
    W.toy('payphone', -8, 0.15, 0.86); W.toy('cat', 21.5, 1.25, 4.5); W.toy('chimes', 30.3, 1.75, 0.7);

    // ---------- plan 14: zip lines ----------
    // from the relay roof (R7, 10.4) east down into the yard: the fast way back after the relay
    // (it starts at N 43.6: the old route's step off the roof's east edge at N 42 must stay a plain drop)
    W.zip(-11.6, 12.8, -43.6, 10.5, 2.5, -40.5, { id: 'yardZip', washing: 3 });
    B(10.4, 10.6, 40.4, 40.6, 0, 2.8, 'metal', { collide: false, tint: 0x5a5e66 });
    B(-12.1, -11.9, 43.5, 43.7, 10.4, 13.1, 'metal', { collide: false, tint: 0x5a5e66 });
    // from the east roofs (M16, 5) north-west down into the market court
    // (18 Dec) it starts just past the roof's edge (E 31), from a post with an arm: started over the roof, his feet caught it and he let go at once
    W.zip(30.55, 7.1, -9.9, 25.0, 2.65, -17.5, { id: 'marketZip', washing: 2 });
    B(24.9, 25.1, 17.4, 17.6, 0.15, 2.95, 'metal', { collide: false, tint: 0x5a5e66 });
    B(31.1, 31.3, 9.8, 10, 5, 7.3, 'metal', { collide: false, tint: 0x5a5e66 }); B(30.5, 31.1, 9.85, 9.95, 7.1, 7.22, 'metal', { collide: false, tint: 0x5a5e66 });
    // (no lantern ropes over the market: the alley is where the camera stands while Kai fights in the
    // Lion's court, and the ropes hid him from it)

    // (plan 31, 15 Dec: every wall can be climbed and run, src/world/wallruns.js; the user: "open everything", so no walls are closed)
    // (17 Dec) the city round the map: ground past the edges, lit blocks west, east and north (src/world/outskirts.js)
    outskirts(W, { e: [-40, 40], n: [-11.2, 60], y: 0, ground: 'asphalt', block: 'skyline', trim: 'concrete', gap: 2.5 });
    W.areaKey = '1';   // (build step 29: the wall dresser dresses what the play camera sees near this area's main path)
    W.finalize(scene);
    // L5 stays out of the ladder list until it is kicked down (the climb code does not check "active")
    W.ladders.splice(W.ladders.indexOf(relayLadder.ladder), 1);

    // =====================================================================================
    // CUTAWAYS: named groups hidden while Kai is where they would block the view
    // =====================================================================================
    const G = W.groupMeshes;
    const N = (p) => -p.z;
    const inRect = (p, e0, e1, n0, n1) => p.x >= e0 && p.x <= e1 && N(p) >= n0 && N(p) <= n1;
    const cutaways = [
      // plan 15: the window-crash shack, while Kai is just north of it
      { group: W.groupMeshes.spotShack, hide: (p) => p.x > 18 && p.x < 24 && -p.z > 42.1 && -p.z < 50 && p.y < 5.5 },
      // plan 12: an umbrella's canopy is hidden while Kai is just north of it (it stands south of his path)
      ...umbrellas.map((u) => ({ group: u.entry.mesh, hide: (p) => Math.abs(p.x - u.x) < 1.8 && -p.z > -u.z + 0.6 && -p.z < -u.z + 6 && p.y < u.top })),
      // the corner's gate roof (as level.js)
      { group: G.gateTop, hide: (p) => p.z < GZ - 0.3 && p.x > -3.8 && p.x < 1.8 && p.y < 4 },
      // plan 01 fix 1: back wall X23/X24 and gates M18-M20 while Kai is at N 27-35 below H 6
      { group: G.backWall, hide: (p) => N(p) >= 27 && N(p) <= 35 && p.y < 6 },
      // plan 01 fix 2: the ice house roof while Kai is in the slide nook or at the duct
      { group: G.iceHouse, hide: (p) => inRect(p, 29.5, 40, 10.6, 14.4) && p.y < 4 },
      { group: G.coldStoreRoof, hide: (p) => inRect(p, 28.5, 40, 26, 33) && p.y < 6 },
      { group: G.teaRoof, hide: (p) => inRect(p, 1.5, 13.5, 7, 10.8) && p.y < 2.5 },
      { group: G.stallNoodles, hide: (p) => inRect(p, 17, 23, 16, 19.5) && p.y < 2 },
      { group: G.stallFish, hide: (p) => inRect(p, 16.5, 21.5, 8, 11.2) && p.y < 1.9 },
      { group: G.roofR7, hide: (p) => inRect(p, -21, -11, 44, 46.5) && p.y < 5 },
      { group: G.shed, hide: (p) => inRect(p, -4, 1.2, 21.8, 23.2) && p.y < 2 },
      { group: G.duct, hide: (p) => inRect(p, 29, 34.5, 10.4, 14.6) && p.y < 2 },
      // tea cloth: only while Kai walks underneath it on the pavement (kept for approach and take-off)
      { group: G.teaCloth, hide: (p) => p.x > 2.3 && p.x < 8.8 && N(p) > -1.2 && N(p) < 1 && p.y < 1.4 },
      { group: G.cinemaCanopy, hide: (p) => inRect(p, -35, -19.5, -1.3, 1) && p.y < 3 },
      { group: G.catwalk, hide: (p) => inRect(p, 5.5, 21.5, 7, 15.5) && p.y < 3.4 },
      { group: G.lanternsS, hide: (p) => inRect(p, 20, 28, 5, 9.5) && p.y < 3 },
      { group: G.lanternsN, hide: (p) => inRect(p, 21, 28, 13, 17.5) && p.y < 3 },
      // yard: blocks south of a ground lane
      { group: G.yardStack, hide: (p) => inRect(p, 12, 20, 42, 48) && p.y < 2.4 },
      { group: G.kickWalls, hide: (p) => inRect(p, 23, 34, 45, 51) && p.y < 3 },
      { group: G.roofR1, hide: (p) => inRect(p, -23, -11, 39, 47) && p.y < 5 },
      { group: G.roofR2, hide: (p) => inRect(p, -36, -23, 40, 47) && p.y < 5 },
      { group: G.dyeCloth, hide: (p) => inRect(p, -34, -27, 40, 46) && p.y < 6.8 },
      // corner building X18 (H 8.4) while Kai is behind it: the M3 catwalk (H 3.9) and the floor below
      { group: G.cornerX18, hide: (p) => inRect(p, 12, 18.5, 9, 16) && p.y < 8 },
      // lift house R5 while Kai is on the 1 m strip of R4 behind it (not while he stands on top, at S8)
      { group: G.liftR5, hide: (p) => inRect(p, -36, -31, 53, 54.5) && p.y < 11 },
    ];

    // =====================================================================================
    // POINTS (answer.md section 4), in game numbers
    // =====================================================================================
    const P = (e, n, h) => ({ x: e, y: h, z: -n });
    W.checkpoint('C1', -36.5, 0, 5, Math.PI / 2, 'START');
    W.checkpoint('C2', 24, 0.15, -20, Math.PI, 'MARKET');
    W.checkpoint('C3', 24, 0, -28, Math.PI, 'YARD GATE');
    const sealDefs = [
      ['S1', -37.5, -0.5, 2.4, 'TICKET BOOTH'],
      ['S2', -6, 11, 9.75, 'FIRE ESCAPE'],
      ['S3', 7, 5, 3.75, 'TEA BOUNCE'],
      ['S4', 5, 21, 5, 'ANNEX'],
      ['S5', 37, 12.5, 0.15, 'DUCT NOOK'],
      ['S6', 17, 41, 5.2, 'DOUBLE FREIGHT'],
      ['S7', 25.5, 43, 6, 'THE SHAFT'],
      ['S8', -33.5, 51.5, 11.6, 'LIFT HOUSE'],
    ];
    const seals = sealDefs.map(([id, e, n, h, label]) => W.pickup('seal', e, h + 0.75, -n, { id, label }));
    const buns = [
      W.pickup('bun', -18.5, 0, 3.5, { id: 'D1', hidden: true, crate: crateP8 }),
      W.pickup('bun', 10.5, 0, -37.5, { id: 'D2', hidden: true, crate: crateY7 }),
      W.pickup('bun', 34.5, 0.15, -12.5, { id: 'D3' }),
      W.pickup('bun', -28, 9.1, -48, { id: 'D4' }),
    ];
    const T = (style, e, n, h, group, o = {}) => ({ style, x: e, y: h, z: -n, patrol: [e - 1.6, e + 1.6], axis: 'x', group, ...o });
    // plan 10: how each arrives (src/game/entrances.js): the plaza pair burst out of the cinema doors, the
    // market trio pop from crates and run in from behind the stalls, the yard sentries come by van, the Iron
    // Vest's helpers drop from above
    const EN = (kind, e, h, n, o) => W.entrance(kind, e, h, n, o);
    const vanTo = { vanId: 'yardVan', from: [36.6, 33.6], to: [9.7, 33.6], near: 15 };
    const thugs = [
      T('thugRed', -29, -4, 0, 'plaza', { entrance: EN('door', -31.75, 0, 0.96, { yaw: 0, spare: { e: -26.5, n: -6.5, kind: 'run' } }) }),
      T('thugSuit', -24, -8, 0, 'plaza', { entrance: EN('door', -22.75, 0, 0.96, { yaw: 0, spare: { e: -26.5, n: -6.5, kind: 'run' } }) }),
      T('thugRed', 23, 23, 0.15, 'market', { entrance: EN('crate', 23, 0.15, 23, { at: [20.2, 22.4], yaw: Math.PI / 2, spare: { e: 21.5, n: 20.5, kind: 'run' } }) }),
      T('thugRed', 28, 21, 0.15, 'market', { entrance: EN('crate', 28, 0.15, 21, { at: [19.6, 19.2], yaw: Math.PI / 2, spare: { e: 21.5, n: 20.5, kind: 'run' } }) }),
      T('thugSuit', 26, 18, 0.15, 'market', { entrance: EN('run', 26, 0.15, 18, { from: [15.6, 21.6], spare: { e: 21.5, n: 20.5, kind: 'run' } }) }),
      T('thugRed', 4, 33, 0, 'sentries', { entrance: EN('van', 4, 0, 33, vanTo) }),
      T('thugSuit', -2, 36, 0, 'sentries', { entrance: EN('van', -2, 0, 36, vanTo) }),
      T('thugRed', -6, 33, 0, 'sentries', { entrance: EN('van', -6, 0, 33, vanTo) }),
      T('thugRed', -5, 43, 0, 'bruiser', { entrance: EN('drop', -5, 0, 43, { spare: { e: -3, n: 40.5, kind: 'drop' } }) }),
      T('thugSuit', 6, 42, 0, 'bruiser', { entrance: EN('drop', 6, 0, 42, { spare: { e: 4, n: 44, kind: 'drop' } }) }),
    ];
    const boss = T('thugBruiser', 1, 40, 0, 'bruiser', {
      boss: true, name: 'IRON VEST', hp: 6, scale: 1.18, walk: 1.05, punch: 18, punchRate: 0.85, weight: 1.9, downAt: 4, heavyDowns: false,
    });

    const level = normalizeBuiltDistrict(this, W, {
      thugs,
      boss,
      seals,
      smashables: [...W.dynamic.filter((d) => d.kind === 'crate' || d.kind === 'barrel'), relay],
      exitGate: harborGate,
      spawn: this.spawn,
    });
    // plan 03: ~110 breakables, placed once the checkpoints, seals and buns exist (each spot checked), then baked
    placeBreakables(W, '1', this.spawn);
    W.finalizeLate();
    return Object.assign(level, {
      spotRefs,
      W,
      // plan 02: coins in the air along the wall runs (placed exactly, no floor snap): [E, N, H]
      airCoins: [
        [[-18.8, -8, 2.2], [-17.8, -8, 1.7], [-16.6, -8, 2.2], [-15.2, -8, 2.0]],   // plan 13: the first pole's arc
        [[18.4, 2.6, 9.4], [21.0, 2.6, 9.6], [23.6, 2.6, 9.3], [26.8, 2.6, 9.0], [29.6, 2.6, 7.8]],   // plan 13: the flagpole road
        [[-30.5, 0.62, 1.75], [-23.8, 0.62, 1.5]],
        [[31.6, 0.62, 1.75], [37.4, 0.62, 1.5]],
        [[24, 54.62, 1.6], [30, 54.62, 1.4]],
      ],
      cutaways,
      buns,
      relay,
      relayLadder,
      relayLamp: G.relayLamp,
      gates: { market: marketGate, ret: returnGate, harbor: harborGate },
      exit: { e0: 0, e1: 6, n0: 58.4, n1: 60 },
      triggers: {
        // encounter rectangles from answer.md section 4 (map numbers)
        plaza: { e0: -31, e1: -22, n0: -10.4, n1: -2.3 },
        market: { e0: 21, e1: 30, n0: 16.5, n1: 25.5 },
        sentries: { e0: -8, e1: 8, n0: 31, n1: 39 },
        court: { e0: -8, e1: 8, n0: 34, n1: 46 },
      },
      guide: {
        plaza: P(-26, -6, 0), market: P(24, 20, 0.15), sentries: P(0, 34, 0), relay: P(-16, 42.5, 10.4),
        bruiser: P(1, 40, 0), exit: P(3, 58.5, 0),
      },
    });
  },
});
