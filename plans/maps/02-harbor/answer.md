## 1. Overview

Area 1 ends at (3, 60, 0), so the scene change keeps E 3 and the northward heading, placing Kai just inside the Golden Dragon at (3, −8, 0.15). Warm dining tables give way to a cold double slide, then a view across the warehouse from the loading bay. The fuse opens both the warehouse shutter and a service door back to the restaurant, closing a loop around the kitchen. Two climbs reach the same moving crane, and freeing Wing drops a permanent ladder beside the boss court. Beyond the court, an unguarded pier edge invites ring-outs before the freight lift to Area 3. Allow 3–4 minutes for the restaurant, 2–3 for the bay, 3–5 for the rescue, 2–3 for the boss and 2–3 for the pier.

## 2. Shapes

Absolute metres. Join adjacent floor faces without seams. Empty space outside the shell is inaccessible except over P1. Use non-climbable exterior walls and disable grabs except on marked lips. Remove an open gate's collider and mesh entirely. Room lids and wall faces are separate render groups. Crates and chair debris lose collision on break.

| id | what | E from | E to | N from | N to | H bottom | H top | climb faces / notes |
|---|---|---|---|---|---|---|---|---|
| D1 | Oak floor | -20 | 10 | -10 | 8 | -0.2 | 0.15 |  |
| D2 | South W | -20 | 1 | -10 | -9.6 | 0.15 | 6 | cutaway |
| D3 | South E | 5 | 10 | -10 | -9.6 | 0.15 | 6 | cutaway |
| D4 | Alley door | 1 | 5 | -10 | -9.6 | 0.15 | 6 | cutaway gate: closes behind Kai |
| D5 | West | -20 | -19.6 | -9.6 | 7.6 | 0.15 | 6 |  |
| D6 | Dining lid | -20 | 10 | -10 | 7.6 | 6 | 6.3 | cutaway |
| D7 | Partition S | 9.6 | 10 | -9.6 | -3 | 0.15 | 6 | cutaway |
| D8 | Partition N | 9.6 | 10 | 3 | 7.6 | 0.15 | 6 | cutaway |
| D9 | Table | -14 | -11 | -6 | -3 | 0.15 | 1.05 |  |
| D10 | Table | -14 | -11 | 1 | 4 | 0.15 | 1.05 |  |
| D11 | Table | 6 | 9 | 4 | 6 | 0.15 | 1.05 |  |
| D12 | Chair | -17 | -16 | 3 | 4 | 0.15 | 1.25 | breakable |
| D13 | Chair | -16 | -15 | 3 | 4 | 0.15 | 1.25 | breakable |
| D14 | Banquette | -19.6 | -17 | 3 | 4 | 0.15 | 2.8 |  |
| D15 | Screen | -15 | -14.5 | 3 | 7.6 | 0.15 | 3 |  |
| D16 | Tea crate | -12 | -10 | -9 | -7 | 0.15 | 1.4 | breakable |
| D17 | Bun crate | 6 | 7 | -8 | -7 | 0.15 | 1.15 | breakable |
| K1 | Tile | 10 | 30 | -10 | 8 | -0.2 | 0.15 |  |
| K2 | South | 10 | 30 | -10 | -9.6 | 0.15 | 6 | cutaway |
| K3 | East | 29.6 | 30 | -9.6 | 7.6 | 0.15 | 6 |  |
| K4 | Kitchen lid | 10 | 30 | -10 | 8 | 6 | 6.3 | cutaway |
| K5 | Steel prep | 12 | 19 | 3.5 | 5.5 | 0.15 | 1 |  |
| K6 | Stove line | 12 | 19 | 5.5 | 7.6 | 0.15 | 1 |  |
| K7 | Exhaust hood | 12 | 19 | 5.5 | 7.6 | 2.95 | 3.35 | cutaway ledge S |
| K8 | Sink | 25 | 29 | 3.5 | 5.5 | 0.15 | 1 |  |
| K9 | Wash station | 12 | 18 | -9 | -7 | 0.15 | 1 |  |
| K10 | North W | 6 | 20 | 7.6 | 8 | 0.15 | 6 | cutaway |
| K11 | Cold shutter | 20 | 26 | 7.6 | 8 | 0.15 | 6 | cutaway gate: four M1 KOs |
| K12 | North E | 26 | 30 | 7.6 | 8 | 0.15 | 6 | cutaway |
| C1 | Freezer floor | 20 | 26 | 8 | 19 | -0.2 | 0.15 |  |
| C2 | West | 20 | 20.4 | 8 | 19 | 0.15 | 5 |  |
| C3 | East | 25.6 | 26 | 8 | 19 | 0.15 | 5 |  |
| C4 | Pipe A | 20.4 | 25.6 | 10 | 10.8 | 1.35 | 5 | cutaway slide gap 1.2 |
| C5 | Pipe B | 20.4 | 25.6 | 15.5 | 16.3 | 1.35 | 5 | cutaway slide gap 1.2 |
| C6 | Cold lid | 20 | 26 | 8 | 19 | 5 | 5.3 | cutaway |
| B1 | Concrete | 6 | 30 | 19 | 34 | -0.2 | 0.15 |  |
| B2 | South W | 6 | 20 | 19 | 19.4 | 0.15 | 9 | cutaway |
| B3 | South E | 26 | 30 | 19 | 19.4 | 0.15 | 9 | cutaway |
| B4 | East | 29.6 | 30 | 19.4 | 33.6 | 0.15 | 9 |  |
| B5 | North | 6 | 30 | 33.6 | 34 | 0.15 | 9 | cutaway |
| B6 | Dock lid | 6 | 30 | 19 | 34 | 9 | 9.3 | cutaway |
| B7 | Oil drum | 27 | 28 | 21 | 22 | 0.15 | 1.35 | breakable |
| B8 | Pallets | 25 | 28 | 30 | 32 | 0.15 | 0.75 |  |
| B9 | Side stack | 7 | 11 | 22 | 26 | 0.15 | 2.8 | ledge E |
| B10 | Catwalk | 6 | 11 | 26 | 30 | 5.3 | 5.6 | cutaway ledge S |
| B11 | Spare crates | 12 | 15 | 31 | 33 | 0.15 | 2.45 |  |
| W1 | Hall floor | -30 | 6 | 8 | 34 | -0.2 | 0.15 |  |
| W2 | South W | -30 | -10 | 7.6 | 8 | 0.15 | 10 | cutaway |
| W3 | Service gate | -10 | -6 | 7.6 | 8 | 0.15 | 10 | cutaway gate: fuse, return to dining |
| W4 | South E | -6 | 6 | 7.6 | 8 | 0.15 | 10 | cutaway |
| W5 | West | -30 | -29.6 | 8 | 33.6 | 0.15 | 10 |  |
| W6 | East S | 5.6 | 6 | 8 | 20 | 0.15 | 10 |  |
| W7 | Freight shutter | 5.6 | 6 | 20 | 31 | 0.15 | 9 | cutaway gate: fuse, both heights |
| W8 | East N | 5.6 | 6 | 31 | 33.6 | 0.15 | 10 |  |
| W9 | North W | -30 | -14 | 33.6 | 34 | 0.15 | 10 | cutaway |
| W10 | Pier gate | -14 | -8 | 33.6 | 34 | 0.15 | 10 | cutaway gate: M4 cleared |
| W11 | North E | -8 | 6 | 33.6 | 34 | 0.15 | 10 | cutaway |
| W12 | Hall lid | -30 | 6 | 8 | 34 | 10 | 10.3 | cutaway |
| W13 | Iron column | -21 | -20 | 10 | 11 | 0.15 | 10 |  |
| W14 | Iron column | -2 | -1 | 10 | 11 | 0.15 | 10 |  |
| W15 | Lockers | -6 | 3 | 32 | 33.6 | 0.15 | 2.25 |  |
| W16 | Cargo base | 0 | 4 | 14 | 18 | 0.15 | 2.75 | ledge S |
| W17 | Cargo tower | 0 | 4 | 18 | 21 | 0.15 | 5.6 | ledge S |
| W18 | Kick W | -29 | -26 | 11 | 19 | 0.15 | 7 |  |
| W19 | Kick E | -23.4 | -21 | 11 | 19 | 0.15 | 8 |  |
| W20 | High beam | -29 | -21 | 19 | 21 | 6.7 | 7 | cutaway |
| W21 | Packing case | -25 | -23 | 23 | 25 | 0.15 | 1.4 | breakable |
| R1 | East run | 0 | 4 | 21 | 26 | 5.3 | 5.6 | cutaway |
| R2 | Departure | -1 | 5.6 | 26 | 30 | 5.3 | 5.6 | cutaway |
| R3 | Shuttle | -5.5 | -2.5 | 26.5 | 29.5 | 5.3 | 5.6 | cutaway moving, east stop |
| R4 | Rescue deck | -26 | -19 | 26 | 32 | 5.3 | 5.6 | cutaway |
| R5 | Cage W | -25 | -24.8 | 27 | 31 | 5.6 | 8.2 | cutaway |
| R6 | Cage N | -24.8 | -21 | 30.8 | 31 | 5.6 | 8.2 | cutaway |
| R7 | Cage S | -24.8 | -21 | 27 | 27.2 | 5.6 | 8.2 | cutaway |
| R8 | Lock panel | -21.2 | -21 | 27.2 | 30.8 | 5.6 | 8.2 | cutaway gate: smash lock |
| R9 | Cage lid | -25 | -21 | 27 | 31 | 8.2 | 8.4 | cutaway |
| P1 | Harbor | -35 | 35 | 34 | 55 | -4 | -2.2 | water trigger |
| P2 | Timber pier | -20 | 20 | 34 | 43 | -0.35 | 0.15 | no rails |
| P3 | Post | -19 | -18 | 35 | 36 | 0.15 | 1 |  |
| P4 | Post | 18 | 19 | 35 | 36 | 0.15 | 1 |  |
| P5 | Post | -19 | -18 | 46 | 47 | 0.15 | 1 |  |
| P6 | Fish case | -16 | -14 | 36 | 38 | 0.15 | 1.6 | breakable |
| P7 | Drum | 8 | 9 | 35 | 36 | 0.15 | 1.3 | breakable |
| P8 | Boat | -27 | -21 | 36 | 45 | -2.6 | 0.15 | fixed |
| P9 | Canvas | -26 | -22 | 39 | 41 | 0.95 | 1.15 | bounce cutaway |
| P10 | Wheelhouse | -26 | -22 | 41.5 | 44.5 | 0.15 | 3.15 |  |
| P11 | Crane base | 13 | 17 | 37 | 41 | 0.15 | 2.65 | ledge S |
| P12 | Crane mast | 13 | 17 | 41 | 45 | 0.15 | 7.65 |  |
| P13 | Crane jib | 17 | 24 | 42 | 44 | 7.3 | 7.65 | cutaway |
| P14 | Piling A | -12 | -9 | 47 | 50 | -3 | -0.8 |  |
| P15 | Piling B | -12 | -9 | 50 | 53 | -3 | -1.75 |  |
| P21 | West apron | -20 | 2 | 43 | 47 | -0.35 | 0.15 | no rails |
| P22 | East apron | 7 | 20 | 43 | 47 | -0.35 | 0.15 | no rails |
| P16 | Lift pad | 2 | 7 | 43 | 47 | -0.1 | 0.15 | gate: Reel 2 |
| P17 | Lift back | 2 | 7 | 46.7 | 47 | 0.15 | 4 |  |
| P18 | Lift W | 2 | 2.3 | 43 | 46.7 | 0.15 | 4 |  |
| P19 | Lift E | 6.7 | 7 | 43 | 46.7 | 0.15 | 4 |  |
| P20 | Lift lid | 2 | 7 | 43 | 47 | 4 | 4.3 | cutaway |

