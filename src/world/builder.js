// World builder: axis-aligned boxes with faces split into ~1.25 m tiles (so vertex light pools,
// wobble and affine warp read right), world-space texture tiling, colliders, ladders, ledges,
// and a one-time light bake into vertex colours (hemisphere sky, moon with shadows, warm lamp
// pools with shadows, ray ambient occlusion). Everything static of one material is one mesh.
import { THREE } from '../setup.js';
import { ps1Material } from '../ps1/material.js';
import { LIGHT } from '../config.js';
import { lookBuffers, objectAtlas, OLD_LOOK, BOUNCER_LOOKS } from '../game/looks.js';
import { dressWalls } from './dress.js';
import { markAutoWallRuns, openAutoWallRuns } from './wallruns.js';

const toRGB = (t) => (Array.isArray(t) ? t : [((t >> 16) & 255) / 255, ((t >> 8) & 255) / 255, (t & 255) / 255]);

function newPart() { return { pos: [], nrm: [], uv: [], col: [], idx: [], n: 0 }; }

export class WorldBuilder {
  constructor(tex) {
    this.tex = tex;
    this.mats = {};
    this.parts = {};
    this.dynamic = [];       // separate meshes (smashables, pickups)
    this.colliders = [];
    this.lights = [];
    this.ladders = [];
    this.zones = [];
    this.groups = {};        // name -> parts, meshed apart so they can be hidden (cutaways)
    this.planks = [];        // collapsing scaffolding planks
    this.platforms = [];     // moving cargo crane / lift platforms
    this.shortcuts = {};     // id -> { kind, unlocked, ... }
    this.ringOuts = [];      // { x0, z0, x1, z1, yMax } instant KO drop zones
    this.checkpoints = [];   // { id, x, y, z, yaw, label }
    this.pickups = [];       // { kind, x, y, z, ... } ('bun' | 'seal' | 'prop' | 'reel')
    this.waters = [];        // { x0, z0, x1, z1, y } animated water (see water())
    this.fallZones = [];     // { x0, z0, x1, z1, yBelow } Kai back to the checkpoint (see fallZone())
    this.lightOverrides = null;
    this.seg = 1.25;
  }
  setLighting(overrides) { this.lightOverrides = overrides ? { ...overrides } : null; }
  groupTarget(name) { if (!this.groups[name]) this.groups[name] = {}; return this.groups[name]; }

  defineMat(key, o) { this.mats[key] = { scale: 2, emissive: false, ...o }; }
  part(key, target = this.parts) {
    if (!this.mats[key]) throw new Error('No material ' + key);
    if (!target[key]) target[key] = newPart();
    return target[key];
  }

