// Plan 22: moves scenery and hazards past a level that stands still (the train top). The train is an
// ordinary floor; the city, the signal gantries, the tunnel and the second train slide past it from east
// to west, so thugs can fight on it with no new engine work.
// - Scenery pieces loop: when one leaves at the west it goes back to the east end.
// - Hazards run once, from where they're launched, westward at the scroll speed.
// - Speed can ramp (the train brakes at the tower). Everything runs on game time (slow motion slows it).
export class Scroller {
  constructor(o = {}) {
    this.speed = o.speed ?? 12;
    this.target = this.speed;
    this.accel = o.accel ?? 3;        // m/s per second when the speed changes
    this.pieces = [];                 // { mesh, x, span }
    this.hazards = [];                // { kind, mesh, x, ... } live ones
    this.travelled = 0;
    this.west = o.west ?? -90;
  }
  addPiece(mesh, x, span) { this.pieces.push({ mesh, x, span }); mesh.position.x = x; }
  launch(h) { this.hazards.push(h); if (h.mesh) { h.mesh.visible = true; h.mesh.position.x = h.x; } return h; }
  brakeTo(v) { this.target = v; }

  update(dt) {
    if (this.speed !== this.target) {
      const d = this.target - this.speed, step = this.accel * dt;
      this.speed = Math.abs(d) <= step ? this.target : this.speed + Math.sign(d) * step;
    }
    const dx = this.speed * dt;
    this.travelled += dx;
    for (const p of this.pieces) {
      p.x -= dx;
      if (p.x < this.west) p.x += p.span;
      p.mesh.position.x = p.x;
    }
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      if (!h.stopped) h.x -= dx;
      if (h.mesh) h.mesh.position.x = h.x;
      if (h.x < this.west - 30) { if (h.mesh) h.mesh.visible = false; this.hazards.splice(i, 1); }
    }
    return dx;
  }
}