## 3. Ladders

| id | E | N | bottom H | top H | which face (S/E/W) | from → to |
|---|---|---|---|---|---|---|
| L1 | -20 | 26 | 0.15 | 5.6 | S | W1 ↔ R4 after lock |
| L2 | 15 | 41 | 2.65 | 7.65 | S | P11 → P12 |

## 4. Moving crane

R3 is a 3 × 3 × 0.30 m platform. Coordinates track the center of its top face. Travel west from (−4, 28, 5.6) to (−16, 28, 5.6) at 2 m/s, then reverse. At the west stop its E span is −17.5…−14.5. N remains 26.5…29.5.

| Cycle time (s) | Motion | Transfer |
|---|---|---|
| 0–2 | Hold east | R2 west lip −1 → R3 east lip −2.5 |
| 2–8 | Travel west | Carry standing player by platform displacement |
| 8–10 | Hold west | R3 west lip −17.5 → R4 east lip −19 |
| 10–16 | Travel east | Repeat from 0 |

One crossing takes 6 s in motion, 8 s including the starting dwell. A full cycle takes 16 s. Both transfers are level 1.5 m jumps at N 28. Light the docking edge during each pause. On a miss, the ground is dry. Recover via W16 or B9.

## 5. Points

H is the supporting surface except for F and Q, which are hit centers. Wing stands inside R5–R8 at (−23, 29, 5.6). Use the three save points in ascending order only.

