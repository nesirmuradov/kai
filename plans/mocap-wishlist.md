# Mocap wish list (15 Dec 2026)

Every move in the game that has no real motion-capture clip yet and uses a stand-in instead: another clip reused, sped up, tilted or frozen, or a pose made in code. The game had 22 Mixamo clips on 15 Dec morning; 29 since that evening (in `games/mocaps`; rows marked DONE).

**Where to put them:** in `games/mocaps` (the drop folder), not in the game's `assets/mocap` (the game copies them there itself with `node tools/sync-mocap.mjs`).

**How to add one:** download from Mixamo as FBX ("Without Skin" is fine, 30 fps), save it in `games/mocaps` with the **file name given here**, and reload. The game picks clips by file name. The names in *italics* are new slots. `Wall Climb Run`, `Wall Back Flip` and `Wall Side Leap` already work (plan 31); the other italic names need a small code change to be used, so tell me when you drop them in.

The search words are what to type in Mixamo. Mixamo's exact names change over time, so if one isn't there, pick the closest match and use the file name given here.

## A. Climbing and parkour (plan 31 and the wall run)
| # | Move | Today's stand-in | Save as | Mixamo search |
|---|------|------------------|---------|---------------|
| 1 | Sideways wall run | the run clip, body tilted 35° | `Wall Run.fbx` | "wall run" **DONE 15 Dec** (`Wall Run.fbx`; it was exported in metres, the game now fixes that by itself; the game's own lean is off when it's there) |
| 2 | Vertical wall run (running up a wall) | (new) the run clip, tilted back | *`Wall Climb Run.fbx`* | "wall climb", "climbing up wall", "parkour wall run" **DONE 15 Dec** (`Wall Climb Run.fbx`, its own rise taken out: the game lifts Kai) |
| 3 | Back flip off a wall | (new) the front flip, reversed | *`Wall Back Flip.fbx`* | "backflip" **DONE 15 Dec** (`Wall Back Flip.fbx`, its arc taken out: the physics jump owns it) |
| 4 | Side leap off a wall | (new) the jump clip | *`Wall Side Leap.fbx`* | "jump over", "side jump" **DONE 15 Dec** (`Wall Side Leap.fbx`, its arc taken out) |
| 5 | Holding on to a wall (top of the vertical run) | (new) the fall pose | *`Wall Hold.fbx`* (not wired yet) | "wall hang", "hanging idle" **DONE 15 Dec** (`Wall Hold.fbx`, new slot `wallHold`) |
| 6 | Ledge hang (waiting on a ledge) | the first frame of the climb, frozen | `Hanging Idle.fbx` | "hanging idle", "braced hang" |
| 7 | Zip line | the hang pose, legs swung back in code | `Zip Line.fbx` | "hanging idle" (any two-hands-up hang works) |
| 8 | Bar and pole swing | the hang pose, turned about the hands | `Bar Swing.fbx` | "swinging", "bar hang swing", "gymnast" **DONE 15 Dec** (`Bar Swing.fbx`; runs in step with the game's swing, hands kept on the bar). Ropes have their own now: `Rope Swinging.fbx` (new slot `swingRope`) |
| 9 | Wall kick (kicking off a wall upward) | the jump clip | *`Wall Kick Jump.fbx`* (not wired yet) | "wall jump", "parkour" |

## B. Fighting moves (Kai)
| # | Move | Today's stand-in | Save as | Mixamo search |
|---|------|------------------|---------|---------------|
| 10 | Rising kick (launches a thug) | the Martelo kick, 1.3× faster, plus a 0.4 m hop in code | `Rising Kick.fbx` | "flip kick", "rising kick", "upward kick" |
| 11 | Spin kick (hurricane) | the Martelo kick, 1.15× faster | **DONE 18 Dec:** `Hurricane Kick.fbx` | "hurricane kick", "spin kick", "360 kick" |
| 12 | Ground pound (from the air) | none | `Jump Attack.fbx` | "jump attack", "ground slam" |
| 13 | Counter throw | the punch | `Judo Throw.fbx` | "judo throw", "shoulder throw" |
| 14 | Parry | **nothing plays** (the last pose stays) | `Parry.fbx` | "outward block", "parry" |
| 15 | Air punch on a juggled thug | the punch | *`Air Punch.fbx`* | "jump punch" |
| 16 | Picking up a prop (bottle, wok, pipe) | none (it snaps to the hand) | `Picking Up.fbx` | "picking up" |
| 17 | Swinging a held weapon | the punch | **DONE 18 Dec:** `Item On Hand Fight.fbx`, cut into three swings | "melee attack", "baseball swing" |
| 18 | Throwing a held prop | the punch | *`Throw Object.fbx`* | "throw", "throwing" |
| 19 | Being grabbed and struggling free | the hit clip | *`Struggle.fbx`* | "struggle", "being grabbed" |
| 20 | Victory pose (area clear) | the idle | *`Victory.fbx`* | "victory", "fist pump" |

## C. Enemies
| # | Move | Today's stand-in | Save as | Mixamo search |
|---|------|------------------|---------|---------------|
| 21 | Thugs circling Kai sideways | shuffling legs made in code | **DONE 18 Dec:** `Strafe Left.fbx` and `Strafe Right.fbx` | "left strafe", "boxing step", "fight shuffle" |
| 22 | Thugs backing off | the walk clip | *`Walk Backwards.fbx`* | "walking backwards" |
| 23 | Thrown or launched through the air | the hit clip, body tilted back in code | *`Flying Back.fbx`* | "flying back death", "falling back" |
| 24 | Stunned or dizzy | the hit clip | *`Dizzy.fbx`* | "dizzy idle", "stunned" |
| 25 | Knocked out on the floor | the end of the knockdown, or a lying pose in code | `Knocked Down.fbx` (have) — a "lying" clip only if the pose looks wrong | "laying idle" |
| 26 | Boss break-out shove (after 3 hits in a row) | none (a flash and a push) | *`Shove.fbx`* | "shove", "push" |
| 27 | Boss taunt (Leung, the bosses' title moment) | the idle | `Taunt.fbx` | "taunt" |
| 28 | Boss special (Head Chef's spin, Leung's strong moves) | the kick or punch | `Special Attack.fbx` | "spin attack", "special attack" |
| 29 | Enemy entrance: jumping down from a roof | the hard landing | (have) | — |
| 30 | Enemy entrance: kicking a door open | none (the door flies) | *`Kick Door.fbx`* | "kicking door", "front kick" |

The Lion (two men in a lion costume) is animated in code on purpose (eight legs in one costume); a clip would not fit it.

## D. People and story (no fighting)
| # | Move | Today's stand-in | Save as | Mixamo search |
|---|------|------------------|---------|---------------|
| 31 | Job givers and Auntie Lan talking | the idle | *`Talking.fbx`* | "talking" |
| 32 | Waving Kai over | the idle | *`Waving.fbx`* | "waving" |
| 33 | The ending's applause (crowd) | the idle | *`Clapping.fbx`* | "clapping" |
| 34 | Dojo master's bow | the idle | *`Bow.fbx`* | "bow", "quick formal bow" |

## Have already (22)
Idle, Walking, Running, Jumping, Falling Idle, Hard Landing, Falling To Roll, Front Flip, Running Slide, Vault One Hand, Climbing Ladder, Freehang Climb, Punching, Cross Punch, Martelo 2 (kick), Drop Kick, Fighting Idle, Inward Block, Taking Punch, Receive Uppercut, Knocked Down, Getting Up.

## Most worth getting first
Climbing and parkour clips 1 to 5 (the new moves look most fake without them), 14 (Parry, which shows nothing today), 21 (thugs circling), then 10, 11 and 16 to 18.

**Also added 18 Dec (not on the first list):** Punch stage one, two, three and Kick stage one, two, three: Kai's own J and K combos. Thugs and bosses keep Punching, Cross Punch and Martelo.
