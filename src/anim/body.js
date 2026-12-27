// Low-poly PS1 bodies, built straight onto the mocap skeleton's rest pose (a T-pose, in cm).
// One skinned mesh per character: rings lofted along each bone, vertex colours for cloth,
// a small drawn face texture on the head. Each vertex follows at most two bones.
import { THREE } from '../setup.js';
import { CORE_BONES } from './mocap.js';
import { OLD_LOOK } from '../game/looks.js';

const BI = Object.fromEntries(CORE_BONES.map((b, i) => [b, i]));
const WHITE_UV = [56 / 64, 0.5];

export const STYLES = {
  kai: {
    skin: 0xd59b6c, skinHex: '#d59b6c', hair: 0x1a1210, hairHex: '#1a1210',
    top: 0xe8e6de, topBack: 0xd4d2cc, trim: 0xb3261e, sleeves: 'short',
    pants: 0x3d63a3, pantsDark: 0x283f6e, pantsLight: 0x5a80bc, flare: 1.28,
    belt: 0x2a2018, shoe: 0xe4e2dc, stripe: 0xc0302a, sole: 0x55585e,
    wraps: 0xa8261c, headband: 0xc8261c, hairStyle: 'spiky', angry: true,
    build: 1.0,
  },
  thugRed: {
    skin: 0xc28a60, skinHex: '#c28a60', hair: 0x141214, hairHex: '#141214',
    top: 0x6e1a22, topBack: 0x5a141b, trim: 0xd8a83a, sleeves: 'long', frog: true,
    pants: 0x1e1e26, pantsDark: 0x131318, pantsLight: 0x2a2a34, flare: 1.06,
    belt: 0x0c0c0e, shoe: 0x18181c, stripe: 0x18181c, sole: 0xc8c8c8,
    cap: 0x5c1018, hairStyle: 'cap', stubble: true, angry: true, build: 1.06,
  },
  // (16 Dec) the dodging thug: the red thug's cut in a mustard-yellow vest with short sleeves and a yellow cap, so he reads
  // as a different kind at a glance
  thugQuick: {
    skin: 0xc8905e, skinHex: '#c8905e', hair: 0x141214, hairHex: '#141214',
    top: 0xc8961e, topBack: 0xa87a18, trim: 0x2a1a10, sleeves: 'short', frog: false,
    pants: 0x1e1e26, pantsDark: 0x131318, pantsLight: 0x2a2a34, flare: 1.02,
    belt: 0x0c0c0e, shoe: 0xd8d8d0, stripe: 0xc03020, sole: 0xe8e8e0,
    cap: 0xd8a820, hairStyle: 'cap', stubble: false, angry: true, build: 0.98,
  },
  thugSuit: {
    skin: 0xb98058, skinHex: '#b98058', hair: 0x0e0c0c, hairHex: '#0e0c0c',
    top: 0x363842, topBack: 0x2c2e36, trim: 0x2a2c34, sleeves: 'long', suit: true,
    pants: 0x30323a, pantsDark: 0x25272e, pantsLight: 0x3a3c46, flare: 1.0,
    belt: 0x101012, shoe: 0x101012, stripe: 0x101012, sole: 0x202022,
    hairStyle: 'slick', shades: true, build: 1.04,
  },
  // Area 1 boss: the Iron Vest Bruiser. Steel-grey padded vest, bare taped arms, shaved head.
  // Drawn 1.18x bigger by the thug code (def.scale); 'build' only thickens the body.
  thugBruiser: {
    skin: 0xb07a52, skinHex: '#b07a52', hair: 0x1a1412, hairHex: '#2a2420',
    top: 0x5e646c, topBack: 0x4c5158, trim: 0xb08a3a, sleeves: 'short',
    pants: 0x2a2620, pantsDark: 0x1c1a16, pantsLight: 0x38332a, flare: 1.04,
    belt: 0x6a4a20, shoe: 0x141210, stripe: 0x141210, sole: 0x3a3a3a,
    wraps: 0xd8d0b8, hairStyle: 'shaved', stubble: true, angry: true, build: 1.22,
  },
  // plan 09: the five new kinds (looks made from the same parts)
  thugThrower: {   // cap and an olive vest over a short-sleeved shirt
    skin: 0xc08860, skinHex: '#c08860', hair: 0x141214, hairHex: '#141214',
    top: 0x5a6a3a, topBack: 0x4a5830, trim: 0xd8c890, sleeves: 'short',
    pants: 0x2a2a30, pantsDark: 0x1c1c22, pantsLight: 0x36363e, flare: 1.04,
    belt: 0x0c0c0e, shoe: 0x18181c, stripe: 0x18181c, sole: 0xc8c8c8,
    cap: 0x3a4a28, hairStyle: 'cap', stubble: true, angry: true, build: 0.98,
  },
  thugBatter: {    // a baseball shirt and cap
    skin: 0xb9845c, skinHex: '#b9845c', hair: 0x141214, hairHex: '#141214',
    top: 0xe8e4d8, topBack: 0xd4d0c4, trim: 0x2a4aa0, sleeves: 'short',
    pants: 0x6a6e78, pantsDark: 0x50545c, pantsLight: 0x80848e, flare: 1.02,
    belt: 0x101012, shoe: 0x202024, stripe: 0x2a4aa0, sole: 0xe0e0e0,
    cap: 0x2a4aa0, hairStyle: 'cap', angry: true, build: 1.06,
  },
  thugGrabber: {   // huge, a white undershirt with braces (the trim), shaved head
    skin: 0xa87850, skinHex: '#a87850', hair: 0x1a1412, hairHex: '#2a2420',
    top: 0xe0dcd0, topBack: 0xccc8bc, trim: 0x6a2a1a, sleeves: 'short',
    pants: 0x3a3428, pantsDark: 0x2a261c, pantsLight: 0x4a4434, flare: 1.02,
    belt: 0x6a2a1a, shoe: 0x141210, stripe: 0x141210, sole: 0x3a3a3a,
    hairStyle: 'shaved', stubble: true, angry: true, build: 1.32,
  },
  thugAcrobat: {   // a headband and loose trousers
    skin: 0xc89468, skinHex: '#c89468', hair: 0x141018, hairHex: '#141018',
    top: 0x1e2a3a, topBack: 0x18222e, trim: 0xd8a83a, sleeves: 'short',
    pants: 0x8a2a2a, pantsDark: 0x6a1e1e, pantsLight: 0xa83a3a, flare: 1.34,
    belt: 0xd8a83a, shoe: 0x101012, stripe: 0x101012, sole: 0xd8d0c0,
    wraps: 0xd8d0b8, headband: 0xe8c040, hairStyle: 'spiky', angry: true, build: 0.94,
  },
  thugChef: {      // chef whites and a white cap (the hat)
    skin: 0xc49068, skinHex: '#c49068', hair: 0x141214, hairHex: '#141214',
    top: 0xf0ece4, topBack: 0xdcd8d0, trim: 0x9aa0a8, sleeves: 'long', frog: true,
    pants: 0x2a2a2e, pantsDark: 0x1c1c20, pantsLight: 0x36363c, flare: 1.04,
    belt: 0xe0dcd4, shoe: 0x101012, stripe: 0x101012, sole: 0xc8c8c8,
    cap: 0xf4f2ee, hairStyle: 'cap', stubble: true, angry: true, build: 1.12,
  },
  // Area 3 boss: Master Leung. White grandmaster tunic with gold frogs and cuffs, black sash,
  // black flared trousers, grey hair in a topknot and a grey beard.
  // plan 27: the neighbours who give the side jobs (and the noodle customer on the tea-shop roof)
  auntie: {
    skin: 0xd09a70, skinHex: '#d09a70', hair: 0x9a968e, hairHex: '#9a968e',
    top: 0x8a3a6a, topBack: 0x74305a, trim: 0xe8c8d8, sleeves: 'long', frog: true,
    pants: 0x2a2a3a, pantsDark: 0x1e1e2a, pantsLight: 0x36364a, flare: 1.1,
    belt: 0x1a1a22, shoe: 0x2a1a14, stripe: 0x2a1a14, sole: 0x3a3a3a, hairStyle: 'topknot', build: 0.92,
  },
  noodleMan: {
    skin: 0xc8905e, skinHex: '#c8905e', hair: 0x18120e, hairHex: '#18120e',
    top: 0xe8e4d8, topBack: 0xd4d0c4, trim: 0xd02a20, sleeves: 'short',
    pants: 0x50525a, pantsDark: 0x3c3e44, pantsLight: 0x62646c, flare: 1.0,
    belt: 0x1a1a1a, shoe: 0x1a1a1a, stripe: 0x1a1a1a, sole: 0x8a8a8a, cap: 0xe8e4d8, hairStyle: 'cap', build: 1.02,
  },
  // plan 28: the dojo's practice dummy (a padded stunt man in tan, red pads) and the crew member (black crew T-shirt, cap)
  stuntDummy: {
    skin: 0xc8a878, skinHex: '#c8a878', hair: 0xb8202a, hairHex: '#b8202a',
    top: 0xc8a878, topBack: 0xb89868, trim: 0xb8202a, sleeves: 'long',
    pants: 0xb89868, pantsDark: 0x9a7c50, pantsLight: 0xd8b888, flare: 1.0,
    belt: 0xb8202a, shoe: 0x6a5a40, stripe: 0xb8202a, sole: 0x4a4030, headband: 0xb8202a, hairStyle: 'slick', build: 1.06,
  },
  crew: {
    skin: 0xc49064, skinHex: '#c49064', hair: 0x1a1410, hairHex: '#1a1410',
    top: 0x1e1e22, topBack: 0x18181c, trim: 0xf0e040, sleeves: 'short',
    pants: 0x4a5a6a, pantsDark: 0x3a4858, pantsLight: 0x5a6a7a, flare: 1.0,
    belt: 0x1a1410, shoe: 0x2a2a2a, stripe: 0x2a2a2a, sole: 0x6a6a6a, headband: 0x2a3a8a, hairStyle: 'slick', build: 1.0,
  },
  customer: {
    skin: 0xc49064, skinHex: '#c49064', hair: 0x141010, hairHex: '#141010',
    top: 0x3a6a4a, topBack: 0x2e5a3c, trim: 0x2a4a34, sleeves: 'short',
    pants: 0x3a3428, pantsDark: 0x2a261c, pantsLight: 0x4a4434, flare: 1.0,
    belt: 0x1a1410, shoe: 0x3a2a1a, stripe: 0x3a2a1a, sole: 0x6a6a6a, hairStyle: 'slick', build: 1.0,
  },
  cook: {
    skin: 0xc28a5c, skinHex: '#c28a5c', hair: 0x101010, hairHex: '#101010',
    top: 0xd8d0c0, topBack: 0xc4bcac, trim: 0xd02020, sleeves: 'short',
    pants: 0x2a2a2e, pantsDark: 0x1e1e22, pantsLight: 0x36363c, flare: 1.0,
    belt: 0x8a2a1a, shoe: 0x1a1a1a, stripe: 0x1a1a1a, sole: 0x6a6a6a, headband: 0xd02020, hairStyle: 'spiky', build: 1.04,
  },
  boatman: {
    skin: 0xb07848, skinHex: '#b07848', hair: 0x8a8680, hairHex: '#8a8680',
    top: 0x3a5a7a, topBack: 0x2e4a66, trim: 0x2a3a4a, sleeves: 'short',
    pants: 0x2a3440, pantsDark: 0x1e2630, pantsLight: 0x36424e, flare: 1.08,
    belt: 0x1a1a1a, shoe: 0x2a2a2a, stripe: 0x2a2a2a, sole: 0x5a5a5a, cap: 0xc8a860, hairStyle: 'cap', beard: 0x8a8680, build: 1.0,
  },
  lanternLady: {
    skin: 0xd8a478, skinHex: '#d8a478', hair: 0x141010, hairHex: '#141010',
    top: 0xc82a2a, topBack: 0xb02424, trim: 0xe8c040, sleeves: 'long', frog: true,
    pants: 0x1a1a22, pantsDark: 0x101016, pantsLight: 0x26262e, flare: 1.12,
    belt: 0x101010, shoe: 0x1a1a1a, stripe: 0x1a1a1a, sole: 0x3a3a3a, hairStyle: 'topknot', build: 0.9,
  },
  gongKeeper: {
    skin: 0xc08860, skinHex: '#c08860', hair: 0xc8c4bc, hairHex: '#c8c4bc',
    top: 0xd88a2a, topBack: 0xc07a20, trim: 0x8a3a1a, sleeves: 'long',
    pants: 0xd88a2a, pantsDark: 0xc07a20, pantsLight: 0xe89a3a, flare: 1.3,
    belt: 0x8a3a1a, shoe: 0x3a2a1a, stripe: 0x3a2a1a, sole: 0x5a4a3a, sash: 0x8a3a1a, beard: 0xc8c4bc, hairStyle: 'topknot', build: 0.96,
  },
  bossLeung: {
    skin: 0xc49068, skinHex: '#c49068', hair: 0xc8c4bc, hairHex: '#bcb8b0',
    top: 0xece6d4, topBack: 0xd6cfbc, trim: 0xd8aa36, sleeves: 'long', frog: true,
    pants: 0x18181c, pantsDark: 0x0e0e10, pantsLight: 0x26262c, flare: 1.16,
    belt: 0x0a0a0c, shoe: 0x101012, stripe: 0x101012, sole: 0xd8d0c0,
    hairStyle: 'topknot', beard: 0xc8c4bc, sash: 0x0a0a0c, angry: true, build: 1.04,
  },
};

