# 09 — New enemy types (idea 32)

**Size:** large (about half a day each). **Depends on:** plans 03, 06. **Uses:** the per-style defaults that `thug.js` already has.

## What it is
Five new kinds of gang member. Each asks the player for a different answer.

## What exists
Red Fist (basic), Suit Enforcer (blocks the first punch 40% of the time), Iron Vest Bruiser (shrugs off the first jab), Twin Suits, Master Leung.

## The five
**1. Bottle thrower**
- Stands on a balcony, stall roof or stack, 2.5 to 4 m up. 2 health.
- Throws a bottle every 2.2 s. A shadow circle shows the landing spot for 0.6 s. 10 damage in a 0.8 m circle.
- **Answer:** climb up and hit him, knock his perch (if it's breakable), or parry the bottle: a perfect parry sends it back and knocks him out.
- He has no melee. When Kai is within 2 m on his level he panics and backs away.

**2. Batter**
- 4 health, runs at 4.5 m/s. Carries a bat.
- Winds up for 0.6 s, then charges 6 m in a straight line. 15 damage.
- **Answer:** slide or step aside. He runs on into whatever is behind Kai. If that's a wall or a big breakable, he's stunned 1.5 s.
- When knocked out he drops the bat as a prop (plan 06).

**3. Grabber**
- 7 health, big, slow (1.3 m/s). Can't be launched or thrown.
- Bear-hugs Kai from the front or back after a 0.5 s reach. Holds for up to 2.0 s; other thugs get one free hit.
- **Answer:** press guard three times to break free (he's stunned 1.0 s), or never let him get close: he flinches from kicks.

**4. Acrobat**
- 3 health, fast (2.6 m/s). Flips back out of reach after two hits in a row.
- Attacks with a jumping kick (0.45 s warning, 12 damage). Jumps over slides.
- **Answer:** parry the kick, hit him as he lands from a flip (0.3 s open), or catch him with a thrown prop.

**5. Wok chef**
- 5 health. Holds a wok as a shield: every hit from the front is blocked ("CLANG!").
- Swings the wok (0.55 s warning, 14 damage), then is open for 0.7 s.
- **Answer:** hit during the opening, from behind, with a wall-run kick, or parry the swing.

## Where they appear
- **Area 1:** throwers on market stall roofs and the tea-shop walkway; batters in the yard; one acrobat on the roof loop.
- **Area 2:** wok chefs in the kitchen; a grabber and batters in the warehouse; throwers on the cargo stacks.
- **Area 3:** acrobats on the roofs; throwers on the scaffold; one grabber in the gauntlet.
- First meeting of each kind is alone or with one Red Fist, never in a crowd.

## Rules and edge cases
- The "never more than 3 fighting at once" and "one swings at a time" rules still hold. A thrower counts as one of the 3 but his bottles don't need the swing turn; at most one thrower is active per fight.
- Throwers never stand south of the fight (camera rule). A thrower Kai can't reach must have a breakable perch or be in parry range of the fight floor.
- A charge never carries a batter over an edge unless that edge is a ring-out.
- A grab can't start while Kai is in the air, on a ledge, ladder, pole or wall, or within 3 s of the last grab. A grab is broken at once if the grabber is hit by anyone.
- Bottles hurt other thugs too.
- New kinds are added to missions only as extra enemies. The existing mission counts and their checks are not changed; new groups get their own ids.

## Engine work
- `thug.js`: five behaviours on the existing state machine; a `ranged` flag for the turn system.
- `body.js`: five looks (cap and vest; baseball shirt; huge with braces; headband and loose trousers; chef whites and hat).
- `src/game/projectiles.js` (new): the bottle arc, the shadow, the parry return.
- `player.js`: the `grabbed` state.

## Animations (search words to confirm; all have fallbacks)
- Throw: "throw object". Fallback: the punch clip.
- Charge with bat: "great sword run" or "sprint". Fallback: the run clip with the arm raised by IK.
- Grab: "grab" or "bear hug". Fallback: both arms set forward by IK.
- Back flip: "backflip". Careful, the rule sends any "flip" to `flip`; that's the right slot here.
- Wok swing: slot `weaponSwing` (exists).

## Twist check
Names shown in pop-ups are plain ("BATTER!", "CLANG!"). In film mode their banter changes (plan 11).

## Done when
- Each kind passes a lab check for its attack, its warning time and its answer.
- A parried bottle knocks the thrower out; a dodged batter stuns himself on a wall.
- Three areas still pass their old checks with the new kinds placed.

## As built (12 Dec 2026, build step 7)
- `src/game/kinds.js` (five `Thug` subclasses: `Thrower`, `Batter`, `Grabber`, `Acrobat`, `Chef`), `src/game/projectiles.js` (bottles), five looks in `body.js` (`thugThrower`, `thugBatter`, `thugGrabber`, `thugAcrobat`, `thugChef`), a `grabbed` state in `player.js`. `main.js` spawns a style's class by itself (`KIND_CLASSES`).
- **`thug.js` changes:** `engaged` now means "any state but patrol, hit, stagger, down, ko, getup, gone, stunned" (the same as before for the old states, and it counts the new attack states toward the cap); kinds can choose their own attack (`beginAttack`) and keeping distance (`preferRange`); the strike's popup reads `blockWord` ("CLANG!" for the chef).
- **As planned:** thrower 2 health, a bottle every 2.2 s, a shadow 0.6 s before it lands, 10 in a 0.8 m circle (1 to thugs), a perfect parry sends it back and knocks him out, he panics and backs off when Kai is within 2 m on his level, one thrower throws at a time; batter 4 health, 0.6 s windup, a 6 m charge at 8 m/s for 15, sliding through costs nothing, a wall or big breakable stuns him 1.5 s ("BONK!"), drops his bat; grabber 7 health, big and slow, 0.5 s reach, a hug up to 2 s then a 10 squeeze, three guard taps break free (stunned 1 s), others get a free swing, a hit on him breaks the hold, kicks only make him flinch, 3 s between grabs; acrobat 3 health, 2.6 m/s, a jumping kick with 0.45 s warning for 12 (parryable), a back flip after two hits in a row (open 0.3 s as he lands, never off an edge), hops over slides; chef 5 health, the wok blocks every front hit (CLANG!), a swing with 0.55 s warning for 14 (parryable), then open 0.7 s, beaten from behind or by the wall-run kick.
- **Changed:** throwers notice Kai below them from their perch (the base patrol only looks on its own level); the grabber circles close (1.15 m) so his reach can land; the chef's hat is a white cap (no new hat geometry).
- **Placed** (as extras, so mission counts don't change): Area 1 a thrower on the tea-shop catwalk, two batters in the yard, an acrobat on the roof loop; Area 2 two chefs by the kitchen, a grabber and two batters in the warehouse, a thrower on the bay's side stack; Area 3 two acrobats, a thrower on the scaffold gallery, a grabber on the terrace when the gauntlet starts. **The train (plan 22)** now uses them: an acrobat on car 3, a batter on the wagon, a thrower on the second train (who ducks back in when it leaves), a grabber on the engine.
- **Not built:** knocking a thrower's perch down (no breakable perches yet); bespoke clips (all use fallbacks: guard, the punch clip, the drop kick, the flip, hit poses).
