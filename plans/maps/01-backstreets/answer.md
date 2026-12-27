## 1. Overview

A flashing cinema sign pulls Kai west for a two-on-one tutorial, then striped cloth leads him back east over the tea shop to the market. Winning there opens both the north shutter and the old alley return, making a street → roof walk → market → yard → red gate circuit. The shipping yard occupies N 27–60, entirely beyond the retained wall. A low container leads to a clockwise sequence of roof challenges west of the boss court, ending at the red relay and a permanent descent ladder. Budget 2–3 minutes for the plaza, 3–4 for the market, 4–5 for the yard and roofs and 3–4 for the boss and exit, pending playtests.

## 2. Shapes

Use metres and absolute elevations. Each solid includes its roof. Floor slabs are support surfaces, clipped under solid footprints at build time. An asterisk marks a proxy for an unspecified dimension or placement. Preserve the live prefab wherever it differs, including all three original ladders. X23 and X24 leave a 3 m open sky passage. Use world bounds for invisible edge stops except at Z. Only tagged edges are grabbable.

| id | what | E from | E to | N from | N to | H bottom | H top | climb faces / notes |
|---|---|---|---|---|---|---|---|---|
| X01 | Road | -26 | 26 | -10.5 | -2.2 | -0.2 | 0 | existing ·  |
| X02 | Pavement | -26 | 26 | -2.2 | 1 | 0 | 0.15 | existing · * |
| X03 | Barrier | -21 | -18 | -9 | -8.5 | 0 | 1 | existing · * |
| X04 | Barrier | 11 | 14 | -6 | -5.5 | 0 | 1 | existing · * |
| X05 | Tenement | -15.5 | -3.5 | 1 | 13 | 0 | 9.75 | existing ·  |
| X06 | Landing | -14 | -5 | -0.35 | 1 | 3.15 | 3.3 | existing · * cutaway |
| X07 | Landing | -14 | -5 | -0.35 | 1 | 6.35 | 6.5 | existing · * cutaway |
| X08 | Rear block | -15.5 | -3.5 | 13 | 23 | 0 | 6.2 | existing ·  |
| X09 | Gate W | -3.4 | -2.9 | 1.45 | 1.95 | 0.15 | 4.55 | existing · * |
| X10 | Gate E | 0.9 | 1.4 | 1.45 | 1.95 | 0.15 | 4.55 | existing · * |
| X11 | Gate roof | -3.5 | 1.5 | 1 | 2.4 | 4.55 | 5 | existing · * cutaway |
| X12 | Alley | -3.5 | 15 | 1 | 23 | 0 | 0.15 | existing ·  |
| X13 | Tea shop | 1.5 | 13 | 1 | 7 | 0 | 3.75 | existing ·  |
| X14 | Stair hut | 2.4 | 4.6 | 4.6 | 6.6 | 3.75 | 6.05 | existing · ledge S |
| X15 | Tank | 10.2 | 12 | 4.6 | 6.4 | 3.75 | 5.85 | existing · * |
| X16 | Tea cloth | 2.5 | 8.6 | -1.3 | 1 | 2.2 | 2.3 | existing · * bounce cutaway |
| X17 | Fruit | 3 | 5.2 | -2.05 | -1.35 | 0.15 | 1.45 | existing ·  |
| X18 | Corner | 13 | 17 | 1 | 9 | 0 | 8.4 | existing ·  |
| X19 | Freight | 3.4 | 9.6 | 15.8 | 18.2 | 0.15 | 2.75 | existing · ledge S |
| X20 | Annex | 2 | 12 | 19.6 | 23 | 0.15 | 5 | existing · ledge S |
| X21 | Shed | -3.4 | 0.6 | 18.2 | 21.8 | 0.15 | 2.5 | existing · ledge S |
| X22 | Mesh | 14.9 | 15.1 | 9 | 23 | 0.15 | 3.75 | existing · * cutaway |
| X23 | Wall W | -15.5 | 12 | 23 | 27 | 0 | 11 | existing · retained |
| X24 | Wall E | 15 | 18 | 23 | 27 | 0 | 11 | existing · retained |
| P1 | Kerb | -40 | 40 | -11 | -10.5 | 0 | 0.35 |  |
| P2 | West road | -40 | -26 | -10.5 | -2.2 | -0.2 | 0 |  |
| P3 | East road | 26 | 40 | -10.5 | -2.2 | -0.2 | 0 |  |
| P4 | West walk | -40 | -26 | -2.2 | 1 | 0 | 0.15 |  |
| P5 | East walk | 26 | 40 | -2.2 | 1 | 0 | 0.15 |  |
| P6 | Cinema | -40 | -15.5 | 1 | 27 | 0 | 12 |  |
| P7 | Ticket booth | -39 | -36 | -2 | 1 | 0.15 | 2.4 | ledge S |
| P8 | Bun crate | -19 | -18 | -4 | -3 | 0 | 1 | breakable |
| P9 | East arcade | 31 | 40 | 1 | 6 | 0 | 7 |  |
| M1 | Market | 15 | 40 | 1 | 27 | 0 | 0.15 |  |
| M2 | Catwalk | 6 | 9 | 7 | 12 | 3.6 | 3.9 | cutaway |
| M3 | Catwalk | 9 | 19 | 9.5 | 12 | 3.75 | 3.9 | cutaway |
| M4 | Unloading deck | 19 | 21 | 9.5 | 12 | 0.15 | 2.05 | ledge E |
| M5 | Noodles | 18 | 22 | 13 | 16 | 0.15 | 2.55 |  |
| M6 | Tea | 27 | 31 | 1 | 10 | 0.15 | 2.65 |  |
| M7 | Fish | 17 | 21 | 3 | 8 | 0.15 | 2.45 |  |
| M8 | Stock | 27 | 30 | 10 | 11 | 0.15 | 2.6 |  |
| M9 | Lanterns | 21 | 27 | 5 | 5.2 | 3.4 | 3.85 | cutaway |
| M10 | Lanterns | 22 | 27 | 13 | 13.2 | 3.6 | 4 | cutaway |
| M11 | Barrel | 26 | 26.8 | 7 | 7.8 | 0.15 | 1.15 |  |
| M12 | Crate | 21 | 22 | 4 | 5 | 0.15 | 1.25 |  |
| M13 | Barrel | 18 | 18.8 | 17 | 17.8 | 0.15 | 1.15 |  |
| M14 | Duct | 31 | 33 | 11 | 14 | 1.35 | 4.8 | slide gap 1.2 cutaway |
| M15 | Cold store | 30 | 40 | 14 | 26 | 0.15 | 6 |  |
| M16 | Ice house | 31 | 40 | 6 | 11 | 0.15 | 5 |  |
| M17 | End wall | 39.5 | 40 | 11 | 14 | 0.15 | 5 |  |
| M18 | Gate W | 18 | 22 | 26 | 27 | 0.15 | 6 |  |
| M19 | Gate E | 27 | 40 | 26 | 27 | 0.15 | 6 |  |
| M20 | Market gate | 22 | 27 | 26 | 27 | 0.15 | 5 | retract below floor after mission 2 |
| M21 | Return gate | 12 | 15 | 23 | 23.4 | 0.15 | 6 | retract below floor after mission 2 |
| M22 | Passage | 12 | 15 | 23 | 27 | 0 | 0.15 |  |
| Y1 | Yard | -40 | 40 | 27 | 60 | -0.2 | 0 |  |
| Y2 | Entry container | -19 | -12 | 30 | 33 | 0 | 2.6 | ledge E |
| Y3 | Blue container | 13 | 19 | 36 | 39 | 0 | 2.6 | ledge S |
| Y4 | Gold container | 13 | 19 | 39 | 42 | 0 | 5.2 | ledge S |
| Y5 | Kick W | 24 | 27 | 38 | 45 | 0 | 6 |  |
| Y6 | Kick E | 29.6 | 33 | 38 | 45 | 0 | 7.2 |  |
| Y7 | Bun crate | 10 | 11 | 37 | 38 | 0 | 1 | breakable |
| Y8 | Crate | -10 | -9 | 43 | 44 | 0 | 1.2 |  |
| Y9 | Crate | 5 | 6 | 47 | 48 | 0 | 1.2 |  |
| Y10 | Warehouse | -10 | 0 | 54 | 60 | 0 | 9 |  |
| Y11 | Wharf store | 6 | 40 | 54 | 60 | 0 | 8 |  |
| Y12 | Harbor gate | 0 | 6 | 59 | 60 | 0 | 6 | retract on boss clear |
| R1 | South roof | -22 | -12 | 33 | 39 | 0 | 6.4 | L4 |
| R2 | West roof | -35 | -24 | 33 | 40 | 0 | 6.4 |  |
| R3 | Dye cloth | -33 | -28 | 40 | 42 | 6.9 | 7.1 | bounce cutaway |
| R4 | North roof | -36 | -26 | 43 | 54 | 0 | 9.1 |  |
| R5 | Lift house | -35 | -32 | 50 | 53 | 9.1 | 11.6 | ledge S |
| R6 | Radio roof | -26 | -12 | 46 | 54 | 0 | 11.3 | ledge W |
| R7 | Relay roof | -20 | -12 | 40.8 | 44 | 0 | 10.4 | L5 |

