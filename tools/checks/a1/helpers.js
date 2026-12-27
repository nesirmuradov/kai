// installed into the page by the route test jobs
window.T = (() => {
  const g = window.__kai;
  const pos = () => { const b = g.player.b; return { E: +b.x.toFixed(2), N: +(-b.z).toFixed(2), H: +b.y.toFixed(2), st: g.player.state }; };
  const tp = (e, n, h, yaw = Math.PI) => {
    const p = g.player, b = p.b;
    Object.assign(b, { x: e, y: h, z: -n, vx: 0, vy: 0, vz: 0, grounded: true, h: 1.72 });
    p.setState('ground'); p.yaw = yaw; p.c.setProcedural(null, 0, 0.01); p.c.play('loco', { fade: 0 });
    g.manualStep(0.2); g.cam.snap(b.x, b.y, b.z); g.manualStep(0.3);
  };
  const quiet = () => { for (const t of g.thugs) { t.alive = false; t.state = 'gone'; t.c.root.visible = false; } };
  const run = (keys, o = {}) => {
    keys.forEach((k) => g.hold(k, true));
    let jumped = false, tJ = 0, t = 0, slid = false;
    const maxT = o.maxT || 4;
    while (t < maxT) {
      const p = pos();
      if (!jumped && o.jumpWhen && o.jumpWhen(p, t)) { g.hold('Space', true); g.press('Space'); jumped = true; tJ = 0; }
      if (!slid && o.slideWhen && o.slideWhen(p, t)) { g.press('KeyL'); slid = true; }
      if (o.kicks && jumped && tJ > 0.12 && g.player.state === 'air' && g.player.b.wall) { g.press('Space'); }
      if (jumped) { tJ += 1 / 60; if (tJ > (o.hold ?? 0.4) && !o.kicks) g.hold('Space', false); }
      if (o.release && o.release(p, t)) keys.forEach((k) => g.hold(k, false));
      g.manualStep(1 / 60); t += 1 / 60;
      const q = pos();
      if (o.stopWhen) { if (o.stopWhen(q, jumped, t)) break; }
      else if (jumped && tJ > 0.2 && (q.st === 'ground' || q.st === 'land')) break;
    }
    keys.forEach((k) => g.hold(k, false)); g.hold('Space', false);
    g.manualStep(o.settle ?? 0.6);
    return pos();
  };
  const walk = (keys, sec) => { keys.forEach((k) => g.hold(k, true)); g.manualStep(sec); keys.forEach((k) => g.hold(k, false)); g.manualStep(0.4); return pos(); };
  // steer to a map point with the keys (the camera faces north, so W = north, D = east)
  const go = (e, n, maxT = 6) => {
    let t = 0;
    while (t < maxT) {
      const b = g.player.b, dx = e - b.x, dn = n - (-b.z);
      if (Math.hypot(dx, dn) < 0.25) break;
      g.hold('KeyD', dx > 0.12); g.hold('KeyA', dx < -0.12); g.hold('KeyW', dn > 0.12); g.hold('KeyS', dn < -0.12);
      g.manualStep(1 / 60); t += 1 / 60;
    }
    for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) g.hold(k, false);
    g.manualStep(0.4);
    return pos();
  };
  const seal = (id) => g.dragons.find((d) => d.id === id).got;
  const results = [];
  const check = (name, p, ok) => { results.push({ step: name, pass: !!ok, at: p }); return ok; };
  return { g, pos, tp, quiet, run, walk, go, seal, check, results };
})();
'installed';
