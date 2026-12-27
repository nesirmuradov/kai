// Every tuning number lives here, in one place.

export const RENDER = {
  lines: 240,          // internal picture height; the screen shows it at a whole-number scale
  fov: 48,
  near: 0.3,
  far: 95,
  fogNear: 18,
  fogFar: 58,
  fogColor: 0x232c3b,
  skyTop: 0x0b0f17,
  skyHorizon: 0x3a3e58,
  skyGlow: 0x6a4a4e,    // warm city glow low on the horizon
};

// Each part of the PS1 look can be switched on its own (keys in main.js).
export const LOOK = {
  wobble: true,        // vertices snap to the low-res pixel grid
  affine: 0.6,         // 0 = perspective-correct textures, 1 = full PS1 warp
  dither: true,        // 4x4 ordered dither before 15-bit truncation
  bits: 5,             // 5 bits per channel = 15-bit colour
  vcr: true,           // composite / tape pass on the final picture
  hud: true,
};

export const LIGHT = {
  sky: [0.21, 0.26, 0.37],      // ambient from above (cool slate night)
  ground: [0.07, 0.07, 0.09],   // ambient from below
  moonDir: [-0.45, 0.78, 0.43], // towards the moon (normalised in code)
  moon: [0.21, 0.26, 0.39],
  lampBoost: 1.8,              // all lamps, windows and lanterns: the warm pools
  falloff: 1.5,                 // softer than squared, so pools spread
};

export const MOVE = {
  runSpeed: 5.0,         // m/s (the Running clip's own pace is about 4.6)
  accel: 15,             // m/s^2 speeding up
  decel: 26,             // m/s^2 stopping
  turnRate: 11,          // rad/s the body turns towards where it's going
  airAccel: 6,
  airDrag: 0.6,
  gravityUp: 25,         // lighter while rising...
  gravityDown: 38,       // ...heavier falling: weight
  maxFall: 28,
  jumpSpeed: 8.2,        // apex about 1.35 m
  jumpCut: 0.65,         // let go early for a short hop (about 0.55 m)
  jumpSquat: 0.085,      // crouch before take-off (s)
  coyote: 0.1,
  buffer: 0.13,
  stepUp: 0.36,          // kerbs and small steps
  radius: 0.32,
  height: 1.72,
  slideHeight: 0.95,
  landSoft: 7,           // fall speed (m/s) for a soft landing
  landHard: 13,          // fall speed for a heavy landing
  landSoftTime: 0.1,
  landHardTime: 0.42,
  wallKickUp: 8.4,
  wallKickPush: 5.2,
  wallKickWindow: 0.16,
  slideSpeed: 7.4,
  slideTime: 0.95,
  climbSpeed: 1.9,       // ladder, m/s
  bounce: 12.0,          // awning launch speed (apex about 2.9 m above the awning); plan 12: other bouncers set their own
  ledgeReachLow: 1.45,   // ledge top above the feet, lowest grab
  ledgeReachHigh: 2.45,  // highest grab
  climbUpRate: 1.75,     // speed of the Freehang Climb clip
};

export const CAM = {
  pitch: 39,             // degrees down
  dist: 8.4,
  yaw: 0,                // 0 = looking north (-Z)
  lead: 0.35,            // seconds of velocity look-ahead
  followXZ: 5.5,
  followY: 3.2,
};

export const COMBAT = {
  playerHp: 100,
  thugHp: 4,
  thugPunchDamage: 12,
  hitStopLight: 0.065,
  hitStopHeavy: 0.11,
  engageRange: 7.5,
  attackRange: 1.55,
  thugWalk: 1.5,
  invuln: 0.7,
  // combat pillar (plans/pillars/combat.md): a plain thug punched from 1.79 m and his fist stopped 1.14 m
  // short of Kai's chest, so it never landed on a Kai who stood still. Now he steps in during the wind-up.
  thugReach: 1.05,      // he steps in to stop this far from where Kai stood when the wind-up began (m, times his size)
  thugLunge: 4.0,       // the fastest step-in (m/s)
  // (18 Dec, the user's three stages) J and K each step through their own three stages, in any order in one combo; a press
  // up to comboKeep after a blow's recovery still goes on with it. Only the third kick knocks a standing enemy down.
  comboKeep: 0.3, flurry: 0.25,   // flurry: the damage of each of the third punch's quick blows (four: 1 in all)
  jabKnock: 2.8,
  kickKnock: 4.0,       // the first two kicks push him back only this hard (m/s), so the next blow still reaches
  attackBuffer: 0.2,    // a J or K pressed while Kai can't act yet is kept this long (s)
  shiver: 0.035,        // the struck enemy shakes this far either way during the hit-stop (m)
  flankAngle: 100,      // a thug this many degrees or more off the way Kai faces counts as behind him
  flankEvery: 2.5,      // ... and may swing at Kai's back while Kai attacks someone else, at most once this often (s); 0 = never
};

