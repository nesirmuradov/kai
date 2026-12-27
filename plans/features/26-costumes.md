# 26 — Costumes (idea 30)

**Size:** medium. **Depends on:** plan 25 (shop), plan 08 (gold outfit), plan 01 (the last outfit).

## What it is
Different clothes for Kai. Looks only: no outfit changes how he plays.

## The outfits
- **Street clothes:** what he wears today. Free.
- **Red tracksuit:** 100 coins.
- **Kitchen whites:** chef jacket and hat. 150.
- **Delivery raincoat:** a long yellow coat with a hood down. 200.
- **Kung fu tunic:** dark blue with white cuffs. 250.
- **White dinner jacket:** with a bow tie. 300.
- **Pyjamas and slippers:** 400. The joke one.
- **Lion trousers:** festival trousers and a sash. Reward for beating the Lion with no damage taken (plan 23).
- **Gold outfit:** all 24 seals (plan 08).
- **Stunt gear:** a crew T-shirt, visible knee and elbow pads, and a safety harness. Given by the ending. This is what he was "really" wearing.

## How it works
- Kai's body is drawn in code (`body.js`) with a style table, the same way the thugs and Leung get their looks. An outfit is a new entry: colours, a texture or two, and at most one small add-on (hat, bow tie, hood) of 80 vertices or fewer.
- The skeleton and every animation stay the same.
- Chosen at the stall (plan 25) and from the title menu. The choice is saved and used in every scene, including the reveal, where the outfit is swapped to the stunt gear at "CUT!" as a visual gag, then back.

## Rules and edge cases
- No outfit may change Kai's outline much: the camera is far and the player must always find him. No long capes, nothing wider than his shoulders.
- Every outfit must read against all three areas' colours. Test each on the dark roofs of Area 3 in the rain.
- No outfit may copy a famous film costume closely. In particular, no yellow one-piece with black stripes.
- The hit flash (plan 04) and the wet look (plan 24) must work on every outfit.
- Thugs' looks never change with Kai's.
- An outfit owned in the save but missing in the build (an old save on a new version) falls back to street clothes.
- The dojo (plan 28) uses the chosen outfit.

## Engine work
- `body.js`: the outfit table for Kai.
- `save.js`: `costume`, and owned outfits inside `shop`.
- `menus.js`: a wardrobe list with a turning preview of Kai.

## Twist check
Before the ending the menu page is "CLOTHES". In film mode it's "WARDROBE". The stunt gear must not be visible, listed or hinted at before the ending.

## Done when
- Each outfit shows in the preview and in play in all three areas.
- The choice survives a reload.
- The stunt gear appears in the list only on a save with `finished`.

## As built (13 Dec 2026, build step 27, the last)
- **`src/game/costumes.js`**: the ten outfits (`COSTUMES`), `listed`, `owns`, `priceOf`, `buyCostume`, `wear`, `currentStyle`. Bought ones are saved in `save.shop` as `wear_<id>`, the choice in `save.costume`; the lion trousers in `save.shop.lionTrousers`; the gold outfit with the gold move (all 24 seals); the stunt gear with `finished`. The pyjamas are half price (200) once all six side jobs are done. An outfit the build lacks, or one not owned, is street clothes.
- **`body.js`**: nine new styles built from Kai's (`kaiTrack`, `kaiWhites`, `kaiRaincoat`, `kaiTunic`, `kaiDinner`, `kaiPyjamas`, `kaiLion`, `kaiGold`, `kaiStunt`) and five small add-ons: a chef's hat (41 vertices), the raincoat's skirt and rolled hood (50), a bow tie (8), knee and elbow pads (64), and the harness as orange straps painted on the shirt. None is wider or deeper than street clothes. The tunic and the whites use the frog buttons; the lion trousers the sash.
- **`rig.js`**: `Character.setStyle()` swaps the body and keeps the skeleton and every animation (the turning preview and the reveal use it). New materials share the wet-look tint, and the hit flash works on all of them.
- **Where it's chosen:** CLOTHES at the stall (buying and wearing in one list) and on the title once Kai owns more than his street clothes (wearing only: "BUY IT AT THE STALL"). Kai turns in the middle of the screen in the row's outfit; leaving puts him back in what he wears. In film mode the page is WARDROBE. The stunt gear isn't listed before the ending.
- **The reveal:** at "CUT!" he's in the stunt gear; at the pull back (12 s) he's back in his own outfit.
- **The lion trousers:** Area 1 notes any hurt during the Lion fight (reset on a retry); beaten unhurt, the save gets them and a banner says NEW CLOTHES: LION TROUSERS.
- **Found by the full run:** f00's word test caught "STUNT GEAR"; it's shown only after the ending, so it joins `AFTER_ENDING` (the list that test already lets through).
- **Look checked:** all ten close up on Area 3's dark roofs; each reads against them and apart from the thugs.
- **Checked (headless, silent):** `tools/checks/f26` 20 pass: the list and prices; the stunt gear hidden until the ending; buying only at the stall (100 for the tracksuit, worn at once), refused without the coins; the preview turns and shows the chosen row, and leaving restores him; pyjamas half price; the title row; the fallbacks; CLOTHES and WARDROBE; the lion trousers (and the hurt being noticed); vertices and outline; the hit flash and the wet look on every outfit; thugs unchanged; the raincoat after a reload in Areas 1, 2, 3 and the dojo; the reveal's gag.
