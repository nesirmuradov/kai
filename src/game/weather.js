// Plan 24: rain on the last fight, then sunrise (Area 3's summit deck, D1 at 16.5 m).
// - The rain starts as the crane lift starts to rise and is full by the time Leung's name shows. It is
//   drawn only while Kai is on the lift or the deck. About 160 streaks near the camera (one mesh), 30 ring
//   splashes on the deck (one mesh), a slow wet shine on the deck, darker fog, darker clothes on Kai and
//   Leung. A restart during the fight brings it back at full. The only rule change: slides go 15% further
//   on the wet deck.
// - Lightning only at Leung's two phase changes: the world jumps bright for 2 frames, thunder 0.6 s later.
// - On the final blow the rain thins to nothing over 4 s and the sun comes up over 12 s: the sky from night
//   blue through violet and pink to pale gold, the sun low in the east (the right of the screen), warmer
//   light, the neon and lamps switching off one by one, the moon fading, a little steam off the deck.
//   Nothing can hurt Kai from then on. The boss track stops; a morning track plays if assets/music has one.
//   If the tin waits 60 s, Mei asks for it.
// - The summit feels high: the far skyline is lower than the deck (rooftops.js), cloud wisps drift below
//   deck level, a red light blinks on the crane, and the camera dips 8 degrees on the ride up.
// - In film mode the rain towers stand at the deck's corners from the start (the reveal shows them later).
import { THREE } from '../setup.js';
import { ps1Material, shared } from '../ps1/material.js';
import { filmMode } from './strings.js';
import { impactScale } from './save.js';

export const RAIN = {
  streaks: 160, splashes: 30,
  box: { w: 18, h: 11, d: 14 },   // the streaks live in this box round the camera's target
  fall: 26, wind: 0.32,           // m/s down, and the slant (sideways per metre fallen)
  rampUp: 5,                      // the lift ride: drizzle to full in about this long
  thin: 4, sunrise: 12,           // after the final blow: rain gone in 4 s, full morning in 12 s
  slide: 1.26,                    // slides go 15% further on the wet deck (a slide lasts a fixed 0.95 s, so its slow-down eases 26%)
  bolt: 2,                        // lightning: frames of the flash
  thunder: 0.6,                   // and the thunder after it
  meiAfter: 60,
  deck: { e0: -14, e1: 14, n0: 47, n1: 65, h: 16.5 },
};
const NIGHT = { top: 0x090c18, hor: 0x423850 };
const STEPS = [   // the sky during the sunrise: [t, top, horizon]
  [0, 0x090c18, 0x423850], [0.3, 0x2a2048, 0x7a4a78], [0.6, 0x5a4a88, 0xd87a8a], [1, 0x8ab0d8, 0xf0d8a0]];

export class Weather {
  constructor(game, level, scene, on) {
    this.g = game; this.L = level; this.scene = scene; this.on = on;
    this.rain = 0;          // 0..1 now
    this.want = 0;          // where it's heading
    this.started = false;   // first drops seen (a restart during the fight brings it back at full)
    this.sun = -1;          // -1 none; 0..1 the sunrise
    this.bolts = 0;         // lightning so far (the checks count them)
    this.boltT = 0; this.thunderT = -1;
    this.safe = false;      // after the final blow nothing can hurt Kai
    this.log = { bolts: [], lampsOff: 0 };
    shared.uTint.value.set(1, 1, 1); shared.uBolt.value = 0;
    if (!on) return;
    this.buildRain();
    this.buildSummit();
  }