// Plan 02: wall run and wall-run kick. Works only on box faces tagged `wallrun` (builder.js).
export const WALLRUN = {
  minSpeed: 3.5,      // speed along the wall needed to stick (m/s)
  magnet: 0.5,        // in the air, a tagged wall this close to his side (m) pulls him onto it
  holdCone: 50,       // the held direction must be within this many degrees of the wall's line (about 45, so a diagonal counts)
  minHeight: 0.9,     // at least this far above the floor when he touches the wall (m); with the 0.3 m sink he ends 0.6 m up, so anything under a run must be lower than 0.6 m
  speed: 6.0,         // along the wall (m/s)
  time: 1.1,          // longest run (s): 6.6 m
  sideRun: 4.0,       // east- and west-facing walls: at most this far (m)
  sink: 0.3,          // drop over the whole run (m); the run never lifts him
  jumpUp: 6.0,        // jump off: up (a rise of about 0.7 m)
  jumpAway: 5.2,      // jump off: away from the wall
  jumpAlong: 3.0,     // jump off: keeps this much speed along the wall
  grace: 0.1,         // after the run ends he can still jump off for this long (s)
  kickRange: 4.0,     // the wall-run kick homes on a thug within this distance
  kickCone: 30,       // ... and within this many degrees either side of straight ahead
  kickSpeed: 7.0,     // launch speed toward him
  kickDamage: 3,
  kickKnock: 16,      // knock-back speed (about 4 m of slide)
  lean: 0.61,         // body tilt away from the wall (35 degrees), the stand-in for a wall-run clip
  // (15 Dec: Prince of Persia simple) minSpeed and holdCone are no longer used: no run-up needed
  grabCone: 20,       // holding at least this many degrees off straight-in runs along the wall; closer to straight-in grabs it
  grabRise: 1.0,      // a straight-in grab waits for the top of the jump (rising slower than this, m/s), so Space while rising is still the wall kick
  grabTime: 0.6,      // holding on with no direction: lets go after this long (s)
  grabSlide: 0.5,     // ... sliding down this fast (m/s)
  // plan 31 (15 Dec): the vertical wall run and the jumps off a wall
  upRise: 2.2,        // up the wall this far (m) ...
  upTime: 0.45,       // ... in this long (s), quick at first and slowing to a stop; then he holds on (grabTime)
  upMaxFall: 6,       // no climb when falling faster than this past a wall (m/s)
  upLoco: 5,          // the stand-in: the run cycle at this speed, facing the wall
  overTopUp: 3.5,     // running up past the top of a wall: a hop up (m/s) ...
  overTopIn: 2.5,     // ... and onto it (m/s)
  leapSide: 5.0,      // side leap off a wall: along it (m/s)
  leapAway: 2.5,      // ... away from it
  leapUp: 6.5,        // ... up (a rise of about 0.85 m)
  flipAway: 5.5,      // back flip off a wall: away from it (m/s)
  flipUp: 7.0,        // ... up (a rise of about 1 m)
  leapWindow: 0.15,   // a direction pressed this long (s) before Space during a climb still gives the side leap
};

// Plan 12: bouncers (each tagged box has its own speed: umbrella 10, mattress 7.5, car 9, dumpster 8, drum 11)
export const BOUNCE = {
  jumpBonus: 1.1,     // holding jump at the moment of contact
  flipFrom: 9,        // the awning flip plays from this launch speed up
  mattressFrom: 10,   // a mattress only throws him back up when he lands on it falling at least this fast (its own throw lands at about 9, so no endless bouncing)
  fold: 1.5,          // an umbrella folds for this long after a bounce
  alarm: 4, lure: 12, // the car alarm: seconds, and how far idle thugs hear it
  bag: 2,             // seconds with a rubbish bag on his shoulder after the dumpster
  thugUp: 6,          // a thug knocked onto a bouncer bounces once at this speed
};

// Plan 16: bamboo scaffolding that collapses behind Kai (chained planks)
export const SCAFF = {
  speed: 4.2,         // the collapse moves along it this fast (Kai runs 5.0: he gains 0.8 m a second, and a slide under a bar costs about 1.5 m)
  mark: 1.0,          // it starts once Kai passes 1 m along the first bay
  shake: 0.15,        // each bay shakes this long before it drops
  back: 6,            // the whole chain comes back this long after the last bay falls (or at once on a retry)
  bay: 2,             // bay length (m)
};

