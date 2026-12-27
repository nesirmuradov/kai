# Hub District Worker Contract (`src/world/districts/`)

Each hub district lives in its own isolated file so parallel Orca workers never touch the same files:

- **Worker A:** `src/world/districts/backstreets.js` (+ optional `src/ps1/tex-backstreets.js`)
- **Worker B:** `src/world/districts/harbor.js` (+ optional `src/ps1/tex-harbor.js`)
- **Worker C:** `src/world/districts/rooftops.js` (+ optional `src/ps1/tex-rooftops.js`)

## Required Export Shape (`DistrictSpec`)
```js
import { registerDistrict, normalizeBuiltDistrict } from '../district-api.js';

export const DISTRICT = registerDistrict({
  id: 'backstreets', // 'backstreets' | 'harbor' | 'rooftops'
  title: 'KOWLOON BACKSTREETS',
  subtitle: 'NIGHT MARKET & TEA ALLEY',
  musicKey: 'backstreets',
  mood: {
    fogColor: 0x232c3b,
    skyTop: 0x0b0f17,
    skyHorizon: 0x3a3e58,
    skyGlow: 0x6a4a4e,
  },
  spawn: { x: 0, y: 0, z: 1.5, yaw: Math.PI },
  fallY: -10,
  missions: [
    {
      id: 'clear_market',
      title: 'CLEAR THE MARKET AMBUSH',
      kind: 'ambush',
      targetCount: 3,
      unlocksShortcut: 'market_gate',
      radioOnDone: { speaker: 'DIRECTOR', text: 'Great take! Gate is open—head for the yard!' },
    },
  ],
  build(builder, tex) {
    // 1. Optional custom district lighting override for bakePart()
    // builder.setLighting({ sky: [...], ground: [...], moon: [...], lampBoost: 1.8 });
    // 2. Define materials & build geometry with builder.box / quad / geom / ladder / zone
    // 3. Use Wave 0 helpers: builder.plank, builder.platform, builder.shortcutGate,
    //    builder.shortcutLadder, builder.ringOut, builder.checkpoint, builder.pickup
    // 4. Keep total static vertex count <= 40,000 for locked 60 FPS!
    // 5. Return normalizeBuiltDistrict(this, builder, { thugs: [...], boss: {...} });
  },
});
```

## Camera & Sightline Rules
- Camera defaults to facing North (`-Z`), elevated `39°` down.
- All climbable ladders & ledge-grabs should face South (`+Z`) or East/West so Kai is never hidden behind walls.
- Any overhanging roof, archway beam, or indoor ceiling over a playable lane MUST be placed in a named cutaway group (`{ group: 'alley_roof' }`) paired with a `builder.zone(...)` trigger.
