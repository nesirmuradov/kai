# 25 — Coins and a shop between areas (idea 52)

**Size:** medium. **Depends on:** the stage 5 menus landing first; plan 03 for most coins.

**Built in two parts.** The coin itself (the pickup, the counter on the HUD, the save field) is built in wave A, because the guide trail, the wall run's teaching spot, breakables, daredevil spots and toys all pay coins. The shop comes in wave F.

## What it is
Coins come from playing with the world. Between areas Kai stops at a stall and spends them.

## Where coins come from (per area, rough)
- Breakables: about 120, 30% drop, 2 coins on average → about 70.
- Enemies: 25 to 30, 3 coins each → about 90.
- Side jobs (plan 27): 2, about 45 each → 90.
- Daredevil spots (plan 15): 5, 20 each the first time → 100.
- Total: about 350 per area. With the chase and the train, about 1,150 in a first run.
- Coins are small gold discs that hop out and are picked up by walking near (1.2 m). They vanish after 12 s.

## The shop
- **Who:** Auntie Lan's stall. A menu screen in the game's 240-line pixel style, with her behind the counter.
- **When:** after each area's clear screen, and from the title menu.
- **Stock**
  - Bigger health bar: +20, three times, 150 / 300 / 450.
  - Tough hands: props last 2 more hits, 200.
  - Coin pull: coins fly to Kai from 3 m, 150.
  - Long combo: the combo timer lasts 1 s longer, 250.
  - Thermos: start each area with 20 health above the bar, 200.
  - Clothes (plan 26): six outfits, 100 to 400.
- Everything together costs 3,100 (1,700 for the upgrades, 1,400 for the clothes). One run buys a bit over a third of it, so there's a reason to play again.

## Rules and edge cases
- **Nothing in the shop is needed to finish the game.** The game is tuned for a player who buys nothing.
- **Coins buy things. Seals unlock moves** (plan 08). They never mix: no move is for sale, no item needs seals.
- Coins are saved when picked up. A knockout or restart doesn't take coins away.
- Restarting an area doesn't let the same one-time payouts pay twice: daredevil first-time bonuses and job rewards are saved as done. Breakables and enemies pay again, which is fine.
- A bought item is saved at once. There are no refunds and no selling.
- The shop shows what the player can't afford in grey, with the price.
- The HUD shows the coin count only for 2 s after it changes.
- Controls in the shop: up and down, J to buy, Q/I or Escape to leave.
- The save has a coin cap of 9,999.

## Engine work
- `save.js`: `coins`, `shop`.
- `menus.js` (stage 5): the shop screen.
- `pickups`: a `coin` kind with the pull rule.
- `player.js`, `props.js`, the combo code: read the bought items.

## Twist check
Before the ending it's "AUNTIE LAN'S STALL". In film mode the same screen is "CRAFT SERVICES", and Auntie Lan wears a crew lanyard.

## Done when
- Coins drop, are collected, and survive a reload.
- Each item can be bought once (or three times for health) and its effect is measurable in the lab.
- A first run with every coin source gives between 1,000 and 1,300.

## As built (13 Dec 2026, build step 25: the shop; the coin itself came in step 0)
- **`src/game/shop.js`**: the stock (`STOCK`), `owned`, `priceOf`, `buy` (coins off, saved at once, no refunds), `applyShop`. Bigger health (+20, three times: 150 / 300 / 450), tough hands (200), coin pull (150), long combo (250), thermos (200). The clothes join the list with plan 26.
- **Effects:** bigger health grows `COMBAT.playerHp` itself (at boot and after a buy), so every refill and heal follows it, and the HUD bar is drawn longer (92 px per 100). Tough hands adds 2 to a prop's hits when it's picked up. Coin pull was already read by `coins.js`. Long combo: `game.combo.extra`, 2.7 s instead of 1.7. Thermos: `player.extra`, 20 health above the bar at an area's start (and on a full area restart, not at a checkpoint), drawn as a pale blue block after the bar and taken first by any hit (`player.soak`).
- **The stall** (`menus.js`, screen `shop`): Auntie Lan behind her counter on the left (drawn in the HUD's 240-line pixel style: a striped awning, a sign board, a lit back wall with jars, a steaming pot, a jar of sweets, two swinging lanterns), the stock on the right with the coins she can see, each price (grey when the coins don't reach, OWNED when sold out) and what the chosen item does; "THANK YOU!", "NOT ENOUGH COINS" or "SOLD OUT" after a buy. W/S choose, J (or Enter) buys, Q, I or Escape leave.
- **Where:** on every clear card after NEXT, and on the title after OPTIONS once there are coins or something bought (a fresh save's title is unchanged).
- **Twist check:** "AUNTIE LAN'S STALL" before the ending; in film mode "CRAFT SERVICES", the sign says CRAFT and she wears a blue crew lanyard with a pass.
- **A first run's coins**, worked out from the build (every scene's trail, breakables at 30% × 2, enemies × 3, five named fights at 10, daredevil spots × 20, the six jobs, the toys): **1,211**, inside 1,000 to 1,300.
- **Checked (headless, silent):** `tools/checks/f25` 20 pass: the stall's place on the title and the clear card; Q and Escape leave; the prices; J buys health three times (150, 300, 450), then SOLD OUT; too few coins is grey and refused; film mode's name; after a reload with everything bought, the save holds, 140 health, the thermos's 20 taken first, a stool lasts 5 hits, the combo 2.7 s, coin pull from 2.5 m; with nothing bought the old numbers (100, 1.7 s, no pull); a knockout takes no coins; the 9,999 cap; the first-run estimate.