## 3. Ladders

| id | E | N | bottom H | top H | which face (S/E/W) | from → to |
|---|---|---|---|---|---|---|
| L1 | -12 | -0.35 | 0.15 | 3.3 | S | Pavement → X06 * |
| L2 | -7 | -0.35 | 3.3 | 6.5 | S | X06 → X07 * |
| L3 | -10 | 1 | 6.5 | 9.75 | S | X07 → X05 * |
| L4 | -16 | 33 | 2.6 | 6.4 | S | Y2 → R1 |
| L5 | -12 | 42 | 0 | 10.4 | E | Y1 ↔ R7 after relay |

## 4. Points

| id | kind | E | N | H | notes |
|---|---|---|---|---|---|
| A | start | -0.9 | -1.3 | 0.15 | North, light the cinema sign to draw attention west |
| C1 | checkpoint | -0.9 | -1.3 | 0.15 | Initial save |
| C2 | checkpoint | 24 | 20 | 0.15 | Save on market clear |
| C3 | checkpoint | 24 | 28 | 0 | Save on first crossing after M2, preserve relay and boss flags |
| T1 | thug | -29 | -4 | 0 | M1 approach from north |
| T2 | thug | -24 | -8 | 0 | M1 flank after first hit |
| T3 | thug | 23 | 23 | 0.15 | M2 advance |
| T4 | thug | 28 | 21 | 0.15 | M2 circle east |
| T5 | thug | 26 | 18 | 0.15 | M2 close from behind |
| T6 | thug | 4 | 33 | 0 | M3 yard sentry |
| T7 | thug | -2 | 36 | 0 | M3 yard sentry |
| T8 | thug | -6 | 33 | 0 | M3 yard sentry |
| T9 | thug | -5 | 43 | 0 | M4 west helper |
| T10 | thug | 6 | 42 | 0 | M4 east helper |
| B | bruiser | 1 | 40 | 0 | M4 Iron Vest Bruiser, drop Film Reel #1 at defeat position |
| S1 | seal | -37.5 | -0.5 | 2.4 | Easy · booth |
| S2 | seal | -6 | 11 | 9.75 | Medium · fire escape |
| S3 | seal | 7 | 5 | 3.75 | Easy · tea bounce |
| S4 | seal | 5 | 21 | 5 | Medium · annex |
| S5 | seal | 37 | 12.5 | 0.15 | Medium · duct |
| S6 | seal | 17 | 41 | 5.2 | Medium · double freight |
| S7 | seal | 25.5 | 43 | 6 | Hard · shaft |
| S8 | seal | -33.5 | 51.5 | 11.6 | Hard · lift house |
| D1 | bun | -18.5 | -3.5 | 0 | P8 on break |
| D2 | bun | 10.5 | 37.5 | 0 | Y7 on break |
| D3 | bun | 34.5 | 12.5 | 0.15 | Slide nook |
| D4 | bun | -28 | 48 | 9.1 | Roof recovery |
| Q | relay | -16 | 42.5 | 10.4 | Smash in M3 to deploy L5 and spawn M4 |
| G1 | gate | 24.5 | 26.5 | 0.15 | Market shutter M20 |
| G2 | gate | 13.5 | 23.2 | 0.15 | Return shutter M21 |
| G3 | gate | 3 | 59.5 | 0 | Harbor shutter Y12 |
| K | kick-down ladder | -12 | 42 | 10.4 | Auto-release L5 on relay break |
| Z | exit | 3 | 60 | 0 | Harbor load trigger with reel |