  collider(x0, y0, z0, x1, y1, z1, extra = {}) {
    const c = { minX: Math.min(x0, x1), maxX: Math.max(x0, x1), minY: Math.min(y0, y1), maxY: Math.max(y0, y1),
      minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1), ledge: true, occluder: true, active: true, tag: 'solid', ...extra };
    this.colliders.push(c);
    return c;
  }

  light(x, y, z, color, power, range, shadow = true) {
    const l = { pos: new THREE.Vector3(x, y, z), color: toRGB(color), power, range, shadow };
    this.lights.push(l);
    return l;
  }

  // One face: origin O, edge vectors U and V (outside is U x V), split into tiles.
  face(P, key, O, U, V, tint, uvMode, scale) {
    const lu = U.length(), lv = V.length();
    const nu = Math.max(1, Math.ceil(lu / this.seg - 0.01)), nv = Math.max(1, Math.ceil(lv / this.seg - 0.01));
    const N = new THREE.Vector3().crossVectors(U, V).normalize();
    const Uh = U.clone().normalize(), Vh = V.clone().normalize();
    const base = P.n;
    const col = toRGB(tint);
    const p = new THREE.Vector3();
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        p.copy(O).addScaledVector(U, i / nu).addScaledVector(V, j / nv);
        P.pos.push(p.x, p.y, p.z);
        P.nrm.push(N.x, N.y, N.z);
        if (uvMode === 'face') P.uv.push(i / nu, j / nv);
        else P.uv.push(p.dot(Uh) / scale, p.dot(Vh) / scale);
        P.col.push(col[0], col[1], col[2]);
        P.n++;
      }
    }
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = base + j * (nu + 1) + i, b = a + 1, c = a + nu + 2, d = a + nu + 1;
        P.idx.push(a, b, c, a, c, d);
      }
    }
  }

  // Plan 27: a person who gives a side job (src/game/jobs.js), map numbers; o.look: a character style.
  giver(id, e, h, n, o = {}) { const spec = { id, e, h, n, look: 'auntie', ...o }; (this.givers || (this.givers = [])).push(spec); return spec; }

  // Plan 20: a toy (src/game/toys.js), in map numbers: vending, gong, trolley, arcade, payphone, radio, cat,
  // chimes; o.yaw (0: its front faces the camera, south). Made at run time.
  toy(kind, e, h, n, o = {}) { const spec = { kind, e, h, n, ...o }; (this.toys || (this.toys = [])).push(spec); return spec; }

  // Plan 10: an enemy entrance (src/game/entrances.js), in map numbers: E, N, H. kind: door (o.yaw: the way
  // out), drop, van (o.from, o.to: [E, N], o.vanId), crate (o.at: the crate [E, N], o.yaw: the way he hops),
  // table (o.at, o.yaw), pole (o.at, o.top), run (o.from: [E, N]). o.spare: { e, n, kind } for when Kai stands
  // on the spot. Returned as the thug def's `entrance`; the pieces are made at run time.
  entrance(kind, e, h, n, o = {}) {
    const spec = { kind, x: e, y: h, n, ...o };
    if (o.at) { if (kind === 'crate') { spec.cx = o.at[0]; spec.cn = o.at[1]; } if (kind === 'table') { spec.tx = o.at[0]; spec.tn = o.at[1]; } if (kind === 'pole') { spec.px = o.at[0]; spec.pn = o.at[1]; } }
    (this.entrances || (this.entrances = [])).push(spec);
    return spec;
  }

  // Box from (x0,y0,z0) to (x1,y1,z1). opts.faces: { px, nx, py, ny, pz, nz } -> false to skip,
  // or a material key to use another material on that face.
  box(x0, y0, z0, x1, y1, z1, key, opts = {}) {
    const [ax, bx] = [Math.min(x0, x1), Math.max(x0, x1)];
    const [ay, by] = [Math.min(y0, y1), Math.max(y0, y1)];
    const [az, bz] = [Math.min(z0, z1), Math.max(z0, z1)];
    const w = bx - ax, h = by - ay, d = bz - az;
    const faces = { px: true, nx: true, py: true, ny: false, pz: true, nz: true, ...(opts.faces || {}) };
    const tint = opts.tint ?? 0xffffff;
    const target = opts.into ? opts.into : opts.dynamic ? (opts.dynamicParts = {}) : opts.group ? this.groupTarget(opts.group) : this.parts;
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const defs = {
      px: [V3(bx, ay, bz), V3(0, 0, -d), V3(0, h, 0)],
      nx: [V3(ax, ay, az), V3(0, 0, d), V3(0, h, 0)],
      pz: [V3(ax, ay, bz), V3(w, 0, 0), V3(0, h, 0)],
      nz: [V3(bx, ay, az), V3(-w, 0, 0), V3(0, h, 0)],
      py: [V3(ax, by, bz), V3(w, 0, 0), V3(0, 0, -d)],
      ny: [V3(ax, ay, az), V3(w, 0, 0), V3(0, 0, d)],
    };
    for (const [f, on] of Object.entries(faces)) {
      if (!on) continue;
      const mk = typeof on === 'string' ? on : key;
      const M = this.mats[mk];
      const P = this.part(mk, target);
      const [O, U, V] = defs[f];
      this.face(P, mk, O, U, V, opts.faceTint?.[f] ?? tint, opts.uvMode || M.uvMode || 'world', M.scale);
    }
    let col = null;
    if (opts.collide !== false) {
      col = this.collider(ax, ay, az, bx, by, bz, { ledge: opts.ledge ?? true, tag: opts.tag || 'solid', group: opts.group, faces, mat: key,   // (build step 29: the wall dresser reads these)
        occluder: opts.occluder ?? !opts.dynamic, bounce: opts.bounce, bounceSpeed: opts.bounceSpeed, bounceKind: opts.bounceKind, noStand: opts.noStand,   // plan 12: each bouncer's own speed and kind
        // plan 02: faces Kai can wall-run on ('pz' = the south face, 'px'/'nx' = east/west); untagged faces never
        wallrun: opts.wallrun ? [].concat(opts.wallrun) : undefined });
    }
    if (opts.dynamic) {
      const entry = { parts: target, collider: col, kind: opts.kind || 'crate', center: V3((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), size: V3(w, h, d) };
      this.dynamic.push(entry);
      return entry;
    }
    return col;
  }

  // build step 29: the object atlas's materials (lit and glowing), shared with looks.js
  ensureAtlas() {
    if (this.mats.bkAtlas) return;
    if (!this.tex.objAtlas) this.tex.objAtlas = objectAtlas();
    this.defineMat('bkAtlas', { map: 'objAtlas', uvMode: 'face' });
    this.defineMat('bkAtlasGlow', { map: 'objAtlas', uvMode: 'face', emissive: true });
  }
  // push a look (looks.js parts, local metres, q quarter turns) into a parts target at (x, y, z), lit once as one object
  addLook(target, look, x, y, z, q = 0, cheap = false) {
    this.ensureAtlas();
    const LB = lookBuffers(look, q);
    let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const src of Object.values(LB)) for (let i = 0; i < src.n; i++) for (let k = 0; k < 3; k++) { const v = src.pos[i * 3 + k]; if (v < mn[k]) mn[k] = v; if (v > mx[k]) mx[k] = v; }
    const box3 = { x: x + (mn[0] + mx[0]) / 2, y: y + (mn[1] + mx[1]) / 2, z: z + (mn[2] + mx[2]) / 2, hx: (mx[0] - mn[0]) / 2, hy: (mx[1] - mn[1]) / 2, hz: (mx[2] - mn[2]) / 2 };
    for (const [which, src] of Object.entries(LB)) {
      if (!src.n) continue;
      const P = this.part(which === 'glow' ? 'bkAtlasGlow' : 'bkAtlas', target), base = P.n;
      for (let i = 0; i < src.n; i++) {
        P.pos.push(x + src.pos[i * 3], y + src.pos[i * 3 + 1], z + src.pos[i * 3 + 2]);
        P.nrm.push(src.nrm[i * 3], src.nrm[i * 3 + 1], src.nrm[i * 3 + 2]);
        P.uv.push(src.uv[i * 2], src.uv[i * 2 + 1]);
        P.col.push(src.col[i * 3], src.col[i * 3 + 1], src.col[i * 3 + 2]);
      }
      for (const k of src.idx) P.idx.push(base + k);
      P.n += src.n;
      if (cheap) P.cheap = true; else P.objLight = box3;
    }
    return box3;
  }
  // a piece of decoration with its own mesh (no collider), lit once
  decor(look, x, y, z, q = 0) {
    const parts = {};
    const b = this.addLook(parts, look, x, y, z, q);
    const entry = { parts, collider: null, kind: 'decor', center: new THREE.Vector3(b.x, b.y, b.z), size: new THREE.Vector3(b.hx * 2, b.hy * 2, b.hz * 2) };
    this.dynamic.push(entry);
    return entry;
  }

  // Plan 03: a breakable thing made of a few small boxes, one separate mesh (baked like the smashable
  // crates). shape = { boxes: [[x0,y0,z0,x1,y1,z1, matKey, tint], ...] in local metres (y up from the
  // floor), solid, hits, ... } from src/game/breakables.js. yaw turns it in quarter turns.
  // Small things get bounds that the attacks test but the physics never sees (Kai runs through them);
  // big ones block like any box until broken.
  breakable(kind, shape, x, y, z, o = {}) {
    const parts = {};
    const q = Math.round((o.yaw || 0) / (Math.PI / 2)) & 3;
    const rot = (px, pz) => (q === 0 ? [px, pz] : q === 1 ? [pz, -px] : q === 2 ? [-px, -pz] : [-pz, px]);
    let mnX = Infinity, mnY = Infinity, mnZ = Infinity, mxX = -Infinity, mxY = -Infinity, mxZ = -Infinity;
    for (const [x0, y0, z0, x1, y1, z1, key, tint] of shape.boxes) {
      const [ax, az] = rot(x0, z0), [bx, bz] = rot(x1, z1);
      const X0 = x + Math.min(ax, bx), X1 = x + Math.max(ax, bx), Z0 = z + Math.min(az, bz), Z1 = z + Math.max(az, bz);
      if (!shape.look) this.box(X0, y + y0, Z0, X1, y + y1, Z1, key, { into: parts, collide: false, tint: tint ?? 0xffffff, faces: { ny: false }, uvMode: this.mats[key].uvMode || 'face' });
      mnX = Math.min(mnX, X0); mxX = Math.max(mxX, X1); mnY = Math.min(mnY, y + y0); mxY = Math.max(mxY, y + y1); mnZ = Math.min(mnZ, Z0); mxZ = Math.max(mxZ, Z1);
    }
    // build step 28: the new look (src/game/looks.js): its own parts on the object atlas; the boxes above stay the
    // footprint. Lit once per object at bake time (P.objLight), not per vertex, so a detailed look costs little to bake.
    if (shape.look) {
      const LB = lookBuffers(shape.look, q);
      const box3 = { x: (mnX + mxX) / 2, y: (mnY + mxY) / 2, z: (mnZ + mxZ) / 2, hx: (mxX - mnX) / 2, hy: (mxY - mnY) / 2, hz: (mxZ - mnZ) / 2 };
      for (const [which, src] of Object.entries(LB)) {
        if (!src.n) continue;
        const P = this.part(which === 'glow' ? 'bkAtlasGlow' : 'bkAtlas', parts), base = P.n;
        for (let i = 0; i < src.n; i++) {
          P.pos.push(x + src.pos[i * 3], y + src.pos[i * 3 + 1], z + src.pos[i * 3 + 2]);
          P.nrm.push(src.nrm[i * 3], src.nrm[i * 3 + 1], src.nrm[i * 3 + 2]);
          P.uv.push(src.uv[i * 2], src.uv[i * 2 + 1]);
          P.col.push(src.col[i * 3], src.col[i * 3 + 1], src.col[i * 3 + 2]);
        }
        for (const k of src.idx) P.idx.push(base + k);
        P.n += src.n;
        P.objLight = box3;
      }
    }
    const V3 = (a, b, c) => new THREE.Vector3(a, b, c);
    const bounds = { minX: mnX, maxX: mxX, minY: mnY, maxY: mxY, minZ: mnZ, maxZ: mxZ, ledge: false, occluder: false, active: true, tag: 'breakable' };
    const collider = shape.solid ? this.collider(mnX, mnY, mnZ, mxX, mxY, mxZ, { ledge: false, occluder: false, tag: 'breakable' }) : bounds;
    const entry = { parts, collider, kind: 'breakable', bkind: kind, shape, hp: shape.hits || 1, drop: o.drop ?? null,
      center: V3((mnX + mxX) / 2, (mnY + mxY) / 2, (mnZ + mxZ) / 2), size: V3(mxX - mnX, mxY - mnY, mxZ - mnZ) };
    this.dynamic.push(entry);
    (this.breakables || (this.breakables = [])).push(entry);
    return entry;
  }

  // Free quad (signs, windows): corner + edges, uv 0..1, nudged off the wall.
  quad(O, U, V, key, tint = 0xffffff, target = this.parts) {
    const P = this.part(key, target);
    const save = this.seg;
    this.seg = 99;
    this.face(P, key, O, U, V, tint, 'face', 1);
    this.seg = save;
  }

  // Merge any geometry (cylinders, cones) with a transform and a tint.
  geom(geo, key, matrix, tint = 0xffffff, target = this.parts) {
    const P = this.part(key, target);
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.applyMatrix4(matrix);
    g.computeVertexNormals();
    const pos = g.attributes.position, nrm = g.attributes.normal, uv = g.attributes.uv;
    const col = toRGB(tint);
    const base = P.n;
    for (let i = 0; i < pos.count; i++) {
      P.pos.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      P.nrm.push(nrm.getX(i), nrm.getY(i), nrm.getZ(i));
      P.uv.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
      P.col.push(col[0], col[1], col[2]);
      P.idx.push(base + i);
      P.n++;
    }
  }

  ladder(x, z, nx, nz, y0, y1, exit) {
    const L = { x, z, nx, nz, y0, y1, exit, rung: 0.3 };
    this.ladders.push(L);
    // rails and rungs, drawn on the wall side of the climb point
    const tx = -nz, tz = nx; // along the ladder's width
    const M = new THREE.Matrix4();
    const railGeo = new THREE.BoxGeometry(0.07, y1 - y0 + 0.6, 0.07);
    for (const s of [-1, 1]) {
      M.makeTranslation(x + tx * 0.24 * s, (y0 + y1) / 2 + 0.3, z + tz * 0.24 * s);
      this.geom(railGeo.clone(), 'metal', M.clone(), 0x8a96a6);
    }
    const rungGeo = new THREE.BoxGeometry(Math.abs(tx) * 0.48 + 0.05, 0.05, Math.abs(tz) * 0.48 + 0.05);
    for (let y = y0 + L.rung; y < y1 + 0.05; y += L.rung) {
      M.makeTranslation(x, y, z);
      this.geom(rungGeo.clone(), 'metal', M.clone(), 0x8a96a6);
    }
    return L;
  }

  zone(x0, z0, x1, z1, yMin, yMax, cam) { this.zones.push({ x0, z0, x1, z1, yMin, yMax, cam }); }

  // Collapsing scaffolding plank: shakes for collapseDelay (s) after stepped on, drops, then respawns.
  plank(x0, y0, z0, x1, y1, z1, key = 'wood', opts = {}) {
    const entry = this.box(x0, y0, z0, x1, y1, z1, key, {
      ...opts,
      dynamic: true,
      kind: 'plank',
      tag: 'plank',
      occluder: false,
      ledge: opts.ledge ?? false,
    });
    entry.baseY = entry.center.y;
    entry.collapseDelay = opts.collapseDelay ?? 1.0;
    entry.respawnDelay = opts.respawnDelay ?? 4.5;
    entry.state = 'idle'; // idle | shaking | fallen
    entry.timer = 0;
    // plan 16: planks in a chain fall in order once the chain starts (src/game/dynamics.js); alone, as before
    if (opts.chain) { entry.chain = opts.chain; entry.order = opts.order ?? 0; entry.fuse = opts.fuse ?? 0; }
    this.planks.push(entry);
    return entry;
  }

  // Plan 16: a bamboo scaffold on a south-facing wall. The walkway runs from xStart to xEnd (either way) at
  // height y, its back edge on the wall at zWall (the walkway is south of it, depth d). Bays of 2 m are chained
  // planks (the collapse runs from the start); opts.gaps: bay numbers left out (a jump), opts.bars: bays with a
  // low cross-bar (slide under), opts.buckets: bays with a hanging bucket (a breakable). Poles and rails for
  // three levels (the lower and upper ones are for show), from opts.floorY up.
  scaffold(xStart, xEnd, zWall, y, opts = {}) {
    const dir = Math.sign(xEnd - xStart), n = Math.round(Math.abs(xEnd - xStart) / 2), d = opts.depth ?? 1.1;
    const id = opts.id || `scaffold${(this.scaffolds || []).length}`, floorY = opts.floorY ?? y - 4, top = y + 3.8;
    const S = { id, xStart, xEnd, zWall, y, depth: d, dir, bays: [], bars: [], buckets: [], floorY };
    const z0 = zWall, z1 = zWall + d;   // world z: south of the wall is +z
    for (let i = 0; i < n; i++) {
      const a = xStart + dir * 2 * i, bx0 = Math.min(a, a + dir * 2), bx1 = Math.max(a, a + dir * 2);
      if (opts.gaps && opts.gaps.includes(i)) { S.bays.push(null); continue; }
      S.bays.push(this.plank(bx0 + 0.02, y - 0.12, z0 + 0.02, bx1 - 0.02, y, z1 - 0.02, this.mats[opts.key || 'scaffold'] ? opts.key || 'scaffold' : 'metal', { chain: id, order: i, collapseDelay: 0.15, tint: 0xc8b070 }));
      if (opts.bars && opts.bars.includes(i)) {
        const mx = (bx0 + bx1) / 2;
        S.bars.push(this.box(mx - 0.06, y + 1.15, z0, mx + 0.06, y + 1.3, z1, opts.poleKey || 'metal', { ledge: false, tint: 0xb8a060 }));
      }
      if (opts.buckets && opts.buckets.includes(i)) S.buckets.push({ x: (bx0 + bx1) / 2, y, z: (z0 + z1) / 2, bay: i });
    }
    // poles at every bay boundary (front and back), rails at the three levels; no colliders
    const pk = opts.poleKey || 'metal';
    for (let i = 0; i <= n; i++) {
      const x = xStart + dir * 2 * i;
      for (const z of [z0 + 0.06, z1 - 0.06]) this.box(x - 0.04, floorY, z - 0.04, x + 0.04, top, z + 0.04, pk, { collide: false, tint: 0xb8a060 });
    }
    const lo = Math.min(xStart, xEnd), hi = Math.max(xStart, xEnd);
    for (const h of [y - 3.8, y + 1.0, top - 0.2]) if (h > floorY + 0.3) this.box(lo, h - 0.03, z1 - 0.09, hi, h + 0.03, z1 - 0.03, pk, { collide: false, tint: 0xa89050 });
    (this.scaffolds || (this.scaffolds = [])).push(S);
    return S;
  }

  // Moving platform (cargo crane / lift): oscillates along axis ('x' | 'y' | 'z').
  platform(x0, y0, z0, x1, y1, z1, key = 'metal', motion = {}) {
    const entry = this.box(x0, y0, z0, x1, y1, z1, key, {
      dynamic: true,
      kind: 'platform',
      tag: 'platform',
      occluder: false,
      ledge: true,
    });
    entry.origin = entry.center.clone();
    entry.baseBounds = {
      minX: entry.collider.minX, maxX: entry.collider.maxX,
      minY: entry.collider.minY, maxY: entry.collider.maxY,
      minZ: entry.collider.minZ, maxZ: entry.collider.maxZ,
    };
    entry.motion = { axis: motion.axis || 'x', amp: motion.amp ?? 3.5, speed: motion.speed ?? 0.9, phase: motion.phase ?? 0 };
    // Optional stop-to-stop path (crane R3, lift T3): give `travel` (signed metres along the axis
    // from the start stop), `speed` (m/s) and hold times at each stop. Without `travel` the old
    // sine swing (amp, speed in rad/s, phase) is used, as before.
    if (motion.travel != null) {
      Object.assign(entry.motion, {
        travel: motion.travel,
        hold: motion.hold ?? 2,                       // seconds at the start stop
        holdEnd: motion.holdEnd ?? motion.hold ?? 2,  // seconds at the far stop
        startOnBoard: !!motion.startOnBoard,          // stays at the start stop until Kai stands on it
        locked: !!motion.locked,                      // held at the start stop until unlocked (interlock)
      });
    }
    // plan 18: a mover can push Kai along (push), hit him when it moves fast (hurt: damage on contact
    // above 3 m/s), and ring a bell before it leaves a stop (bell: seconds of warning). Without these a
    // platform behaves as before.
    entry.push = !!motion.push;
    entry.hurt = motion.hurt ?? 0;
    entry.bell = motion.bell ?? 0;
    entry.dx = 0; entry.dy = 0; entry.dz = 0;
    this.platforms.push(entry);
    return entry;
  }

  // Plan 18: extra boxes drawn as part of a platform's mesh (a body, wheels, a cab); they don't collide.
  platformDecor(entry, boxes) {
    for (const [x0, y0, z0, x1, y1, z1, key, tint] of boxes) this.box(x0, y0, z0, x1, y1, z1, key, { into: entry.parts, collide: false, tint: tint ?? 0xffffff, faces: { ny: false } });
  }

  // Plan 18: a conveyor belt, a low floor (0.3 m) that carries whoever stands on it (Kai and thugs) at
  // (vx, vz) m/s. It is a floor, not a platform, so thugs walk onto it.
  // Plan 12: a bouncer of a kind ('umbrella', 'mattress', 'car', 'dumpster', 'drum') standing on the floor at
  // (x, y, z). Each is a tagged box with its own speed; the runtime (src/game/bouncers.js) folds the umbrella,
  // opens the dumpster lid and sounds the car alarm. o.along = 'z' turns a car or a dumpster a quarter turn.
  bouncer(kind, x, y, z, o = {}) {
    // (a material the area doesn't have falls back to metal: the lab has no awning cloth)
    const has = (k) => (this.mats[k] ? k : 'metal');
    const B = (x0, y0, z0, x1, y1, z1, key, op) => this.box(x0, y0, z0, x1, y1, z1, has(key), { ledge: false, ...op, faces: op && op.faces ? Object.fromEntries(Object.entries(op.faces).map(([f, v]) => [f, typeof v === 'string' ? has(v) : v])) : undefined });
    const rec = { kind, x, y, z, along: o.along || 'x' };
    const sw = (a, b) => (rec.along === 'z' ? [b, a] : [a, b]);   // half sizes along x and z
    // build step 29: the new look, drawn over the same colliders (their own faces hidden); ?oldlook keeps the boxes
    if (!OLD_LOOK && BOUNCER_LOOKS) {
      const NONE = { px: false, nx: false, py: false, ny: false, pz: false, nz: false }, Lk = BOUNCER_LOOKS, q = rec.along === 'z' ? 1 : 0;
      if (kind === 'umbrella') {
        this.decor(Lk.umbrellaPole(), x, y, z);
        rec.entry = B(x - 1.1, y + 2.35, z - 1.1, x + 1.1, y + 2.55, z + 1.1, o.key || 'awning', { dynamic: true, kind: 'bouncer', bounce: true, bounceSpeed: 10, bounceKind: 'umbrella', faces: NONE });
        this.addLook(rec.entry.parts, Lk.umbrellaTop(o.tint ?? 0xd84a3a), x, y, z);
        rec.col = rec.entry.collider; rec.top = y + 2.55;
      } else if (kind === 'mattress') {
        const n = o.stack || 2, [hx, hz] = sw(1.0, 0.7);
        rec.col = B(x - hx, y, z - hz, x + hx, y + 0.3 * n, z + hz, o.key || 'awning', { bounce: true, bounceSpeed: 7.5, bounceKind: 'mattress', faces: NONE });
        this.decor(Lk.mattress(n, 1.0, 0.7, o.tint ?? 0x8aa0d8), x, y, z, q);
        rec.top = y + 0.3 * n;
      } else if (kind === 'car') {
        const [hx, hz] = sw(2.0, 0.9), [cx, cz] = sw(1.05, 0.8), tint = o.tint ?? 0x3a6a9a;
        B(x - hx, y + 0.25, z - hz, x + hx, y + 0.8, z + hz, 'metal', { faces: NONE });
        rec.col = B(x - cx, y + 0.8, z - cz, x + cx, y + 1.4, z + cz, 'metal', { bounce: true, bounceSpeed: 9, bounceKind: 'car', faces: NONE });
        this.decor(Lk.car(tint), x, y, z, q);
        rec.lights = [];
        for (const s of [-1, 1]) for (const t of [-1, 1]) { const [lx, lz] = sw((hx - 0.05) * s, (hz - 0.2) * t); rec.lights.push(B(x + lx - 0.08, y + 0.55, z + lz - 0.08, x + lx + 0.08, y + 0.7, z + lz + 0.08, 'plain', { dynamic: true, kind: 'bouncerLight', collide: false, tint: s > 0 ? 0xfff0b0 : 0xff4030 })); }
        rec.top = y + 1.4;
      } else if (kind === 'dumpster') {
        const [hx, hz] = sw(1.0, 0.6), t = 0.08;
        rec.soft = B(x - hx, y, z - hz, x + hx, y + 0.3, z + hz, 'metal', { tint: 0x2a2e30, bounceKind: 'binSoft' });
        B(x - hx, y, z - hz, x + hx, y + 1.0, z - hz + t, 'metal', { faces: NONE }); B(x - hx, y, z + hz - t, x + hx, y + 1.0, z + hz, 'metal', { faces: NONE });
        B(x - hx, y, z - hz, x - hx + t, y + 1.0, z + hz, 'metal', { faces: NONE }); B(x + hx - t, y, z - hz, x + hx, y + 1.0, z + hz, 'metal', { faces: NONE });
        this.decor(Lk.dumpsterBody(1.0, 0.6), x, y, z, q);
        rec.entry = B(x - hx, y + 1.0, z - hz, x + hx, y + 1.08, z + hz, 'metal', { dynamic: true, kind: 'bouncer', bounce: true, bounceSpeed: 8, bounceKind: 'dumpster', faces: NONE });
        this.addLook(rec.entry.parts, Lk.dumpsterLid(1.0, 0.6), x, y, z, q);
        rec.col = rec.entry.collider; rec.top = y + 1.08; rec.hinge = { z: z - hz };
        for (let i = 0; i < 3; i++) B(x - 0.6 + i * 0.5, y + 0.3, z - 0.2, x - 0.25 + i * 0.5, y + 0.65, z + 0.2, 'plain', { collide: false, tint: 0x1a1a1a });
      } else if (kind === 'drum') {
        rec.col = B(x - 0.5, y, z - 0.5, x + 0.5, y + 0.9, z + 0.5, o.key || 'redwood', { bounce: true, bounceSpeed: 11, bounceKind: 'drum', faces: NONE });
        this.decor(Lk.drum(o.tint ?? 0xffffff), x, y, z);
        rec.top = y + 0.9;
      }
      if (rec.col) { rec.col.bouncer = rec; (this.bouncers || (this.bouncers = [])).push(rec); return rec; }
    }
    if (kind === 'umbrella') {
      B(x - 0.04, y, z - 0.04, x + 0.04, y + 2.35, z + 0.04, 'metal', { collide: false, tint: 0x8a8e96 });
      rec.entry = B(x - 1.1, y + 2.35, z - 1.1, x + 1.1, y + 2.55, z + 1.1, o.key || 'awning', { dynamic: true, kind: 'bouncer', bounce: true, bounceSpeed: 10, bounceKind: 'umbrella', tint: o.tint ?? 0xd84a3a });
      rec.col = rec.entry.collider; rec.top = y + 2.55;
    } else if (kind === 'mattress') {
      const n = o.stack || 2, [hx, hz] = sw(1.0, 0.7);
      rec.col = B(x - hx, y, z - hz, x + hx, y + 0.3 * n, z + hz, o.key || 'awning', { bounce: true, bounceSpeed: 7.5, bounceKind: 'mattress', tint: o.tint ?? 0x5a7ad8 });
      for (let i = 1; i < n; i++) B(x - hx - 0.01, y + 0.3 * i - 0.02, z - hz - 0.01, x + hx + 0.01, y + 0.3 * i + 0.02, z + hz + 0.01, 'dark', { collide: false });   // seams between mattresses
      rec.top = y + 0.3 * n;
    } else if (kind === 'car') {
      const [hx, hz] = sw(2.0, 0.9), [cx, cz] = sw(1.05, 0.8), tint = o.tint ?? 0x3a6a9a;
      B(x - hx, y + 0.25, z - hz, x + hx, y + 0.8, z + hz, 'metal', { tint });
      rec.col = B(x - cx, y + 0.8, z - cz, x + cx, y + 1.4, z + cz, 'metal', { tint, bounce: true, bounceSpeed: 9, bounceKind: 'car' });
      for (const s of [-1, 1]) for (const t of [-1, 1]) { const [wx, wz] = sw(1.3 * s, 0.75 * t); B(x + wx - 0.3, y, z + wz - 0.15, x + wx + 0.3, y + 0.55, z + wz + 0.15, 'dark', { collide: false }); }
      const [gx, gz] = sw(cx + 0.01, cz + 0.01);
      B(x - gx, y + 0.95, z - gz, x + gx, y + 1.3, z + gz, 'dark', { collide: false, faces: { py: false, ny: false } });   // the windows
      rec.lights = [];
      for (const s of [-1, 1]) for (const t of [-1, 1]) { const [lx, lz] = sw((hx - 0.05) * s, (hz - 0.2) * t); rec.lights.push(B(x + lx - 0.08, y + 0.55, z + lz - 0.08, x + lx + 0.08, y + 0.7, z + lz + 0.08, 'plain', { dynamic: true, kind: 'bouncerLight', collide: false, tint: 0xffa020 })); }
      rec.top = y + 1.4;
    } else if (kind === 'dumpster') {
      const [hx, hz] = sw(1.0, 0.6), t = 0.08, tint = o.tint ?? 0x3a6a4a;
      rec.soft = B(x - hx, y, z - hz, x + hx, y + 0.3, z + hz, 'metal', { tint: 0x2a2e30, bounceKind: 'binSoft' });   // the inside floor (a soft landing)
      // (1.0 m walls: 0.7 above the inside floor, an easy hop out; and the whole bin stays under 1.2 m)
      B(x - hx, y, z - hz, x + hx, y + 1.0, z - hz + t, 'metal', { tint }); B(x - hx, y, z + hz - t, x + hx, y + 1.0, z + hz, 'metal', { tint });
      B(x - hx, y, z - hz, x - hx + t, y + 1.0, z + hz, 'metal', { tint }); B(x + hx - t, y, z - hz, x + hx, y + 1.0, z + hz, 'metal', { tint });
      rec.entry = B(x - hx, y + 1.0, z - hz, x + hx, y + 1.08, z + hz, 'metal', { dynamic: true, kind: 'bouncer', bounce: true, bounceSpeed: 8, bounceKind: 'dumpster', tint: 0x2a4a3a });
      rec.col = rec.entry.collider; rec.top = y + 1.08; rec.hinge = { z: z - hz };   // the lid hinges at the north side
      for (let i = 0; i < 3; i++) B(x - 0.6 + i * 0.5, y + 0.3, z - 0.2, x - 0.25 + i * 0.5, y + 0.65, z + 0.2, 'plain', { collide: false, tint: 0x1a1a1a });   // bags inside
    } else if (kind === 'drum') {
      rec.col = B(x - 0.5, y, z - 0.5, x + 0.5, y + 0.9, z + 0.5, o.key || 'redwood', { bounce: true, bounceSpeed: 11, bounceKind: 'drum', tint: o.tint ?? 0xc03a2a, faces: { py: 'plain' } });
      B(x - 0.53, y + 0.84, z - 0.53, x + 0.53, y + 0.92, z + 0.53, 'metal', { collide: false, tint: 0xd8b048, faces: { py: false } });   // the top rim
      rec.top = y + 0.9;
    }
    rec.col.bouncer = rec;
    (this.bouncers || (this.bouncers = [])).push(rec);
    return rec;
  }

  // Plan 13: a swing bar (tagged pole) from (x0, z0) to (x1, z1) at height y. Drawn as a thin bar with
  // a bracket at each end; no collider (Kai and thugs pass under and through it).
  pole(x0, y, z0, x1, z1, opts = {}) {
    const t = 0.05, key = opts.key || 'metal';
    if (opts.hidden) {   // plan 17: a pole that appears later (drawn and switched on in play)
      const len = Math.hypot(x1 - x0, z1 - z0);
      const p = { x0, z0, x1, z1, y, len, ax: (x1 - x0) / len, az: (z1 - z0) / len, id: opts.id || `pole${(this.poles || []).length}`, disabled: true };
      (this.poles || (this.poles = [])).push(p);
      return p;
    }
    const minX = Math.min(x0, x1), maxX = Math.max(x0, x1), minZ = Math.min(z0, z1), maxZ = Math.max(z0, z1);
    this.box(minX - (x0 === x1 ? t : 0), y - t, minZ - (z0 === z1 ? t : 0), maxX + (x0 === x1 ? t : 0), y + t, maxZ + (z0 === z1 ? t : 0), key, { collide: false, tint: opts.tint ?? 0xc8c0a8 });
    if (opts.brackets !== false) for (const [x, z] of [[x0, z0], [x1, z1]]) this.box(x - 0.09, y - 0.12, z - 0.09, x + 0.09, y + 0.12, z + 0.09, key, { collide: false, tint: 0x5a5e66 });
    const len = Math.hypot(x1 - x0, z1 - z0);
    const p = { x0, z0, x1, z1, y, len, ax: (x1 - x0) / len, az: (z1 - z0) / len, id: opts.id || `pole${(this.poles || []).length}` };
    (this.poles || (this.poles = [])).push(p);
    return p;
  }
  // Plan 17: a neon sign that breaks loose, swinging across a gap toward dir (+1 east, -1 west). Its cables hang
  // from a pivot (px, py, pz) R metres above its rail; held back at th0 degrees (toward the start side) until
  // Kai grabs the rail, then it swings out to th1 on the far side and back (src/game/signs.js). The beam it hangs
  // from is drawn here; the sign, its cables and its light are made in play. opts.pole: [x0, y, z0, x1, z1] for
  // the pole left behind once it falls; opts.groundY: where it smashes.
  neonSign(px, py, pz, opts = {}) {
    const S = { px, py, pz, R: opts.R ?? 4.5, w: opts.w ?? 4, h: opts.h ?? 1.5, dir: opts.dir ?? 1, th0: opts.th0 ?? -34, th1: opts.th1 ?? 60, color: opts.color, id: opts.id || `sign${(this.signs || []).length}`, groundAt: opts.groundY ?? 0, farY: opts.farY };
    const key = this.mats.metal ? 'metal' : Object.keys(this.mats)[0];
    this.box(px - (opts.beam ?? 3.5), py + 0.05, pz - 0.08, px + (opts.beam ?? 3.5), py + 0.25, pz + 0.08, key, { collide: false, tint: 0x5a5e66 });   // the beam
    this.box(px - 0.12, py - 0.1, pz - 0.12, px + 0.12, py + 0.1, pz + 0.12, key, { collide: false, tint: 0x8a8e96 });   // the bracket it hinges on
    if (opts.pole) S.pole = this.pole(...opts.pole, { hidden: true, id: S.id + 'Pole' });
    (this.signs || (this.signs = [])).push(S);
    return S;
  }

  // Plan 13: a rope hanging from (x, yTop, z), length long. The rope itself is drawn and swung in play
  // (src/game/swing.js); here only the anchor (a small block, or opts.beam: a beam along x or z).
  rope(x, yTop, z, length, opts = {}) {
    if (opts.anchor !== false) this.box(x - 0.12, yTop, z - 0.12, x + 0.12, yTop + 0.2, z + 0.12, opts.key || 'metal', { collide: false, tint: 0x5a5e66 });
    const r = { x, yTop, z, len: length, id: opts.id || `rope${(this.ropes || []).length}`, lantern: opts.lantern ?? !opts.hook, hook: !!opts.hook, thick: opts.thick, color: opts.color ?? 0x8a6a40 };
    (this.ropes || (this.ropes = [])).push(r);
    return r;
  }

  // Plan 14: a zip line from its high end (x0, y0, z0) down to its low end (x1, y1, z1), drawn as a thin
  // cable with a little sag (the ride follows the straight line). opts.washing: how many pieces of
  // washing hang on it (they fly off as Kai passes; made in play, src/game/swing.js).
  zip(x0, y0, z0, x1, y1, z1, opts = {}) {
    const len = Math.hypot(x1 - x0, y1 - y0, z1 - z0), drop = (y0 - y1) / len;
    const z = { x0, y0, z0, x1, y1, z1, len, drop, dx: (x1 - x0) / len, dy: (y1 - y0) / len, dz: (z1 - z0) / len, id: opts.id || `zip${(this.zips || []).length}`, washing: opts.washing || 0, sag: opts.sag ?? 0.2 };
    if (y1 >= y0 || len < 8 || len > 30 || drop < 0.15 || drop > 0.45) console.warn(`zip line ${z.id}: length ${len.toFixed(1)} m, drop ${(drop * 100).toFixed(0)}% (rules: 8-30 m, 15-45%, high end first)`);
    const SEG = 10, M = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
    const at = (u) => new THREE.Vector3(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - z.sag * 4 * u * (1 - u), z0 + (z1 - z0) * u);
    for (let i = 0; i < SEG; i++) {
      const a = at(i / SEG), b = at((i + 1) / SEG), d = b.clone().sub(a), l = d.length();
      q.setFromUnitVectors(up, d.normalize());
      M.compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1));
      this.geom(new THREE.BoxGeometry(0.05, l, 0.05), opts.key || 'metal', M.clone(), opts.tint ?? 0x3a3c40);
    }
    (this.zips || (this.zips = [])).push(z);
    return z;
  }

  belt(x0, z0, x1, z1, y, vx, vz, key = 'metal') {
    const col = this.box(x0, y, z0, x1, y + 0.3, z1, key, { ledge: false, tag: 'belt', tint: 0x6a6e74 });
    col.belt = { vx, vz };
    const b = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y: y + 0.3, vx, vz, collider: col };
    (this.belts || (this.belts = [])).push(b);
    return b;
  }

  // Water: an animated dark surface at height y over the rectangle (no collider). Kai falling
  // in goes back to the checkpoint; a thug knocked in is rung out. The mesh is made in play
  // (src/game/dynamics.js), so it stays out of the light bake.
  water(x0, z0, x1, z1, y, opts = {}) {
    const w = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y, color: opts.color ?? 0x1c3040 };
    this.waters.push(w);
    return w;
  }

  // Fall zone: Kai below yBelow inside the rectangle goes back to the checkpoint (roof gaps).
  // yAbove (optional): only between yAbove and yBelow counts (a valid landing below stays safe)
  fallZone(x0, z0, x1, z1, yBelow, yAbove = -Infinity) {
    const f = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), yBelow, yAbove };
    this.fallZones.push(f);
    return f;
  }

  // Unlockable shortcut gate (blocks passage until unlocked via mission or kick switch).
  shortcutGate(x0, y0, z0, x1, y1, z1, key, id, opts = {}) {
    const entry = this.box(x0, y0, z0, x1, y1, z1, key, {
      ...opts,
      dynamic: true,
      kind: 'shortcutGate',
      tag: 'solid',
      occluder: false,
      ledge: false,
    });
    const sc = { id, kind: 'gate', unlocked: false, entry, collider: entry.collider };
    this.shortcuts[id] = sc;
    return sc;
  }

  // Kick-down shortcut ladder: hidden/inactive until unlocked from the upper roof.
  shortcutLadder(x, z, nx, nz, y0, y1, exit, id) {
    const grpName = `shortcut_${id}`;
    const target = this.groupTarget(grpName);
    const L = { x, z, nx, nz, y0, y1, exit, rung: 0.3, active: false, shortcutId: id };
    this.ladders.push(L);
    const tx = -nz, tz = nx;
    const M = new THREE.Matrix4();
    const railGeo = new THREE.BoxGeometry(0.07, y1 - y0 + 0.6, 0.07);
    for (const s of [-1, 1]) {
      M.makeTranslation(x + tx * 0.24 * s, (y0 + y1) / 2 + 0.3, z + tz * 0.24 * s);
      this.geom(railGeo.clone(), 'metal', M.clone(), 0xd4a438, target);
    }
    const rungGeo = new THREE.BoxGeometry(Math.abs(tx) * 0.48 + 0.05, 0.05, Math.abs(tz) * 0.48 + 0.05);
    for (let y = y0 + L.rung; y < y1 + 0.05; y += L.rung) {
      M.makeTranslation(x, y, z);
      this.geom(rungGeo.clone(), 'metal', M.clone(), 0xd4a438, target);
    }
    const sc = { id, kind: 'ladder', unlocked: false, ladder: L, groupName: grpName };
    this.shortcuts[id] = sc;
    return sc;
  }

  // yMin (optional): only below yMax AND above yMin counts, so floor under a roof edge can stay walkable
  ringOut(x0, z0, x1, z1, yMax, yMin = -Infinity) {
    this.ringOuts.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), yMax, yMin });
  }

  checkpoint(id, x, y, z, yaw = Math.PI, label = 'CHECKPOINT') {
    const cp = { id, x, y, z, yaw, label, reached: false };
    this.checkpoints.push(cp);
    return cp;
  }

  pickup(kind, x, y, z, opts = {}) {
    const p = { kind, x, y, z, collected: false, ...opts };
    this.pickups.push(p);
    return p;
  }

  // ---------- light bake ----------
  _occ() {
    if (!this._occBoxes) this._occBoxes = this.colliders.filter((c) => c.occluder);
    return this._occBoxes;
  }
  blocked(ox, oy, oz, dx, dy, dz, maxT) {
    const ix = 1 / (dx || 1e-9), iy = 1 / (dy || 1e-9), iz = 1 / (dz || 1e-9);
    const ex = ox + dx * maxT, ey = oy + dy * maxT, ez = oz + dz * maxT;
    const sx0 = Math.min(ox, ex), sx1 = Math.max(ox, ex), sy0 = Math.min(oy, ey), sy1 = Math.max(oy, ey), sz0 = Math.min(oz, ez), sz1 = Math.max(oz, ez);
    for (const b of this._occ()) {
      if (b.maxX < sx0 || b.minX > sx1 || b.maxY < sy0 || b.minY > sy1 || b.maxZ < sz0 || b.minZ > sz1) continue;
      let t0 = 0.0005, t1 = maxT;
      let a = (b.minX - ox) * ix, c = (b.maxX - ox) * ix;
      if (a > c) [a, c] = [c, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, c);
      if (t0 > t1) continue;
      a = (b.minY - oy) * iy; c = (b.maxY - oy) * iy;
      if (a > c) [a, c] = [c, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, c);
      if (t0 > t1) continue;
      a = (b.minZ - oz) * iz; c = (b.maxZ - oz) * iz;
      if (a > c) [a, c] = [c, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, c);
      if (t0 <= t1) return true;
    }
    return false;
  }

  bakePart(P) {
    const cfg = this.lightOverrides ? { ...LIGHT, ...this.lightOverrides } : LIGHT;
    const sky = cfg.sky, gnd = cfg.ground, moon = cfg.moon;
    const md = new THREE.Vector3(...cfg.moonDir).normalize();
    const T1 = new THREE.Vector3(), T2 = new THREE.Vector3(), N = new THREE.Vector3(), D = new THREE.Vector3();
    // build step 28: a look is lit once per object: the light on six sides of its box, blended by each normal
    const oneVertex = (px, py, pz, nx, ny, nz) => {
      N.set(nx, ny, nz);
      const ox = px + N.x * 0.03, oy = py + N.y * 0.03, oz = pz + N.z * 0.03;
      const hemi = N.y * 0.5 + 0.5;
      let r = gnd[0] + (sky[0] - gnd[0]) * hemi, g = gnd[1] + (sky[1] - gnd[1]) * hemi, b = gnd[2] + (sky[2] - gnd[2]) * hemi;
      if (Math.abs(N.y) > 0.9) { T1.set(1, 0, 0); T2.set(0, 0, 1); } else { T1.set(0, 1, 0); T2.crossVectors(N, T1).normalize(); }
      let hits = 0;
      for (const [a, c] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { D.copy(N).addScaledVector(T1, a * 0.95).addScaledVector(T2, c * 0.95).normalize(); if (this.blocked(ox, oy, oz, D.x, D.y, D.z, 1.15)) hits++; }
      const ao = 1 - hits * 0.12; r *= ao; g *= ao; b *= ao;
      const mdl = N.dot(md);
      if (mdl > 0 && !this.blocked(ox, oy, oz, md.x, md.y, md.z, 60)) { r += moon[0] * mdl; g += moon[1] * mdl; b += moon[2] * mdl; }
      for (const L of this.lights) {
        let lx = L.pos.x - px, ly = L.pos.y - py, lz = L.pos.z - pz;
        const dist = Math.hypot(lx, ly, lz);
        if (dist >= L.range) continue;
        lx /= dist; ly /= dist; lz /= dist;
        const ndl = N.x * lx + N.y * ly + N.z * lz;
        if (ndl <= 0) continue;
        if (L.shadow && this.blocked(ox, oy, oz, lx, ly, lz, dist - 0.2)) continue;
        const att = Math.pow(1 - dist / L.range, cfg.falloff ?? 2);
        const k = L.power * (cfg.lampBoost ?? 1) * att * (0.25 + 0.75 * ndl);
        r += L.color[0] * k; g += L.color[1] * k; b += L.color[2] * k;
      }
      return [r, g, b];
    };
    if (P.cheap) {   // build step 29: wall decoration, lit without shadow rays (sky, moon and lamp pools by distance)
      const ao = 0.88;
      for (let i = 0; i < P.n; i++) {
        const px = P.pos[i * 3], py = P.pos[i * 3 + 1], pz = P.pos[i * 3 + 2];
        N.set(P.nrm[i * 3], P.nrm[i * 3 + 1], P.nrm[i * 3 + 2]);
        const hemi = N.y * 0.5 + 0.5;
        let r = (gnd[0] + (sky[0] - gnd[0]) * hemi) * ao, g = (gnd[1] + (sky[1] - gnd[1]) * hemi) * ao, b = (gnd[2] + (sky[2] - gnd[2]) * hemi) * ao;
        const mdl = N.dot(md); if (mdl > 0) { r += moon[0] * mdl * 0.8; g += moon[1] * mdl * 0.8; b += moon[2] * mdl * 0.8; }
        for (const L of this.lights) {
          let lx = L.pos.x - px, ly = L.pos.y - py, lz = L.pos.z - pz;
          const dist = Math.hypot(lx, ly, lz);
          if (dist >= L.range) continue;
          lx /= dist; ly /= dist; lz /= dist;
          const ndl = N.x * lx + N.y * ly + N.z * lz;
          if (ndl <= 0) continue;
          const k = L.power * (cfg.lampBoost ?? 1) * Math.pow(1 - dist / L.range, cfg.falloff ?? 2) * (0.25 + 0.75 * ndl);
          r += L.color[0] * k; g += L.color[1] * k; b += L.color[2] * k;
        }
        P.col[i * 3] *= r; P.col[i * 3 + 1] *= g; P.col[i * 3 + 2] *= b;
      }
      return;
    }
    if (P.objLight) {
      const o = P.objLight, AX = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
      const L6 = AX.map(([ax, ay, az]) => oneVertex(o.x + ax * (o.hx + 0.04), o.y + ay * (o.hy + 0.04), o.z + az * (o.hz + 0.04), ax, ay, az));
      for (let i = 0; i < P.n; i++) {
        const nx = P.nrm[i * 3], ny = P.nrm[i * 3 + 1], nz = P.nrm[i * 3 + 2];
        const w = [Math.max(0, nx), Math.max(0, -nx), Math.max(0, ny), Math.max(0, -ny), Math.max(0, nz), Math.max(0, -nz)].map((v) => v * v);
        const sw = w.reduce((a, v) => a + v, 0) || 1;
        let r = 0, g = 0, b = 0;
        for (let k = 0; k < 6; k++) { r += L6[k][0] * w[k]; g += L6[k][1] * w[k]; b += L6[k][2] * w[k]; }
        P.col[i * 3] *= r / sw; P.col[i * 3 + 1] *= g / sw; P.col[i * 3 + 2] *= b / sw;
      }
      return;
    }
    for (let i = 0; i < P.n; i++) {
      const px = P.pos[i * 3], py = P.pos[i * 3 + 1], pz = P.pos[i * 3 + 2];
      N.set(P.nrm[i * 3], P.nrm[i * 3 + 1], P.nrm[i * 3 + 2]);
      const ox = px + N.x * 0.03, oy = py + N.y * 0.03, oz = pz + N.z * 0.03;
      const hemi = N.y * 0.5 + 0.5;
      let r = gnd[0] + (sky[0] - gnd[0]) * hemi, g = gnd[1] + (sky[1] - gnd[1]) * hemi, b = gnd[2] + (sky[2] - gnd[2]) * hemi;
      // ambient occlusion: the normal plus four tilted rays
      if (Math.abs(N.y) > 0.9) { T1.set(1, 0, 0); T2.set(0, 0, 1); } else { T1.set(0, 1, 0); T2.crossVectors(N, T1).normalize(); }
      let hits = 0;
      const rays = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const [a, c] of rays) {
        D.copy(N).addScaledVector(T1, a * 0.95).addScaledVector(T2, c * 0.95).normalize();
        if (this.blocked(ox, oy, oz, D.x, D.y, D.z, 1.15)) hits++;
      }
      const ao = 1 - hits * 0.12;
      r *= ao; g *= ao; b *= ao;
      // moon with shadow
      const mdl = N.dot(md);
      if (mdl > 0 && !this.blocked(ox, oy, oz, md.x, md.y, md.z, 60)) { r += moon[0] * mdl; g += moon[1] * mdl; b += moon[2] * mdl; }
      // lamp pools with shadow
      for (const L of this.lights) {
        let lx = L.pos.x - px, ly = L.pos.y - py, lz = L.pos.z - pz;
        const dist = Math.hypot(lx, ly, lz);
        if (dist >= L.range) continue;
        lx /= dist; ly /= dist; lz /= dist;
        const ndl = N.x * lx + N.y * ly + N.z * lz;
        if (ndl <= 0) continue;
        if (L.shadow && this.blocked(ox, oy, oz, lx, ly, lz, dist - 0.2)) continue;
        const att = Math.pow(1 - dist / L.range, cfg.falloff ?? 2);
        const k = L.power * (cfg.lampBoost ?? 1) * att * (0.25 + 0.75 * ndl);
        r += L.color[0] * k; g += L.color[1] * k; b += L.color[2] * k;
      }
      P.col[i * 3] *= r; P.col[i * 3 + 1] *= g; P.col[i * 3 + 2] *= b;
    }
  }

  meshFromPart(key, P) {
    const M = this.mats[key];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(P.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(P.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(P.col, 3));
    g.setIndex(P.idx);
    if (!M.material) {
      M.material = ps1Material({ map: M.map ? this.tex[M.map] : null, color: M.color ?? 0xffffff, baked: true,
        transparent: !!M.transparent, alphaTest: M.alphaTest ?? 0, side: M.side ?? THREE.FrontSide,
        depthWrite: M.depthWrite ?? true, fog: M.fog, see: true });   // (15 Dec: every world surface takes part in the see-through)
    }
    const mesh = new THREE.Mesh(g, M.material);
    if (M.renderOrder) mesh.renderOrder = M.renderOrder;
    return mesh;
  }

  finalize(scene) {
    const t0 = performance.now();
    markAutoWallRuns(this);   // 15 Dec: every building wall can be wall-run (src/world/wallruns.js)
    if (!OLD_LOOK && !this.noDress) dressWalls(this);   // build step 29: windows, pipes, signs (src/world/dress.js)
    openAutoWallRuns(this);
    const group = new THREE.Group();
    let verts = 0;
    for (const [key, P] of Object.entries(this.parts)) {
      if (!this.mats[key].emissive) this.bakePart(P);
      verts += P.n;
      group.add(this.meshFromPart(key, P));
    }
    for (const d of this.dynamic) {
      d.mesh = new THREE.Group();
      for (const [key, P] of Object.entries(d.parts)) {
        if (!this.mats[key].emissive) this.bakePart(P);
        verts += P.n;
        d.mesh.add(this.meshFromPart(key, P));
      }
      group.add(d.mesh);
    }
    this.groupMeshes = {};
    for (const [name, parts] of Object.entries(this.groups)) {
      const g = new THREE.Group();
      for (const [key, P] of Object.entries(parts)) {
        if (!this.mats[key].emissive) this.bakePart(P);
        verts += P.n;
        g.add(this.meshFromPart(key, P));
      }
      // Shortcut ladders stay hidden until unlocked!
      if (name.startsWith('shortcut_')) g.visible = false;
      group.add(g);
      this.groupMeshes[name] = g;
    }
    scene.add(group);
    this.group = group;
    this.stats = { verts, bakeMs: Math.round(performance.now() - t0), colliders: this.colliders.length, lights: this.lights.length };
    return group;
  }

  // Plan 03: dynamic pieces added after finalize() (the breakables are placed once an area's checkpoints,
  // seals and buns exist, so they can keep clear of them) are baked the same way, here.
  finalizeLate() {
    const t0 = performance.now();
    let verts = 0;
    for (const d of this.dynamic) {
      if (d.mesh) continue;
      d.mesh = new THREE.Group();
      for (const [key, P] of Object.entries(d.parts)) {
        if (!this.mats[key].emissive) this.bakePart(P);
        verts += P.n;
        d.mesh.add(this.meshFromPart(key, P));
      }
      this.group.add(d.mesh);
    }
    this.stats.verts += verts;
    this.stats.bakeMs += Math.round(performance.now() - t0);
    this.stats.colliders = this.colliders.length;
  }
}