// Plan 26: Kai's outfits. Each starts from his street clothes and changes colours, with at most one small
// add-on (coat and hood, chef's hat, bow tie, pads and harness). Nothing wider than his shoulders.
const KAI_BASE = STYLES.kai;
Object.assign(STYLES, {
  kaiTrack: { ...KAI_BASE, top: 0xc8262a, topBack: 0xa81e22, trim: 0xf0f0e8, sleeves: 'long', pants: 0xc8262a, pantsDark: 0x8a1a1c, pantsLight: 0xd83a3a, stripe: 0xf0f0e8, flare: 1.1 },
  kaiWhites: { ...KAI_BASE, top: 0xf2f0e8, topBack: 0xdedcd4, trim: 0x3a3a40, sleeves: 'long', frog: true, pants: 0x3a3a40, pantsDark: 0x2a2a30, pantsLight: 0x4a4a52, flare: 1.0, headband: undefined, hairStyle: 'slick', chefHat: 0xf8f6f0 },
  kaiRaincoat: { ...KAI_BASE, top: 0xf0c020, topBack: 0xd8a818, trim: 0xf0c020, sleeves: 'long', pants: 0x2a2e3a, pantsDark: 0x1e2230, pantsLight: 0x3a3e4a, flare: 1.0, coat: 0xf0c020, hood: 0xd8a818 },
  kaiTunic: { ...KAI_BASE, top: 0x1e2a5a, topBack: 0x18224a, trim: 0xf0f0e8, sleeves: 'long', frog: true, pants: 0x141418, pantsDark: 0x0e0e12, pantsLight: 0x24242a, flare: 1.15 },
  kaiDinner: { ...KAI_BASE, top: 0xf2f0e8, topBack: 0xe0ded6, trim: 0xf2f0e8, sleeves: 'long', pants: 0x141418, pantsDark: 0x0e0e12, pantsLight: 0x24242a, flare: 1.0, shoe: 0x141418, stripe: 0x141418, headband: undefined, hairStyle: 'slick', bowtie: 0x101014 },
  kaiPyjamas: { ...KAI_BASE, top: 0x9ac8e8, topBack: 0x86b4d4, trim: 0xf0f0ff, sleeves: 'long', pants: 0x9ac8e8, pantsDark: 0x7aa8c8, pantsLight: 0xb0d8f0, flare: 1.0, shoe: 0x8a2a2a, stripe: 0x8a2a2a, sole: 0x5a2020, headband: undefined },
  kaiLion: { ...KAI_BASE, pants: 0xc8262a, pantsDark: 0xa01c1e, pantsLight: 0xf0c040, flare: 1.35, sash: 0xf0c040 },
  kaiGold: { ...KAI_BASE, top: 0xf0c040, topBack: 0xd8a830, trim: 0xfff0a0, pants: 0xd8a830, pantsDark: 0xb08820, pantsLight: 0xf8d860, shoe: 0xf0c040, stripe: 0xfff0a0, wraps: 0xf0c040, headband: 0xfff0a0 },
  kaiStunt: { ...KAI_BASE, top: 0x1e1e22, topBack: 0x18181c, trim: 0xf0e040, pants: 0x3a4250, pantsDark: 0x2a3240, pantsLight: 0x4a5260, flare: 1.0, headband: undefined, pads: 0x2a2a30, harness: 0xe86a1a },
});