H denotes the supporting surface. Use point actors for pickups and the relay. The relay has a hit trigger, no solid box. Lock encounters in order even if Kai explores early. Save cleared groups permanently and never downgrade a checkpoint on a return visit.

- M1 triggers inside E −31…−22, N −10.4…−2.3 (9 × 8.1). T1–2 teach spacing. After both fall, illuminate the tea awning.
- M2 triggers inside E 21…30, N 16.5…25.5 (9 × 9) after M1. T3–5 unlock G1 and G2 together. From G1 walk west at N 28.5 to E 13.5, then south through G2, west at N 14 and south at E −1 through the paifang. Both thresholds step 0.15 or less.
- M3 places T6–8 in E −8…8, N 31…39 (16 × 8) on yard entry. Clear them to arm Q. If bypassed, mark the sentries on the HUD. Retire defeated actors before spawning the next group.
- M4 uses E −8…8, N 34…46 (16 × 12), with cover outside the clear rectangle. Spawn on relay smash, hold until Kai descends. Defeating B opens G3 and drops the reel. Keep the two remaining helpers active if alive. Require the reel at Z and restore any uncollected drop on reload.

## 5. Routes

Gap is clear edge separation in metres, not walking distance. Heights are signed changes. Use the listed coordinates as approach lines, then move inside each landing before turning. A drop starts at the lip. Step changes are included in walks.

