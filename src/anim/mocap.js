// Mocap library: finds Mixamo FBX clips (skeleton only, "Without Skin"), keeps the body bones,
// resamples them to an even 30 fps, measures what each clip does, and makes them "in place".
//
// Where clips come from:
//  1. the shared drop folder games/mocaps/ (read from the local server's folder listing), so a new
//     Mixamo download is picked up on reload, matched to a move by its file name;
//  2. assets/mocap/manifest.json inside this game (for a build that's put online).
// Units: Mixamo files are in centimetres; rigs are scaled by 0.01 at the root.

import { THREE } from '../setup.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

export const BONE_PREFIX = 'mixamorig';
export const FPS = 30;

// Body bones only. Fingers are dropped (the hands are fists).
export const CORE_BONES = [
  'Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'HeadTop_End',
  'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand',
  'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand',
  'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'LeftToe_End',
  'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase', 'RightToe_End',
];
const CORE_SET = new Set(CORE_BONES.map((b) => BONE_PREFIX + b));
export const boneName = (short) => BONE_PREFIX + short;

export { NAME_RULES, keyForFile } from './clip-names.js';
import { keyForFile } from './clip-names.js';

export async function discoverClips(dropUrl, ownUrl) {
  const found = {};
  const files = {};
  if (dropUrl) try {
    const res = await fetch(dropUrl, { cache: 'no-store' });
    if (res.ok) {
      const html = await res.text();
      for (const m of html.matchAll(/href="([^"]+\.fbx)"/gi)) {
        const file = decodeURIComponent(m[1]);
        const key = keyForFile(file);
        if (key && !found[key]) { found[key] = dropUrl + m[1]; files[key] = file; }
      }
    }
  } catch (e) { /* no listing online: fine */ }
  try {
    const res = await fetch(ownUrl + 'manifest.json', { cache: 'no-store' });
    if (res.ok) {
      const man = await res.json();
      for (const [key, file] of Object.entries(man)) {
        if (!found[key]) { found[key] = ownUrl + encodeURIComponent(file); files[key] = file; }
      }
    }
  } catch (e) { /* none */ }
  return { urls: found, files };
}

function extractSkeleton(fbxRoot) {
  let hips = null;
  fbxRoot.traverse((o) => { if (!hips && o.isBone && o.name === boneName('Hips')) hips = o; });
  if (!hips) throw new Error('No mixamorigHips bone in FBX');
  const copy = (src) => {
    const b = new THREE.Bone();
    b.name = src.name;
    b.position.copy(src.position);
    b.quaternion.copy(src.quaternion);
    for (const c of src.children) if (c.isBone && CORE_SET.has(c.name)) b.add(copy(c));
    return b;
  };
  return copy(hips);
}

// (18 Dec) The neck's height, from the Neck joint to the Head joint (cm). Mixamo's own is 9.34, made for its realistic body; on ours
// it read as a long neck. No clip moves the Head joint (only turns it), so every move still fits, and the head, hair and hats follow.
// Set, not scaled: clips.json can be baked again from a skeleton that already has it.
const NECK_UP = 5;
function fitNeck(template) { template.getObjectByName(boneName('Head')).position.y = NECK_UP; return template; }

// Even 30 fps keys for every core-bone track (quaternions slerped).
function resampleClip(clip, key) {
  const n = Math.max(2, Math.round(clip.duration * FPS) + 1);
  const dur = (n - 1) / FPS;
  const tracks = [];
  for (const t of clip.tracks) {
    const [node, prop] = t.name.split('.');
    if (!CORE_SET.has(node) || prop === 'scale') continue;
    if (prop === 'position' && node !== boneName('Hips')) continue;
    const size = t.getValueSize();
    const times = new Float32Array(n);
    const values = new Float32Array(n * size);
    const interp = t.createInterpolant();
    for (let i = 0; i < n; i++) {
      const tt = Math.min(clip.duration, i / FPS);
      times[i] = i / FPS;
      values.set(interp.evaluate(tt), i * size);
    }
    tracks.push(new t.constructor(t.name, times, values));
  }
  return new THREE.AnimationClip(key, dur, tracks);
}

