// Upright capsule (circle in XZ + height) against axis-aligned boxes.
// Slides along walls, steps up kerbs, finds floor and ceiling, reports wall contact.

function circleRect(x, z, r, c) {
  const cx = Math.max(c.minX, Math.min(x, c.maxX));
  const cz = Math.max(c.minZ, Math.min(z, c.maxZ));
  const dx = x - cx, dz = z - cz;
  return dx * dx + dz * dz < r * r;
}

// body: { x, y, z, vx, vy, vz, r, h, grounded, ground, wall }
export function moveBody(b, dt, colliders, { stepUp = 0.36, snap = 0.3 } = {}) {
  const wasGrounded = b.grounded;
  const yPrev = b.y;
  b.wall = null;
  // horizontal, in small steps so fast moves can't tunnel
  const dist = Math.hypot(b.vx, b.vz) * dt;
  const steps = Math.max(1, Math.ceil(dist / (b.r * 0.5)));
  for (let s = 0; s < steps; s++) {
    b.x += (b.vx * dt) / steps;
    b.z += (b.vz * dt) / steps;
    for (let iter = 0; iter < 2; iter++) {
      for (const c of colliders) {
        if (!c.active) continue;
        const lift = wasGrounded ? stepUp : 0.02;
        if (c.minY >= b.y + b.h - 0.02 || c.maxY <= b.y + lift) continue;
        const cx = Math.max(c.minX, Math.min(b.x, c.maxX));
        const cz = Math.max(c.minZ, Math.min(b.z, c.maxZ));
        let dx = b.x - cx, dz = b.z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= b.r * b.r) continue;
        let nx, nz, push;
        if (d2 > 1e-9) {
          const d = Math.sqrt(d2);
          nx = dx / d; nz = dz / d; push = b.r - d;
        } else {
          const pens = [[b.x - c.minX + b.r, -1, 0], [c.maxX - b.x + b.r, 1, 0], [b.z - c.minZ + b.r, 0, -1], [c.maxZ - b.z + b.r, 0, 1]];
          pens.sort((p, q) => p[0] - q[0]);
          [push, nx, nz] = pens[0];
        }
        b.x += nx * push;
        b.z += nz * push;
        const vn = b.vx * nx + b.vz * nz;
        if (vn < 0) { b.vx -= vn * nx; b.vz -= vn * nz; }
        if (!b.wall || push > b.wall.push) b.wall = { nx, nz, col: c, push, vn };
      }
    }
  }
  // vertical
  b.y += b.vy * dt;
  b.grounded = false;
  b.ground = null;
  const foot = b.r * 0.55;
  let best = -Infinity, bestC = null;
  for (const c of colliders) {
    if (!c.active || c.noStand) continue;
    if (!circleRect(b.x, b.z, foot, c)) continue;
    const reach = wasGrounded ? stepUp : 0.06;
    if (c.maxY > yPrev + reach) continue;
    if (c.maxY > best) { best = c.maxY; bestC = c; }
  }
  if (bestC && b.vy <= 0) {
    const snapDown = wasGrounded ? snap : 0;
    if (b.y <= best + 1e-4 || b.y - best <= snapDown) {
      b.y = best;
      b.vy = 0;
      b.grounded = true;
      b.ground = bestC;
    }
  }
  if (b.vy > 0) {
    for (const c of colliders) {
      if (!c.active) continue;
      if (!circleRect(b.x, b.z, b.r * 0.8, c)) continue;
      if (c.minY >= yPrev + b.h - 0.05 && c.minY < b.y + b.h) { b.y = c.minY - b.h; b.vy = 0; }
    }
  }
  return b;
}

// Highest surface under a point (for blob shadows and edge checks).
export function groundBelow(x, y, z, colliders, r = 0.05, skipTag = null) {
  let best = -Infinity;
  for (const c of colliders) {
    if (!c.active || (skipTag && c.tag === skipTag)) continue;
    if (c.maxY > y + 0.05) continue;
    if (!circleRect(x, z, r, c)) continue;
    if (c.maxY > best) best = c.maxY;
  }
  return best;
}

// Is a column of space clear? (for ledge tops)
export function spaceClear(x, y0, y1, z, r, colliders, ignore) {
  for (const c of colliders) {
    if (!c.active || c === ignore) continue;
    if (c.maxY <= y0 || c.minY >= y1) continue;
    if (circleRect(x, z, r, c)) return false;
  }
  return true;
}