### Main route

| from → to | move | ΔH | gap |
|---|---|---|---|
| A → road at E −1 | walk | -0.15 | 0 |
| Road → M1 at (−26, −6), beat pair → (4, −3) | walk | 0 | 0 |
| Road → X02 alongside fruit at (2.4, −1.7) | walk | +0.15 | 0 |
| X02 → X17 from west | jump | +1.3 | 0 |
| X17 → X16 at E 4.5 | jump | +0.85 | 0.05 |
| X16 → X13, land (5, 1.9) | bounce | +1.45 | 0 |
| X13 → M2 catwalk at E 7.5 | walk | +0.15 | 0 |
| M2 → M3 catwalk east at N 11 | walk | 0 | 0 |
| M3 → M4 deck | drop | -1.85 | 0 |
| M4 → M1 market floor east | drop | -1.9 | 0 |
| (23, 11) → C2, beat trio → G1 north | walk | 0 | 0 |
| G1 → C3 | walk | -0.15 | 0 |
| C3 → (0, 30) → sentries → (−11, 31.5) | walk | 0 | 0 |
| Y1 → Y2 east face | ledge grab | +2.6 | 0 |
| Y2 → R1 via L4 | ladder | +3.8 | 0 |
| R1 → R2 west at N 36 | jump | 0 | 2 |
| R2 → R3 north at E −30 | jump | +0.7 | 0 |
| R3 → R4 land (−30, 43.6) | bounce | +2 | 1 |
| R4 → R6 east at N 48 | ledge grab | +2.2 | 0 |
| R6 → R7 south at E −16, smash Q | jump | -0.9 | 2 |
| R7 → Y1 via L5 | ladder | -10.4 | 0 |
| L5 → B court, win and collect → (3, 50) → G3 → Z | walk | 0 | 0 |

For a ground approach, walk from X02 east along N −1 to E 24, then north to C2 (ΔH 0, gap 0). For another roof lap drop south from R7 to R1 at E −16 with a running jump (ΔH −4, gap 1.8, stagger). Missed jumps return to L4 via the open ground lanes. Escape the R1/R7 slot east and the R2/R4 slot west.

### Seal branches

Start from the named junction on the main path unless another branch is specified. Picks are on the final surface.

