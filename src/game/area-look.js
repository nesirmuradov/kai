// Plan 32 part 2 (15 Dec, the user: "the atmosphere on each level looks same ... each level should have their own
// distinct visual look"). Each area gets its own colour family, so even small pictures can't be mixed up:
//   Area 1 Backstreets & Tea Market: a warm red-lantern night. Amber-brown fog, an orange city glow low in the sky,
//     warm walls, dark warm streets; steam rising from street grates.
//   Area 2 Dim Sum Kitchen & Harbor: sea fog before four in the morning. Thick grey-green fog that comes in close,
//     no moon, washed-out colour with green shadows against the orange dock lamps; a lighthouse on a rock in the
//     bay, its beam sweeping low through the fog, and low fog banks drifting over the water.
//   Area 3 Neon Rooftops: high, clear and cold, neon pink over a deep navy sky full of stars, the fog thin and far
//     (you see across the city), and the gaps between the roofs glowing pink from the street far below; the dawn and the last fight's rain (rooftops-runtime.js, weather.js) carry on as before.
// What each area sets: the sky, the fog colour and distance, the moon, a colour grade in the screen pass (pipeline.js:
// shadow lift, highlight gain, saturation; the HUD isn't graded), a wall tint and a ground tint on world surfaces
// (material.js: by which way the surface faces), and its one signature thing. Area 1's baked light warms too
// (backstreets.js). ?oldlook2 turns all of it off, for before-and-after pictures.
import { THREE } from '../setup.js';
import { shared, ps1Material } from '../ps1/material.js';

export const OLD_LOOK2 = (() => { try { return new URLSearchParams(location.search).has('oldlook2'); } catch { return false; } })();

export const AREA_LOOKS = {
  '1': {
    mood: { fogColor: 0x33221d, skyTop: 0x120a0c, skyHorizon: 0x4c2a26, skyGlow: 0xd2703a },
    fog: [18, 56], moon: true,
    grade: { lift: [0.028, 0.010, 0.0], gain: [1.08, 0.98, 0.86], sat: 1.12 },
    wall: [1.08, 0.97, 0.88], ground: [0.96, 0.9, 0.84],
  },
  // the chase (made by chase-runtime.js): Area 1's warm night, the fog further off so he sees what's coming
  chase: {
    mood: { fogColor: 0x33241f, skyTop: 0x120a0c, skyHorizon: 0x4c2a26, skyGlow: 0xd2703a },
    fog: [24, 64], moon: true,
    grade: { lift: [0.026, 0.012, 0.004], gain: [1.05, 1.0, 0.93], sat: 1.0 },
    wall: [1.03, 0.98, 0.95], ground: [1.0, 0.96, 0.93],
  },
  '2': {
    mood: { fogColor: 0x34463f, skyTop: 0x16201f, skyHorizon: 0x3e5450, skyGlow: 0x6e7c66 },
    fog: [9, 40], moon: false,
    grade: { lift: [0.0, 0.03, 0.024], gain: [1.02, 1.02, 0.93], sat: 0.7 },
    wall: [0.9, 1.02, 0.98], ground: [0.86, 0.96, 0.92],
  },
  '3': {
    mood: { fogColor: 0x1a1838, skyTop: 0x050a1e, skyHorizon: 0x2c2454, skyGlow: 0x9c563a, dawnFog: 0x3c2c3e },
    fog: [26, 78], moon: true, stars: true,
    grade: { lift: [0.022, 0.0, 0.05], gain: [1.05, 0.95, 1.1], sat: 1.18 },
    wall: [0.93, 0.92, 1.08], ground: [1.0, 0.92, 1.06],
  },
};

// paint the sky dome from a mood (the same shape as main.js makeSky)
export function paintSky(sky, mood) {
  const geo = sky.geometry, pos = geo.attributes.position, col = geo.attributes.color;
  const top = new THREE.Color(mood.skyTop), hor = new THREE.Color(mood.skyHorizon), glow = new THREE.Color(mood.skyGlow), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 80, z = pos.getZ(i) / 80;
    c.copy(hor).lerp(top, Math.pow(Math.max(0, y), 0.55));
    if (y < 0) c.copy(hor).multiplyScalar(0.7);
    const g = Math.max(0, 1 - Math.abs(y - 0.04) * 5) * Math.max(0, -z * 0.8 + 0.3);
    c.lerp(glow, Math.min(0.6, g));
    col.setXYZ(i, c.r, c.g, c.b);
  }
  col.needsUpdate = true;
}