| id | kind | E | N | H | notes |
|---|---|---|---|---|---|
| A | start | 3 | -8 | 0.15 | Face north from D4 with Reel 1 |
| CP1 | checkpoint | 3 | -8 | 0.15 | Initial save |
| CP2 | checkpoint | 18 | 27 | 0.15 | Save on fuse break |
| CP3 | checkpoint | -3 | 23 | 0.15 | First hall entry after fuse, including upper crossing |
| T1 | thug | -6 | 2 | 0.15 | Dining, close from west |
| T2 | thug | 2 | -2 | 0.15 | Dining, flank |
| T3 | thug | 15 | 1 | 0.15 | Kitchen, guard counter |
| T4 | suit | 21 | -4 | 0.15 | Kitchen, blocks first punch |
| T5 | thug | 14 | 25 | 0.15 | Bay, approach west |
| T6 | suit | 20 | 29 | 0.15 | Bay, circle north |
| T7 | thug | 22 | 22 | 0.15 | Bay, chase |
| T8 | suit | -15 | 21 | 0.15 | Hall, intercept |
| T9 | thug | -7 | 16 | 0.15 | Hall, flank |
| T10 | suit | -9 | 44 | 0.15 | Pier, defend north edge |
| T11 | thug | -3 | 40 | 0.15 | Pier, push west |
| V1 | twin boss | -16 | 15 | 0.15 | M4 Twin A |
| V2 | twin boss | -6 | 21 | 0.15 | M4 Twin B |
| V3 | bruiser | -11 | 18 | 0.15 | M4 Iron Vest, holds center |
| S1 | seal | -17 | 6 | 0.15 | Easy · chair alcove |
| S2 | seal | 14 | 6.5 | 3.35 | Easy · exhaust hood |
| S3 | seal | 10 | 29 | 5.6 | Medium · loading catwalk |
| S4 | seal | 3 | 19.5 | 5.6 | Medium · tower |
| S5 | seal | -25 | 20 | 7 | Hard · high beam |
| S6 | seal | -24 | 43 | 3.15 | Hard · boat bounce |
| S7 | seal | 22.5 | 43 | 7.65 | Medium · jib |
| S8 | seal | -10.5 | 52 | -1.75 | Medium · pilings |
| H1 | bun | 6.5 | -7.5 | 0.15 | Break D17 |
| H2 | bun | 27.5 | 21.5 | 0.15 | Break B7 |
| H3 | bun | 1 | 16 | 2.75 | On W16 |
| H4 | bun | -15 | 37 | 0.15 | Break P6 |
| U1 | prop | 5 | -4 | 0.15 | Stool, 3 heavy hits |
| U2 | prop | 8 | 2 | 0.15 | Clay pot, 3 heavy hits |
| F | fuse box | 17 | 33.6 | 1.3 | B5 south face, hit from N 33 after M1 |
| Q | cage | -21 | 29 | 6.65 | Lock on R8 east face, stand at E −20.5 |
| L | kick-down ladder | -20 | 26 | 5.6 | Wing deploys L1 |
| Z | exit lift | 4.5 | 45 | 0.15 | Ride to Area 3 with Reel 2 |

