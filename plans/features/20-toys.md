# 20 — Toys to play with (idea 47)

**Size:** medium (each toy is small). **Depends on:** plans 03, 12, 18.

## What it is
Things in the street that do something when Kai hits or uses them. They're there to be poked.

## The toys
**1. Vending machine (your note)**
- Each punch or kick makes it rock and drops one can from the slot. Up to 5 cans.
- The 6th hit bursts the door: 3 more cans spray out with sparks, and the light goes dark.
- Cans roll a little and stop. Walking over one drinks it: +5 health and a fizz sound. Cans not picked up stay for 20 s.
- A thug knocked into the machine also shakes out a can.
- Colours: red, green, orange cans at random. One in 20 is gold: +25 health.
- Sliding into the machine tilts it and it rocks back. It never falls over (so it can't block a path).

**2. Gong**
- Hit it: a huge note, and thugs within 4 m hold their ears for 0.8 s. It works again after 10 s.

**3. Shopping trolley**
- Run and jump into it. It rolls 12 m in the direction Kai was running, at 6 m/s. Thugs in the way are bowled over (1 damage, knockdown). Breakables smash.
- Space: jump out. At the end, or at a wall, it tips and Kai rolls out.
- Only on flat ground. It stops at edges.

**4. Fireworks crate** (the rules are in plan 19).

**5. Arcade cabinet**
- Punch it: the screen flashes and plays a jingle. The third punch pays out 5 coins, once.

**6. Payphone**
- It rings as Kai walks past. Hitting it makes coins dribble out (3, once). After the ending it rings again: it's the caterer.

**7. Radio**
- Punch it to change the music to another of the game's tracks for 20 s, then it returns. A second punch within that time changes it again.

**8. Lucky cat**
- Its paw waves. Hit the paw and it speeds up for 10 s; a coin pops out, once per area.

**9. Bicycle bell, wind chimes, lantern strings**
- They ring or sway when touched or jumped through. Sound only.

## Where
Two vending machines per area, each next to a fight space, since they heal a little. One or two of each other toy per area. Fill the dead zones first: Area 1's east street gets a machine, the arcade and a trolley; Area 2's pier gets the gong and the radio; Area 3's west tenements get a trolley on the long flat roof.

## Rules and edge cases
- Toys are not breakables and don't count for the wreckage meter, except the vending machine door.
- Toys never block a path and are never needed for a mission.
- Cans and coins that roll over an edge are gone. Cans can't be picked up at full health: they wait.
- The trolley can't be used during a boss, and not while holding a mission item. It can't go through a locked gate. It goes through the skip check as "12 m of fast travel on flat ground".
- The gong doesn't work on bosses or mini-bosses.
- The radio never changes boss music.
- Toys reset when the area restarts. The "once" payouts are once per area run.
- Vending machines are 1.8 m tall, so they stand on the north side of a path (camera rule), never south of where Kai walks.

## Engine work
- `src/game/toys.js` (new): one small script per toy on a shared "hit me" hook.
- `builder.js`: `W.toy(kind, x, y, z, { yaw })`.
- `music.js`: a temporary track switch that returns.
- Pickups: a `can` kind next to buns.

## Twist check
After the ending the vending machine has a "PROP — DO NOT DRINK" sticker.

## Done when
- Vending machine: 5 single cans, then a burst of 3; each can heals 5; a thrown thug shakes one out.
- Each other toy does its thing in the lab and resets on restart.
- The trolley bowls over two thugs and stops at an edge.

## As built (13 Dec 2026, build step 20)
- **`src/game/toys.js`**, specs from `W.toy(kind, e, h, n, { yaw })`, on a "hit me" hook in `strikeAt` (Kai's strikes only). Toys are not breakables (no wreckage count), never block a path, and are never needed for a mission; the "once" payouts are once per area run (a restart reloads the area).
- **Vending machine:** 1.0 x 1.8 x 0.8 m, solid. Each hit rocks it and drops a can (5); the 6th bursts the door: 3 more cans, sparks, the panel goes dark. Cans roll and stop, heal 5 (1 in 20 gold: 25), wait while Kai's health is full, and are gone after 20 s (blinking the last 3) or over an edge. A thug knocked into it shakes one out. A slide into it tilts it and it rocks back; it never falls. After the ending it has a yellow sticker.
- **Gong:** a huge note; thugs within 4 m hold their ears for 0.8 s (not bosses), again only after 10 s. **Trolley:** jump into it (rising or falling over the basket) and it rolls 12 m at 6 m/s the way Kai was running, bowling thugs over (1, knocked down) and smashing breakables; Space jumps out (the empty trolley rolls on); at the end, a wall or an edge it tips and he rolls out; back at its spot 6 s later; never during a boss. **Arcade:** the screen flashes, a jingle, 5 coins on the third punch, once. **Payphone:** rings as Kai walks past; 3 coins on a hit, once; after the ending it's the caterer. **Radio:** another of the game's tracks for 20 s, then back; never over the boss music. **Lucky cat:** the paw waves; hit it and it waves fast for 10 s, a coin once. **Chimes:** ring and sway when touched. A punch reaches down to the low toys, as it does to low breakables.
- **Placed:** Area 1: vending machines on the east street (against the tea shop, clear of plan 02's arcade wall run and plan 13's X18 ladder) and against the yard's east container (clear of the S6 seal climb), the arcade and the trolley on the east street, a payphone off the plaza, the lucky cat on the market crate, chimes under the tea shop's eaves. Area 2: vending machines in the dining room and the loading bay, the gong and the radio at the pier's north edge, a payphone and the lucky cat in the dining room. Area 3: vending machines on the tenement roof and against the hotel roof's cedar tank, a trolley on the long tenement roof. Every tall toy stands against a wall or at an edge (the camera rule).
- **Not built:** the bicycle bell and the lantern strings swaying (the chimes stand in); the fireworks crate is plan 19's; not every toy is in every area (the list above).
- **Checked (headless, silent):** `tools/checks/f20` 19 pass: the vending machine's 5 cans and burst of 3, a can heals 5 and waits at full health, the gold can, 20 s, the thug shaking one out, the slide tilt; the gong (in range, out of range, boss, cooldown); the trolley ride, two thugs bowled, stopping at the edge, back home, Space out; the arcade, payphone, radio, lucky cat and chimes; and every placed toy on its floor with no walkable floor just north of a tall one.
