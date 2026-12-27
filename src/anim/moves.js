import { buildFlyingPunch, FLY_PUNCH } from './flying-punch.js';
// Game moves cut from the mocap clips. Times come from measuring the clips, not guesses:
// strike frames are where the fist or foot reaches furthest, air spans are where the feet leave the ground.
import { segment, strikePeaks } from './mocap.js';

// (15 Dec) a clip exported in metres (the user's Wall Run: hips at 0.72 where every other clip has about 94) is put
// back in centimetres, else Kai sinks to the floor. Any future clip exported the same way is fixed too.
function hipsInCm(clip) {
  const t = clip.tracks.find((q) => q.name.endsWith('Hips.position'));
  if (!t) return clip;
  let maxY = 0; for (let i = 1; i < t.values.length; i += 3) maxY = Math.max(maxY, Math.abs(t.values[i]));
  if (maxY > 5) return clip;
  const c = clip.clone(), tt = c.tracks.find((q) => q.name.endsWith('Hips.position'));
  tt.values = tt.values.map((v) => v * 100);
  return c;
}
// (18 Dec, the user: "Check them frame by frame") the Bar Swing and Rope Swinging clips aren't loops: each is one whole
// stunt (he jumps up to the bar, swings once from the back to the front, lets go and lands). Looped, he stood up and
// landed in the air twice a hang. This finds the swing itself: the longest stretch in which the hips go steadily from
// behind the hands to ahead of them (up to 62 degrees), and where he's upright again after letting go.
// Returns { t0, t1, ang: the hips' angle under the hands (radians, + ahead) at each frame from t0, off: end of the let-go }
function swingSpan(inf) {
  const F = inf.frames, ang = F.map((f) => {
    const y = (f.LeftHand.y + f.RightHand.y) / 2, z = (f.LeftHand.z + f.RightHand.z) / 2;
    return Math.atan2(f.Hips.z - z, y - f.Hips.y);
  });
  let best = [0, 0], s = 0;
  for (let i = 1; i <= ang.length; i++) {
    const d = i < ang.length ? ang[i] - ang[i - 1] : -1;
    if (d < -0.01 || d > 0.3 || ang[i] > 1.12) { if (i - 1 - s > best[1] - best[0]) best = [s, i - 1]; s = i; }
  }
  let off = best[1]; while (off < ang.length - 1 && ang[off] > 0.1) off++;
  return { t0: best[0] / 30, t1: best[1] / 30, ang: ang.slice(best[0], best[1] + 1), off: off / 30 };
}
// (15 Dec) the game moves Kai up a wall itself, so a climbing loop keeps its bob but loses its own rise
function noRise(clip) {
  const c = clip.clone(), t = c.tracks.find((q) => q.name.endsWith('Hips.position'));
  if (!t) return c;
  const n = t.times.length, y0 = t.values[1], y1 = t.values[(n - 1) * 3 + 1];
  t.values = t.values.slice();
  for (let j = 0; j < n; j++) t.values[j * 3 + 1] -= (y1 - y0) * (j / Math.max(1, n - 1));
  return c;
}

