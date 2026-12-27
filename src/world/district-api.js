// Shared hub-district contract & registry for Wave 1 parallel workers.
// Each district module registers or exports a DistrictSpec conforming to this contract.

const REGISTRY = new Map();

export const DISTRICT_ORDER = ['backstreets', 'harbor', 'rooftops'];

export function registerDistrict(spec) {
  validateDistrictSpec(spec);
  REGISTRY.set(spec.id, spec);
  return spec;
}

export function getDistrict(id) {
  return REGISTRY.get(id) || null;
}

export function listDistricts() {
  const ordered = [];
  for (const id of DISTRICT_ORDER) {
    if (REGISTRY.has(id)) ordered.push(REGISTRY.get(id));
  }
  for (const [id, spec] of REGISTRY.entries()) {
    if (!DISTRICT_ORDER.includes(id)) ordered.push(spec);
  }
  return ordered;
}

export function validateDistrictSpec(spec) {
  if (!spec || typeof spec !== 'object') throw new Error('DistrictSpec must be an object');
  for (const field of ['id', 'title', 'musicKey', 'spawn', 'build']) {
    if (spec[field] == null) throw new Error(`DistrictSpec missing required field: ${field}`);
  }
  if (typeof spec.build !== 'function') throw new Error(`DistrictSpec "${spec.id}" build must be a function`);
  return true;
}

// Helper to normalize what build(builder, tex) returns into a uniform runtime level object.
export function normalizeBuiltDistrict(spec, builder, extras = {}) {
  return {
    id: spec.id,
    title: spec.title,
    subtitle: spec.subtitle || '',
    musicKey: spec.musicKey,
    mood: spec.mood || null,
    spawn: extras.spawn || spec.spawn,
    fallY: extras.fallY ?? spec.fallY ?? -12,
    colliders: builder.colliders,
    ladders: builder.ladders,
    lights: builder.lights,
    zones: builder.zones,
    groups: builder.groupMeshes || {},
    planks: builder.planks,
    platforms: builder.platforms,
    shortcuts: builder.shortcuts,
    ringOuts: builder.ringOuts,
    checkpoints: builder.checkpoints,
    pickups: builder.pickups,
    smashables: extras.smashables || builder.dynamic.filter((d) => d.kind === 'crate' || d.kind === 'barrel'),
    seals: extras.seals || builder.pickups.filter((p) => p.kind === 'seal'),
    dragons: extras.dragons || extras.seals || builder.pickups.filter((p) => p.kind === 'seal'),
    thugs: extras.thugs || [],
    boss: extras.boss || null,
    missions: extras.missions || spec.missions || [],
    exitGate: extras.exitGate || null,
    stats: builder.stats,
    group: builder.group,
  };
}
