# 08 — Seals unlock new moves (idea 50)

**Size:** medium. **Depends on:** shared rules; plan 07 for the first move.

## What it is
The 24 hidden Golden Seals now pay out. Every few seals, Kai learns a move.

## The ladder
- **2 seals: Rising kick** (J, J, K) and air hits. See plan 07.
- **5 seals: Prop throw** (Q or I). See plan 06. Until then props can only be swung.
- **8 seals: Ground pound.** Slide key in the air. Kai slams down. A 2 m ring knocks enemies down for 1 damage and smashes every breakable inside it. Needs a fall of at least 1.5 m.
- **12 seals: Spin kick.** Keep K held 0.4 s after a kick. A full turn that hits everyone within 1.6 m for 2. Long recovery (0.5 s), so it's a risk.
- **16 seals: Counter throw.** After a perfect parry, J throws the staggered enemy 4 m in the direction Kai faces. He knocks down anyone he hits and breaks what he lands on. K after a parry still gives today's double-damage hit.
- **20 seals: Second wind.** Once per area, a knockout becomes a stand-up with 30% health.
- **24 seals: the gold outfit** (plan 26) and a gold trail on the wall run.

Area 1 has 8 seals (2 easy), so the first move arrives early.

## How it's shown
- On the seal that crosses a line: a banner for 3 s, "NEW MOVE: RISING KICK — J, J, K". The game doesn't pause.
- The pause menu gets a MOVES page: every move, its keys, and how many seals the locked ones need.
- The HUD seal counter shows the next goal: "SEALS 4/5".

## Rules and edge cases
- **No move here is ever needed for the main path, a mission or a boss.** They make fights and exploring better. Wall run (plan 02) is not on this ladder for that reason: it's given from the start.
- Unlocks are saved at once and never lost, even if the area is restarted.
- Ground pound: doesn't trigger within 0.15 s of leaving the ground, so a slide at an edge isn't turned into a pound. It never breaks planks or anything on a checked route. Over a fall zone it's just a faster fall.
- Spin kick: can't be started while holding a pole-length prop. Suits can't block it. Bosses take 1.
- Counter throw: not on the Bruiser, grabber or bosses (the parry stagger still works on them). A throw toward a ring-out edge rings the enemy out.
- Second wind: doesn't work on falls, water or the car in the chase. It shows a small heart on the HUD while it's unused.
- In the dojo (plan 28) all moves a save owns are available.

## Engine work
- `save.js`: `moves` list; a helper "is this move unlocked".
- `moves.js`, `player.js`: the four new attacks behind the helper.
- `hud.js`, `menus.js`: banner, counter goal, MOVES page.

## Animations
- Ground pound: slot `pound`. Search words to confirm: "jump attack", "ground slam". Fallback: the `airKick` clip tilted down, then the hard-landing clip.
- Spin kick: slot `spinKick`. Rule `/hurricane|spin\s*kick|360/i` at the top; note today's rule sends "spin attack" and "hurricane" to `bossSpecial`, so the new rule must sit above it. Fallback: the kick clip while the body turns a full circle.
- Counter throw: slot `throwEnemy`. Search words to confirm: "judo throw", "shoulder throw". Fallback: the punch clip; the enemy is simply flung.

## Twist check
Banners say "NEW MOVE", never "STUNT". Fine.

## Done when
- A fresh save has none of the moves. Each unlocks at its count and stays after a reload.
- All three areas can be finished on a save with zero seals.
- Each move passes its own lab check (pound ring, spin radius, throw distance, second wind once).

## As built (13 Dec 2026, build step 16)
- **The ladder** (`save.js`: `MOVE_LADDER`, `hasMove`, `unlockMoves`, `sealGoal`): 2 rising kick, 5 prop throw, 8 ground pound, 12 spin kick, 16 counter throw, 20 second wind, 24 the gold outfit and a gold trail on the wall run. Seals from all three areas count. A seal that crosses a line shows "NEW MOVE: RISING KICK - J, J, K" for 3 s (the game keeps going) and saves the move at once. A save from before the ladder gets its moves at load, with no banner. `?allmoves` gives every move (tests). The prop throw's old gate (`throwUnlocked`) now goes through `hasMove`.
- **The rising kick's line is in place**; the move itself came with plan 07 (the next commit).
- **Ground pound:** the slide key in the air, from 1.5 m above the floor or more, not within 0.15 s of leaving the ground. He slams down at 18 m/s; a 2 m ring knocks thugs down for 1 and smashes the breakables in it (never planks or a daredevil spot's own pieces). Bosses and the Iron Vest take the 1 standing. A pound onto a bouncer is just a big bounce. Over a fall zone it's a faster fall.
- **Spin kick:** K kept held 0.4 s after a kick: a full turn in 0.45 s that hits everyone within 1.6 m for 2 (bosses 1; kicks are never blocked), then a 0.5 s recovery. Not with a pole-length prop.
- **Counter throw:** J right after a perfect parry throws the staggered thug 4 m the way Kai faces (0.5 s in the air). He knocks down any thug he flies into, breaks what he lands on and takes 2. Toward the water or a ring-out edge he is rung out. Not the Iron Vest, the grabber or a boss: the parry still staggers them and J is the double punch. K after a parry is still the double hit.
- **Second wind:** once per area a knockout becomes a stand-up with 30% health. Falls and water don't go through it (they are restarts, not knockouts), nor does the chase. A small heart by the seal counter while it is unused.
- **HUD:** the seal counter in the areas shows the seals saved against the next move's count ("SEALS 4/5", "SEALS 24/24" at the end). The per-area count stays in the "SEAL 3/8" pop-up.
- **Pause menu:** a MOVES page: every move with its keys, or the seals the locked ones need.
- **Animations:** no new clips yet. Stand-ins: the spin kick is the kick played faster while the body turns a full circle, the ground pound is the drop kick then the hard landing, the counter throw is the punch. Name rules for their own clips are in `clip-names.js` (above the rules that would take those names), and `moves.js` loads them when dropped in.
- **Checked (headless, silent):** `tools/checks/f08` 25 pass: the ladder on a fresh save, the banner and the saved move, the HUD goal at every count, a restart and a reload keep the moves, the MOVES page, everything locked on a fresh save, each move in the lab (pound ring, not too low or too soon, a boss standing; spin radius, recovery, no spin on a tap or with a pole, a Suit can't block it, a boss takes 1; throw distance, the thug in its path, the crate where he lands, not on the three tough kinds, into the water; second wind once, the heart, not in the chase; the gold trail), and the three areas' old mission flows rerun with every move unlocked (second wind counted as spent there: by design it turns their deliberate knockouts into stand-ups).
