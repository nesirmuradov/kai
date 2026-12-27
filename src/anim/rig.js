// A character: skinned low-poly body on the mocap skeleton, mocap moves with cross-fades,
// a locomotion blend (idle / walk / run, leg speed matched to ground speed), an optional
// procedural layer on top, hit-stop freezing, and the 4 nearest lights for Gouraud shading.
import { THREE } from '../setup.js';
import { CORE_BONES, boneName } from './mocap.js';
import { buildBodyGeometry } from './body.js';
import { PoseSolver } from './pose.js';
import { ps1Material, setNearestLights } from '../ps1/material.js';
import { makeCharacterAtlas } from '../ps1/textures.js';
import { STYLES } from './body.js';

const geoCache = {};
const atlasCache = {};
const _p = new THREE.Vector3();

export class Character {
  constructor(lib, moves, rest, styleName) {
    this.moves = moves;
    this.root = new THREE.Group();
    this.root.userData.character = true;   // (16 Dec) the see-through sweep (main.js) leaves characters solid
    this.tilt = new THREE.Group();
    this.root.add(this.tilt);
    this.container = new THREE.Group();
    this.container.scale.setScalar(0.01);
    this.tilt.add(this.container);

    this.hips = lib.template.clone(true);
    this.container.add(this.hips);
    this.bones = CORE_BONES.map((b) => this.hips.getObjectByName(boneName(b)));
    this.boneIndex = Object.fromEntries(CORE_BONES.map((b, i) => [b, i]));

    if (!geoCache[styleName]) geoCache[styleName] = buildBodyGeometry(rest, styleName);
    if (!atlasCache[styleName]) atlasCache[styleName] = makeCharacterAtlas(STYLES[styleName]);
    this.material = ps1Material({ map: atlasCache[styleName], baked: true, lit: true });
    this.mesh = new THREE.SkinnedMesh(geoCache[styleName], this.material);
    this.mesh.frustumCulled = false;
    this.container.add(this.mesh);
    this.root.updateMatrixWorld(true);
    this.mesh.bind(new THREE.Skeleton(this.bones));

    this.styleName = styleName;
    this.restForStyles = rest;
    this.solver = new PoseSolver(this.bones);
    this.mixer = new THREE.AnimationMixer(this.container);
    this.actions = {};
    for (const [k, m] of Object.entries(moves)) {
      const a = this.mixer.clipAction(m.clip);
      a.setLoop(m.loop ? THREE.LoopRepeat : THREE.LoopOnce, m.loop ? Infinity : 1);
      a.clampWhenFinished = !m.loop;
      this.actions[k] = a;
    }
    this.weights = {};
    this.current = null;
    this.fade = 0.12;
    this.locoSpeed = 0;
    this.freeze = 0;
    this.proc = null;
    this.procWeight = 0;
    this.procTarget = 0;
    this.procFade = 0.15;
    this.flash = 0;
    this.play('idle', { fade: 0 });
  }

  has(key) { return !!this.moves[key]; }
  // (18 Dec) one more move for this character (the story scenes' acting, acting.js)
  learn(key, m) {
    if (this.actions[key] || !m) return !!m;
    const a = this.mixer.clipAction(m.clip); a.setLoop(m.loop ? THREE.LoopRepeat : THREE.LoopOnce, m.loop ? Infinity : 1); a.clampWhenFinished = !m.loop;
    this.moves = Object.hasOwn(this, 'ownMoves') ? this.moves : Object.create(this.moves); this.ownMoves = true;
    this.moves[key] = m; this.actions[key] = a; return true;
  }

  // Start a move. 'loco' is the idle/walk/run blend driven by setLocoSpeed().
  play(key, { fade = 0.12, rate = null, from = 0, restart = true } = {}) {
    if (key !== 'loco' && !this.moves[key]) return false;
    if (this.current === key && !restart) { if (rate !== null && this.actions[key]) this.actions[key].timeScale = rate; return true; }
    this.current = key;
    this.fade = Math.max(0.001, fade);
    if (key !== 'loco') {
      const a = this.actions[key];
      a.reset();
      a.time = from;
      a.timeScale = rate ?? this.moves[key].rate;
      a.setEffectiveWeight(this.weights[key] || 0);
      a.play();
      if (!(key in this.weights)) this.weights[key] = 0;
    }
    return true;
  }

  setRate(r) { if (this.current && this.actions[this.current]) this.actions[this.current].timeScale = r; }
  get time() { const a = this.actions[this.current]; return a ? a.time : 0; }
  get duration() { const m = this.moves[this.current]; return m ? m.clip.duration : 0; }
  get done() { return this.current !== 'loco' && this.time >= this.duration - 1e-3; }
  setLocoSpeed(s) { this.locoSpeed = s; }