// Measure a clip on a scratch rig: feet contact, air spans, toe speed, hand/feet reach.
const EFFECTORS = ['Hips', 'Head', 'LeftHand', 'RightHand', 'LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase'];
export function measureClip(template, clip) {
  const rig = template.clone(true);
  const holder = new THREE.Group();
  holder.add(rig);
  const mixer = new THREE.AnimationMixer(holder);
  // play once and hold the end, so the last sample is the last frame (not frame 0 again)
  const act = mixer.clipAction(clip);
  act.setLoop(THREE.LoopOnce, 1);
  act.clampWhenFinished = true;
  act.play();
  const bones = {};
  rig.traverse((o) => { if (o.isBone) bones[o.name.slice(BONE_PREFIX.length)] = o; });
  const n = Math.round(clip.duration * FPS) + 1;
  const frames = [];
  const P = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    mixer.setTime(i / FPS);
    holder.updateMatrixWorld(true);
    const f = {};
    for (const e of EFFECTORS) f[e] = bones[e].getWorldPosition(P).clone().multiplyScalar(0.01);
    f.footMin = Math.min(f.LeftToeBase.y, f.RightToeBase.y, f.LeftFoot.y - 0.087, f.RightFoot.y - 0.087);
    frames.push(f);
  }
  mixer.stopAllAction();
  const floor = Math.min(...frames.map((f) => f.footMin));
  const air = [];
  let s = -1;
  for (let i = 0; i < n; i++) {
    const up = frames[i].footMin - floor > 0.06;
    if (up && s < 0) s = i;
    if ((!up || i === n - 1) && s >= 0) { if (i - s >= 4) air.push([s / FPS, i / FPS]); s = -1; }
  }
  let sp = 0, spN = 0;
  for (let i = 1; i < n; i++) {
    for (const k of ['LeftToeBase', 'RightToeBase']) {
      if (frames[i][k].y - floor < 0.03 && frames[i - 1][k].y - floor < 0.03) {
        sp += -((frames[i][k].z - frames[i].Hips.z) - (frames[i - 1][k].z - frames[i - 1].Hips.z)) * FPS;
        spN++;
      }
    }
  }
  const longestAir = air.reduce((b, a) => (!b || a[1] - a[0] > b[1] - b[0] ? a : b), null);
  return { frames, floor, air, longestAir, groundSpeed: spN > 4 ? sp / spN : 0, duration: clip.duration };
}