| Clear floor | E | N | size | occupants |
|---|---|---|---|---|
| Dining | -9…3 | -6…5 | 12 × 11 | T1–2 |
| Kitchen | 12…24 | -6…3 | 12 × 9 | T3–4 |
| Loading | 13…24 | 21…30 | 11 × 9 | T5–7 |
| Hall | -19…-3 | 12…24 | 16 × 12 | T8–9, later V1–3 |
| Pier | -13…-1 | 36…47 | 12 × 11 | T10–11 |

Queue groups in table order, with only one active group. Trigger on entering the room, including a player already there when the previous group clears. Enforce a global cap of three. A live guard group keeps its local objective inactive, with remaining foes marked. T1–4 open K11, T5–7 leave F usable and T8–9 leave Q usable. If entering above the hall, prompt a floor clear before climbing. Suits block the opening punch. Track ring-outs as KOs.

On lock break Wing releases L1 and exits the encounter. Spawn V1–3 immediately but wait for Kai on the floor. The last boss KO drops Film Reel #2 at that KO and opens W10. The lift needs the reel. Pier opponents can be bypassed. Persist opened gates, ladder, collected items, defeated actors and reel position through water resets. On CP3 respawn during M4, reset living bosses to their marks with a brief engagement delay.

## 6. Routes

