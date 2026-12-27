# Plan 05 — ElevenLabs Music Deck, Original 240p HUD, Radio Dialogue & Menus

- **Worker:** Worker E
- **Owned Files:**
  - `src/game/audio.js` *(keep existing procedural SFX + add ElevenLabs `MusicDeck` crossfader)*
  - `src/game/hud.js` *(upgrade 240p pixel-canvas HUD: original Seal & Film Slate art, active objective pill, 2-line Director/Uncle Wing radio strip, Boss HP bar)*
  - `src/game/menus.js` *(new — 240p pixel-canvas screens drawn via `font.js`: Title, Hub Select with Grades/Seals, Pause with audio/PS1/VCR sliders, District Clear Grade Card, Final Wrap Credits)*
  - `index.html` *(minimal tweaks only if needed; keep canvas-first 240p presentation!)*
- **Do NOT Edit:** `src/world/*`, `src/game/player.js`, `src/game/thug.js`, `src/game/boss.js`, `src/anim/*`.

---

## 1. Visual Design Principle (240p Pixel-Canvas First!)

In `kai-stunts/`, **every single UI element** is drawn onto the low-res 240p HUD canvas (`src/game/hud.js` + `src/game/font.js`) so it receives the **4×4 PS1 Bayer dither, 15-bit color quantization, integer scaling, and optional VCR pass**!
- Do **NOT** use modern HTML CSS popups/modals for menus or dialogue — draw them cleanly with `ctx.fillRect` and `drawText` at `~427 × 240` logical resolution!
- **Original HUD Motifs (Replacing Any Near-Copy Art from `CONTEXT.md`):**
  - **Health Bar:** Gold-to-crimson gradient bar with crisp 1px white + black bevel and smooth lag-damage bar (keep existing sleek look!).
  - **Golden Seal Counter:** Custom octagonal **Jade/Gold Stunt Seal** pixel sprite (`13×13`) with `SEALS 0/8` readout.
  - **Film Slate Take Counter (Bottom-Right):** Crisp original mini **35mm Film Reel + `TAKE 1`** pixel badge (distinct from *Stuntmaster*'s exact clapperboard bitmap!).
  - **Active Objective Strip (Top-Center, subtle):** Compact 1-line translucent dark bar showing current hub goal (e.g., `OBJ: CLEAR MARKET AMBUSH (1/3)`), auto-tucking cleanly when popups or radio dialogue appear.

---

## 2. ElevenLabs Music Deck (`src/game/audio.js`)

Extend `Sfx` (or export `MusicDeck` alongside `Sfx`) to load user-generated ElevenLabs tracks from `assets/music/`:

```js
export const MUSIC_TRACKS = {
  title: 'assets/music/title.mp3',
  backstreets: 'assets/music/backstreets.mp3',
  harbor: 'assets/music/harbor.mp3',
  rooftops: 'assets/music/rooftops.mp3',
  boss: 'assets/music/boss.mp3',
  wrap: 'assets/music/wrap.mp3',
};
```

### Technical Requirements
1. **Graceful Missing-File Handling:** If a `.mp3` hasn't been dropped into `assets/music/` yet (404 or decode error), try `.ogg` fallback once, then fail silently with **zero console spam** so gameplay & headless tests never break!
2. **Smooth 1.2 s Crossfade:** Switching from `backstreets` → `boss` during a district showdown or Master Leung fight smoothly fades the old track down while bringing the new track up via Web Audio `GainNode` (or dual `HTMLAudioElement` volume ramps).
3. **Browser Autoplay Unlock:** Automatically resumes on first keypress/click; respects `?mute` / `?test` URL params and `save.settings.muted` / `musicVol` / `sfxVol`.
4. **Pause Ducking:** Duck music volume to `35%` while `game.paused === true`.
5. **New Procedural SFX Cues to Add to `Sfx`:**
   - `parry`: crisp high metallic martial-arts ring + snap.
   - `plankCreak`: hollow wood rattle when stepping on collapsing scaffolding.
   - `bunEat`: warm rising 2-note chime when picking up a Dim Sum Bun.
   - `shortcut`: heavy iron gate clank / ladder drop thud.
   - `radioBeep`: classic 90s walkie-talkie squelch chirp when Director/Uncle Wing speaks.
   - `reelPickup`: triumphant 5-note HK action brass-synth flourish!

---

## 3. Director & Uncle Wing Radio Dialogue Bar (`src/game/hud.js`)

Classic 1999 PS1 walkie-talkie dialogue strip drawn along the lower screen (`y = H - 44`, height `30 px`) whenever `missions.radioActive` is non-null:
- **Left Portrait Box (`24 × 24` pixel art drawn in code):**
  - `DIRECTOR`: 90s Hong Kong film director in sunglasses & baseball cap with megaphone/headset.
  - `UNCLE WING`: Wise silver-haired stunt mentor with red bandana.
  - `KAI`: Young stuntman portrait matching Kai's in-game colors.
  - `LEUNG`: Stern white-robed Red Fist master (for pre-boss taunt!).
- **Typewriter Text Reveal:** Crisp `40 chars/sec` reveal with subtle `radioBeep` on start, wrapping cleanly onto 2 lines inside `W - 56` width so it never clips at `427 × 240`.
- **Non-Blocking:** Gameplay continues smoothly while radio lines play (zero forced pauses during parkour!).

---

## 4. 240p Pixel-Canvas Menu Screens (`src/game/menus.js`)

Clean keyboard-navigable (`W`/`S` or `Up`/`Down`, `Enter`/`Space` select, `Esc` back) state machine integrated cleanly with `hud.js`:

1. **Title Screen (`mode: 'title'`):**
   - Stylized bold pixel logo **`KAI: MIDNIGHT STUNT`** over the live animated Hub 1 Chinatown street camera!
   - Menu items:
     - `CONTINUE` *(shown if save exists)*
     - `PLAY CAMPAIGN`
     - `HUB SELECT`
     - `OPTIONS`
2. **Hub Select Screen (`mode: 'hubSelect'`):**
   - Displays all 3 Hub Districts (`01 KOWLOON BACKSTREETS`, `02 HARBOR & KITCHEN`, `03 NEON ROOFTOPS`) with:
     - Lock/Unlock status (from `save.js`, plus a `?unlock` URL param for instant dev/QA testing of all 3 hubs!).
     - Best Director Grade (`S / A / B / C / --`), Golden Seals (`X/8`), and Best Time (`MM:SS`).
     - Total Campaign Seals (`X/24`) at bottom.
3. **Pause Menu (`mode: 'pause'`):**
   - `RESUME` · `RESTART CHECKPOINT` · `HUB SELECT`
   - Live PS1/VCR toggles (`[P] PS1`, `[V] VCR`, `[1-4]` dither/wobble/warp/15-bit) + `MUSIC VOL` / `SFX VOL` steps + Controls reference.
4. **District Clear / Director's Grade Card (`mode: 'clear'`):**
   - **"CUT! PRINT IT!"** film-strip header!
   - Displays Clear Time, Takes Used, Golden Seals Found (`X/8`), Max Hit Combo, and giant animated stamp **`GRADE: S / A / B / C`**!
   - Buttons: `NEXT DISTRICT` (or `PLAY AGAIN` / `HUB SELECT`).
5. **Final Wrap Credits (`mode: 'credits'`):**
   - Played after beating Master Leung & collecting Reel #3:
   - **"CUT! THAT'S A WRAP!"** + Total Campaign Time, Total Seals (`?/24`), Overall Director's Grade, scrolling 1999 Hong Kong action-movie credits (Starring Kai, Stunt Coordinator Uncle Wing, Music via ElevenLabs, Three.js + Mixamo credits), and `RETURN TO HUB SELECT`.

---

## 5. Boss Health Bar & Showdown Framing (`src/game/hud.js`)

When `s.boss` is active on screen:
- Draw a wide centered bottom-top or top-center **Master Leung Boss Bar** (`width: 160 px`, 3 phase tick notches at `33%` and `66%`, golden-crimson gradient + `MASTER LEUNG` title) so the 3 phases read unmistakably!

---

## 6. Acceptance Criteria (Self-Check Before PR/Merge)

1. `node --check` passes on `audio.js`, `hud.js`, `menus.js`.
2. Zero errors when `assets/music/*.mp3` files do not exist yet (graceful silent fallback verified!).
3. All menus (`title`, `hubSelect`, `pause`, `clear`, `credits`), radio dialogue strip, objective bar, and Boss HP bar fit cleanly inside `427 × 240` (16:9) AND `320 × 240` (4:3) with zero text clipping or overlap!
4. Full keyboard navigation works (`Up`/`Down`/`W`/`S` + `Enter`/`Space` + `Esc`) and saves user volume/PS1/VCR prefs to `save.js`.
