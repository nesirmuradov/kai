while (!(window.__kai && window.__kai.area && window.__kai.started)) await new Promise((r) => setTimeout(r, 100));
await new Promise((r) => setTimeout(r, 300));
// installed into the page by the route test jobs
window.T = (() => {
  const g = window.__kai;
  const pos = () => { const b = g.player.b; return { E: +b.x.toFixed(2), N: +(-b.z).toFixed(2), H: +b.y.toFixed(2), st: g.player.state }; };
  const tp = (e, n, h, yaw = Math.PI) => {
    const p = g.player, b = p.b;
    Object.assign(b, { x: e, y: h, z: -n, vx: 0, vy: 0, vz: 0, grounded: true, h: 1.72 }); window.T && (window.T._skip = 32);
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
// Per-frame camera watch for Area 2 route runs: after every step, rays from the camera to Kai's
// head, chest, feet and both sides of the chest against the visible level meshes (the see-through cage fence excluded).
// A frame counts as hidden when all five are blocked.
{
  const THREE = await import('three');
  const g = window.__kai, L = g.level;
  const root = L.W.group, fenceMat = L.W.mats.fence.material;
  const meshes = []; root.traverse((o) => { if (o.isMesh && o.material !== fenceMat) meshes.push(o); });
  for (const [n, m] of Object.entries(L.groups)) m.name = m.name || n;
  const visible = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
  const nameOf = (o) => { for (let x = o; x; x = x.parent) if (x.name) return x.name; return 'static'; };
  const rc = new THREE.Raycaster();
  const hidden = [];
  let frames = 0;
  const orig = g.manualStep;
  const look = () => {
    if (T._skip > 0) { T._skip--; return; }
    const b = g.player.b, cam = g.cam.cam;
    cam.updateMatrixWorld(); root.updateMatrixWorld(true);
    const cp = cam.position.clone();
    const by = [];
    for (const [dy, dx] of [[1.5, 0], [0.95, 0], [0.3, 0], [1.0, -0.28], [1.0, 0.28]]) {
      const to = new THREE.Vector3(b.x + dx, b.y + dy, b.z), d = to.clone().sub(cp), len = d.length();
      rc.set(cp, d.normalize()); rc.near = 0.05; rc.far = len - 0.35;
      const h = rc.intersectObjects(meshes, false).find((x) => visible(x.object));
      by.push(h ? (nameOf(h.object) === 'static' ? 'static@' + [h.point.x.toFixed(1), (-h.point.z).toFixed(1), h.point.y.toFixed(1)].join(',') : nameOf(h.object)) : null);
    }
    frames++;
    if (by.every(Boolean)) hidden.push({ E: +b.x.toFixed(2), N: +(-b.z).toFixed(2), H: +b.y.toFixed(2), st: g.player.state, by: by.join(' | ') });
  };
  T.watch = () => { g.manualStep = (s = 1 / 60) => { const n = Math.max(1, Math.round(s * 60)); for (let i = 0; i < n; i++) { orig(1 / 60); look(); } }; };
  T.unwatch = () => { g.manualStep = orig; };
  T.hidden = hidden;
  T.watchFrames = () => frames;
}
'installed';