// Build step 29, stage 3: each enemy kind, giver and crew member gets a look of its own (Kai is unchanged).
// New options read by buildBodyGeometry: apron, vestShirt (+ sleeve), pinstripe, pantsStripe, straw (a conical hat).
if (!OLD_LOOK) {
  Object.assign(STYLES.thugRed, { pantsStripe: 0xb82a2a });
  Object.assign(STYLES.thugBruiser, { pads: 0x3a3e46 });
  Object.assign(STYLES.thugThrower, { vestShirt: 0xe8e0c8, sleeve: 0xe8e0c8 });
  Object.assign(STYLES.thugBatter, { pinstripe: 0x6a8ad0, pantsStripe: 0x2a4aa0 });
  Object.assign(STYLES.thugGrabber, { harness: 0x6a2a1a });
  Object.assign(STYLES.thugAcrobat, { sash: 0xd8a83a });
  Object.assign(STYLES.thugChef, { hairStyle: 'slick', chefHat: 0xf6f4ee, apron: 0x2a3a5a });
  Object.assign(STYLES.auntie, { apron: 0xe8d8a0 });
  Object.assign(STYLES.noodleMan, { apron: 0xc8402a });
  Object.assign(STYLES.cook, { headband: undefined, hairStyle: 'slick', chefHat: 0xf6f4ee, apron: 0xe8e4dc });
  Object.assign(STYLES.boatman, { hairStyle: 'slick', straw: 0xd8b868 });
  Object.assign(STYLES.lanternLady, { apron: 0xc8302a });
  Object.assign(STYLES.crew, { headband: undefined, hairStyle: 'cap', cap: 0x1e1e22 });
}

const hexRGB = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];

