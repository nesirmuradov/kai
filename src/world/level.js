// The test slice: one Chinatown street corner at dusk, about 30 x 30 m.
// Street (y 0) -> sidewalk (y 0.15) -> tenement with a fire escape (west), alley under a red
// gate (middle), tea shop with a bouncy awning and a roof (east), back yard with a container,
// a tin shed and a security fence (north). Camera looks north (-Z).
import { THREE } from '../setup.js';
import { WorldBuilder } from './builder.js';

export function buildLevel(scene, tex) {
  const W = new WorldBuilder(tex);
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

  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const M4 = () => new THREE.Matrix4();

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
  W.box(SH.x0, 0.15, SH.z0, SH.x1, SH.top, SH.z1, 'plaster', { faces: { py: 'concrete' } });
  W.box(SH.x0 - 0.06, SH.top - 0.1, SH.z1, SH.x1 + 0.06, SH.top + 0.1, SH.z1 + 0.14, 'concrete', { collide: false });
  // storefront
  W.quad(V(2.8, 0.55, SH.z1 + 0.02), V(5.2, 0, 0), V(0, 1.75, 0), 'shopWin');
  W.quad(V(8.9, 0.15, SH.z1 + 0.02), V(1.3, 0, 0), V(0, 2.3, 0), 'door');
  W.quad(V(10.7, 0.9, SH.z1 + 0.02), V(1.4, 0, 0), V(0, 1.4, 0), 'winLit');
  W.quad(V(3.1, 2.68, SH.z1 + 0.03), V(4.6, 0, 0), V(0, 0.95, 0), 'sign');
  W.quad(V(10.4, 2.62, SH.z1 + 0.03), V(2.2, 0, 0), V(0, 0.55, 0), 'neon');
  // striped awning: the bounce pad (flat top, thin valance)
  const AW = { x0: 2.5, x1: 8.6, z0: SH.z1, z1: SH.z1 + 2.3, y: 2.3 };
  W.box(AW.x0, AW.y - 0.16, AW.z0, AW.x1, AW.y, AW.z1, 'awning', { tag: 'awning', bounce: true, ledge: false });
  W.box(AW.x0, AW.y - 0.5, AW.z1 - 0.04, AW.x1, AW.y - 0.16, AW.z1, 'awning', { collide: false });
  for (const x of [AW.x0 + 0.1, AW.x1 - 0.1]) W.box(x - 0.03, AW.y - 0.5, AW.z1 - 0.3, x + 0.03, AW.y - 0.1, AW.z1 - 0.24, 'metal', { collide: false });
  // fruit stall under the awning's edge: the step up onto it
  W.box(3.0, 0.15, 1.35, 5.2, 1.45, 2.05, 'crate', { uvMode: 'face', ledge: false, tint: 0xd8c8a0 });
  for (const [x, col] of [[3.3, 0xe86a2a], [3.9, 0x4a9a3a], [4.5, 0xe8b030], [5.0, 0xc83a22]]) {
    W.geom(new THREE.SphereGeometry(0.22, 6, 4), 'plain', M4().makeTranslation(x, 1.52, 1.7).scale(V(1.2, 0.5, 1.4)), col);
  }
  W.light(6.9, 2.0, 0.7, [1.0, 0.76, 0.45], 1.25, 7.0);   // shop window spill, east of the stall
  W.light(5.4, 3.1, 0.4, [1.0, 0.3, 0.2], 0.5, 3.6, false);
  W.light(11.5, 2.9, -0.4, [1.0, 0.35, 0.65], 0.75, 4.2, false);
  // parapet on the east edge, roof furniture
  W.box(SH.x1 - 0.3, SH.top, SH.z0, SH.x1, SH.top + 0.55, SH.z1, 'concrete', { ledge: false });
  W.box(2.4, SH.top, -6.6, 4.6, SH.top + 2.3, -4.6, 'brickRed', { faces: { py: 'concrete' } });
  W.quad(V(2.9, SH.top, -4.58), V(1.1, 0, 0), V(0, 2.0, 0), 'door');
  W.light(3.5, SH.top + 2.5, -4.1, [1.0, 0.8, 0.5], 0.9, 5.0);
  W.box(7.0, SH.top, -6.4, 8.4, SH.top + 1.0, -5.2, 'ac', { uvMode: 'face' });
  for (const [x, z] of [[10.4, -6.2], [11.8, -6.2], [10.4, -4.8], [11.8, -4.8]]) W.box(x - 0.06, SH.top, z - 0.06, x + 0.06, SH.top + 1.4, z + 0.06, 'metal', { collide: false });
  W.geom(new THREE.CylinderGeometry(0.95, 0.95, 1.5, 9), 'metal', M4().makeTranslation(11.1, SH.top + 2.15, -5.5), 0x9aa0a8);
  W.collider(10.2, SH.top, -6.4, 12.0, SH.top + 2.9, -4.6);
  // taller corner building east of the shop frames the street
  W.box(13, 0.15, -9, 17, 8.4, -1, 'brick', { faces: { py: 'concrete' } });
  W.quad(V(13.6, 4.4, -0.98), V(1.3, 0, 0), V(0, 1.4, 0), 'winLit');
  W.quad(V(15.5, 4.4, -0.98), V(1.3, 0, 0), V(0, 1.4, 0), 'winDark');

  // ---------------- back yard (north, open to the camera) ----------------
  W.box(-15.5, 0.15, -27, 18, 11, -23, 'brick', { faces: { py: 'concrete' }, ledge: false });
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
  W.box(-3.4, 0.15, -21.8, 0.6, 2.5, -18.2, 'tin', { faces: { py: false } });
  const roofGeo = new THREE.BoxGeometry(4.5, 0.12, 4.1);
  W.geom(roofGeo, 'tin', M4().makeTranslation(-1.4, 2.62, -20.0).multiply(M4().makeRotationX(0.14)));
  W.collider(-3.4, 2.5, -21.8, 0.6, 2.62, -18.2);
  W.quad(V(-2.2, 0.15, -18.18), V(1.1, 0, 0), V(0, 2.0, 0), 'door');
  W.box(-1.75, 2.15, -18.2, -1.55, 2.3, -17.9, 'glow', { collide: false });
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

  // ---------------- skyline beyond the map ----------------
  const far = [[-40, -60, -10, -30, 22], [-10, -62, 14, -34, 28], [14, -58, 40, -30, 20], [26, -30, 44, -6, 18], [-46, -30, -22, -4, 16]];
  for (const [x0, z0, x1, z1, h] of far) W.box(x0, -1, z0, x1, h, z1, 'skyline', { collide: false, faces: { py: false, ny: false } });

  // ---------------- camera zones ----------------
  W.zone(-3.5, -7, 1.5, -1.0, -1, 3.2, { dist: 6.6, pitch: 47 });
  W.zone(-16, -24, 15, -7, -1, 2.2, { dist: 7.6, pitch: 47 });
  W.zone(1.5, -24, 15, -15.8, 2.2, 5.0, { dist: 7.8, pitch: 44 });
  W.zone(1.5, -24, 15, -19.6, 5.0, 20, { dist: 8.6, pitch: 40 });
  W.zone(1.5, -7, 13, -1, 3.2, 20, { dist: 8.2, pitch: 40 });
  W.zone(-16, -2, -3.5, 2.5, 2.4, 20, { dist: 7.6, pitch: 35 });
  W.zone(-16, -13, -3.5, -1, 9, 30, { dist: 9.2, pitch: 38 });

  W.finalize(scene);
  return {
    W,
    cutaways: [{ group: W.groupMeshes.gateTop, hide: (p) => p.z < GZ - 0.3 && p.x > -3.8 && p.x < 1.8 && p.y < 4 }],
    colliders: W.colliders,
    lights: W.lights,
    ladders: W.ladders,
    zones: W.zones,
    smashables: W.dynamic,
    spawn: { x: -0.9, y: 0.15, z: 1.3, yaw: Math.PI },
    thugs: [
      { style: 'thugRed', x: -6.2, y: 0.15, z: 0.9, patrol: [-9.5, -3.5], axis: 'x' },
      { style: 'thugRed', x: 6.5, y: 0.15, z: -11.5, patrol: [2.5, 11.5], axis: 'x' },
      { style: 'thugSuit', x: 8.0, y: SH.top, z: -3.4, patrol: [5.0, 11.6], axis: 'x' },
    ],
    dragons: [
      { x: -9.6, y: P2 + 0.75, z: TEN.z1 + 0.7, label: 'FIRE ESCAPE' },
      { x: 4.2, y: 4.4, z: -0.3, label: 'AWNING FLIP' },
      { x: 8.2, y: AX.top + 0.75, z: -20.7, label: 'ANNEX ROOF' },
      { x: 13.3, y: 0.85, z: -20.2, label: 'BACK YARD' },
    ],
    fallY: -8,
  };
}
