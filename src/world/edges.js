// 15 Dec 2026 (the user: "find a better solution for the invisible walls due to the camera angle"): the camera looks
// north, so nothing solid and tall may stand on the south edge of a street or it would hide the whole street. These
// edges had a low wall (or nothing) with an invisible stop above, which players walked and jumped into. Now they get a
// chain-link fence with posts and a top rail: tall enough to read as "you can't pass", see-through so it hides nothing,
// and (like every world surface) it breaks up into the see-through dither round Kai (src/ps1/material.js).
// No colliders of its own and not climbable: the invisible stop behind it still does the stopping.
// The fence stands on the line z (its back face at z), from x0 to x1, from height y0 up h metres.
export function edgeFence(W, x0, x1, z, y0, h = 2.1, o = {}) {
  if (!W.mats.fence) W.defineMat('fence', { map: 'fence', scale: 1.1, alphaTest: 0.5, side: 2 });   // (2 = DoubleSide)
  if (!W.mats.metal) W.defineMat('metal', { map: 'metal', scale: 1.0 });
  const t = 0.04, dz = o.kaiSouth ? 1 : -1;   // the side Kai is on: north of the line (smaller z, dz -1; the usual) or south
  const zb = z, zf = z + dz * t;
  W.box(x0, y0, Math.min(zb, zf), x1, y0 + h, Math.max(zb, zf), 'fence', { collide: false, faces: { px: false, nx: false, py: false, ny: false } });
  const tint = o.tint ?? 0x6a6e76;
  // posts every 3 m and a top rail
  const n = Math.max(1, Math.round((x1 - x0) / 3));
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    W.box(x - 0.05, y0, zb + dz * 0.1 - 0.05, x + 0.05, y0 + h + 0.05, zb + dz * 0.1 + 0.05, 'metal', { collide: false, tint });
  }
  W.box(x0, y0 + h - 0.04, Math.min(zb, zb + dz * 0.1), x1, y0 + h + 0.04, Math.max(zb, zb + dz * 0.1), 'metal', { collide: false, tint });
}