// Plan 13: swinging on tagged poles (rigid bars) and ropes. Caught automatically in the air;
// Space lets go with speed, the slide key drops straight down.
export const SWING = {
  reach: 0.5,         // hands within this of the bar or the rope's lower part
  hands: 1.95,        // hand height above the feet when reaching up in a jump
  catchSpeed: 1.0,    // moving toward it at least this fast (m/s)
  ropeGrip: 2.0,      // a rope can be caught on its lower 2 m
  // poles: about 60 degrees each way, one full swing in 1.5 s, drops by himself after 2 full swings
  // (17 Dec, the user: "bar movement animation is broken (too fast)": 0.9 s played the 1.63 s Bar Swing clip at 1.8x;
  // 1.5 s is close to its own pace, and 2 swings keep about the same time on the bar: 3.0 s, was 2.7 s)
  poleAmp: 60, polePeriod: 1.5, poleSwings: 2,
  poleOut: 5.2, poleUp: 5.0,        // let go at the front of the swing (plan: 6.5 / 6.0, which cleared 6 m in the lab; tuned to about 4 m)
  poleOutMin: 1.5, poleUpMin: 2.0,  // let go at the back (between: by how far forward he is)
  // ropes: a pendulum through 45 degrees each way; let go with the swing's speed plus 2 m/s up
  ropeAmp: 45, ropeG: 22, ropeUp: 2.0, ropeRegrab: 1.5, ropeSwings: 3,   // ropeG: the pendulum's pull (sets how fast it swings)
  poleRegrab: 0.4,    // the same pole can't be caught again for this long (another pole can, at once)
  noSteer: 0.45,      // after letting go, the air keys don't pull him back to running speed for this long
  kickSpeed: 5,       // a swinging Kai whose feet hit a thug this fast knocks him down (1 damage)
};

// Plan 14: zip lines (tagged washing lines and cables, high end to low end). Caught automatically in the
// air; Space lets go with the speed plus a hop, the slide key drops straight down.
export const ZIP = {
  reach: 0.6,         // hands within this of the line
  lowLock: 2.0,       // ... but not within 2 m of its low end
  start: 5, accel: 2, top: 8,   // m/s, m/s each second (plan: 3 and 9, which made a 25 m line 3.1 s; tuned to 3.4 s)
  hop: 3,             // let go: plus 3 m/s up
  kickSpeed: 6, kickDamage: 2, kickKnock: 14,  // the zip kick (knock 14 m/s: about 3 m of slide)
  stopAhead: 0.5,     // something solid ahead: he lets go this far before it
  regrab: 0.4,        // the same line can't be caught again for this long
  legs: 0.05,         // stand-in pose: legs swung back by speed x this (radians per m/s), up to 0.45
  minDrop: 0.15, maxDrop: 0.45, minLen: 8, maxLen: 30,   // the building rules for a line
};

// Plan 08: the moves the Golden Seals unlock (the ladder itself is in save.js, MOVE_LADDER)
export const SEALMOVES = {
  poundMinFall: 1.5,  // ground pound: only from this high above the floor below
  poundAfter: 0.15,   // ... and not this soon after leaving the ground (a slide off an edge stays a slide)
  poundSpeed: 18,     // the slam: straight down at this speed (m/s)
  poundRadius: 2.0, poundDamage: 1,
  spinHold: 0.4,      // spin kick: K kept held this long after a kick
  spinTime: 0.45, spinRecover: 0.5, spinRadius: 1.6, spinDamage: 2, spinBossDamage: 1,
  throwDist: 4, throwAir: 0.5, throwDamage: 2, throwReach: 2.0,   // counter throw: 4 m in 0.5 s
  windHp: 0.3,        // second wind: stand up with 30% health, once per area
};

// Plan 07: the rising kick and air hits
// (18 Dec, the user) jump then J: the flying punch (he stays on his feet, and so does the thug: punches never floor him);
// jump then hold K: the bicycle kick flies on for up to `max` s, `hits` kicks at most, the last one knocks down
export const AIRMOVES = { punchSpeed: 6.2, punchUp: 3.0, punchRate: 1.25, punchDmg: 2, punchKnock: 5.0, holdAt: 0.14, bikeLift: 2.4, bikeLiftT: 0.16, bikeSpeed: 5.4, bikeSink: 1.8, bikeMax: 1.0, bikeHits: 4, bikeDmg: 0.5, bikeLast: 1.5 };
export const JUGGLE = {
  rise: 2.2, gravity: 18,   // a launched thug rises 2.2 m and is in the air about 1.0 s
  drift: 0.8,               // ... drifting away from Kai at this speed
  hop: 0.4,                 // Kai's own hop on the rising kick (the stand-in clip)
  jumpWindow: 0.3,          // jump allowed this long after the rising kick lands
  reach: 1.7, reachUp: 1.6, // an air punch reaches a launched thug this close
  lift: 2,                  // each air punch lifts both by this (m/s)
  spikeSpeed: 14, spikeDamage: 2, bounce: 4, shock: 1.5,   // the third: driven down, a bounce, a 1.5 m shockwave
  dropKickDamage: 2,        // K in the air on a launched thug ends it at once
};
