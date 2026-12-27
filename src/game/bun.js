// The dim sum bun pickup mesh (shared by the areas and the breakables' drops).
import { THREE } from '../setup.js';
import { ps1Material } from '../ps1/material.js';
import { OLD_LOOK, PICKUP_LOOKS, objectAtlas, lookMeshes } from './looks.js';
let LMAT = null;   // build step 29: the bun's new look

export function bunMesh() {
  if (!OLD_LOOK) return lookMeshes(PICKUP_LOOKS.bun, 0, () => LMAT || (LMAT = ps1Material({ map: objectAtlas(), baked: true, lit: true })), false);
  const g = new THREE.Group();
  const dough = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 5), ps1Material({ color: 0xf4ead8 }));
  dough.scale.set(1, 0.72, 1);
  dough.position.y = 0.18;
  const dot = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), ps1Material({ color: 0xe8402a }));
  dot.position.y = 0.36;
  g.add(dough, dot);
  return g;
}
