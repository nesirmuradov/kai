// Procedural pose layer, used only where no mocap clip exists yet (ladder climbing, thugs
// shuffling in guard, a knocked-out thug lying down). Works in the rig's own space (cm,
// character facing +Z): forward kinematics, aim-a-bone, and two-bone IK for arms and legs.
import { THREE } from '../setup.js';
import { CORE_BONES } from './mocap.js';

const IDX = Object.fromEntries(CORE_BONES.map((b, i) => [b, i]));
const MAIN_CHILD = {
  Hips: 'Spine', Spine: 'Spine1', Spine1: 'Spine2', Spine2: 'Neck', Neck: 'Head', Head: 'HeadTop_End',
  LeftShoulder: 'LeftArm', LeftArm: 'LeftForeArm', LeftForeArm: 'LeftHand',
  RightShoulder: 'RightArm', RightArm: 'RightForeArm', RightForeArm: 'RightHand',
  LeftUpLeg: 'LeftLeg', LeftLeg: 'LeftFoot', LeftFoot: 'LeftToeBase', LeftToeBase: 'LeftToe_End',
  RightUpLeg: 'RightLeg', RightLeg: 'RightFoot', RightFoot: 'RightToeBase', RightToeBase: 'RightToe_End',
};
const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const AX = new THREE.Vector3(1, 0, 0);
const AY = new THREE.Vector3(0, 1, 0);

export class PoseSolver {
  constructor(bones) {
    this.bones = bones;
    const n = bones.length;
    this.parent = bones.map((b) => bones.indexOf(b.parent));
    this.lq = bones.map(() => new THREE.Quaternion());
    this.lp = bones.map(() => new THREE.Vector3());
    this.gq = bones.map(() => new THREE.Quaternion());
    this.gp = bones.map(() => new THREE.Vector3());
    this.touched = new Uint8Array(n);
    this.hipsMoved = false;
    this.childOff = CORE_BONES.map((name) => {
      const c = MAIN_CHILD[name];
      return c ? bones[IDX[c]].position.clone() : new THREE.Vector3(0, 9, 0);
    });
    this.len = this.childOff.map((v) => v.length());
    // rest pose, for flat feet and the like
    this.read();
    this.restG = this.gq.map((q) => q.clone());
    this.restL = this.lq.map((q) => q.clone());
    this.restHips = this.lp[0].clone();
  }
  read() {
    for (let i = 0; i < this.bones.length; i++) {
      this.lq[i].copy(this.bones[i].quaternion);
      this.lp[i].copy(this.bones[i].position);
    }
    this.touched.fill(0);
    this.hipsMoved = false;
    this.fk();
  }
  fk() {
    for (let i = 0; i < this.bones.length; i++) {
      const p = this.parent[i];
      if (p < 0) { this.gq[i].copy(this.lq[i]); this.gp[i].copy(this.lp[i]); }
      else {
        this.gq[i].multiplyQuaternions(this.gq[p], this.lq[i]);
        this.gp[i].copy(this.lp[i]).applyQuaternion(this.gq[p]).add(this.gp[p]);
      }
    }
  }
  setGlobal(i, q) {
    const p = this.parent[i];
    if (p < 0) this.lq[i].copy(q);
    else this.lq[i].copy(this.gq[p]).invert().multiply(q);
    this.touched[i] = 1;
    this.fk();
  }
  rotate(i, dq) { _q2.multiplyQuaternions(dq, this.gq[i]); this.setGlobal(i, _q2); }
  dir(i, out) { return out.copy(this.childOff[i]).applyQuaternion(this.gq[i]).normalize(); }
  aim(i, target) {
    this.dir(i, _v3);
    _q.setFromUnitVectors(_v3, _v.copy(target).normalize());
    this.rotate(i, _q);
  }
  setHips(pos) { this.lp[0].copy(pos); this.hipsMoved = true; this.touched[0] = 1; this.fk(); }
  // Rotate a chain (e.g. the spine) by a total angle, shared evenly.
  bend(names, axis, angle) {
    const part = angle / names.length;
    for (const nm of names) { _q.setFromAxisAngle(axis, part); this.rotate(IDX[nm], _q); }
  }
  ik(upperName, target, pole) {
    const u = IDX[upperName];
    const l = IDX[MAIN_CHILD[upperName]];
    const l1 = this.len[u], l2 = this.len[l];
    const A = this.gp[u];
    const toT = _v.copy(target).sub(A);
    let d = toT.length();
    d = THREE.MathUtils.clamp(d, Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.3);
    const dirT = toT.normalize();
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const pd = _v2.copy(pole).addScaledVector(dirT, -pole.dot(dirT));
    if (pd.lengthSq() < 1e-6) pd.set(0, 0, 1);
    pd.normalize();
    const knee = new THREE.Vector3().copy(A).addScaledVector(dirT, a).addScaledVector(pd, h);
    this.aim(u, knee.clone().sub(A));
    const end = target.clone().sub(this.gp[l]);
    this.aim(l, end);
  }
  // Foot flat on the ground (rest orientation), optionally pitched (toes down = positive).
  footFlat(name, pitch = 0) {
    const i = IDX[name];
    _q.setFromAxisAngle(AX, pitch);
    _q2.multiplyQuaternions(_q, this.restG[i]);
    this.setGlobal(i, _q2);
  }
  write(weight) {
    if (weight <= 0) return;
    for (let i = 0; i < this.bones.length; i++) {
      if (!this.touched[i]) continue;
      if (weight >= 1) this.bones[i].quaternion.copy(this.lq[i]);
      else this.bones[i].quaternion.slerp(this.lq[i], weight);
    }
    if (this.hipsMoved) {
      if (weight >= 1) this.bones[0].position.copy(this.lp[0]);
      else this.bones[0].position.lerp(this.lp[0], weight);
    }
  }
}

