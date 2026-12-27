# 23 — Mini-bosses with their own stage trick (idea 36)

**Size:** large (about a day or more each). **Depends on:** plans 03, 06, 18, 19; `boss.js` exists for Leung and gives the boss bar and court rules.

## What it is
One mid-area fight per area where the room is the puzzle. They sit halfway through each area, well before the existing end bosses (the Bruiser, the Twins with Iron Vest, and Leung).

## Area 1 — The Lion
- **Who:** two gang members under a festival lion costume. One fighter to the engine, with two sets of legs.
- **Where:** the night market's fight space, after the market trio. Today the market gate, the return gate and the checkpoint open when the trio falls. They now open when the Lion falls. That one mission check must be updated.
- **Health:** 10. Hits from the front bounce off the lion's head ("BONK").
- **Attacks:** a charge across the court (0.7 s of pawing the ground first, 15 damage); a head swing up close (0.5 s warning, 10 damage).
- **The stage trick:** four fireworks crates stand around the court (plan 19). Lure a charge into one: it pops, the Lion is stunned for 3 s with the head off, and the two inside can be hit.
- After two crates, the Lion throws firecrackers that leave small burning patches for 3 s.
- **End:** the costume splits and the two run off in opposite directions.

## Area 2 — The Head Chef
- **Who:** a huge cook behind the kitchen's serving counter.
- **Where:** the kitchen. He arrives after the kitchen pair. The way on to the cold store stays shut until he falls. If there's no gate there today, add one.
- **Health:** 12.
- **Part 1, behind the counter:** he throws plates in fans of three (0.5 s warning; 8 damage each; they can be parried back). Every 8 s he stops to grab more plates: slide over the counter (it's tagged `vault`) and hit him, up to 3 hits, then he shoves Kai back over.
- **Part 2, at 6 health:** he comes out with two woks. Front hits are blocked. He spins across the room (1.0 s warning). Steam vents along the stoves are now live (plan 19): a spin that ends in steam stuns him for 2 s.
- **End:** he sits down in a pile of pots.

## Area 3 — Hook, the crane driver
- **Who:** a man in the cab of the small crane over the hotel roof.
- **Where:** the hotel roof, guarding generator two. The hotel pair fight alongside him at the start.
- **Health:** he has none; the crane has 3 "cable clamps".
- **Attacks:** the hook sweeps the roof every 5 s along a painted line that lights up 0.9 s before (15 damage, knocks Kai down, never off the roof). Every third sweep he drops a crate instead (plan 19's falling crate).
- **The stage trick:** after a sweep the hook stops and hangs still for 1.5 s, with its grab bar 2.0 m above the roof. Jump and grab it (a ledge on a platform, which already works; a ledge must be 1.45 to 2.45 m above Kai's feet, so a hook lying on the roof couldn't be grabbed). Ride it up to the crane arm, then hit a clamp. Three clamps and the hook falls, breaking open the generator's cage.
- **End:** Hook climbs down, hands up, and is out with one punch.

## Shared rules
- Each has the boss bar and uses the court rule from `boss.js`: they stay inside their rectangle.
- A checkpoint is saved at each one's door. A knockout restarts the fight with full health for both sides.
- Enemies from other groups don't wander in. Never more than 3 fighters at once, counting helpers.
- No rising kick, counter throw or gong on them. Props and wall-run kicks do damage only when their weak point is open.
- Each can be beaten with the starting moves and nothing bought or unlocked.
- **Missions:** each adds one new mission step to its area, placed between two existing ones. The existing steps keep their order and ids. The only checks that change are the ones named above. Area 3's generator-two step now completes when the cage is broken and the generator is smashed, as today.
- Slow-motion finish (plan 05) plays on each.
- Camera: each court needs its own zone (a little further back, as the boss courts have today). The Lion's charge and the hook's line must stay inside the view.

## Engine work
- `boss.js`: three new classes on the same base as Leung.
- `body.js`: the lion (a box head with jaw, a cloth body over two leg pairs), the chef, Hook.
- `projectiles.js` (plan 09) for the plates.
- The three runtimes: one extra mission step each.

## Animations
Charge: the run clip, bent forward by code. Plate throw: the throw clip from plan 09. Spin: the spin kick fallback from plan 08. Nothing here needs a new download.

## Twist check
After the ending the two inside the Lion are seen sharing a flask; the chef's plates are stacked in a box marked "BREAKAWAY".

## Done when
- Each fight is won in the lab using only its stage trick and starting moves.
- Each fight is lost and restarted cleanly from its door.
- The areas' old mission checks pass with the new step added.

## As built (12 Dec 2026, build step 9)
- `src/game/minibosses.js`: `Lion` and `HeadChef` (Thug subclasses, like plan 09's kinds; the Head Chef extends the wok chef) and `HookCrane` (a moving hook with a ledge, carried by a new `dyn.addMover` hook in `dynamics.js` so it moves before Kai and carries him). Each has the boss bar and stays in its rectangle.
- **The Lion** (Area 1 market, new mission step `lion` between `market` and `sentries`): a box head with jaw, eyes, horn and fur over a red cloth body on four legs (the man inside is hidden). 10 health. Front hits bounce ("BONK!"); props only land while the head is off. Paws 0.7 s then charges (15; up to 9 m), or swings its head up close (0.5 s warning, 10). Four fireworks crates around the court (the market's old fireworks crates moved into the fight; the north pair sits at N 22.8 to keep 1.6 m off the market gate). A charge into a crate pops it: stunned 3 s, the head drops to the floor and the man shows. After two crates it also throws firecrackers that leave small fires for 3 s. On defeat the costume splits and the two men run off. Its fall opens the market gates, saves C2 and sends the sentries, as the trio's did.
- **The Head Chef** (Area 2 kitchen, new step `headchef` between `kitchen` and `bay`; the bay also waits for it): a new serving counter (E 19.2 to 24.8, N 4.6 to 5.4, 1.0 m, vault-tagged) in front of the cold store door. 12 health, size 1.4. Part 1 behind the counter: fans of three plates every 2.4 s (0.5 s warning, 8 each, flat; parry one back for 1 damage). Every 8 s he restocks for 2.6 s: vault the counter and hit him (up to 3 hits land), then he shoves Kai back over. Part 2 at 6 health: out over the counter with two woks (front hits blocked, as the wok chef), a spin across the room (1.0 s warning, 14, 6 m). A spin that ends in a steam vent's zone stuns him 2 s. He sits down in the pots, the counter goes, and the cold store opens.
- **Hook** (Area 3 hotel roof, comes with the hotel pair): a crane mast and cab on the roof's north edge, an arm above head height with three red cable clamps on rods. The hook sweeps the roof every 5 s along a painted line that flashes 0.9 s before (15, knocked flat, never off the roof); every third sweep drops a crate on Kai instead. It stops in turn at the east end, the middle and the west end (one clamp above each), hangs 1.5 s with its bar 2.0 m up: grab it, it rises while he's on it (a 0.5 s grace covers the climb onto it), punch the clamp above, and it lowers him back down. Three clamps and the hook drops onto generator two's new cage and breaks it; Hook climbs down with his hands up (he doesn't guard then) and falls to one punch. G2 can only be smashed once the cage is broken.
- **Camera:** each fight adds its own camera zone while it lasts, a little further back than the area's camera (the Lion 9.8 m, the kitchen 9.8 m, the hotel roof 10.4 m), and takes it away at the end, so the old camera checks see the areas as before.
- **Knockouts:** during the Lion or the Head Chef Kai is back at that room's door with the boss at full health (the Lion with four whole crates); during Hook the clamps are whole again. Bosses take the attack turn back from a thug that is no longer fighting.
- **Old checks changed (the three the plan names):** Area 1 flow "M2 done" now expects the Lion and then "Lion down -> M20 and M21 open, C2 saved, sentries spawn"; Area 2 flow "Four K.O.s" now expects the Head Chef and then "Head Chef down opens K11 (and his counter is gone)"; Area 3 flow checks G2 is caged until the crane falls before "G2 smashed once its guards are down (and the cage is broken)". One more old job needed a setup line, not a changed check: Area 1's route-2 skips the early missions by hand, so it now skips the Lion step too (without it the bruiser's fall didn't count and the reel never dropped).
- **Not built yet:** the slow-motion finish (plan 05), the twist details after the ending (plan 01 part 2), the "no rising kick, counter throw or gong" rule (those moves come with plan 08). The fights are tested in their own areas, not in the lab.
- **Checked (headless, silent):** `tools/checks/f23` 28 pass: each boss comes at the right mission step with its boss bar and camera zone; the Lion's front hits bounce, charges lured into crates stun it, it falls to starting moves, splits, and the market opens; the Head Chef's plate fans (8 each), the parry back, blocked hits outside his restock, the counter vault, the restock hits and the shove, part 2's woks, spins ended in steam, his fall opening the cold store; Hook's line lighting 0.9 s ahead, the sweep's 15 on the roof, three rides up the hook to three clamps, the cage breaking, Hook out with one punch; each fight lost and restarted (the Lion and the chef from their doors at full health, the crane's clamps whole again). All old sets pass (Area 1 77, Area 2 105, Area 3 122, lab 74; the lab's Leung parry check needed its retry, as before: he picks a kick about 4 times in 10) and every feature set.
- **Follow-up fixes (same day, after a review):** a knockout during the Lion used to place four new crates on top of the old ones; now only a broken spot gets a new crate, in the same place. Hook's crane used to keep sweeping and dropping crates wherever Kai was in Area 3; it now waits until he is on the hotel roof (the boss bar too). The Lion's two runners left their shadows behind; gone now. Finishing the Head Chef from behind went through the normal K.O. as well as his own fall; all his part 2 damage now goes through his own code, and both bosses drop 10 coins. Props and wall-run kicks only land while each boss is open. The generator cage is now see-through mesh: at 1.8 m it hid Kai on the roof's north strip. f23 now also watches the camera on every frame of each fight (it found the cage): 34 checks.