  // ---------- pieces ----------
  buildRain() {
    const n = RAIN.streaks;
    const geo = new THREE.BufferGeometry();
    this.sp = new Float32Array(n * 6);
    this.seed = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), z: Math.random(), l: 0.5 + Math.random() * 0.5 }));
    geo.setAttribute('position', new THREE.BufferAttribute(this.sp, 3));
    this.streakMesh = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xa8b8d0, transparent: true, opacity: 0.55, depthWrite: false }));
    this.streakMesh.frustumCulled = false; this.streakMesh.visible = false;
    this.scene.add(this.streakMesh);
    // ring splashes: 30 small quads on the deck
    const m = RAIN.splashes, sg = new THREE.BufferGeometry();
    this.ss = new Float32Array(m * 4 * 3); const idx = [];
    for (let i = 0; i < m; i++) { const o = i * 4; idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    sg.setAttribute('position', new THREE.BufferAttribute(this.ss, 3)); sg.setIndex(idx);
    const uv = new Float32Array(m * 8); for (let i = 0; i < m; i++) uv.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8);
    sg.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    // a small pixel ring
    const rc = document.createElement('canvas'); rc.width = rc.height = 16; const rx = rc.getContext('2d');
    rx.strokeStyle = '#ffffff'; rx.lineWidth = 2; rx.beginPath(); rx.arc(8, 8, 6, 0, Math.PI * 2); rx.stroke();
    const ringTex = new THREE.CanvasTexture(rc); ringTex.magFilter = ringTex.minFilter = THREE.NearestFilter;
    this.splash = Array.from({ length: m }, () => ({ x: 0, z: 0, t: Math.random() }));
    this.splashMesh = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: 0xc8d8e8, map: ringTex, transparent: true, opacity: 0.6, alphaTest: 0.3, depthWrite: false, side: THREE.DoubleSide }));
    this.splashMesh.frustumCulled = false; this.splashMesh.visible = false;
    this.scene.add(this.splashMesh);
    // the wet shine: a slow-moving highlight over the deck
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
    const cx = cv.getContext('2d'); cx.fillStyle = '#000'; cx.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 9; i++) { cx.fillStyle = `rgba(200,215,235,${0.25 + Math.random() * 0.3})`; cx.fillRect(Math.random() * 64, Math.random() * 64, 6 + Math.random() * 14, 1 + Math.random() * 2); }
    this.shineTex = new THREE.CanvasTexture(cv); this.shineTex.wrapS = this.shineTex.wrapT = THREE.RepeatWrapping; this.shineTex.repeat.set(5, 3);
    this.shineTex.magFilter = this.shineTex.minFilter = THREE.NearestFilter;
    const D = RAIN.deck;
    this.shine = new THREE.Mesh(new THREE.PlaneGeometry(D.e1 - D.e0, D.n1 - D.n0), new THREE.MeshBasicMaterial({ map: this.shineTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.shine.rotation.x = -Math.PI / 2; this.shine.position.set((D.e0 + D.e1) / 2, D.h + 0.02, -(D.n0 + D.n1) / 2);
    this.scene.add(this.shine);
  }
  buildSummit() {
    const sc = this.scene;
    // cloud wisps below deck level, drifting
    const wg = new THREE.BufferGeometry(), wp = [], wi = [];
    this.wisps = [[-34, 11.5, 40, 16], [30, 12.5, 44, 14], [-26, 13.2, 72, 18], [24, 11.8, 76, 15], [-46, 12.8, 58, 12], [44, 13.4, 60, 13]];
    this.wisps.forEach(([e, h, n, w], i) => { const o = i * 4; wp.push(e - w / 2, h, -n - 2, e + w / 2, h, -n - 2, e + w / 2, h, -n + 2, e - w / 2, h, -n + 2); wi.push(o, o + 1, o + 2, o, o + 2, o + 3); });
    wg.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); wg.setIndex(wi);
    this.wispMesh = new THREE.Mesh(wg, new THREE.MeshBasicMaterial({ color: 0xb8b0c8, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide }));
    sc.add(this.wispMesh);
    // the red aircraft light on the crane's top
    this.redLight = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.35), ps1Material({ color: 0xff2020, fog: false }));
    this.redLight.position.set(16.5, 21.6, -55); sc.add(this.redLight);
    // the sun, low in the east, behind the far skyline (drawn before it, like the moon)
    this.sunMesh = new THREE.Mesh(new THREE.CircleGeometry(4.2, 14), ps1Material({ color: 0xffe0a0, fog: false, depthWrite: false }));
    this.sunMesh.renderOrder = -9; this.sunMesh.visible = false; sc.add(this.sunMesh);
    // film mode: the rain towers at the deck's corners (a pipe and a sprinkler bar)
    const D = RAIN.deck; this.towers = new THREE.Group();
    for (const [e, n] of [[D.e0 + 0.6, D.n0 + 0.6], [D.e1 - 0.6, D.n0 + 0.6], [D.e0 + 0.6, D.n1 - 0.6], [D.e1 - 0.6, D.n1 - 0.6]]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.6, 0.22), ps1Material({ color: 0x5a6068, lit: true })); p.position.set(e, D.h + 2.3, -n); this.towers.add(p);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.12), ps1Material({ color: 0x3a4048, lit: true })); bar.position.set(e + (e < 0 ? 0.7 : -0.7), D.h + 4.6, -n); this.towers.add(bar);
    }
    this.towers.visible = filmMode(); sc.add(this.towers);
  }

  // ---------- hooks from the runtime ----------
  liftRising() { if (!this.started) { this.started = true; this.rain = Math.max(this.rain, 0.05); } this.want = 1; }
  fightStarts() { this.started = true; this.want = 1; this.rain = Math.max(this.rain, 0.999); }
  restart() { if (this.started && this.sun < 0) { this.rain = 1; this.want = 1; } }   // a restart during the fight: full again
  lightning() {
    if (!this.on || this.sun >= 0) return;
    this.bolts++; this.boltT = impactScale() < 1 ? 8 : RAIN.bolt; this.thunderT = RAIN.thunder;
    this.log.bolts.push(+this.g.time.toFixed(2));
  }
  finalBlow() {
    if (this.sun >= 0) return;
    this.sun = 0; this.want = 0; this.safe = true; this.sunAt = this.g.time; this.rainAtBlow = this.rain;
    this.g.music?.play('morning');   // (build step 31: assets/music/morning.mp3, the user's sunrise track)
    this.emissive = Object.values(this.L.W.mats).filter((m) => m.emissive && m.material && m.material.uniforms?.uColor).map((m) => ({ m, c0: m.material.uniforms.uColor.value.clone() }));
    this.emissive.sort((a, b) => a.c0.getHSL({}).l - b.c0.getHSL({}).l);
  }
  // slides go 15% further on the wet deck
  slideFactor(b) { return this.rain > 0.3 && this.onDeck(b) ? RAIN.slide : 1; }
  onDeck(b) { const D = RAIN.deck; return b.x > D.e0 && b.x < D.e1 && -b.z > D.n0 && -b.z < D.n1 && Math.abs(b.y - D.h) < 1.5; }
  // the rain is drawn only while Kai is on the lift or the deck
  shown(b) { return b.y > 12.3 && b.x > -16 && b.x < 22 && -b.z > 40 && -b.z < 67; }

  // ---------- every frame ----------
  update(dt) {
    if (!this.on) return;
    const g = this.g, b = g.player.b;
    // rain level
    if (this.sun >= 0) this.rain = Math.max(0, this.rainAtBlow * (1 - (g.time - this.sunAt) / RAIN.thin));   // thins on the game clock
    else this.rain += Math.sign(this.want - this.rain) * Math.min(Math.abs(this.want - this.rain), dt / RAIN.rampUp);
    const show = this.rain > 0.001 && this.shown(b);
    this.drawRain(dt, show);
    // the lightning flash and the thunder
    // (plan 04: IMPACT LOW or OFF turns the flash into a soft glow over 8 frames)
    const soft = impactScale() < 1;
    shared.uBolt.value = this.boltT > 0 ? (soft ? 0.14 * (this.boltT / 8) : 0.55) : 0;
    if (this.boltT > 0) this.boltT--;
    if (this.thunderT >= 0) { this.thunderT -= dt; if (this.thunderT < 0) g.audio.play('thunder'); }
    // wet clothes on Kai and Leung
    const wet = show ? this.rain : 0;
    this.wetLook(g.player, wet);
    if (g.area && g.area.leung) this.wetLook(g.area.leung, wet);
    g.audio.rainLoop(show ? this.rain : 0);
    if (show && Math.random() < dt * 3 * this.rain) g.audio.play('drip');
    // darker fog in the rain (after the area's own dawn colour)
    if (show) shared.uFogColor.value.multiplyScalar(1 - 0.38 * this.rain);
    this.shine.material.opacity = show ? 0.22 * this.rain : 0;
    this.shineTex.offset.x += dt * 0.02; this.shineTex.offset.y += dt * 0.011;
    // the red light blinks; the wisps drift
    this.redLight.visible = Math.floor(g.time * 1.2) % 2 === 0;
    this.wispMesh.position.x = Math.sin(g.time * 0.05) * 3;
    if (this.sun >= 0) this.sunrise(dt);
  }

  drawRain(dt, show) {
    this.streakMesh.visible = show; this.splashMesh.visible = show;
    if (!show) return;
    const B = RAIN.box, f = this.g.cam.focus, n = RAIN.streaks, live = Math.round(n * this.rain);
    for (let i = 0; i < n; i++) {
      const s = this.seed[i];
      s.y -= (RAIN.fall / B.h) * dt * (0.8 + s.l * 0.4);
      if (s.y < 0) { s.y += 1; s.x = Math.random(); s.z = Math.random(); }
      const x = f.x + (s.x - 0.5) * B.w, y = f.y - 3 + s.y * B.h, z = f.z + (s.z - 0.5) * B.d, L = s.l * 0.9 * (i < live ? 1 : 0);
      this.sp.set([x, y, z, x - RAIN.wind * L, y + L, z], i * 6);
    }
    this.streakMesh.geometry.attributes.position.needsUpdate = true;
    // splashes: rings that grow and fade, spread over the deck near the camera
    const D = RAIN.deck;
    for (let i = 0; i < RAIN.splashes; i++) {
      const p = this.splash[i]; p.t += dt * 2.4;
      if (p.t >= 1) { p.t -= 1; p.x = THREE.MathUtils.clamp(f.x + (Math.random() - 0.5) * 16, D.e0 + 0.3, D.e1 - 0.3); p.z = THREE.MathUtils.clamp(f.z + (Math.random() - 0.5) * 12, -D.n1 + 0.3, -D.n0 - 0.3); }
      const r = (i < RAIN.splashes * this.rain ? 0.08 + p.t * 0.3 : 0), y = D.h + 0.03;
      this.ss.set([p.x - r, y, p.z - r, p.x + r, y, p.z - r, p.x + r, y, p.z + r, p.x - r, y, p.z + r], i * 12);
    }
    this.splashMesh.geometry.attributes.position.needsUpdate = true;
  }

  wetLook(t, k) {
    if (!t || !t.c) return;
    if (t.wetK === k) return;
    t.wetK = k;
    t.c.root.traverse((o) => { if (o.material && o.material.uniforms?.uColor) { if (!o.userData.dry) o.userData.dry = o.material.uniforms.uColor.value.clone(); o.material.uniforms.uColor.value.copy(o.userData.dry).multiplyScalar(1 - 0.22 * k); } });
  }

  sunrise(dt) {
    const g = this.g, s = this.sun = Math.min(1, (g.time - this.sunAt) / RAIN.sunrise);
    // the sky
    const sky = g.sky || this.scene.children.find((o) => o.isMesh && o.geometry?.parameters?.radius === 80);
    if (sky) {
      let k = 0; while (k < STEPS.length - 2 && s > STEPS[k + 1][0]) k++;
      const [t0, a0, h0] = STEPS[k], [t1, a1, h1] = STEPS[k + 1], u = (s - t0) / (t1 - t0);
      const top = new THREE.Color(a0).lerp(new THREE.Color(a1), u), hor = new THREE.Color(h0).lerp(new THREE.Color(h1), u);
      const geo = sky.geometry, pos = geo.attributes.position, col = geo.attributes.color, c = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i) / 80, x = pos.getX(i) / 80;
        c.copy(hor).lerp(top, Math.pow(Math.max(0, y), 0.6));
        const glow = Math.max(0, 1 - Math.abs(y - 0.05) * 4) * Math.max(0, x * 0.9 + 0.2) * s;   // brightest low in the east
        c.lerp(new THREE.Color(0xffd890), Math.min(0.7, glow));
        if (y < 0) c.copy(hor).multiplyScalar(0.75);
        col.setXYZ(i, c.r, c.g, c.b);
      }
      col.needsUpdate = true;
      const moon = sky.children[0]; if (moon) moon.visible = s < 0.6;
    }
    // the sun comes up low in the east, behind the skyline
    this.sunMesh.visible = true;
    this.sunMesh.position.set(62, 2 + s * 16, -48); this.sunMesh.lookAt(0, 16, -56);
    // warmer, brighter light from the right; the fog turns to morning
    shared.uTint.value.set(1 + 0.22 * s, 1 + 0.1 * s, 1 - 0.05 * s);
    const fog = new THREE.Color(0x3c2c3e).lerp(new THREE.Color(0xa88a80), s);
    shared.uFogColor.value.copy(fog); g.pipe?.renderer.setClearColor(fog, 1);
    shared.uMoonDir.value.set(1, 0.45, 0.15).normalize();
    shared.uMoon.value.set(0.24 + 0.5 * s, 0.26 + 0.34 * s, 0.42 - 0.12 * s);
    // neon and lamps off one by one
    const on = Math.max(0, this.emissive.length - Math.floor(((g.time - this.sunAt) - 1) / 0.7));
    this.emissive.forEach((e, i) => { const off = i >= on; e.m.material.uniforms.uColor.value.copy(e.c0).multiplyScalar(off ? 0.22 : 1); });
    this.log.lampsOff = this.emissive.length - on;
    // a little steam off the deck
    if (Math.random() < dt * 6) g.fx.dust(RAIN.deck.e0 + Math.random() * 28, RAIN.deck.h + 0.05, -(RAIN.deck.n0 + Math.random() * 18), 2);
    // the tin waits: after 60 s Mei asks for it
    const A = g.area;
    if (!this.meiSaid && A && A.reel && !A.reel.got && g.time - this.sunAt > RAIN.meiAfter) { this.meiSaid = true; A.radio ? A.radio('MEI', 'KAI? THE TIN.') : g.hud.say('KAI? THE TIN.'); }
  }
}