// a soft round puff, for steam and fog banks
function puffTexture() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 32;
  const x = cv.getContext('2d'), g = x.createRadialGradient(16, 16, 2, 16, 16, 15);
  g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(cv); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  return t;
}

export class AreaLook {
  // call before the area's runtime is made (it reads level.mood); sky: main.js's dome
  constructor(game, level, scene, sky, area) {
    this.g = game; this.scene = scene; this.sky = sky; this.area = area; this.t = 0;
    this.L = OLD_LOOK2 ? null : AREA_LOOKS[area] || null;
    if (!this.L) return;
    const L = this.L;
    level.mood = { ...(level.mood || {}), ...L.mood };
    paintSky(sky, level.mood);
    if (sky.children[0]) sky.children[0].visible = L.moon;
    shared.uFogColor.value.set(L.mood.fogColor);
    game.pipe?.renderer.setClearColor(L.mood.fogColor, 1);
    shared.uFogNear.value = L.fog[0]; shared.uFogFar.value = L.fog[1];
    shared.uWallTint.value.set(...L.wall); shared.uGroundTint.value.set(...L.ground);
    this.gradeSet = false;   // set on the first update (main.js hands game.pipe over once the page is set up)
    if (area === '1') this.buildSteam(level);
    if (area === '2') this.buildHarbourFog(level);
    if (L.stars) this.buildStars();
    if (area === '3') this.buildGapGlow(level);
  }