| from → to | move | ΔH | gap |
|---|---|---|---|
| 1 · M1 road fight → (−37.5, −2.5) on P2 | walk | 0 | 0 |
| P2 → P7 south lip | ledge grab | +2.4 | 0 |
| 2 · A → L1 foot | walk | 0 | 0 |
| L1 → X06 | ladder | +3.15 | 0 |
| X06 → X07 via L2 | ladder | +3.2 | 0 |
| X07 → X05 via L3 | ladder | +3.25 | 0 |
| X05 → northeast corner | walk | 0 | 0 |
| 3 · X17 → X16 as above | jump | +0.85 | 0.05 |
| X16 → X13 | bounce | +1.45 | 0 |
| X13 → between hut and tank | walk | 0 | 0 |
| 4 · A → red gate → (−1, 14) → (5, 15.4) | walk | 0 | 0 |
| X12 → X19 south edge | ledge grab | +2.6 | 0 |
| X19 → X20 south edge at E 5 | ledge grab | +2.25 | 1.4 |
| 5 · C2 → (25, 12.5) → (30.5, 12.5) | walk | 0 | 0 |
| West mouth → east mouth under M14 | slide | 0 | 0 |
| East mouth → D3 → S5 | walk | 0 | 0 |
| 6 · C3 → (16, 35) | walk | 0 | 0 |
| Y1 → Y3 south lip | ledge grab | +2.6 | 0 |
| Y3 → Y4 south lip | ledge grab | +2.6 | 0 |
| 7 · C3 → (28.3, 41) | walk | 0 | 0 |
| Y5 E ↔ Y6 W → top of Y5, finish west | wall kick | +6 | 2.6 |
| 8 · R4 bounce landing → (−33.5, 49.5) | walk | 0 | 0 |
| R4 → R5 south lip | ledge grab | +2.5 | 0 |


## 6. Camera check

Keep the camera south. For any solid intersecting the camera-to-head or camera-to-feet segment, fade the render mesh locally to 10% opacity, including when the camera starts inside it. Keep collision and the current support surface. Restore opacity after 0.2 s clear. Test these cases separately.

- On the street hide X06, X07, X11 and X16 overhead independently. Fade gate posts at the crossing. Keep the cloth visible during approach and takeoff.
- North of X13 and X18 fade those buildings, hut and tank. Hide M2–3 under the deck and fade X22 as the player crosses it. Fade X05 from the rear block, X19 and X21 on their far sides and X20 at the passage.
- Cut away M9, M10 and M14 on entry. Fade the booth, unloading deck, stalls and cold stores immediately behind Kai, especially M16 during the slide. Suppress the translucent shutter mesh completely when open.
- At N 27–35 the cinema, X23–24 and M18–19 can fill the frame. Apply the same fade even during combat. Keep the floor markings and enemy silhouettes visible.
- In the yard fade containers, crates, the two kick walls and roof blocks south of any ground lane. At roof level check R1 from R7, R7 from R6, R2 and R3 from R4 and R5 from behind. Hide R3 underneath. Keep both shaft contact edges outlined. The exit approach is open to the south.

## 7. Self-check

- The largest upward jump is 1.30 m. The only rising jump over air is the supplied 0.05 m fruit-to-cloth seam. Same-height and descending jumps span at most 2 m. The optional lap lands 4 m down and staggers. Main drops are 1.85 and 1.90 m.
- Grabs rise 2.2–2.6 m on S, E or W faces. X19 → X20 uses the supplied 1.4 m approach gap. The engine's airborne catch reach and combined upward/forward jump curve were not specified. Test both this catch and the fruit seam with the actual capsule. Center the fruit landing at N −1.70, with only 0.025 m nominal clearance per side.
- Tea bounce rises 1.45 m and roof bounce rises 2 m. Target cloth contacts (4.5, −1) and (−30, 40.4), respectively, for about 2.94 and 3.20 m travel. Use forward input on first contact.
- Shaft width is 2.6 m. The 6 m ascent is cumulative, roughly five impulses, with the final kick from Y6. Verify momentum, repeated kicks and lip clearance. M14 bottom 1.35 minus floor 0.15 gives 1.20 m. Verify a slide carries the capsule through 2 m and can restart from either side.
- Eight seals (2 easy, 4 medium, 2 hard), four buns, three checkpoints, ten ordinary fighters and one boss. No wave exceeds three. Time estimates include learning and exploration. Verify pacing, occlusion and collision in the live build. The illustration is keyed to the tables, with stacked items seen from above.
