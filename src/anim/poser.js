// Poses by hand -> clips (18 Dec 2026). First made for the flying punch, now also for the story scenes' acting (acting.js).
// A pose: every limb as a direction (x = his left, y = up, z = forward); each bone is turned from the skeleton's own T-pose to
// that direction, the elbows and knees bending the natural way:
//   lean: the trunk forward (degrees); hip, chest: turned to his left; head: [down, left, tilt]
//   LA, RA: [upper arm, forearm]; LL, RL: [thigh, shin]; foot: [left, right] toes pointed down (degrees); floor: he stands on it
import { THREE } from '../setup.js';
import { BONE_PREFIX, FPS } from './mocap.js';

const D = Math.PI / 180;
export const STAND = { t: 0, lean: 1, hip: 0, chest: 0, head: [0, 0], floor: true, LA: [[0.2, -1, 0.0], [0.04, -1, 0.2]], RA: [[-0.2, -1, 0.0], [-0.04, -1, 0.2]], LL: [[0.1, -1, 0.03], [0.05, -1, -0.07]], RL: [[-0.1, -1, 0.03], [-0.05, -1, -0.07]], foot: [0, 0] };

// makePoser(template).clip(name, keys, seconds, { loop, air }): keys are poses in time (see the top); `air`: the hips' height off the floor
export function makePoser(template) {
  const holder = new THREE.Group(), rig = template.clone(true);
  holder.add(rig); holder.updateMatrixWorld(true);
  const B = {}, restQ = {}, restP = {};
  rig.traverse((o) => { if (o.isBone) { const n = o.name.slice(BONE_PREFIX.length); B[n] = o; restQ[n] = o.getWorldQuaternion(new THREE.Quaternion()); restP[n] = o.getWorldPosition(new THREE.Vector3()); } });
  const V = (a) => new THREE.Vector3(...a);
  const basis = (dir, pole) => {
    const y = dir.clone().normalize(), z = pole.clone().addScaledVector(y, -pole.dot(y));
    if (z.lengthSq() < 1e-6) z.set(0, 0, 1).addScaledVector(y, -y.z);
    z.normalize();
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z));
  };
  const restDir = (a, b) => restP[b].clone().sub(restP[a]).normalize();
  // the turn that brings a bone from its T-pose direction to `dir`, bending toward `pole`
  const turned = (bone, child, dir, pole, restPole) => basis(dir, pole).multiply(basis(restDir(bone, child), restPole).invert()).multiply(restQ[bone]);
  const eul = (yaw, lean, roll = 0) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw * D).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(lean * D, 0, roll * D)));
  const FWD = new THREE.Vector3(0, 0, 1), BACK = new THREE.Vector3(0, 0, -1);

  // one key pose: every bone's world turn
  const pose = (K) => {
    const W = {}, hips = eul(K.hip, K.lean * 0.5), chest = eul(K.chest, K.lean);
    W.Hips = hips.clone().multiply(restQ.Hips);
    ['Spine', 'Spine1', 'Spine2'].forEach((n, i) => { W[n] = hips.clone().slerp(chest, (i + 1) / 3).multiply(restQ[n]); });
    const head = eul(K.head[1], K.head[0], K.head[2] || 0);
    W.Neck = chest.clone().slerp(head, 0.5).multiply(restQ.Neck); W.Head = head.multiply(restQ.Head);
    for (const s of ['Left', 'Right']) {
      const [ua, fa] = (s === 'Left' ? K.LA : K.RA).map((a) => V(a).normalize()), [th, sh] = (s === 'Left' ? K.LL : K.RL).map((a) => V(a).normalize());
      // the shoulder follows the chest and reaches a little with the arm
      const sr = restDir(s + 'Shoulder', s + 'Arm').applyQuaternion(chest), reach = new THREE.Quaternion().setFromUnitVectors(sr, sr.clone().lerp(ua, 0.25).normalize());
      W[s + 'Shoulder'] = reach.multiply(chest.clone()).multiply(restQ[s + 'Shoulder']);
      // elbows bend toward the forearm; a straight arm keeps the elbow turned down and out
      const bend = fa.clone().addScaledVector(ua, -fa.dot(ua)), out = V([s === 'Left' ? -0.3 : 0.3, 0.9, 0]), armPole = bend.length() > 0.2 ? bend : out;
      W[s + 'Arm'] = turned(s + 'Arm', s + 'ForeArm', ua, armPole, FWD);
      W[s + 'ForeArm'] = turned(s + 'ForeArm', s + 'Hand', fa, bend.length() > 0.2 ? ua.clone().negate().addScaledVector(fa, ua.dot(fa)).lengthSq() > 1e-4 ? armPole.clone().addScaledVector(ua, -0.6) : armPole : armPole, FWD);
      W[s + 'Hand'] = W[s + 'ForeArm'].clone().multiply(restQ[s + 'ForeArm'].clone().invert()).multiply(restQ[s + 'Hand']);
      // knees bend forward, the shin folds back behind the thigh
      const kneeFwd = V([0, 0, 1]).applyQuaternion(hips), pole = kneeFwd.addScaledVector(th, -kneeFwd.dot(th));
      if (pole.length() < 0.35 || th.z > 0.6) pole.add(V([0, 1, 0]).addScaledVector(th, -th.y));
      W[s + 'UpLeg'] = turned(s + 'UpLeg', s + 'Leg', th, pole, FWD);
      const sp = pole.clone().addScaledVector(th, 0.6);
      W[s + 'Leg'] = turned(s + 'Leg', s + 'Foot', sh, sp, FWD);
      // the foot: level with the shin at 0, toes pointed by `foot` degrees
      const legTurn = W[s + 'Leg'].clone().multiply(restQ[s + 'Leg'].clone().invert());
      const point = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), K.foot[s === 'Left' ? 0 : 1] * D);
      const toes = legTurn.clone().multiply(point);
      W[s + 'Foot'] = toes.clone().multiply(restQ[s + 'Foot']);
      W[s + 'ToeBase'] = toes.multiply(restQ[s + 'ToeBase']);
    }
    // world turns to bone turns
    const L = {};
    for (const n of Object.keys(W)) { const par = B[n].parent, pn = par && par.isBone ? par.name.slice(BONE_PREFIX.length) : null; const pq = pn ? W[pn] : par.getWorldQuaternion(new THREE.Quaternion()); L[n] = pq.clone().invert().multiply(W[n]); }
    return L;
  };

  const restHips = B.Hips.position.clone(), scaleY = restP.Hips.y / restHips.y || 1;
  const toeRest = Math.min(restP.LeftToeBase.y, restP.RightToeBase.y);
  const names = Object.keys(pose(STAND));
  const applyPose = (L, y) => { for (const n of names) B[n].quaternion.copy(L[n]); B.Hips.position.set(restHips.x, y, restHips.z); holder.updateMatrixWorld(true); };
  const lowest = () => Math.min(...['LeftToeBase', 'RightToeBase'].map((n) => B[n].getWorldPosition(new THREE.Vector3()).y), ...['LeftFoot', 'RightFoot'].map((n) => B[n].getWorldPosition(new THREE.Vector3()).y - 8.7));
  const clip = (name, keys0, seconds, { ease = true, easeFrom = 0 } = {}) => {
    const keys = keys0.map((K) => ({ ...STAND, ...K })), poses = keys.map(pose);
    // the hips' height: in the air a fixed height (the jump moves him); on the floor the lower foot stands on it
    const hipY = keys.map((K, i) => { applyPose(poses[i], restHips.y); return K.floor ? restHips.y - (lowest() - toeRest) / scaleY : restHips.y * 1.02; });
    const n = Math.round(seconds * FPS) + 1, times = new Float32Array(n), q = {}, pos = new Float32Array(n * 3), tmp = new THREE.Quaternion();
    for (const b of names) q[b] = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const t = i / FPS; times[i] = t;
      let k = 0; while (k < keys.length - 2 && keys[k + 1].t <= t + 1e-4) k++;
      const k1 = Math.min(k + 1, keys.length - 1);
      let u = k1 === k ? 0 : Math.min(1, Math.max(0, (t - keys[k].t) / (keys[k1].t - keys[k].t)));
      if (ease === 'soft') u = u * u * (3 - 2 * u); else if (ease && k >= easeFrom) u = u * (2 - u);
      for (const b of names) { tmp.copy(poses[k][b]).slerp(poses[k1][b], u); tmp.toArray(q[b], i * 4); }
      pos.set([restHips.x, hipY[k] + (hipY[k1] - hipY[k]) * u, restHips.z], i * 3);
    }
    const tracks = [new THREE.VectorKeyframeTrack(`${BONE_PREFIX}Hips.position`, times, pos)];
    for (const b of names) tracks.push(new THREE.QuaternionKeyframeTrack(`${BONE_PREFIX}${b}.quaternion`, times, q[b]));
    return new THREE.AnimationClip(name, (n - 1) / FPS, tracks);
  };
  return { clip };
}
