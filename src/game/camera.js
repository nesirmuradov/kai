// Fixed-angle high 3/4 camera (about 39 degrees down, 48 degree lens) that tracks smoothly,
// holds its height through jumps, leans ahead of movement, and moves closer in tight spots.
import { THREE } from '../setup.js';
import { CAM, RENDER } from '../config.js';

const D2R = Math.PI / 180;

export class StuntCam {
  constructor(camera) {
    this.cam = camera;
    this.focus = new THREE.Vector3();
    this.dist = CAM.dist;
    this.pitch = CAM.pitch;
    this.yaw = CAM.yaw * D2R;
    this.groundY = 0;
    this.shake = 0;
    this.zone = null;
  }

  snap(x, y, z) {
    this.focus.set(x, y + 1.1, z);
    this.groundY = y;
    this.apply(0);
  }

  update(dt, p, zones) {
    let want = { dist: CAM.dist, pitch: CAM.pitch };
    this.zone = null;
    for (const zn of zones) {
      if (p.x >= zn.x0 && p.x <= zn.x1 && p.z >= zn.z0 && p.z <= zn.z1 && p.y >= zn.yMin && p.y <= zn.yMax) { want = { ...want, ...zn.cam }; this.zone = zn; }
    }
    want.pitch += this.pitchAdd || 0;   // plan 24: the dip on the lift ride
    const kz = 1 - Math.exp(-2.4 * dt);
    this.dist += (want.dist - this.dist) * kz;
    this.pitch += (want.pitch - this.pitch) * kz;

    const holdsHeight = !p.grounded && !['ladder', 'hang', 'climbUp', 'ladderTop'].includes(p.state);
    if (!holdsHeight) this.groundY = p.y;
    else {
      if (p.y < this.groundY) this.groundY = p.y;
      if (p.y > this.groundY + 2.2) this.groundY = p.y - 2.2;
    }
    // plan 21: a zone can look ahead along +z (the chase: Kai runs toward the camera)
    this.ahead = (this.ahead || 0) + ((want.aheadZ || 0) - (this.ahead || 0)) * kz;
    let fx = p.x + p.vx * CAM.lead, fz = p.z + p.vz * CAM.lead - 0.6 + this.ahead, fy = this.groundY + 1.1;
    // step 0: a short look toward the next goal (guide.js); eases out, holds, eases back
    if (this.peek) {
      const k = this.peek;
      k.t += dt;
      const u = k.t / k.dur, w = u < 0.3 ? u / 0.3 : u > 0.7 ? Math.max(0, (1 - u) / 0.3) : 1;
      const s = w * w * (3 - 2 * w);
      fx += (k.x - fx) * s; fz += (k.z - 0.6 - fz) * s; fy += (k.y + 1.1 - fy) * s * 0.6;
      if (k.t >= k.dur) this.peek = null;
    }
    const kxz = 1 - Math.exp(-CAM.followXZ * dt), ky = 1 - Math.exp(-CAM.followY * dt);
    this.focus.x += (fx - this.focus.x) * kxz;
    this.focus.z += (fz - this.focus.z) * kxz;
    this.focus.y += (fy - this.focus.y) * ky;
    this.apply(dt);
  }

  apply(dt) {
    const pr = this.pitch * D2R;
    const c = this.cam;
    // step 0: a scripted moment's own shot (moments.js has already checked its line of sight)
    if (this.override) {
      const o = this.override;
      c.position.set(o.pos[0], o.pos[1], o.pos[2]);
      c.lookAt(o.look[0], o.look[1], o.look[2]);
      const fov = o.fov || RENDER.fov;
      if (c.fov !== fov) { c.fov = fov; c.updateProjectionMatrix(); }
      return;
    }
    // plan 04: the lens punch on heavy hits (narrower for 80 ms, then easing back)
    if (this.lens > 0) { this.lensT = (this.lensT || 0) + dt; if (this.lensT > 0.08) this.lens *= Math.exp(-dt * 14); if (this.lens < 0.01) { this.lens = 0; this.lensT = 0; } }
    const want = RENDER.fov - 2 * (this.lens || 0);
    if (Math.abs(c.fov - want) > 1e-3) { c.fov = want; c.updateProjectionMatrix(); }
    c.position.set(
      this.focus.x + Math.sin(this.yaw) * Math.cos(pr) * this.dist,
      this.focus.y + Math.sin(pr) * this.dist,
      this.focus.z + Math.cos(this.yaw) * Math.cos(pr) * this.dist,
    );
    c.lookAt(this.focus);
    if (this.shake > 0.002) {
      c.position.x += (Math.random() - 0.5) * this.shake;
      c.position.y += (Math.random() - 0.5) * this.shake;
      this.shake *= Math.pow(0.0025, dt);
    } else this.shake = 0;
  }
}