Gap means edge separation, independent of walk or ride distance. ΔH is signed in metres. Coordinates are (E, N). For a grab, approach the wall on the named face. Keep the two slides separate.

### Main path

| from → to | move | ΔH | gap |
|---|---|---|---|
| A → (−3, 0), clear dining → (10, 0) through 6 m opening | walk | 0 | 0 |
| Kitchen → (19, 0), clear second pair → (23, 9.5) via K11 | walk | 0 | 0 |
| C4 south → (23, 11.4) | slide | 0 | 0 |
| Stand and run → (23, 15) | walk | 0 | 0 |
| C5 south → (23, 17) | slide | 0 | 0 |
| Bay → (18, 25), clear trio → (17, 33), smash F | walk | 0 | 0 |
| F → CP2 → (12, 21) → (4.8, 21) through W7 → (4.8, 23) → CP3 | walk | 0 | 0 |
| Clear hall → (−2, 12) → (2, 13) | walk | 0 | 0 |
| W1 → W16 south lip | ledge grab | +2.6 | 0 |
| W16 → W17 south lip | ledge grab | +2.85 | 0 |
| W17 → R1 → R2 at (−0.5, 28) | walk | 0 | 0 |
| R2 → R3 at east stop | jump | 0 | 1.5 |
| R3 east → west stop | ride crane | 0 | 0 |
| R3 → R4 at west stop | jump | 0 | 1.5 |
| R4 → (−20.5, 29), smash Q → L1 | walk | 0 | 0 |
| R4 → W1 via L1 | ladder | -5.45 | 0 |
| L1 → (−11, 18), beat trio and take reel → W10 at E −11 | walk | 0 | 0 |
| Pier → (−7, 40), ring out guards → (4.5, 40) → Z | walk | 0 | 0 |

### Return loop and alternate ascent

| from → to | move | ΔH | gap |
|---|---|---|---|
| CP3 → (−8, 10) → W3 → dining at (−8, 0) | walk | 0 | 0 |
| Dining → kitchen → C4 approach | walk | 0 | 0 |
| Through C4 | slide | 0 | 0 |
| Run to C5 | walk | 0 | 0 |
| Through C5 | slide | 0 | 0 |
| C5 → bay | walk | 0 | 0 |
| Bay → (11.5, 24) → B9 east lip | ledge grab | +2.65 | 0 |
| B9 → B10 south lip | ledge grab | +2.8 | 0 |
| B10 → R2 across W7 threshold at N 28 | jump | 0 | 0.4 |
| Separate return after rescue, W1 → R4 via L1 | ladder | +5.45 | 0 |

### Golden Seals