const smooth = (t) => t * t * (3 - 2 * t);

// Thug shuffle in guard: legs only (the upper body keeps the guard clip).
// st: { phase, speed (m/s), dirX, dirZ (move direction in the rig's space) }
export function shuffleLegs(S, st) {
  const amt = THREE.MathUtils.clamp(st.speed / 1.2, 0, 1);
  const stride = 46 * amt, lift = 9 * amt, stance = 0.58;
  const hy = S.lp[0].y - 3 * amt + Math.cos(st.phase * Math.PI * 4) * 1.6 * amt;
  S.setHips(_v.set(S.lp[0].x, hy, S.lp[0].z));
  for (const [side, off] of [['Left', 0], ['Right', 0.5]]) {
    const p = (st.phase + off) % 1;
    let along, up;
    if (p < stance) { along = THREE.MathUtils.lerp(0.5, -0.5, p / stance); up = 0; }
    else { const t = (p - stance) / (1 - stance); along = THREE.MathUtils.lerp(-0.5, 0.5, smooth(t)); up = Math.sin(t * Math.PI); }
    const sx = side === 'Left' ? 1 : -1;
    const baseZ = side === 'Left' ? 9 : -9;
    const tgt = new THREE.Vector3(sx * 13 + st.dirX * along * stride, 9 + up * lift, baseZ + st.dirZ * along * stride);
    S.ik(side + 'UpLeg', tgt, new THREE.Vector3(sx * 0.35, 0, 1));
    S.footFlat(side + 'Foot', up > 0.05 ? 0.25 * up : 0);
  }
  if (st.strafe && st.side > 0.02) sideStep(S, st);
}