class MeshBuilder {
  constructor() {
    this.p = []; this.c = []; this.uv = []; this.si = []; this.sw = []; this.idx = [];
    this.n = 0;
  }
  v(pos, col, uv, bones) {
    this.p.push(pos.x, pos.y, pos.z);
    this.c.push(col[0], col[1], col[2]);
    this.uv.push(uv[0], uv[1]);
    const b0 = bones[0], b1 = bones[1] || [0, 0];
    const tot = b0[1] + b1[1];
    this.si.push(b0[0], b1[0], 0, 0);
    this.sw.push(b0[1] / tot, b1[1] / tot, 0, 0);
    return this.n++;
  }
  pos(i) { return new THREE.Vector3(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]); }
  // Adds a triangle facing away from `inside`.
  tri(a, b, c, inside) {
    const A = this.pos(a), B = this.pos(b), C = this.pos(c);
    const nrm = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(C, A));
    const mid = A.clone().add(B).add(C).multiplyScalar(1 / 3);
    if (nrm.dot(mid.sub(inside)) < 0) this.idx.push(a, c, b);
    else this.idx.push(a, b, c);
  }
  quad(a, b, c, d, inside) { this.tri(a, b, c, inside); this.tri(a, c, d, inside); }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.sw, 4));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    return g;
  }
}

// rings: { c: centre, u, v: unit axes, a, b: radii along u and v, sq: 0 round .. 1 boxy,
//          col(phi) -> rgb, bones: [[index, weight], ...], spike?(k) -> extra radius }
// phi is measured around the ring from +v (the front for most parts).
function loft(mb, rings, { n = 8, capStart = false, capEnd = false, uvFn = null, wrap = false } = {}) {
  const ids = [];
  const count = wrap ? n + 1 : n;
  for (let r = 0; r < rings.length; r++) {
    const R = rings[r];
    const row = [];
    for (let k = 0; k < count; k++) {
      const phi = -Math.PI + (2 * Math.PI * k) / n;
      const cs = Math.sin(phi), sn = Math.cos(phi); // u-component, v-component
      let s = 1;
      if (R.sq) {
        const p = 2 + R.sq * 3;
        s = 1 / Math.pow(Math.pow(Math.abs(cs), p) + Math.pow(Math.abs(sn), p), 1 / p);
        s = 1 + (s - 1) * 0.85;
      }
      const extra = R.spike ? R.spike(k) : 0;
      const pos = R.c.clone()
        .addScaledVector(R.u, (R.a + extra) * cs * s)
        .addScaledVector(R.v, (R.b + extra) * sn * s);
      if (R.lift) pos.y += R.lift(k, phi);
      const col = typeof R.col === 'function' ? R.col(phi, pos) : R.col;
      const uv = uvFn ? uvFn(phi, pos, k / n) : WHITE_UV;
      row.push(mb.v(pos, col, uv, R.bones));
    }
    ids.push(row);
  }
  for (let r = 0; r < rings.length - 1; r++) {
    const inside = rings[r].c.clone().add(rings[r + 1].c).multiplyScalar(0.5);
    for (let k = 0; k < n; k++) {
      const k2 = wrap ? k + 1 : (k + 1) % n;
      mb.quad(ids[r][k], ids[r][k2], ids[r + 1][k2], ids[r + 1][k], inside);
    }
  }
  const cap = (ri, dirSign) => {
    const R = rings[ri];
    const axis = rings[rings.length > 1 ? (ri === 0 ? 1 : ri - 1) : ri].c.clone().sub(R.c).normalize();
    const tipPos = R.c.clone().addScaledVector(axis, -(R.capOut ?? 0));
    const col = typeof R.col === 'function' ? R.col(0, tipPos) : R.col;
    const tip = mb.v(tipPos, col, uvFn ? uvFn(0, tipPos, 0.5) : WHITE_UV, R.bones);
    const inside = R.c.clone().addScaledVector(axis, 3);
    for (let k = 0; k < n; k++) {
      const k2 = wrap ? k + 1 : (k + 1) % n;
      mb.tri(ids[ri][k], ids[ri][k2], tip, inside);
    }
    return dirSign;
  };
  if (capStart) cap(0, -1);
  if (capEnd) cap(rings.length - 1, 1);
  return ids;
}

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);