export function buildMoves(lib) {
  const { info } = lib;
  const clips = Object.fromEntries(Object.entries(lib.clips).map(([k, c]) => [k, c ? hipsInCm(c) : c]));
  const M = {};
  const add = (name, clip, opts = {}) => { M[name] = { name, clip, loop: false, rate: 1, strikes: [], ...opts }; };
  const has = (k) => !!clips[k];

  if (has('idle')) add('idle', clips.idle, { loop: true });
  if (has('guard')) add('guard', clips.guard, { loop: true });
  else if (has('punch')) add('guard', segment(clips.punch, 0, 0, 'guard', { hold: true }), { loop: true });
  else add('guard', clips.idle, { loop: true });

  if (has('run')) add('run', clips.run, { loop: true, groundSpeed: info.run.groundSpeed > 1.5 ? info.run.groundSpeed : 4.6 });
  if (has('wallRun')) add('wallRun', clips.wallRun, { loop: true });   // plan 02 (else: run + a lean away from the wall)
  if (has('wallClimb')) add('wallClimb', noRise(clips.wallClimb), { loop: true });   // plan 31 (else: the run cycle facing the wall); its own rise removed (15 Dec)
  if (has('wallBackFlip')) {
    // plan 31 (else: the front flip); the arc is the physics' (15 Dec). (18 Dec, frame by frame: the spin is over by 0.9 s of
    // the 1.53 s clip; stretched whole over the jump he stood upright in the air) only the push-off and the spin are the jump;
    // the clip's own landing is played on the ground
    const a = info.wallBackFlip.longestAir || [0.27, 0.9], end = clips.wallBackFlip.duration;
    add('wallBackFlip', segment(clips.wallBackFlip, Math.max(0, a[0] - 0.07), a[1], 'wallBackFlip', { flattenAir: true }), { stretch: true });
    add('wallBackFlipLand', segment(clips.wallBackFlip, a[1], Math.min(end, a[1] + 0.5), 'wallBackFlipLand'));
  }
  if (has('wallSideLeap')) add('wallSideLeap', segment(clips.wallSideLeap, 0, clips.wallSideLeap.duration, 'wallSideLeap', { flattenAir: true }), { stretch: true });   // plan 31 (else: the jump); the arc is the physics' (15 Dec)
  if (has('swingBar')) {   // plan 13 (else: the hang clip, turned about the hands); swingBarOff: the clip's own let-go (18 Dec)
    const sp = swingSpan(info.swingBar);
    add('swingBar', clips.swingBar, { loop: true, swing: sp });
    add('swingBarOff', segment(clips.swingBar, sp.t0, sp.off, 'swingBarOff'));
  }
  if (has('swingRope')) {   // (15 Dec) ropes (else: the bar swing)
    const sp = swingSpan(info.swingRope);
    add('swingRope', clips.swingRope, { loop: true, swing: sp });
    add('swingRopeOff', segment(clips.swingRope, sp.t0, sp.off, 'swingRopeOff'));
  }
  if (has('wallHold')) add('wallHold', clips.wallHold, { loop: true });     // (15 Dec) holding on at the top of a wall climb (else: the fall pose)
  if (has('zip')) add('zip', clips.zip, { loop: true });                // plan 14 (else: the hang clip, legs swung back by speed)
  if (has('walk')) add('walk', clips.walk, { loop: true, groundSpeed: info.walk.groundSpeed > 0.4 ? info.walk.groundSpeed : 1.4 });

  // Jump: crouch -> air (stretched to the real air time, hips arc removed) -> landing.
  if (has('jump')) {
    const J = info.jump;
    const a = J.longestAir || [0.47, 0.93];
    add('jumpSquat', segment(clips.jump, Math.max(0, a[0] - 0.17), a[0], 'jumpSquat'));
    add('jumpAir', segment(clips.jump, a[0], a[1], 'jumpAir', { flattenAir: true }), { stretch: true });
    add('jumpLand', segment(clips.jump, a[1], Math.min(J.duration, a[1] + 0.55), 'jumpLand'));
    const ft = a[0] + (a[1] - a[0]) * 0.8;
    add('fall', segment(clips.jump, ft, ft, 'fall', { hold: true }), { loop: true });
  }
  if (has('fall')) add('fall', clips.fall, { loop: true });
  // (18 Dec, frame by frame: the Hard Landing clip starts 2.1 m up and falls for 0.4 s, so after every heavy landing his
  // feet jumped 2 m into the air and he came down again) it starts at the frame his feet touch the floor
  if (has('land')) {
    const a = info.land.air && info.land.air[0], t0 = a && a[0] < 0.1 ? Math.max(0, a[1] - 1 / 30) : 0;
    add('landHard', t0 > 0 ? segment(clips.land, t0, clips.land.duration, 'landHard') : clips.land);
  }

  // Awning bounce: just the spin of the front flip.
  if (has('flip')) {
    const a = info.flip.longestAir || [0.4, 1.07];
    add('flip', segment(clips.flip, a[0], a[1], 'flip', { flattenAir: true }), { stretch: true });
    add('flipLand', segment(clips.flip, a[1], info.flip.duration, 'flipLand'));
  }

  if (has('slide')) {
    const d = info.slide.duration;
    add('slide', segment(clips.slide, Math.min(0.12, d * 0.1), Math.min(d, 1.42), 'slide'));
  }

  // Ledge: hang = first frame of the climb, climbUp = the whole clip with its real travel.
  if (has('climbUp')) {
    const F = info.climbUp.frames;
    const f0 = F[0], fl = F[F.length - 1];
    const standHips = has('idle') ? info.idle.frames[0].Hips.y : 0.97;
    add('hang', segment(clips.climbUp, 0, 0, 'hang', { hold: true }), { loop: true });
    add('climbUp', clips.climbUp, {
      place: {
        ledgeTop: fl.Hips.y - standHips,                         // ledge height above the clip's floor
        edgeZ: (f0.LeftHand.z + f0.RightHand.z) / 2 + 0.16,      // wall face in front of the root
        handY: (f0.LeftHand.y + f0.RightHand.y) / 2,
        endX: fl.Hips.x, endZ: fl.Hips.z - (has('idle') ? info.idle.frames[0].Hips.z : 0),
      },
    });
  }
  // A "Hanging Idle" clip would need its own ledge placement, so the climb clip's first frame stays the hang.
  if (has('hang') && !has('climbUp')) add('hang', clips.hang, { loop: true });
  if (has('ladder')) {
    // remove the clip's upward travel so it loops in place; the game moves the body up the rungs
    const clip = clips.ladder.clone();
    const tr = clip.tracks.find((t) => t.name.endsWith('Hips.position'));
    let climbRate = 1;
    if (tr) {
      const v = tr.values, n = v.length / 3;
      const rise = v[(n - 1) * 3 + 1] - v[1];
      climbRate = Math.max(0.2, Math.abs(rise) * 0.01 / clip.duration);
      // the Mixamo clip starts off to the side (about 1 m) and already high up the ladder (hips at 1.8 m):
      // centre it on the body and put the feet on the rung at the body's height (centimetres, like the clip)
      const x0 = v[0], y0 = v[1], z0 = v[2];
      const hipsY = (has('idle') ? info.idle.frames[0].Hips.y : 0.97) * 100;
      for (let i = 0; i < n; i++) {
        v[i * 3] -= x0;
        v[i * 3 + 1] -= rise * (i / (n - 1)) + (y0 - hipsY);
        v[i * 3 + 2] -= z0;
      }
    }
    // ...and it faces the other way from every other clip, so turn the hips half a turn about the vertical axis
    const qt = clip.tracks.find((t) => t.name.endsWith('Hips.quaternion'));
    if (qt && qt.values.length >= 4 && Math.abs(qt.values[1]) > 0.7) {
      const q = qt.values;
      for (let i = 0; i < q.length; i += 4) {
        const x = q[i], y = q[i + 1], z = q[i + 2], w = q[i + 3];
        q[i] = z; q[i + 1] = w; q[i + 2] = -x; q[i + 3] = -y;   // (0,1,0,0) * q
      }
    }
    add('ladder', clip, { loop: true, climbRate });
  }

  // Attacks, with strike frames found in the motion.
  if (has('punch')) {
    const s = strikePeaks(info.punch, ['LeftHand', 'RightHand'], 0.42);
    const main = s.reduce((b, x) => (!b || x.reach > b.reach ? x : b), null) || { t: 0.55, effector: 'LeftHand' };
    const from = Math.max(0, main.t - 0.24);
    add('punch', segment(clips.punch, from, info.punch.duration, 'punch'), {
      rate: 1.25, strikes: [{ t: main.t - from, effector: main.effector }],
    });
    // thugs swing from earlier in the clip: a readable wind-up the player can react to
    const fromT = Math.min(0.12, main.t * 0.25);
    add('thugPunch', segment(clips.punch, fromT, info.punch.duration, 'thugPunch'), {
      rate: 0.92, strikes: [{ t: main.t - fromT, effector: main.effector }],
    });
    const from2 = Math.max(0, main.t - 0.17);
    if (!has('punch2')) {
      add('punch2', segment(clips.punch, from2, info.punch.duration, 'punch2'), {
        rate: 1.35, strikes: [{ t: main.t - from2, effector: main.effector }],
      });
    }
  }
  if (has('punch2')) {
    const s = strikePeaks(info.punch2, ['LeftHand', 'RightHand'], 0.42);
    const main = s.reduce((b, x) => (!b || x.reach > b.reach ? x : b), null) || { t: 0.4, effector: 'RightHand' };
    const from = Math.max(0, main.t - 0.2);
    add('punch2', segment(clips.punch2, from, info.punch2.duration, 'punch2'), {
      rate: 1.25, strikes: [{ t: main.t - from, effector: main.effector }],
    });
  }
  if (has('kick')) {
    const s = strikePeaks(info.kick, ['LeftToeBase', 'RightToeBase'], 0.55);
    const main = s.reduce((b, x) => (!b || x.reach > b.reach ? x : b), null) || { t: 0.28, effector: 'LeftToeBase' };
    add('kick', clips.kick, { rate: 1.05, strikes: [{ t: main.t, effector: main.effector }] });
  }
  // (18 Dec, the user: "I want punch and kick in 3 stages") Kai's own combo, a clip for each stage (thugs and bosses keep
  // punch, punch2 and kick). Each is cut to start `lead` frames before its blow lands; cancel: from here the next stage may
  // start; end: from here he's free again. Stage three of the punch is a flurry: every arm's reach in it is a blow.
  // The three swings with something in his hand come from one long clip (Item On Hand Fight).
  const HANDS = ['LeftHand', 'RightHand'], TOES = ['LeftToeBase', 'RightToeBase'];
  for (const [name, key, eff, min, lead, tail, rate, many] of [
    ['jab1', 'punch1', HANDS, 0.5, 6, 9, 1.3], ['jab2', 'punchB', HANDS, 0.5, 7, 10, 1.35], ['jab3', 'punchC', HANDS, 0.5, 4, 11, 1.2, true],
    ['leg1', 'kick1', TOES, 0.7, 7, 12, 1.3], ['leg2', 'kickB', TOES, 0.7, 8, 12, 1.35], ['leg3', 'kickC', TOES, 0.7, 9, 14, 1.25]]) {
    if (!has(key)) continue;
    const s = strikePeaks(info[key], eff, min).sort((a, b) => a.t - b.t); if (!s.length) continue;
    const hits = many ? s.filter((x, i) => i === 0 || x.t - s[i - 1].t > 0.1) : [s.reduce((b, x) => (x.reach > b.reach ? x : b))];
    const from = Math.max(0, hits[0].t - lead / 30), last = hits[hits.length - 1].t - from;
    add(name, segment(clips[key], from, info[key].duration, name), { rate, strikes: hits.map((h) => ({ t: h.t - from, effector: h.effector })), cancel: last + 0.1, end: last + tail / 30 });
  }
  if (has('weaponSwing')) {
    const s = strikePeaks(info.weaponSwing, ['RightHand'], 0.5).sort((a, b) => a.t - b.t);
    s.slice(0, 3).forEach((h, i) => {
      const t = h.t + [1, -1, -3][i] / 30;   // when the thing itself sweeps through the front (measured: the hand's furthest reach is a frame or three off)
      const from = Math.max(0, t - [8, 8, 6][i] / 30), to = Math.min(info.weaponSwing.duration, t + 13 / 30), n = `swing${i + 1}`;
      add(n, segment(clips.weaponSwing, from, to, n), { rate: 1.15, strikes: [{ t: t - from, effector: 'RightHand' }], cancel: t - from + 0.16, end: t - from + 0.34 });
    });
  }
  // No Punching clip: the jab and the thugs' swing come from the Cross Punch (or else the kick).
  // Cloned clips, so each move keeps its own animation action.
  const alt = M.punch2 || M.kick;
  if (!M.punch && alt) M.punch = { ...alt, name: 'punch', clip: alt.clip.clone() };
  if (!M.thugPunch && alt) M.thugPunch = { ...alt, name: 'thugPunch', clip: alt.clip.clone(), rate: alt.rate * 0.75 };
  // plans 07/08: their own clips when dropped in (clip-names.js), with the strike at the reach peak
  for (const [k, eff] of [['riseKick', ['LeftToeBase', 'RightToeBase']], ['spinKick', ['LeftToeBase', 'RightToeBase']], ['throwEnemy', ['LeftHand', 'RightHand']], ['pound', ['LeftToeBase', 'RightToeBase']]]) {
    if (!has(k)) continue;
    const s = strikePeaks(info[k], eff, 0.4), main = s.reduce((b, x) => (!b || x.reach > b.reach ? x : b), null) || { t: 0.3, effector: eff[0] };
    add(k, clips[k], { strikes: [{ t: main.t, effector: main.effector }], own: true });
  }
  // plans 07/08: stand-ins until their own clips come (each a clone, so it keeps its own action): the rising
  // kick and the spin kick are the kick (faster), the counter throw is the punch
  if (!M.riseKick && M.kick) M.riseKick = { ...M.kick, name: 'riseKick', clip: M.kick.clip.clone(), rate: M.kick.rate * 1.3 };
  if (!M.spinKick && M.kick) M.spinKick = { ...M.kick, name: 'spinKick', clip: M.kick.clip.clone(), rate: M.kick.rate * 1.15 };
  if (!M.throwEnemy && M.punch) M.throwEnemy = { ...M.punch, name: 'throwEnemy', clip: M.punch.clip.clone() };
  if (has('airKick')) {
    const A = info.airKick;
    const a = A.longestAir || [0.53, 0.9];
    const s = strikePeaks(A, ['LeftToeBase', 'RightToeBase'], 0.3).filter((x) => x.t >= a[0] && x.t <= a[1]);
    const main = s.reduce((b, x) => (!b || x.reach > b.reach ? x : b), null) || { t: (a[0] + a[1]) / 2, effector: 'RightToeBase' };
    const from = Math.max(a[0], main.t - 0.16);
    add('airKick', segment(clips.airKick, from, a[1], 'airKick', { flattenAir: true }), {
      strikes: [{ t: main.t - from, effector: main.effector }], hold: true,
    });
    add('airKickLand', segment(clips.airKick, a[1], A.duration, 'airKickLand'));
  }
  // (18 Dec, the user) jump then hold K: the bicycle kick, a 0.4 s loop, one leg after the other (a strike at each peak)
  if (has('bicycleKick')) {
    const I = info.bicycleKick, n = I.frames.length - 1;
    const peak = (e) => I.frames.slice(0, n).reduce((b, f, i) => { const r = f[e].z - f.Hips.z; return r > b.r ? { r, i } : b; }, { r: -9, i: 0 }).i / 30;
    add('bicycleKick', clips.bicycleKick, { loop: true, strikes: [{ t: peak('LeftToeBase'), effector: 'LeftToeBase' }, { t: peak('RightToeBase'), effector: 'RightToeBase' }].sort((a, b) => a.t - b.t) });
  }
  // (18 Dec, the user) jump then J: the flying punch, posed by hand from his reference video (flying-punch.js)
  if (lib.template) {
    const fp = buildFlyingPunch(lib.template);
    add('flyPunch', segment(fp, 0, FLY_PUNCH.air, 'flyPunch'), { strikes: [{ t: FLY_PUNCH.strike, effector: 'RightHand' }], hold: true });
    add('flyPunchLand', segment(fp, FLY_PUNCH.air, FLY_PUNCH.end, 'flyPunchLand'));
  }
  if (has('hitLight')) add('hitLight', clips.hitLight);
  if (has('hitHeavy')) add('hitHeavy', clips.hitHeavy);
  if (!M.hitLight && M.hitHeavy) M.hitLight = M.hitHeavy;
  if (!M.hitHeavy && M.hitLight) M.hitHeavy = M.hitLight;
  if (has('knockdown')) add('knockdown', clips.knockdown);
  if (has('getUp')) add('getUp', clips.getUp);

  // Guard (stage 2): the Inward Block clip up to where the forearms are highest, then held there.
  // Without the clip the player falls back to the Fighting Idle 'guard'.
  if (has('block')) {
    const F = info.block.frames, n = F.length;
    let best = 0, bi = Math.floor(n * 0.3);
    for (let i = 1; i < Math.floor(n * 0.7); i++) {
      const v = F[i].LeftHand.y + F[i].RightHand.y + F[i].LeftHand.z + F[i].RightHand.z;
      if (v > best) { best = v; bi = i; }
    }
    const tp = Math.max(0.1, bi / 30);
    add('blockRaise', segment(clips.block, 0, tp, 'blockRaise'), { rate: tp / 0.12 });
    add('blockHold', segment(clips.block, tp, tp, 'blockHold', { hold: true }), { loop: true });
  }
  // Falling To Roll: played from the moment the feet land (its first part is the fall).
  if (has('roll')) {
    const a = info.roll.longestAir;
    add('roll', clips.roll, { rate: 1.25, from: a && a[0] < 0.05 ? a[1] : 0.3 });
  }
  // Vault One Hand: the game moves the body over the obstacle; the clip's air span is fitted to it.
  if (has('vault')) {
    const a = info.vault.longestAir || [0.13, 0.7];
    const from = Math.max(0, a[0] - 0.08);
    add('vault', clips.vault, { from, span: a[1] + 0.05 - from });
  }
  return M;
}

// Which moves came from mocap and which use stand-ins (for the report and the pause screen).
export function coverage(M) {
  const want = ['idle', 'walk', 'run', 'jumpAir', 'fall', 'landHard', 'flip', 'slide', 'hang', 'climbUp', 'ladder',
    'punch', 'kick', 'airKick', 'hitLight', 'hitHeavy', 'guard', 'knockdown', 'getUp', 'blockRaise', 'roll', 'vault'];
  return want.map((k) => ({ move: k, mocap: !!M[k] }));
}
