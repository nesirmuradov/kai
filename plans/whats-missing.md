# What's missing (13 Dec 2026)

A list of what the game still lacks after the 28 plans: music, mocap, sound and a few open questions.
Every item says where it goes, so you can drop the file in and it gets picked up.

## Music

The game has six tracks of yours in `assets/music/`: title (60 s), backstreets, harbor and rooftops (120 s each), boss (90 s) and wrap (60 s).

**Missing, and already wired** (drop the file in and it plays; until then that moment is silent or borrows another track):

1. **`morning.mp3`**, the sunrise after the final blow on Leung. The game already asks for it, but there's no file, so that moment is silent. A calm, hopeful 30 to 60 s cue.

**Missing, and borrowing another track today** (each needs a file plus one line of code from me to switch over):

2. **The car chase:** plays `boss`. It wants its own fast driving track (130 to 140 BPM, 90 to 120 s loop).
3. **The train-top fight:** plays `boss`. It wants its own wind-and-rails track.
4. **Each named fight:** the Lion, the Twins, the Head Chef and Master Leung all share `boss`. At least Leung's final duel in the rain deserves its own theme.
5. **The ending and credits:** `wrap` is 60 s and plays once, but the reveal and credits run 70 s. So the last 10 s are silent. Either a 70 to 90 s ending track, or a separate credits song after the reveal.
6. **The dojo:** plays `backstreets`. It wants a light training-gym loop, and maybe a tenser one for survival waves.
7. **Auntie Lan's stall and the clothes screen:** no music of their own (whatever was playing carries on). A short, warm shop loop would help.
8. **Area clear sting:** the clear card has no short "you did it" cue of its own (5 to 8 s).

## Mocap (Mixamo clips)

The 22 base moves all have real clips. These are the gaps, where a move borrows another clip or is posed by code. Save the file into `games/mocaps/` with a name containing the words in the "save as" column, and the game picks it up by name.

**Wired already (a stand-in plays until the clip comes):**

| Move | Today | Search Mixamo for | Save as (contains) |
|---|---|---|---|
| Rising kick (seal move) | the kick, sped up | "flip kick", "rising kick" | `Rising Kick` |
| Spin kick (seal move) | the kick, sped up | "hurricane kick", "spin kick" | `Hurricane Kick` |
| Counter throw (seal move) | the punch | "shoulder throw", "judo throw" | `Shoulder Throw` |
| Ground pound (seal move) | the kick | "jump attack", "ground slam" | `Jump Attack` |
| Wall run | the run plus a lean | "wall run" | `Wall Run` |
| Swinging on poles | the hang clip, turned | "swinging", "bar swing" | `Swinging` |
| Zip line | the hang clip | "zip line", "hanging idle" | `Zip Line` |
| Leung's taunt between phases | the guard pose | "taunt", "roar" | `Taunt` |

**Not wired yet (each needs the clip, then a small change from me):**

- **Enemy attacks.** The batter, the wok chef, the grabber and the bottle thrower all use the plain punch or guard pose. Clips that would help most:
  - "baseball swing" or "melee attack" for the batter and the chef
  - "throw" for the bottle thrower
  - "bear hug" or "grab" for the grabber
  - "jump kick" for the acrobat
- **Thugs being hit hard:** "stunned" or "dizzy idle" for the stagger, and "being thrown" for the counter throw's victim.
- **Carrying.** For the cat, the noodle bowl and the lanterns, Kai holds them in a normal pose. "Carry" or "box idle" and "box walk" would fix it.
- **Picking up props:** "pick up".
- **The ending.** The bow is the whole body tipped forward by code; "bow" or "bowing" would be better. Kai's thumbs-up at the end has no clip ("thumbs up" or "victory").
- **The Head Chef sitting:** "sitting idle".
- **The crew and the job givers** only idle; "talking" or "waving" would bring them to life.

## Sound effects

Every sound in the game is made by code (tones and noise bursts). By your own rule, code-made sound wasn't enough elsewhere. Recorded or AI-made effects would lift it most for:
- punches, kicks and heavy hits
- smashes (wood, glass, clay, metal)
- footsteps on each floor
- rain and thunder
- the crowd applause at the reveal

There are no voice lines; all talk is in speech bubbles.

## Built differently from the plans

- **The credits** fly around Area 3 only (each area is its own page).
- **Entrances:** there's no van in Area 2 and there are no door bursts in Area 3, because those maps have no room for them.
- **The dojo:**
  - The Lion brings its fireworks crates.
  - The Chef at wave 15 is a tougher wok chef, not the Head Chef.
  - The skylight drop has no roof drawn.
- **Side jobs:** the cat is a block cat, and the "EXTRA" badge after the ending is a plain yellow patch.

## Open questions for you

- **The title still says "KAI: MIDNIGHT STUNT".** "Stunt" hints at the twist before the ending.
- **Which games go in the jam:** Kai, Lamplight and Seaside Post are all candidates, and the jam allows two entries.
- **Nothing has been judged by hand or by ear.** All checks are automatic, so the feel, the balance and the sound need a play by you.
- **Buildings and characters** were not part of this visual overhaul (only the objects were). Say if you want them next.
