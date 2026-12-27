// Plan 15: daredevil spots (STUNTS in film mode). Each area lists its spots (src/game/spots/area*.js): a run-up
// lane with chevrons, a 1.2 m launch strip, a spinning marker, and a hand-made moment (src/game/moments.js).
// Run in at 4 m/s or more and press Jump in the strip: the moment plays ("DAREDEVIL!", +20 coins the first
// time, +5 after). Within 0.6 m of the strip: it still plays, but ends in a stumble (-10 health, no bonus).
// No press: nothing. A spot won't start with an enemy within 4 m, during a boss fight, or with its path
// blocked (its marker turns red); done once, it repeats only while its breakables are whole.
import { THREE } from '../setup.js';
import { ps1Material } from '../ps1/material.js';
import { SpotTrigger, MOMENT } from './moments.js';
import { addCoins, markDone, loadSave } from './save.js';
import { T } from './strings.js';

export const SPOT = { enemyRange: 4, first: 20, again: 5 };

export class SpotSystem {
  constructor(game, level, scene, defs) {
    this.g = game;
    this.scene = scene;
    this.level = level;
    this.list = [];
    this.log = { good: 0, bad: 0, blocked: 0, coins: 0 };
    for (const d of defs || []) this.add(d);
  }

  add(d) {
    const g = this.g, sp = { ...d, done: loadSave().spots.includes(d.id) };
    // the spinning marker at the strip
    const m = new THREE.Group();
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), ps1Material({ color: 0xffd23f, lit: false }));
    gem.position.y = 1.4; m.add(gem);
    const red = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), ps1Material({ color: 0xff3a2a, lit: false }));
    red.position.y = 1.4; red.visible = false; m.add(red);
    if (d.markerAt) m.position.set(d.markerAt[0], d.markerAt[2], -d.markerAt[1]);
    else m.position.set((d.strip.x0 + d.strip.x1) / 2, d.y, (d.strip.z0 + d.strip.z1) / 2);
    m.userData.cutHide = true; this.scene.add(m);
    sp.marker = m; sp.gem = gem; sp.red = red;
    if (d.setup) d.setup(g, this.scene, sp);   // a spot's own moving pieces (a ladder, a girder)
    if (!d.lane) { this.list.push(sp); return sp; }   // (the sign's spot has no run-up: see signRelease)
    sp.trigger = new SpotTrigger(g, {
      id: d.id, lane: d.lane, strip: d.strip, dir: d.dir, y: d.y,
      script: (trig, at) => { const sc = d.script(at, g, sp); this.playing = { sp, id: sc.id }; return sc; },
      canStart: () => this.canStart(sp),
      onDone: (r) => this.done(sp, r),
    });
    this.list.push(sp);
    g.spots = (g.spots || []).filter((s) => s.id !== d.id).concat([sp.trigger]);
    return sp;
  }

  // the rules a spot checks when Jump is pressed in its strip
  why(sp) {
    const g = this.g, b = g.player.b;
    for (const t of g.thugs) if (t.alive && !t.suspended && t.state !== 'gone' && Math.hypot(t.b.x - b.x, t.b.z - b.z) < SPOT.enemyRange) return 'enemy';
    if (g.bossBar && g.bossBar()) return 'boss';
    if (sp.done && sp.breaks && sp.breaks().some((k) => k.broken)) return 'broken';   // done once: repeats only while whole
    if (sp.blockedBy && sp.blockedBy(g)) return 'blocked';
    if (sp.lane && this.pathBlocked(sp)) return 'blocked';
    return null;
  }
  canStart(sp) { const w = this.why(sp); sp.lastWhy = w; if (w) this.log.blocked++; return !w; }

  // something on the moment's path that wasn't built for it (a prop, a thug or a thug's body, a big breakable
  // that isn't the spot's own): the spot doesn't start. The spot's own walls and pieces are part of its design.
  pathBlocked(sp) {
    const g = this.g, b = g.player.b, sc = sp.script({ x: b.x, y: b.y, z: b.z }, g, sp, true);
    const own = new Set((sp.breaks ? sp.breaks() : []));
    const path = sc.path, end = path[path.length - 1].t;
    for (let i = 2; i < 12; i++) {
      const t = (end * i) / 12, p = samplePoint(path, t);
      for (const pr of (g.props && g.props.items) || []) if (!pr.held && Math.hypot(pr.x - p.x, pr.z - p.z) < 0.6 && Math.abs(pr.y - p.y) < 1.2) return true;
      for (const t2 of g.thugs) if (t2.state !== 'gone' && t2.c.root.visible && Math.hypot(t2.b.x - p.x, t2.b.z - p.z) < 0.7 && Math.abs(t2.b.y - p.y) < 1.5) return true;
      for (const k of (g.breakables && g.breakables.list) || []) {
        if (k.broken || own.has(k) || !k.shape.solid) continue;
        const c = k.collider;
        if (p.x + 0.3 > c.minX && p.x - 0.3 < c.maxX && p.z + 0.3 > c.minZ && p.z - 0.3 < c.maxZ && p.y + 1.0 > c.minY && p.y + 0.2 < c.maxY) return true;
      }
    }
    return false;
  }

  done(sp, r) {
    const g = this.g;
    if (r.bad) { this.log.bad++; g.hud.popup(T('TOO LATE!', 'BAD TAKE!'), '#ff8a3a'); return; }
    this.log.good++;
    const first = !sp.done;
    sp.done = true;
    if (first) markDone('spots', sp.id);
    const n = first ? SPOT.first : SPOT.again;
    const total = addCoins(n); this.log.coins += n;
    if (typeof g.hud.coinFlash === 'function') g.hud.coinFlash(total);
    g.hud.popup(T('DAREDEVIL!', 'STUNT!') + ` +${n}`, '#ffd23f');
    if (sp.onGood) sp.onGood(g, sp);
  }

  // Spot 4 (plan 17's sign): a let-go in the middle 0.2 s of the sign's window (1.1 to 1.3 s into its swing
  // out) plays the flight as a slow-motion moment onto the far roof, and pays the bonus. Returns true if it did.
  signRelease(S, v) {
    const g = this.g, b = g.player.b, sp = this.list.find((s) => s.signId === S.id);
    if (!sp || S.state !== 'swing' || S.farY === undefined) return false;
    const t = S.t % 2.8;
    if (t < 1.1 || t > 1.3 || this.why(sp)) return false;
    // the flight under gravity from here, until he comes down onto the far roof
    const path = [{ t: 0, x: b.x, y: b.y, z: b.z }];
    let x = b.x, y = b.y, z = b.z, vx = v.x, vy = v.y, vz = v.z, tt = 0;
    while (tt < 2.5) { tt += 0.05; vy -= (vy > 0 ? 25 : 38) * 0.05; x += vx * 0.05; y += vy * 0.05; z += vz * 0.05; if (vy < 0 && y <= S.farY) { y = S.farY; path.push({ t: tt, x, y, z }); break; } if (Math.round(tt * 20) % 3 === 0) path.push({ t: tt, x, y, z }); }
    const land = path[path.length - 1];
    if (land.y !== S.farY || (land.x - (S.px + S.dir * 3)) * S.dir < 0) return false;
    const mid = path[Math.floor(path.length / 2)];
    g.moments.play({ id: 'a1sign', duration: land.t, path,
      anim: [{ t: 0, move: 'flip', rate: 1.1 }],
      cam: [{ t: 0.02, pos: [mid.x - S.dir * 1.5, mid.y + 1.2, mid.z + 6.5], look: [mid.x, mid.y + 0.6, mid.z], fov: 46 }],
      slow: [[0, 0.5], [land.t * 0.8, 0.5], [land.t, 1]], sounds: [[0, 'whoosh']], endSpeed: 3 },
      { onEnd: (r) => this.done(sp, r) });
    return true;
  }

  // a done spot's moment can be skipped from the pause menu
  canSkip() { const m = this.g.moments.cur, P = this.playing; return !!(m && P && m.s.id === P.id && P.sp.done); }
  skip() { const M = this.g.moments, m = M.cur; if (!m) return; m.t = m.s.duration; M.update(0); }

  update(dt) {
    const g = this.g, b = g.player.b;
    this.checkT = (this.checkT || 0) - dt;
    const look = this.checkT <= 0;
    if (look) this.checkT = 0.25;
    for (const sp of this.list) {
      if (sp.idle) sp.idle(dt, g, sp);
      if (sp.fade) {   // things over or south of where Kai walks (canvas sheets) fade while he's behind them, like the cutaways
        const playing = this.playing && this.playing.sp === sp && g.moments.active, hide = !playing && sp.fade(b);
        for (const k of sp.breaks()) if (!k.broken && k.mesh) k.mesh.visible = !hide;
      }
      sp.gem.rotation.y += dt * 2.4; sp.red.rotation.y = sp.gem.rotation.y;
      sp.gem.position.y = sp.red.position.y = 1.4 + Math.sin(g.time * 3) * 0.08;
      if (look) {
        const near = Math.hypot(sp.marker.position.x - b.x, sp.marker.position.z - b.z) < 12;
        const bad = near && !g.moments.active && !!this.why(sp);
        sp.red.visible = bad; sp.gem.visible = !bad;
      }
    }
  }
}

// a point on a moment's path (the same smooth curve the tool uses, sampled roughly is enough here)
function samplePoint(path, t) {
  let i = 0;
  while (i < path.length - 2 && path[i + 1].t < t) i++;
  const a = path[i], c = path[i + 1], u = Math.max(0, Math.min(1, (t - a.t) / Math.max(1e-6, c.t - a.t)));
  return { x: a.x + (c.x - a.x) * u, y: a.y + (c.y - a.y) * u, z: a.z + (c.z - a.z) * u };
}
void MOMENT;