  // ---- Area 1: steam from street grates beside the routes (a dark grate on the ground, puffs rising and fading)
  buildSteam(level) {
    const cols = level.colliders, spots = [];
    const floorAt = (x, z) => { let best = -1e9; for (const c of cols) { if (c.active === false || c.tag === 'breakable') continue; if (x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ && c.maxY <= 0.6 && c.maxY > best) best = c.maxY; } return best; };
    const clear = (x, z, y) => !cols.some((c) => c.active !== false && c.maxY > y + 0.05 && c.minY < y + 3.5 && x > c.minX - 0.9 && x < c.maxX + 0.9 && z > c.minZ - 0.9 && z < c.maxZ + 0.9);
    const breakNear = (x, z) => (level.W?.breakables || []).some((e) => Math.hypot(e.center.x - x, e.center.z - z) < 1.6);
    for (const [e, n] of [[-31, -2.4], [-17, -7.6], [-3, -2.6], [9, -7.4], [21, -3.2], [33, 9], [18, 33], [2, 28], [-6, 44], [6, 56]]) {
      for (const [de, dn] of [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5], [3, 0], [-3, 0]]) {
        const x = e + de, z = -(n + dn), y = floorAt(x, z);
        if (y < -0.2 || !clear(x, z, y) || breakNear(x, z)) continue;
        spots.push([x, y, z]); break;
      }
    }
    this.steam = { spots, n: 7, pts: null };
    const grate = new THREE.MeshBasicMaterial({ color: 0x14100e });
    const bars = new THREE.MeshBasicMaterial({ color: 0x3a2e28 });
    for (const [x, y, z] of spots) {
      const g = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6).rotateX(-Math.PI / 2), grate); g.position.set(x, y + 0.012, z); this.scene.add(g);
      for (let k = -2; k <= 2; k++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.6).rotateX(-Math.PI / 2), bars); b.position.set(x + k * 0.17, y + 0.016, z); this.scene.add(b); }
    }
    const m = spots.length * this.steam.n, pos = new Float32Array(m * 3), col = new Float32Array(m * 4);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
    this.steam.pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 2.2, map: puffTexture(), vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true }));
    this.steam.pts.frustumCulled = false;
    this.steam.phase = Array.from({ length: m }, (_, i) => (i % this.steam.n) / this.steam.n + Math.random() * 0.1);
    this.scene.add(this.steam.pts);
  }

  // ---- Area 2: a lighthouse out at sea (its beam sweeps through the fog), and fog banks drifting low over the water
  buildHarbourFog(level) {
    const sc = this.scene;
    // the lighthouse: on a rock out in the bay past the east pier (the camera looks down, so it has to be near and
    // low to be seen); its beam sweeps low over the water and fades while it points back over the town
    this.lh = new THREE.Group(); this.lh.position.set(27, -2.2, -53); sc.add(this.lh);
    const rock = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.4, 2.6, 7), ps1Material({ color: 0x3a403c }));
    rock.position.y = 1.0; this.lh.add(rock);
    for (let k = 0; k < 4; k++) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.9 - k * 0.06, 1.0 - k * 0.06, 1.6, 8), ps1Material({ color: k % 2 ? 0xb83a2e : 0xe8e2d4 }));
      band.position.y = 3.1 + k * 1.6; this.lh.add(band);
    }
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.9, 1.0), new THREE.MeshBasicMaterial({ color: 0xffe8b0 }));
    lamp.position.y = 9.3; this.lh.add(lamp); this.lhLamp = lamp;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.9, 8), ps1Material({ color: 0x2a2a2e })); cap.position.y = 10.2; this.lh.add(cap);
    const beamGeo = new THREE.BufferGeometry();
    const len = 46, w = 6;
    beamGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, len, -5, -w, len, -5, w, 0, 0, 0, len, -3, 0, len, -8, 0], 3));
    beamGeo.setAttribute('color', new THREE.Float32BufferAttribute([1, 0.95, 0.75, 0, 0, 0, 0, 0, 0, 1, 0.95, 0.75, 0, 0, 0, 0, 0, 0], 3));
    this.beamPivot = new THREE.Group(); this.beamPivot.position.y = 9.3; this.lh.add(this.beamPivot);
    this.beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.beamPivot.add(this.beam);
    // fog banks over the water (big soft quads at knee height, drifting west to east)
    const waters = level.W?.waters || [];
    const tex = puffTexture();
    const mat = new THREE.MeshBasicMaterial({ color: 0x8aa69a, map: tex, transparent: true, opacity: 0.34, depthWrite: false, fog: false });
    this.banks = [];
    let k = 0;
    for (const w of waters) {
      const x0 = Math.min(w.x0, w.x1), x1 = Math.max(w.x0, w.x1), z0 = Math.min(w.z0, w.z1), z1 = Math.max(w.z0, w.z1);
      const nB = Math.min(6, Math.max(1, Math.round((x1 - x0) * (z1 - z0) / 220)));
      for (let i = 0; i < nB; i++, k++) {
        const q = new THREE.Mesh(new THREE.PlaneGeometry(14, 7).rotateX(-Math.PI / 2), mat);
        const fx = (Math.sin(k * 12.9898) * 43758.5453) % 1, fz = (Math.sin(k * 78.233) * 12345.678) % 1;
        q.position.set(x0 + Math.abs(fx) * (x1 - x0), w.y + 0.6 + (k % 3) * 0.25, z0 + Math.abs(fz) * (z1 - z0));
        q.userData = { x0: x0 - 7, x1: x1 + 7, v: 0.35 + (k % 4) * 0.12 };
        sc.add(q); this.banks.push(q);
      }
    }
  }

  // ---- Area 3: stars (on the sky dome, so they stay put as the camera moves)
  buildStars() {
    const n = 260, p = [], c = [];
    let s = 7;
    const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, y = 0.12 + r() * 0.85, rr = Math.sqrt(1 - y * y) * 76;
      p.push(Math.cos(a) * rr, y * 76, Math.sin(a) * rr);
      const b = 0.45 + r() * 0.55, warm = r() < 0.15;
      c.push(b, b * (warm ? 0.85 : 0.95), b * (warm ? 0.7 : 1));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    this.stars = new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 1, depthWrite: false, fog: false }));
    this.stars.renderOrder = -9; this.stars.frustumCulled = false;
    this.sky.add(this.stars);
  }

  // ---- Area 3: the gaps between the roofs glow neon pink, lit from the street far below (the game camera never sees
  // the street itself: looking down into a 3 m gap shows only the wall going down, so the glow hangs a few metres down)
  buildGapGlow(level) {
    const zones = (level.W?.fallZones || []).filter((f) => f.yBelow > 0 && (f.x1 - f.x0) * (f.z1 - f.z0) >= 3).slice(0, 90);
    const cv = document.createElement('canvas'); cv.width = cv.height = 16;
    const x = cv.getContext('2d'), gr = x.createRadialGradient(8, 8, 1, 8, 8, 9);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 16, 16);
    const tex = new THREE.CanvasTexture(cv); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
    const P = [], U = [], C = [], I = [];
    zones.forEach((f, k) => {
      const y = f.yBelow - 2.4, o = P.length / 3;
      P.push(f.x0, y, f.z0, f.x1, y, f.z0, f.x1, y, f.z1, f.x0, y, f.z1);
      U.push(0, 0, 1, 0, 1, 1, 0, 1);
      const warm = k % 3 === 0;   // most pink, some orange sodium
      for (let v = 0; v < 4; v++) C.push(warm ? 1.0 : 1.0, warm ? 0.5 : 0.25, warm ? 0.2 : 0.6);
      I.push(o, o + 2, o + 1, o, o + 3, o + 2);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setIndex(I);
    this.glow = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    this.glow.frustumCulled = false;
    this.scene.add(this.glow);
  }

  update(dt) {
    if (!this.L) return;
    this.t += dt;
    if (!this.gradeSet && this.g.pipe) { this.g.pipe.setGrade(this.L.grade); this.gradeSet = true; }
    const S = this.steam;
    if (S && S.pts) {
      const pos = S.pts.geometry.attributes.position, col = S.pts.geometry.attributes.color;
      let i = 0;
      for (const [x, y, z] of S.spots) {
        for (let k = 0; k < S.n; k++, i++) {
          const u = (S.phase[i] + this.t * 0.32) % 1;
          pos.setXYZ(i, x + Math.sin(u * 5 + k) * 0.25 + u * 0.5, y + 0.15 + u * 2.6, z + Math.cos(u * 4 + k) * 0.18);
          col.setXYZW(i, 0.78, 0.68, 0.6, Math.sin(u * Math.PI) * 0.3);   // pale, warmed by the lanterns
        }
      }
      pos.needsUpdate = true; col.needsUpdate = true;
    }
    if (this.beam) {
      const a = this.beamPivot.rotation.y = this.t * 0.6;
      // the beam's direction is (cos a, -sin a) in x/z: bright while it points north over the bay, gone over the town
      const north = Math.sin(a);   // > 0: pointing to -z, the sea
      this.beam.material.opacity = 0.34 * (1 - THREE.MathUtils.smoothstep(-north, 0.25, 0.65));   // fades only while it points back south
      this.lhLamp.material.color.setRGB(1, 0.91, 0.69).multiplyScalar(0.7 + 0.3 * Math.max(0, north));
    }
    if (this.glow) {
      // a slow breathing, and it fades as the sun comes up (plan 24)
      const sun = this.g.weather?.sun ?? -1;
      this.glow.material.opacity = (0.34 + 0.05 * Math.sin(this.t * 0.9)) * (sun >= 0 ? Math.max(0, 1 - sun * 1.5) : 1);
    }
    if (this.banks) for (const q of this.banks) { const d = q.userData; q.position.x += d.v * dt; if (q.position.x > d.x1) q.position.x = d.x0; }
    if (this.stars) {
      // the stars go as the sun comes up (plan 24's sunrise) and thin on the summit's dawn
      const sun = this.g.weather?.sun ?? -1, dawn = this.g.area?.dawn ?? 0;
      this.stars.material.opacity = Math.max(0, 1 - dawn * 0.6) * (sun >= 0 ? Math.max(0, 1 - sun * 2.5) : 1);
      this.stars.visible = this.stars.material.opacity > 0.02;
      // the neon grade eases to a plain warm morning as the sun comes up
      if (sun >= 0 && Math.abs(sun - (this.gradeSun ?? -1)) > 0.02) {
        this.gradeSun = sun;
        const G = this.L.grade, M = { lift: [0.01, 0.005, 0.0], gain: [1.04, 1.0, 0.94], sat: 1.05 }, mix = (a, b) => a + (b - a) * sun;
        this.g.pipe?.setGrade({ lift: G.lift.map((v, i) => mix(v, M.lift[i])), gain: G.gain.map((v, i) => mix(v, M.gain[i])), sat: mix(G.sat, M.sat) });
      }
    }
  }
}