export function buildBodyGeometry(rest, styleName) {
  const S = STYLES[styleName];
  const mb = new MeshBuilder();
  const C = (h) => hexRGB(h);
  const skin = C(S.skin), top = C(S.top), topBack = C(S.topBack), trim = C(S.trim);
  const pants = C(S.pants), pantsDark = C(S.pantsDark), pantsLight = C(S.pantsLight);
  const belt = C(S.belt), shoe = C(S.shoe), stripe = C(S.stripe), sole = C(S.sole), hair = C(S.hair);
  const wraps = S.wraps ? C(S.wraps) : skin;
  const k = S.build;

  // ---- torso, following the spine joints ----
  const sj = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck'].map((b) => rest[b]);
  const spineZ = (y) => {
    if (y <= sj[0].y) return sj[0].z;
    for (let i = 0; i < sj.length - 1; i++) {
      if (y <= sj[i + 1].y) return THREE.MathUtils.lerp(sj[i].z, sj[i + 1].z, (y - sj[i].y) / (sj[i + 1].y - sj[i].y));
    }
    return sj[sj.length - 1].z;
  };
  const hipsY = rest.Hips.y, s1 = rest.Spine1.y, s2 = rest.Spine2.y, neckY = rest.Neck.y, armY = rest.LeftArm.y;
  const shirtCol = (front, back) => (phi, pos) => {
    if (S.frog && Math.abs(phi) < 0.3 && pos.y > hipsY + 8 && pos.y < armY + 2) return trim;
    if (S.suit && Math.abs(phi) < 0.42 && pos.y > s2 - 2) return Math.abs(phi) < 0.14 ? C(0x101014) : C(0xe8e8e8);
    if (S.harness && pos.y > hipsY + 6 && Math.abs(Math.abs(phi) - 0.62) < 0.3) return C(S.harness);   // plan 26: the stunt harness's straps
    if (S.apron && Math.abs(phi) < 0.7 && pos.y > hipsY - 2 && pos.y < armY - 3) return C(S.apron);   // build step 29: an apron's bib
    if (S.vestShirt && Math.abs(phi) < 0.3 && pos.y > hipsY + 4) return C(S.vestShirt);              // a vest open at the front
    if (S.pinstripe && Math.round((phi + Math.PI) / (Math.PI / 5)) % 2 === 1) return C(S.pinstripe);  // pinstripes
    return Math.abs(phi) < Math.PI / 2 ? front : back;
  };
  const torsoRing = (y, a, b, col, bones, sq = 0.35) => ({ c: new THREE.Vector3(0, y, spineZ(y)), u: X, v: Z, a: a * k, b: b * k, sq, col, bones });
  loft(mb, [
    torsoRing(hipsY - 10, 12.5, 9.5, pants, [[BI.Hips, 1]], 0.2),
    torsoRing(hipsY - 1, 16.5, 11, pants, [[BI.Hips, 1]]),
    torsoRing(hipsY + 4, 16, 10.8, belt, [[BI.Hips, 1]]),
    torsoRing(hipsY + 7.5, 15.4, 10.4, shirtCol(top, topBack), [[BI.Hips, 0.5], [BI.Spine, 0.5]]),
    torsoRing(s1 - 2, 14.6, 10.1, shirtCol(top, topBack), [[BI.Spine, 0.6], [BI.Spine1, 0.4]]),
    torsoRing(s2, 16.8, 11.2, shirtCol(top, topBack), [[BI.Spine1, 0.3], [BI.Spine2, 0.7]]),
    torsoRing(armY - 7, 19.2, 11.6, shirtCol(top, topBack), [[BI.Spine2, 1]], 0.5),
    torsoRing(armY + 2, 17.6, 10, shirtCol(top, topBack), [[BI.Spine2, 1]], 0.7),
    torsoRing(neckY - 1.5, 8.2, 7.4, S.suit ? C(0xe8e8e8) : trim, [[BI.Spine2, 0.6], [BI.Neck, 0.4]], 0),
  ], { n: 10, capStart: true, capEnd: true });

  // ---- neck ----
  const nz = rest.Neck.z, hz = rest.Head.z;
  loft(mb, [
    { c: new THREE.Vector3(0, neckY - 2, nz), u: X, v: Z, a: 6.2, b: 6.2, col: skin, bones: [[BI.Neck, 1]] },
    { c: new THREE.Vector3(0, rest.Head.y + 1, hz + 0.5), u: X, v: Z, a: 5.6, b: 5.8, col: skin, bones: [[BI.Neck, 0.4], [BI.Head, 0.6]] },
  ], { n: 7 });

  // ---- arms + fists ----
  for (const side of [1, -1]) {
    const L = side > 0 ? 'Left' : 'Right';
    const A = rest[L + 'Arm'], F = rest[L + 'ForeArm'], H = rest[L + 'Hand'];
    const ax = (d) => new THREE.Vector3(A.x + side * d, A.y, A.z);
    const fxp = (d) => new THREE.Vector3(F.x + side * d, F.y, F.z);
    const hxp = (d) => new THREE.Vector3(H.x + side * d, H.y, H.z);
    const arm = (c, a, b, col, bones) => ({ c, u: Y, v: Z, a, b, col, bones });
    const bA = BI[L + 'Arm'], bF = BI[L + 'ForeArm'], bH = BI[L + 'Hand'];
    const long = S.sleeves === 'long';
    const sleeveCol = (phi) => (S.sleeve ? C(S.sleeve) : Math.abs(phi) < Math.PI / 2 ? top : topBack);
    const rings = [
      arm(ax(-3), 7.6 * k, 7.2 * k, sleeveCol, [[bA, 1]]),
      arm(ax(4), 8.3 * k, 7.7 * k, sleeveCol, [[bA, 1]]),
    ];
    if (!long) {
      rings.push(arm(ax(12), 7.7 * k, 7.3 * k, trim, [[bA, 1]]));
      rings.push(arm(ax(12.6), 6.0 * k, 5.8 * k, skin, [[bA, 1]]));
      rings.push(arm(ax(19.5), 6.3 * k, 6.0 * k, skin, [[bA, 1]]));
      rings.push(arm(fxp(0), 5.1 * k, 5.1 * k, skin, [[bA, 0.5], [bF, 0.5]]));
      rings.push(arm(fxp(8), 6.1 * k, 5.7 * k, skin, [[bF, 1]]));
      rings.push(arm(hxp(-7.5), 5.0 * k, 4.7 * k, wraps, [[bF, 1]]));
      rings.push(arm(hxp(-1.5), 4.6 * k, 4.4 * k, wraps, [[bF, 1]]));
    } else {
      rings.push(arm(ax(16), 7.0 * k, 6.7 * k, sleeveCol, [[bA, 1]]));
      rings.push(arm(fxp(0), 6.0 * k, 6.0 * k, sleeveCol, [[bA, 0.5], [bF, 0.5]]));
      rings.push(arm(fxp(9), 6.3 * k, 6.0 * k, sleeveCol, [[bF, 1]]));
      rings.push(arm(hxp(-4), 5.8 * k, 5.6 * k, S.suit ? C(0xe8e8e8) : trim, [[bF, 1]]));
      rings.push(arm(hxp(-1.5), 4.7 * k, 4.5 * k, skin, [[bF, 1]]));
    }
    loft(mb, rings, { n: 7, capStart: true, capEnd: true });
    // chunky fist
    loft(mb, [
      { c: hxp(-1), u: Y, v: Z, a: 4.5, b: 4.7, sq: 0.6, col: skin, bones: [[bH, 1]] },
      { c: hxp(3.5), u: Y, v: Z, a: 4.6, b: 5.4, sq: 0.7, col: skin, bones: [[bH, 1]] },
      { c: hxp(8.5), u: Y, v: Z, a: 4.0, b: 4.9, sq: 0.7, col: skin, bones: [[bH, 1]], capOut: 1.5 },
    ], { n: 6, capStart: true, capEnd: true });
  }

  // ---- legs (baggy, flared) ----
  for (const side of [1, -1]) {
    const L = side > 0 ? 'Left' : 'Right';
    const U = rest[L + 'UpLeg'], K = rest[L + 'Leg'], F = rest[L + 'Foot'];
    const bU = BI[L + 'UpLeg'], bL = BI[L + 'Leg'];
    const zAt = (y) => (y > K.y ? THREE.MathUtils.lerp(K.z, U.z, (y - K.y) / (U.y - K.y)) : THREE.MathUtils.lerp(F.z, K.z, (y - F.y) / (K.y - F.y)));
    const striped = (col) => (S.pantsStripe ? (phi) => (Math.abs(Math.abs(phi) - Math.PI / 2) < 0.3 ? C(S.pantsStripe) : col) : col);   // build step 29: a stripe down the side
    const leg = (y, a, b, col, bones, dz = 0) => ({ c: new THREE.Vector3(U.x + side * 0.4, y, zAt(y) + dz), u: X, v: Z, a: a * k, b: b * k, col: striped(col), bones });
    const fl = S.flare;
    loft(mb, [
      leg(U.y + 5, 11, 11, pants, [[bU, 1]]),
      leg(U.y - 10, 10.6, 11, pants, [[bU, 1]]),
      leg(K.y + 10, 9.3, 9.6, pants, [[bU, 1]]),
      leg(K.y, 9.1, 9.7, pantsLight, [[bU, 0.5], [bL, 0.5]], 0.6),
      leg(K.y - 12, 9.0, 9.2, pants, [[bL, 1]]),
      leg(F.y + 14, 9.6 * fl, 10.0 * fl, pants, [[bL, 1]], 0.8),
      leg(F.y + 4, 10.4 * fl, 11.4 * fl, pantsDark, [[bL, 1]], 1.5),
    ], { n: 8, capStart: true, capEnd: true });

    // sneaker / shoe along the foot
    const T = rest[L + 'ToeBase'], E = rest[L + 'Toe_End'];
    const bF = BI[L + 'Foot'], bT = BI[L + 'ToeBase'];
    const shoeCol = (phi, pos) => {
      if (pos.y < 1.9) return sole;
      const outer = Math.sign(pos.x - F.x) === side;
      if (outer && pos.y > 3.2 && pos.y < 6.5 && pos.z > F.z - 7 && pos.z < T.z + 2) return stripe;
      return shoe;
    };
    const sr = (z, cy, a, b, bones, capOut) => ({ c: new THREE.Vector3(F.x + side * 0.3, cy, z), u: X, v: Y, a, b, sq: 0.7, col: shoeCol, bones, capOut });
    loft(mb, [
      sr(F.z - 9.5, 5.4, 4.6, 5.0, [[bF, 1]], 0.8),
      sr(F.z - 2, 6.4, 5.5, 6.1, [[bF, 1]]),
      sr(T.z - 2, 4.4, 5.7, 4.5, [[bF, 0.5], [bT, 0.5]]),
      sr(E.z - 3, 3.4, 5.3, 3.5, [[bT, 1]]),
      sr(E.z + 0.5, 2.6, 4.0, 2.5, [[bT, 1]], 1),
    ], { n: 8, capStart: true, capEnd: true });
  }

  // ---- head with face texture ----
  const Hd = rest.Head;
  const headRings = [
    [-2, 5.4, 6.0, 1.0], [1.5, 6.8, 7.6, 2.6], [5.5, 8.2, 8.8, 2.0], [10, 8.8, 9.4, 1.5],
    [14, 9.0, 9.6, 1.2], [17.5, 8.7, 9.3, 0.6], [21, 7.4, 8.2, 0], [23.5, 4.6, 5.4, -0.5],
  ];
  const yMin = -2, yMax = 24.5;
  const headUV = (phi, pos) => {
    const u = (24 + (phi / Math.PI) * 24) / 64;
    const v = THREE.MathUtils.clamp((pos.y - Hd.y - yMin) / (yMax - yMin), 0, 1);
    return [u, v];
  };
  const bH = BI.Head;
  const hr = headRings.map(([dy, a, b, dz], i) => ({
    c: new THREE.Vector3(0, Hd.y + dy, Hd.z + 2 + dz), u: X, v: Z, a, b, col: [1, 1, 1],
    bones: i === 0 ? [[BI.Neck, 0.3], [bH, 0.7]] : [[bH, 1]], capOut: i === headRings.length - 1 ? 1.2 : 0,
  }));
  loft(mb, hr, { n: 10, wrap: true, uvFn: headUV, capEnd: true, capStart: true });
  // nose
  {
    const fz = Hd.z + 2 + 1.5 + 9.4;
    const ny = Hd.y + 10;
    const tipP = new THREE.Vector3(0, ny - 0.5, fz + 2.2);
    const l = new THREE.Vector3(-1.6, ny - 1.5, fz - 0.2), r = new THREE.Vector3(1.6, ny - 1.5, fz - 0.2), t = new THREE.Vector3(0, ny + 3, fz - 0.4);
    const uvN = [24 / 64, 0.45];
    const ia = mb.v(tipP, [0.95, 0.95, 0.95], uvN, [[bH, 1]]);
    const ib = mb.v(l, [0.85, 0.85, 0.85], uvN, [[bH, 1]]);
    const ic = mb.v(r, [0.85, 0.85, 0.85], uvN, [[bH, 1]]);
    const id = mb.v(t, [1, 1, 1], uvN, [[bH, 1]]);
    const inside = new THREE.Vector3(0, ny, fz - 4);
    mb.tri(ia, ib, id, inside); mb.tri(ia, id, ic, inside); mb.tri(ia, ic, ib, inside);
  }

  const headRadiusAt = (dy) => {
    for (let i = 0; i < headRings.length - 1; i++) {
      const [y0, a0, b0, z0] = headRings[i], [y1, a1, b1, z1] = headRings[i + 1];
      if (dy <= y1) { const t = (dy - y0) / (y1 - y0); return [a0 + (a1 - a0) * t, b0 + (b1 - b0) * t, z0 + (z1 - z0) * t]; }
    }
    return headRings[headRings.length - 1].slice(1);
  };
  const shell = (dy, scale, col, spike, lift, n = 10, dzExtra = 0) => {
    const [a, b, dz] = headRadiusAt(Math.min(dy, 23.4));
    return { c: new THREE.Vector3(0, Hd.y + dy, Hd.z + 2 + dz + dzExtra), u: X, v: Z, a: a * scale, b: b * scale, col, bones: [[bH, 1]], spike, lift };
  };

  if (S.hairStyle === 'spiky' || S.hairStyle === 'slick' || S.hairStyle === 'topknot') {
    // hairline: high at the front, low at the nape
    const line = (k2, phi) => -(1 - (Math.cos(phi) * 0.5 + 0.5)) * 11;
    const spiky = S.hairStyle === 'spiky';
    const sp = spiky ? (k2) => (k2 % 2 ? 2.2 : 0) : null;
    loft(mb, [
      shell(18, 1.07, hair, null, line),
      shell(20.5, 1.12, hair, null, (k2, phi) => line(k2, phi) * 0.6),
      shell(23, spiky ? 1.1 : 1.06, hair, sp, spiky ? (k2) => (k2 % 2 ? 2.2 : 0.4) : null),
      shell(25.5, spiky ? 0.78 : 0.7, hair, sp, spiky ? (k2) => (k2 % 2 ? 2.6 : 0) : null),
      { ...shell(26.5, 0.35, hair), capOut: spiky ? 2.5 : 0.8 },
    ], { n: 10, capEnd: true });
  }
  if (S.hairStyle === 'topknot') {
    // a small bun on the crown
    const bz = Hd.z + 2 + 0.5;
    loft(mb, [
      { c: new THREE.Vector3(0, Hd.y + 25.5, bz), u: X, v: Z, a: 2.6, b: 2.6, col: hair, bones: [[bH, 1]] },
      { c: new THREE.Vector3(0, Hd.y + 28, bz), u: X, v: Z, a: 4.2, b: 4.2, col: hair, bones: [[bH, 1]] },
      { c: new THREE.Vector3(0, Hd.y + 31, bz), u: X, v: Z, a: 3.0, b: 3.0, col: hair, bones: [[bH, 1]], capOut: 1.2 },
    ], { n: 6, capEnd: true });
  }
  if (S.beard) {
    // pointed beard hanging from the chin
    const bc = C(S.beard);
    const fz = Hd.z + 2 + 1.0 + 8.0;
    loft(mb, [
      { c: new THREE.Vector3(0, Hd.y + 3.5, fz - 2), u: X, v: Z, a: 6.2, b: 3.2, col: bc, bones: [[bH, 1]] },
      { c: new THREE.Vector3(0, Hd.y - 1, fz), u: X, v: Z, a: 4.4, b: 2.6, col: bc, bones: [[bH, 1]] },
      { c: new THREE.Vector3(0, Hd.y - 6.5, fz + 1.5), u: X, v: Z, a: 1.6, b: 1.2, col: bc, bones: [[bH, 1]], capOut: 1.5 },
    ], { n: 6, capEnd: true, capStart: true });
  }
  if (S.sash) {
    // two sash tails hanging at the left hip
    const sc = C(S.sash);
    const hz = spineZ(hipsY + 4) + 10.6 * k;
    for (const dx of [7, 11]) {
      const p0 = new THREE.Vector3(dx, hipsY + 5, hz), p1 = new THREE.Vector3(dx + 3, hipsY + 5, hz - 0.5);
      const p2 = new THREE.Vector3(dx + 4.5, hipsY - 22, hz + 1), p3 = new THREE.Vector3(dx + 1, hipsY - 22, hz + 1.5);
      const ids = [p0, p1, p2, p3].map((pp) => mb.v(pp, sc, WHITE_UV, [[BI.Hips, 1]]));
      mb.quad(ids[0], ids[1], ids[2], ids[3], new THREE.Vector3(dx + 2, hipsY - 8, hz - 6));
      mb.quad(ids[0], ids[1], ids[2], ids[3], new THREE.Vector3(dx + 2, hipsY - 8, hz + 6));
    }
  }
  if (S.headband) {
    const band = C(S.headband);
    loft(mb, [shell(15.2, 1.09, band), shell(18.4, 1.11, band)], { n: 10 });
    // two tails at the back
    for (const s2 of [-1, 1]) {
      const bz = Hd.z + 2 - 10.4;
      const p0 = new THREE.Vector3(s2 * 1.2, Hd.y + 17.5, bz), p1 = new THREE.Vector3(s2 * 3.6, Hd.y + 16.5, bz - 0.5);
      const p2 = new THREE.Vector3(s2 * 6.5, Hd.y + 6, bz - 7), p3 = new THREE.Vector3(s2 * 3.5, Hd.y + 5, bz - 6);
      const ids = [p0, p1, p2, p3].map((p) => mb.v(p, band, WHITE_UV, [[bH, 1]]));
      const inside1 = new THREE.Vector3(s2 * 3, Hd.y + 11, bz + 3);
      const inside2 = new THREE.Vector3(s2 * 3, Hd.y + 11, bz - 9);
      mb.quad(ids[0], ids[1], ids[2], ids[3], inside1);
      mb.quad(ids[0], ids[1], ids[2], ids[3], inside2);
    }
  }
  if (S.hairStyle === 'cap') {
    const capC = C(S.cap);
    loft(mb, [shell(15.5, 1.12, hair), shell(17.5, 1.13, capC), shell(22.5, 1.1, capC), { ...shell(24.5, 0.9, capC), capOut: 0.3 }], { n: 10, capEnd: true });
    // brim
    const by = Hd.y + 17.6, bz = Hd.z + 2 + 9.6;
    const pts = [new THREE.Vector3(-7.5, by, bz - 2), new THREE.Vector3(7.5, by, bz - 2), new THREE.Vector3(6, by - 0.8, bz + 6), new THREE.Vector3(-6, by - 0.8, bz + 6)];
    const ids = pts.map((p) => mb.v(p, C(0x200608), WHITE_UV, [[bH, 1]]));
    mb.quad(ids[0], ids[1], ids[2], ids[3], new THREE.Vector3(0, by - 5, bz + 2));
    mb.quad(ids[0], ids[1], ids[2], ids[3], new THREE.Vector3(0, by + 5, bz + 2));
  }
  if (S.shades) {
    const fz = Hd.z + 2 + 1.2 + 9.6 + 0.6;
    const y0 = Hd.y + 12.6, y1 = Hd.y + 16.2;
    const black = [0.04, 0.04, 0.05];
    const pts = [new THREE.Vector3(-9.4, y0, fz - 2.5), new THREE.Vector3(9.4, y0, fz - 2.5), new THREE.Vector3(9.4, y1, fz - 2.5), new THREE.Vector3(-9.4, y1, fz - 2.5),
      new THREE.Vector3(-8, y0, fz), new THREE.Vector3(8, y0, fz), new THREE.Vector3(8, y1, fz), new THREE.Vector3(-8, y1, fz)];
    const ids = pts.map((p) => mb.v(p, black, WHITE_UV, [[bH, 1]]));
    const inside = new THREE.Vector3(0, (y0 + y1) / 2, fz - 6);
    mb.quad(ids[4], ids[5], ids[6], ids[7], inside);
    mb.quad(ids[0], ids[4], ids[7], ids[3], inside);
    mb.quad(ids[1], ids[5], ids[6], ids[2], inside);
  }
  // ---- build step 29: an apron's skirt, to the knees, and a conical straw hat ----
  if (S.apron) {
    const ac = C(S.apron), Kn = rest.LeftLeg, z0 = spineZ(hipsY + 2) + 11.6 * k, z1 = z0 + 2.2 * k;
    const pts = [new THREE.Vector3(-11 * k, hipsY + 3, z0), new THREE.Vector3(11 * k, hipsY + 3, z0), new THREE.Vector3(12 * k, Kn.y + 6, z1), new THREE.Vector3(-12 * k, Kn.y + 6, z1)];
    const ids = pts.map((p) => mb.v(p, ac, WHITE_UV, [[BI.Hips, 1]]));
    mb.quad(ids[0], ids[1], ids[2], ids[3], new THREE.Vector3(0, hipsY - 10, z0 - 8));
    mb.quad(ids[0], ids[1], ids[2], ids[3], new THREE.Vector3(0, hipsY - 10, z0 + 8));
  }
  if (S.straw) {
    const sc = C(S.straw), hz2 = Hd.z + 2;
    loft(mb, [
      { c: new THREE.Vector3(0, Hd.y + 15, hz2), u: X, v: Z, a: 24, b: 24, col: C(0x9a7a40), bones: [[bH, 1]] },
      { c: new THREE.Vector3(0, Hd.y + 16.5, hz2), u: X, v: Z, a: 22, b: 22, col: sc, bones: [[bH, 1]] },
      { c: new THREE.Vector3(0, Hd.y + 29, hz2), u: X, v: Z, a: 1.2, b: 1.2, col: sc, bones: [[bH, 1]], capOut: 1 },
    ], { n: 10, capEnd: true });
  }
  // ---- plan 26: outfit add-ons (each under 80 vertices) ----
  if (S.chefHat) {   // a tall white chef's hat
    const hc = C(S.chefHat);
    loft(mb, [shell(19, 1.13, hc), shell(22, 1.16, hc), shell(28, 1.26, hc), { ...shell(31, 1.12, hc), capOut: 1 }], { n: 10, capEnd: true });
  }
  if (S.coat) {   // the raincoat's skirt over the hips, to the knee
    const cc = C(S.coat), cz = spineZ(hipsY);
    loft(mb, [
      { c: new THREE.Vector3(0, hipsY + 4, cz), u: X, v: Z, a: 16.8 * k, b: 11.6 * k, sq: 0.35, col: cc, bones: [[BI.Hips, 1]] },
      { c: new THREE.Vector3(0, hipsY - 14, cz), u: X, v: Z, a: 17.2 * k, b: 12.6 * k, sq: 0.35, col: cc, bones: [[BI.Hips, 1]] },
      { c: new THREE.Vector3(0, hipsY - 30, cz + 0.5), u: X, v: Z, a: 16.8 * k, b: 13.0 * k, sq: 0.35, col: C(S.hood || S.coat), bones: [[BI.Hips, 1]] },
    ], { n: 10 });
  }
  if (S.hood) {   // the hood down, rolled at the back of the neck
    const hc = C(S.hood), nz2 = rest.Neck.z;
    loft(mb, [
      { c: new THREE.Vector3(0, neckY - 2, nz2 - 1.5), u: X, v: Z, a: 10.5 * k, b: 9 * k, col: hc, bones: [[BI.Spine2, 0.6], [BI.Neck, 0.4]] },
      { c: new THREE.Vector3(0, neckY + 1.5, nz2 - 3), u: X, v: Z, a: 9.5 * k, b: 8.5 * k, col: hc, bones: [[BI.Neck, 1]] },
    ], { n: 10 });
  }
  if (S.bowtie) {   // a black bow tie under the chin
    const bc = C(S.bowtie), fz = spineZ(neckY - 3) + 8.4 * k, by = neckY - 3;
    for (const sd of [-1, 1]) {
      const ids = [new THREE.Vector3(0, by, fz), new THREE.Vector3(sd * 3.6, by + 1.8, fz), new THREE.Vector3(sd * 3.6, by - 1.8, fz), new THREE.Vector3(0, by - 0.4, fz)].map((p) => mb.v(p, bc, WHITE_UV, [[BI.Spine2, 1]]));
      mb.quad(ids[0], ids[1], ids[2], ids[3], new THREE.Vector3(0, by, fz - 6));
    }
  }
  if (S.pads) {   // knee and elbow pads
    const pc = C(S.pads);
    for (const side of [1, -1]) {
      const L = side > 0 ? 'Left' : 'Right', F = rest[L + 'ForeArm'], K = rest[L + 'Leg'], U = rest[L + 'UpLeg'];
      loft(mb, [
        { c: new THREE.Vector3(F.x - side * 2.5, F.y, F.z), u: Y, v: Z, a: 6.9 * k, b: 6.9 * k, col: pc, bones: [[BI[L + 'Arm'], 0.5], [BI[L + 'ForeArm'], 0.5]] },
        { c: new THREE.Vector3(F.x + side * 3, F.y, F.z), u: Y, v: Z, a: 6.9 * k, b: 6.9 * k, col: pc, bones: [[BI[L + 'ForeArm'], 1]] },
      ], { n: 8 });
      loft(mb, [
        { c: new THREE.Vector3(U.x + side * 0.4, K.y + 3, K.z + 0.8), u: X, v: Z, a: 10.2 * k, b: 10.8 * k, col: pc, bones: [[BI[L + 'UpLeg'], 0.5], [BI[L + 'Leg'], 0.5]] },
        { c: new THREE.Vector3(U.x + side * 0.4, K.y - 4, K.z + 0.8), u: X, v: Z, a: 10.0 * k, b: 10.4 * k, col: pc, bones: [[BI[L + 'Leg'], 1]] },
      ], { n: 8 });
    }
  }
  return mb.build();
}

// Uncle Wing (harbor-runtime.js made him first; the story scenes need him in Area 1 too, 18 Dec)
if (!STYLES.wing) STYLES.wing = { ...STYLES.bossLeung, top: 0xd8cfb0, topBack: 0xc4bc9e, trim: 0x8a7a5a, sleeves: 'short', frog: false,
  pants: 0x5a4632, pantsDark: 0x3e3022, pantsLight: 0x6e5840, flare: 1.04, hair: 0xa8a49c, hairHex: '#a8a49c',
  hairStyle: 'slick', beard: undefined, sash: undefined, angry: false, build: 0.98 };