| from → to | move | ΔH | gap |
|---|---|---|---|
| 1 · Dining center → (−16, 0) → (−16, 2), break D12–13 → alcove | walk | 0 | 0 |
| 2 · Kitchen center → (14, 3) → K5 | jump | +0.85 | 0 |
| K5 → K7 south lip | ledge grab | +2.35 | 0 |
| 3 · Bay floor at (11.5, 24) → B9 | ledge grab | +2.65 | 0 |
| B9 → B10 → east end | ledge grab | +2.8 | 0 |
| 4 · Hall at (2, 13) → W16 past H3 | ledge grab | +2.6 | 0 |
| W16 → W17, turn east on top | ledge grab | +2.85 | 0 |
| 5 · Hall → (−19.5, 9.5) → (−24.7, 9.5) → shaft | walk | 0 | 0 |
| W18 E ↔ W19 W → finish west atop W18 | wall kick | +6.85 | 2.6 |
| W18 → W20 at E −27 | walk | 0 | 0 |
| 6 · Pier → west edge at N 38.5 → P8 | jump | 0 | 1 |
| Boat deck → P9 moving north at E −24 | jump | +1 | 0 |
| P9 → P10 at (−24, 42.2) | bounce | +2 | 0.5 |
| 7 · Pier → (15, 36.5) → P11 south | ledge grab | +2.5 | 0 |
| P11 → P12 via L2 | ladder | +5 | 0 |
| P12 → P13 east at N 43 | walk | 0 | 0 |
| 8 · Pier at (−10.5, 47) → P14 | drop | -0.95 | 0 |
| P14 → P15 | drop | -0.95 | 0 |
| P15 → P14 | jump | +0.95 | 0 |
| P14 → P21 | jump | +0.95 | 0 |


Return from S6 by dropping east to the boat's 1 m side strip (−3 m, gap 0, stagger), then jump east to the timber at N 43 (ΔH 0, gap 1). Return from S7 along the jib and ladder, then drop onto the pier from P11 (−2.5 m, gap 0). On land, drops from S2–5 can stagger without damage. Falling to H −2.2 in open water returns Kai to CP3.

## 7. Camera check

Keep the camera south at the supplied offset. Use room-volume visibility plus a camera-to-head and camera-to-feet test. Fade an intersecting mesh even if the camera starts inside it. Preserve collision and the surface supporting Kai. Pre-hide adjoining shells at doorways.

- **Dining and kitchen.** Hide D2–4, D6, K2 and K4 inside. Fade D7–8 at the crossing and D14–15 behind the chairs. Cut K7 when on the stove underneath. Keep its lip visible during the climb. Hide the dining lid and both sides of the entry even when looking through W3.
- **Cold store.** Cut K10–12 and C6. C4 and C5 fade independently on each slide, leaving a floor stripe under each pipe. Hide the kitchen shell behind the camera.
- **Loading.** Cut B2–3 and B6, plus the freezer shell on entry. Fade B9 and cut B10 below it. Hide W7 on release at both levels.
- **Warehouse.** Hide W2–4 and W12. Cut W20 and R1–4 from below. Fade W13–19 and W21 individually when south of the player. Keep only the landing outline of an occluding rafter during a jump. Hide R7 and R9 at the cage, fading R5–6 and R8 when needed. Preserve the lock marker. Never hide R3 beneath a rider.
- **Pier.** Cut W9–11 and B5 looking back through the shoreline. Suppress both indoor lids beyond N 34. Fade the mast, wheelhouse, moorings and crates behind Kai. Cut P9, P13 and P20 underneath. The lift is open to the south. Keep the water visible around the piling edges.

## 8. Self-check

- All planned flat jumps are 0.4–1.5 m across, within 2.4 m. Upward jumps rise 0.85–1 m on adjoining surfaces. Ledge grabs rise 2.35–2.85 m and face south or east. Both ladder faces are south. The kick shaft is 2.6 m wide, with about five 1.4 m impulses needed to reach the lower lip. Test the final kick and mantle in engine.
- Pipe clearance is 1.35 − 0.15 = 1.20 m. The 4.7 m clear stretch between pipes allows a second run. Verify actual slide recovery and steering. Hood headroom over K6 is 1.95 m. The unbroken hood climb starts on K5.
- From canopy contact at (−24, 39.4), the wheelhouse target is 2.8 m away and 2 m higher. Verify bounce steering and the 1 m side landing strip against the live capsule. The low piling sits 0.45 m above water.
- Both crane gaps are 1.5 m at rest. The moving deck stays clear of the fight floor and has 4.4 m overhead clearance. Test jump timing, platform carry and release velocity at both stops.
- Boss court measures 16 × 12 m. Five clear rectangles meet the minimum. Eleven regular opponents plus three bosses, eight seals (2 easy, 4 medium, 2 hard), four buns, two props and three saves. The 12–18 minute estimate needs a first-play timing pass. The lift transitions scenes, so Area 3 travel height is unspecified.
