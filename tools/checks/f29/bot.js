// Build step 30: a fight bot that plays with keys only (W A S D, J, K, Space, held and pressed through the
// game's own input). It reads the game's state to choose what to do, but never writes it. Every hit Kai lands
// is logged with its result by watching each enemy's own takeHit (the result is passed through unchanged).
window.BOT = (() => {
  const g = window.__kai;
  const log = { hits: 0, landed: 0, blocked: 0, missed: 0, byTarget: {} };
  const wrapped = new WeakSet();
  const watch = (t) => {
    if (wrapped.has(t)) return; wrapped.add(t);
    const orig = t.takeHit.bind(t);
    t.takeHit = (a, o) => {
      const hp0 = t.hp, r = orig(a, o);
      if (a === g.player) {
        const k = t.def.name || t.name || t.def.style; const e = log.byTarget[k] || (log.byTarget[k] = { hits: 0, landed: 0, blocked: 0, hpLost: 0 });
        log.hits++; e.hits++;
        if (r === 'blocked') { log.blocked++; e.blocked++; }
        else if (t.hp < hp0 || r === true) { log.landed++; e.landed++; e.hpLost += Math.max(0, hp0 - t.hp); }
      }
      return r;
    };
  };
  const keys = { KeyW: false, KeyA: false, KeyS: false, KeyD: false };
  const setKey = (k, on) => { if (keys[k] !== on) { keys[k] = on; g.hold(k, on); } };
  const release = () => { for (const k of Object.keys(keys)) setKey(k, false); };
  // every foe still to beat (hidden ones too: they're arriving through an entrance and come out once Kai is near)
  const foes = (only) => g.thugs.filter((t) => t.alive && !['ko', 'gone'].includes(t.state) && !t.isDummy && (!only || only(t)));
  let circle = 1, blockedRun = 0, lastHp = new Map(), stuckT = 0, lastPos = null, comboStep = 0, swingT = 0;
  // one decision every step: walk to the nearest foe; in reach, face it and swing; blocked a lot, go round
  function step(dt, only) {
    const P = g.player, b = P.b;
    const L = foes(only);
    for (const t of L) watch(t);
    if (!L.length) { release(); return false; }
    let t = null, bd = 1e9;
    for (const x of L) { const d = Math.hypot(x.b.x - b.x, x.b.z - b.z) + Math.abs(x.b.y - b.y) * 2 + (x.hidden ? 50 : 0); if (d < bd) { bd = d; t = x; } }   // (visible ones first)
    const dx = t.b.x - b.x, dz = t.b.z - b.z, d = Math.hypot(dx, dz);
    // keep track of blocks against this one
    const hp = t.hp; if (lastHp.get(t) !== undefined && hp < lastHp.get(t)) blockedRun = 0; lastHp.set(t, hp);
    let mx = 0, mz = 0;
    if (d > 1.0) { mx = dx / d; mz = dz / d; }
    else if (blockedRun >= 4) { mx = -dz / d * circle; mz = dx / d * circle; }   // circle round to his side or back
    // unstick: no progress for a second, jump and change the circling side
    if (lastPos) { const moved = Math.hypot(b.x - lastPos.x, b.z - lastPos.z); stuckT = d > 1.2 && moved < dt * 0.6 ? stuckT + dt : 0; }
    lastPos = { x: b.x, z: b.z };
    if (stuckT > 0.8) { g.press('Space'); circle = -circle; stuckT = 0; mx += -dz / d * circle; mz += dx / d * circle; }
    setKey('KeyD', mx > 0.35); setKey('KeyA', mx < -0.35); setKey('KeyS', mz > 0.35); setKey('KeyW', mz < -0.35);
    swingT -= dt;
    if (t.hidden && d < 2.5) { mx = 0; mz = 0; setKey('KeyD', false); setKey('KeyA', false); setKey('KeyS', false); setKey('KeyW', false); return true; }   // (wait by an entrance)
    if (!t.hidden && d < 1.45 && Math.abs(t.b.y - b.y) < 1.2 && swingT <= 0 && ['ground', 'land', 'attack'].includes(P.state)) {
      const before = log.blocked;
      g.press(comboStep % 3 === 2 ? 'KeyK' : 'KeyJ'); comboStep++; swingT = 0.28;
      setTimeout(() => {}, 0);
      if (log.blocked > before) blockedRun++;
    }
    if (log.blockedLast !== log.blocked) { blockedRun++; log.blockedLast = log.blocked; }
    return true;
  }
  // fight until no foe is left (or time runs out); returns the log and the time taken
  function fight(maxT = 90, only = null, onStep = null) {
    let t = 0;
    while (t < maxT) {
      const going = step(1 / 30, only);
      g.manualStep(1 / 30); t += 1 / 30;
      if (onStep && onStep(t) === 'stop') break;
      if (!going) break;
      if (g.player.hp <= 0 || ['ko'].includes(g.player.state)) { log.kos = (log.kos || 0) + 1; }
    }
    release();
    return { t: +t.toFixed(1), left: foes(only).length, ...log, byTarget: log.byTarget };
  }
  return { fight, step, release, log, foes };
})();
