// Enemies pillar: the "answer bot". Plays a boss fight the way the fight asks to be played, with keys only:
// it waits just outside reach, backs away from every wind-up it can see (a flashing thug, a boss move that
// hasn't struck yet, the leap's landing mark, a break-out), and hits only while the boss is open, two hits at a
// time, then steps out. It reads the game to decide, never writes enemies. If the fights' warnings and
// openings are fair, it should win while taking little damage. Installed after tools/checks/f29/bot.js.
window.ANSWER = (() => {
  const g = window.__kai;
  const keys = { KeyW: false, KeyA: false, KeyS: false, KeyD: false };
  const setKey = (k, on) => { if (keys[k] !== on) { keys[k] = on; g.hold(k, on); } };
  const release = () => { for (const k of Object.keys(keys)) setKey(k, false); };
  const steer = (mx, mz) => { setKey('KeyD', mx > 0.35); setKey('KeyA', mx < -0.35); setKey('KeyS', mz > 0.35); setKey('KeyW', mz < -0.35); };
  // moves that are coming: [state list, still to strike?]
  const THREAT = ['attack', 'punch', 'cross', 'kick', 'breakout', 'paw', 'swingwind', 'windup', 'reach', 'kickwind', 'spinwind', 'charge', 'spin', 'kickjump', 'leapWind', 'leap', 'rear', 'scissor', 'dash', 'stance'];
  const OPEN = ['recover', 'leapLand', 'stagger', 'stunned', 'open', 'landed', 'down', 'restock', 'hit', 'dazed'];
  let swingT = 0, hitsThisOpening = 0, strafe = 1, strafeT = 0, holdT = 0;
  const threatOf = (t) => {
    if (!THREAT.includes(t.state)) return false;
    if (['attack', 'punch', 'cross', 'kick'].includes(t.state) && t.struck) return false;
    if (t.state === 'breakout' && t.shoved) return false;
    return true;
  };
  function step(dt, list, opts = {}) {
    const P = g.player, b = P.b;
    if (holdT > 0 && (holdT -= dt) <= 0) g.hold('Space', false);
    const L = list().filter((t) => t.alive && !['ko', 'gone'].includes(t.state) && !t.hidden);
    if (!L.length) { release(); return false; }
    // the biggest danger first: any threat within 3.2 m (or a leap mark or a ring), else the nearest foe
    let mx = 0, mz = 0, danger = false;
    for (const t of g.thugs) {
      if (!t.alive || t.hidden || ['ko', 'gone'].includes(t.state)) continue;
      const dx = b.x - t.b.x, dz = b.z - t.b.z, d = Math.hypot(dx, dz) || 0.01;
      if (t.leap && ['leapWind', 'leap'].includes(t.state)) {
        const ex = b.x - t.leap.x1, ez = b.z - t.leap.z1, e = Math.hypot(ex, ez) || 0.01;
        if (e < 4.2) { mx += ex / e * 2; mz += ez / e * 2; danger = true; }
        continue;
      }
      if (t.shock) {
        // the landing ring: jump it as it reaches him
        const ex = b.x - t.shock.x, ez = b.z - t.shock.z, e = Math.hypot(ex, ez) || 0.01, r = 2.6 * Math.min(1, t.shock.t / 0.55);
        const eta = (e - 0.35 - r) / (2.6 / 0.55);   // (a held jump 0.2 to 0.4 s before it arrives clears it: measured)
        if (e < 3.1 && eta < 0.3 && eta > 0.12 && ['ground', 'land', 'attack'].includes(P.state)) { g.hold('Space', true); g.press('Space'); holdT = 0.45; }
        if (e < 3.4) { mx += ex / e * 2; mz += ez / e * 2; danger = true; }
      }
      const LINE = ['charge', 'paw', 'windup', 'spin', 'spinwind', 'scissor', 'dash'];
      const far = LINE.concat(['kickwind', 'kickjump']).includes(t.state) ? 7 : 3.0;
      if (threatOf(t) && d < far * (t.scale || 1)) {
        // a charge goes in a straight line: step out of its line rather than straight back
        if (LINE.includes(t.state)) {
          const fx = Math.sin(t.yaw), fz = Math.cos(t.yaw); let side = (dx * fz - dz * fx) >= 0 ? 1 : -1;
          mx += fz * side * 2; mz += -fx * side * 2;
        }
        else { const tn = (t.__side = t.__side || (Math.random() < 0.5 ? 1 : -1)); mx += dx / d * 1.1 + (-dz / d) * tn * 1.1; mz += dz / d * 1.1 + (dx / d) * tn * 1.1; }   // (back off and round, not straight into a wall)
        danger = true;
      }
    }
    // things on the floor a player can see: a burning patch, and a bottle's landing shadow
    for (const Z of (g.hazards && g.hazards.list) || []) {
      if (!(Z.burnT > 0)) continue;
      const ex = b.x - Z.cx, ez = b.z - Z.cz, e = Math.hypot(ex, ez) || 0.01;
      if (e < Math.max(Z.w, Z.d) / 2 + 0.9) { mx += ex / e * 2.5; mz += ez / e * 2.5; danger = true; }
    }
    for (const q of (g.projectiles && g.projectiles.list) || []) {
      if (q.back || q.plate || q.owner === P) continue;
      const ex = b.x - q.to.x, ez = b.z - q.to.z, e = Math.hypot(ex, ez) || 0.01;
      if (e < 1.6) { mx += ex / e * 2.5; mz += ez / e * 2.5; danger = true; }
    }
    // the nearest foe on the list
    let t = null, bd = 1e9;
    for (const x of L) { const d = Math.hypot(x.b.x - b.x, x.b.z - b.z) + Math.abs(x.b.y - b.y) * 2; if (d < bd) { bd = d; t = x; } }
    const dx = t.b.x - b.x, dz = t.b.z - b.z, d = Math.hypot(dx, dz) || 0.01;
    const open = OPEN.includes(t.state) || (opts.openWhen && opts.openWhen(t)) || (!t.boss && !threatOf(t));   // (plain thugs: hit them whenever they aren't winding up)
    if (!open) hitsThisOpening = 0;
    swingT -= dt;
    if (!danger) {
      const reach = 1.25 * (t.scale || 1);
      if (open && (hitsThisOpening < (opts.perOpening || 2) || !t.boss)) {
        if (d > reach * 0.85) { mx = dx / d; mz = dz / d; }
        else if (swingT <= 0 && ['ground', 'land', 'attack'].includes(P.state)) { g.press('KeyJ'); swingT = 0.3; hitsThisOpening++; }
      } else {
        // wait just outside his reach, side-stepping a little
        const want = opts.wait || 2.6;
        if (d > want + 0.4) { mx = dx / d; mz = dz / d; }
        else if (d < want - 0.3) { mx = -dx / d; mz = -dz / d; }
        else { strafeT -= dt; if (strafeT <= 0) { strafe = -strafe; strafeT = 1.2; } mx = -dz / d * strafe * 0.5; mz = dx / d * strafe * 0.5; }
      }
    }
    // a boss with a court: a player steps back inside it rather than hang about past the line
    const C = t.court;
    if (C && (b.x < C.x0 + 0.3 || b.x > C.x1 - 0.3 || b.z < C.z0 + 0.3 || b.z > C.z1 - 0.3)) { const cx = (C.x0 + C.x1) / 2 - b.x, cz = (C.z0 + C.z1) / 2 - b.z, cl = Math.hypot(cx, cz) || 1; mx += cx / cl * 1.5; mz += cz / cl * 1.5; }
    const l = Math.hypot(mx, mz); if (l > 0) { mx /= l; mz /= l; }
    steer(mx, mz);
    return true;
  }
  function fight(maxT, list, opts = {}, onStep = null) {
    let t = 0;
    while (t < maxT) {
      const going = step(1 / 30, list, opts);
      g.manualStep(1 / 30); t += 1 / 30;
      if (onStep) onStep(t);
      if (!going) break;
    }
    release();
    return { t: +t.toFixed(1), left: list().filter((x) => x.alive && !['ko', 'gone'].includes(x.state)).length };
  }
  return { fight, step, release };
})();