  setProcedural(fn, target, fade = 0.15) {
    if (fn) this.proc = fn;
    this.procTarget = target;
    this.procFade = fade;
  }

  _targets() {
    const t = {};
    if (this.current === 'loco') {
      const s = this.locoSpeed;
      const hasWalk = !!this.moves.walk;
      const wRun = THREE.MathUtils.smoothstep(s, hasWalk ? 2.2 : 0.6, hasWalk ? 3.6 : 2.6);
      const wWalk = hasWalk ? THREE.MathUtils.smoothstep(s, 0.3, 1.2) * (1 - wRun) : 0;
      t.idle = 1 - wRun - wWalk;
      if (this.moves.run) t.run = wRun; else t.idle = 1;
      if (hasWalk) t.walk = wWalk;
      if (this.moves.run) {
        const gs = this.moves.run.groundSpeed;
        this.actions.run.timeScale = THREE.MathUtils.clamp(s / gs, 0.55, 1.6);
      }
      if (hasWalk) this.actions.walk.timeScale = THREE.MathUtils.clamp(s / this.moves.walk.groundSpeed, 0.6, 1.8);
    } else {
      t[this.current] = 1;
    }
    return t;
  }

  // plan 26: swap the body to another style (an outfit), keeping the skeleton and every animation
  setStyle(styleName) {
    if (!STYLES[styleName] || styleName === this.styleName) return false;
    if (!geoCache[styleName]) geoCache[styleName] = buildBodyGeometry(this.restForStyles, styleName);
    if (!atlasCache[styleName]) atlasCache[styleName] = makeCharacterAtlas(STYLES[styleName]);
    const old = this.mesh;
    this.material = ps1Material({ map: atlasCache[styleName], baked: true, lit: true });
    this.mesh = new THREE.SkinnedMesh(geoCache[styleName], this.material);
    this.mesh.frustumCulled = false;
    this.container.remove(old);
    this.container.add(this.mesh);
    this.mesh.bind(old.skeleton, old.bindMatrix);
    this.styleName = styleName;
    return true;
  }

  update(dt) {
    let adt = dt;
    if (this.freeze > 0) { this.freeze -= dt; adt = 0; }
    const targets = this._targets();
    const keys = new Set([...Object.keys(this.weights), ...Object.keys(targets)]);
    const stepW = adt > 0 ? adt / this.fade : 0;
    for (const k of keys) {
      const a = this.actions[k];
      if (!a) continue;
      const target = targets[k] || 0;
      let w = this.weights[k] || 0;
      if (target > 0 && !a.isScheduled()) { if (this.moves[k].loop) a.reset(); a.play(); }
      w = w < target ? Math.min(target, w + stepW) : Math.max(target, w - stepW);
      if (this.fade <= 0.002) w = target;
      this.weights[k] = w;
      a.setEffectiveWeight(w);
      if (w <= 0 && target <= 0) { a.stop(); delete this.weights[k]; }
    }
    // three.js only writes a bone when the animated value changes (a held pose writes once).
    // So undo last frame's procedural edits first; otherwise they would pile up frame after frame.
    if (this.procApplied) {
      for (let i = 0; i < this.bones.length; i++) this.bones[i].quaternion.copy(this.baseQ[i]);
      this.bones[0].position.copy(this.baseHips);
      this.procApplied = false;
    }
    this.mixer.update(adt);

    if (this.procTarget > 0 || this.procWeight > 0) {
      const sp = adt > 0 ? adt / this.procFade : 0;
      this.procWeight = this.procWeight < this.procTarget ? Math.min(this.procTarget, this.procWeight + sp) : Math.max(this.procTarget, this.procWeight - sp);
      if (this.proc && this.procWeight > 0) {
        if (!this.baseQ) { this.baseQ = this.bones.map(() => new THREE.Quaternion()); this.baseHips = new THREE.Vector3(); }
        for (let i = 0; i < this.bones.length; i++) this.baseQ[i].copy(this.bones[i].quaternion);
        this.baseHips.copy(this.bones[0].position);
        this.solver.read();
        this.proc(this.solver);
        this.solver.write(this.procWeight);
        this.procApplied = true;
      }
    }
    if (this.flash > 0) {
      this.flash -= dt;
      this.material.uniforms.uFlash.value.setScalar(this.flash > 0 ? 0.55 : 0);
    }
  }

  lightFrom(lights) {
    setNearestLights(this.material, lights, this.root.position.x, this.root.position.y + 1.1, this.root.position.z);
  }

  boneWorld(short, out = new THREE.Vector3()) {
    this.root.updateMatrixWorld(true);
    return this.bones[this.boneIndex[short]].getWorldPosition(out);
  }
}

export function moveRateToFit(clipDuration, seconds) {
  return THREE.MathUtils.clamp(clipDuration / Math.max(0.05, seconds), 0.35, 3.5);
}
void _p;