// (18 Dec) sideways: the legs of the Strafe Left / Strafe Right clips, blended over the shuffle by st.side; the upper body
// keeps the guard. st.strideT: 0..1 through the clip
function sideStep(S, st) {
  const K = st.strafe[st.left ? 'L' : 'R'], x = st.strideT * K.frames.length, i = Math.floor(x) % K.frames.length, A = K.frames[i], B = K.frames[(i + 1) % K.frames.length], f = x - Math.floor(x);
  S.setHips(_v.set(S.lp[0].x, S.lp[0].y + (A.y + (B.y - A.y) * f - S.lp[0].y) * st.side, S.lp[0].z));
  LEGS.forEach((nm, j) => { _qa.copy(K.mean[j]).slerp(_qc.copy(A.q[j]).slerp(B.q[j], f), st.amp ?? 1); _qb.copy(S.gq[IDX[nm]]).slerp(_qa, st.side); S.setGlobal(IDX[nm], _qb); });
}
const LEGS = ['LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qc = new THREE.Quaternion();
let STRAFE;   // made once from the clips: each frame's leg directions in the rig's space, the hips' height, the speed of the feet
export function strafeLegs(lib) {
  if (STRAFE !== undefined || !lib) return STRAFE || null;
  STRAFE = null;
  const out = {};
  for (const [k, key] of [['L', 'strafeL'], ['R', 'strafeR']]) {
    const clip = lib.clips[key], inf = lib.info[key]; if (!clip || !inf) return null;
    const tr = (b, p) => clip.tracks.find((t) => t.name.endsWith(b + '.' + p)), n = tr('Hips', 'quaternion').times.length - 1;
    const q = (b, i) => { const t = tr(b, 'quaternion'); return t ? new THREE.Quaternion().fromArray(t.values, Math.min(i, t.times.length - 1) * 4) : new THREE.Quaternion(); };
    const frames = [];
    for (let i = 0; i < n; i++) {
      const g = [], H = q('Hips', i);
      for (const side of ['Left', 'Right']) { let p = H.clone(); for (const b of ['UpLeg', 'Leg', 'Foot', 'ToeBase']) { p = p.clone().multiply(q(side + b, i)); g.push(p); } }
      frames.push({ y: tr('Hips', 'position').values[i * 3 + 1], q: g });
    }
    // how fast the planted foot slides sideways under him: the speed the clip was walked at
    let v = 0, m = 0; const F = inf.frames;
    for (let i = 1; i < F.length; i++) for (const t of ['LeftToeBase', 'RightToeBase']) if (F[i][t].y - inf.floor < 0.05 && F[i - 1][t].y - inf.floor < 0.05) { v += Math.abs((F[i][t].x - F[i].Hips.x) - (F[i - 1][t].x - F[i - 1].Hips.x)) * 30; m++; }
    // the middle of the stride, which a shorter step stays close to
    const mean = LEGS.map((_, j) => { const q0 = frames[0].q[j], s = [0, 0, 0, 0]; for (const f of frames) { const w = f.q[j], d = w.dot(q0) < 0 ? -1 : 1; s[0] += w.x * d; s[1] += w.y * d; s[2] += w.z * d; s[3] += w.w * d; } return new THREE.Quaternion(...s).normalize(); });
    out[k] = { frames, mean, dur: inf.duration, speed: m > 3 ? Math.max(0.6, v / m) : 1.5 };
  }
  return (STRAFE = out);
}

// Ladder stand-in: hands on the rails, feet on the rungs, hand over hand.
// st: { climbed (m above the ladder foot), rung (m between rungs) }
export function ladderClimb(S, st) {
  const cyc = st.rung * 2;
  const y = st.climbed;
  const c = Math.floor(y / cyc);
  const ph = (y / cyc) % 1;
  S.setHips(_v.set(0, 96 + Math.sin(ph * Math.PI * 2) * 2, 6));
  S.bend(['Spine', 'Spine1', 'Spine2'], AX, 0.12);
  S.bend(['Neck', 'Head'], AX, -0.25);
  const step = (lo, hi, t) => lo + (hi - lo) * smooth(THREE.MathUtils.clamp(t, 0, 1));
  for (const [side, sx, off] of [['Left', 1, 0], ['Right', -1, 0.5]]) {
    const p = (ph + off) % 1;
    const cc = c + (ph + off >= 1 ? 1 : 0);
    // hand: moves during the first half of its phase, holds in the second
    const handRung = 1.5 + cyc * cc + (p < 0.5 ? step(0, cyc, p / 0.5) : cyc);
    const hy = (handRung - y) * 100;
    const out = p < 0.5 ? Math.sin((p / 0.5) * Math.PI) * 6 : 0;
    S.ik(side + 'Arm', new THREE.Vector3(sx * 21, hy, 30 - out), new THREE.Vector3(sx * 1, -1, -0.4));
    // foot: opposite timing
    const q = (p + 0.5) % 1;
    const qc = cc + (p + 0.5 >= 1 ? 1 : 0) - 1;
    const footRung = 0.3 + cyc * qc + (q < 0.5 ? step(0, cyc, q / 0.5) : cyc);
    const fy = (footRung - y) * 100 + 9;
    const lift = q < 0.5 ? Math.sin((q / 0.5) * Math.PI) * 7 : 0;
    S.ik(side + 'UpLeg', new THREE.Vector3(sx * 12, fy, 24 - lift), new THREE.Vector3(sx * 0.3, 0.2, 1));
    S.footFlat(side + 'Foot', 0.15);
  }
}

// Knocked out, lying on the back.
export function lying(S) {
  _q.setFromAxisAngle(AX, -Math.PI / 2);
  _q2.multiplyQuaternions(_q, S.restG[0]);
  S.setGlobal(0, _q2);
  S.setHips(_v.set(0, 13, 0));
  S.ik('LeftArm', new THREE.Vector3(55, 6, -45), new THREE.Vector3(0, -1, 0.3));
  S.ik('RightArm', new THREE.Vector3(-46, 6, -66), new THREE.Vector3(0, -1, 0.3));
  S.ik('LeftUpLeg', new THREE.Vector3(16, 8, 84), new THREE.Vector3(0, 1, 0.2));
  S.ik('RightUpLeg', new THREE.Vector3(-17, 8, 56), new THREE.Vector3(0, 1, 0));
  S.footFlat('LeftFoot', -Math.PI / 2);
  S.footFlat('RightFoot', -Math.PI / 2.6);
}

// (16 Dec) the ending's bow: a bend forward at the waist, spread over the spine, the head a little further.
// amount 0..1 (0 = standing, 1 = a full bow of about 50 degrees)
export function bowPose(S, amount) {
  if (amount <= 0) return;
  S.bend(['Spine', 'Spine1', 'Spine2'], AX, 0.75 * amount);
  S.bend(['Neck'], AX, 0.15 * amount);
}