// Reach peaks of an effector (forward of the hips): the moments a strike lands.
export function strikePeaks(info, effectors, minReach) {
  const out = [];
  const F = info.frames;
  for (const e of effectors) {
    for (let i = 2; i < F.length - 2; i++) {
      const r = (j) => F[j][e].z - F[j].Hips.z;
      const v = r(i);
      if (v < minReach) continue;
      if (v >= r(i - 1) && v >= r(i - 2) && v > r(i + 1) && v > r(i + 2)) {
        out.push({ effector: e, t: i / FPS, reach: v, height: F[i][e].y });
      }
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

// Hips stay over the root: sideways/forward drift frozen at frame 0.
function makeInPlace(clip) {
  for (const t of clip.tracks) {
    if (!t.name.endsWith('Hips.position')) continue;
    const v = t.values;
    const x0 = v[0], z0 = v[2];
    for (let i = 0; i < v.length; i += 3) { v[i] = x0; v[i + 2] = z0; }
  }
  return clip;
}

// ---- baked clips: one compact file for the online build (no raw FBX files are published) ----
export function bakeLibrary(lib) {
  const bones = [];
  const walk = (b, parent) => {
    const i = bones.length;
    bones.push({ n: b.name, p: parent, t: b.position.toArray().map((v) => +v.toFixed(3)), q: b.quaternion.toArray().map((v) => +v.toFixed(5)) });
    for (const c of b.children) if (c.isBone) walk(c, i);
  };
  walk(lib.template, -1);
  const clips = {};
  for (const [key, clip] of Object.entries(lib.clips)) {
    clips[key] = {
      d: +clip.duration.toFixed(4),
      k: clip.tracks.map((t) => ({ n: t.name, v: Array.from(t.values, (x) => +x.toFixed(t.name.endsWith('.position') ? 2 : 4)) })),
    };
  }
  return { v: 1, fps: FPS, bones, clips, files: lib.files };
}

async function loadBaked(url) {
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) return null;
  const data = await res.json();
  const objs = data.bones.map((b) => {
    const o = new THREE.Bone();
    o.name = b.n;
    o.position.fromArray(b.t);
    o.quaternion.fromArray(b.q);
    return o;
  });
  data.bones.forEach((b, i) => { if (b.p >= 0) objs[b.p].add(objs[i]); });
  const template = objs[0];
  const clips = {};
  const info = {};
  for (const [key, c] of Object.entries(data.clips)) {
    const tracks = c.k.map((t) => {
      const pos = t.n.endsWith('.position');
      const size = pos ? 3 : 4;
      const n = t.v.length / size;
      const times = Float32Array.from({ length: n }, (_, i) => i / data.fps);
      return pos ? new THREE.VectorKeyframeTrack(t.n, times, t.v) : new THREE.QuaternionKeyframeTrack(t.n, times, t.v);
    });
    clips[key] = new THREE.AnimationClip(key, c.d, tracks);
    info[key] = measureClip(template, clips[key]);
  }
  return { template: fitNeck(template), clips, info, files: data.files, baked: true };
}

export async function loadMocapLibrary(dropUrl, ownUrl, onProgress, { fbxOnly = false } = {}) {
  // On the local server the drop folder wins (new downloads show up on reload); online, the baked file.
  let hasDrop = false;
  if (dropUrl) {
    try {
      const r = await fetch(dropUrl, { cache: 'no-store' });
      hasDrop = r.ok && /href="[^"]+\.fbx"/i.test(await r.text());
    } catch (e) { hasDrop = false; }
  }
  if (!hasDrop && !fbxOnly) {
    const baked = await loadBaked(ownUrl + 'clips.json').catch(() => null);
    if (baked) { if (onProgress) onProgress(1, 1); return baked; }
  }
  const { urls, files } = await discoverClips(hasDrop ? dropUrl : null, ownUrl);
  const keys = Object.keys(urls);
  if (!keys.length) throw new Error('No mocap clips found');
  const loader = new FBXLoader();
  let done = 0;
  const loaded = await Promise.all(keys.map(async (key) => {
    try {
      const obj = await loader.loadAsync(urls[key]);
      done++;
      if (onProgress) onProgress(done, keys.length);
      return { key, obj };
    } catch (err) {
      console.warn('[mocap] failed', urls[key], err);
      return null;
    }
  }));
  const ok = loaded.filter(Boolean);
  const first = ok.find((e) => e.key === 'idle') || ok[0];
  const template = extractSkeleton(first.obj);
  const clips = {};
  const info = {};
  for (const e of ok) {
    // (18 Dec) a Mixamo file can carry an empty "Take 001" beside the real clip, in either order: the one with the most tracks
    const raw = (e.obj.animations || []).reduce((b, x) => (!b || x.tracks.length > b.tracks.length ? x : b), null);
    if (!raw) continue;
    const even = resampleClip(raw, e.key);
    info[e.key] = measureClip(template, even);
    // The climb-up keeps its travel: the body really moves up and onto the ledge.
    clips[e.key] = e.key === 'climbUp' ? even : makeInPlace(even);
  }
  return { template: fitNeck(template), clips, info, files };
}

export function restJoints(template) {
  const holder = new THREE.Group();
  const rig = template.clone(true);
  holder.add(rig);
  holder.updateMatrixWorld(true);
  const out = {};
  rig.traverse((o) => { if (o.isBone) out[o.name.slice(BONE_PREFIX.length)] = o.getWorldPosition(new THREE.Vector3()); });
  return out;
}

// A piece of a clip [from, to] seconds, as its own clip starting at 0.
// flattenAir: hips height runs straight between the two ends (physics owns the jump arc).
export function segment(clip, from, to, name, { flattenAir = false, hold = false } = {}) {
  const i0 = Math.max(0, Math.round(from * FPS));
  const i1 = hold ? i0 + 1 : Math.max(i0 + 1, Math.round(to * FPS));
  const tracks = [];
  for (const t of clip.tracks) {
    const size = t.getValueSize();
    const n = t.times.length;
    const a = Math.min(i0, n - 1), b = Math.min(i1, n - 1);
    const count = hold ? 2 : b - a + 1;
    const times = new Float32Array(count);
    const values = new Float32Array(count * size);
    for (let j = 0; j < count; j++) {
      const src = hold ? a : a + j;
      times[j] = j / FPS;
      for (let c = 0; c < size; c++) values[j * size + c] = t.values[src * size + c];
    }
    if (flattenAir && t.name.endsWith('Hips.position') && count > 1) {
      const y0 = values[1], y1 = values[(count - 1) * size + 1];
      for (let j = 0; j < count; j++) values[j * size + 1] = y0 + (y1 - y0) * (j / (count - 1));
    }
    tracks.push(new t.constructor(t.name, times, values));
  }
  return new THREE.AnimationClip(name, (hold ? 1 : (i1 - i0)) / FPS, tracks);
}
