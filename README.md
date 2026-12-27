# Kai: Midnight Fist

![Kai on a rooftop at night, fists up](docs/key-art.jpg)

**[Play it in your browser](https://kai.nesirmuradov.com)**

A kung fu brawler for the browser that looks like a lost PlayStation game. Hong Kong, November 1999. One night, one city, and a gang called the Red Fist.

<img src="docs/fight.gif" alt="Kai fighting outside the tea house and in the warehouse" width="100%">

- Three areas of Hong Kong, a car chase and a fight on a moving train
- Punch and kick combos, parries, slides and flying kicks
- Climb walls, swing on bars and ropes, and hit people with whatever is lying around
- 24 hidden seals that teach new moves
- Low-resolution, wobbly 3D with a worn video tape look

<p align="center">
  <img src="docs/car-roof-flip.jpg" alt="Kai flips through the air above a parked car" width="49%">
  <img src="docs/car-chase.jpg" alt="Kai runs from a black car" width="49%">
  <img src="docs/train-roof.jpg" alt="A fight on the roof of a train" width="49%">
  <img src="docs/the-lion.jpg" alt="Kai faces a lion dance costume" width="49%">
</p>

I made it in a week for the first [OpenGame](https://opengame.io/g/ar5zaqfb59) game jam, in December 2026.

## Run it

There's nothing to install, but the game needs a small web server. In the game's folder:

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000 in a desktop browser. On Windows, try `py -m http.server 8000`. Opening `index.html` by itself won't work.

## Keys

| Key | What it does |
|---|---|
| W A S D, or arrows | Run |
| Space | Jump, climb and grab |
| J, or left click | Punch |
| K, or right click | Kick |
| Q | Guard. Press it just as a punch lands to parry |
| Shift, or L | Slide |
| E | Talk, use, pick up and throw |
| Esc | The menu, with every move |

## How it's made

JavaScript and [three.js](https://threejs.org), with no build step. The characters, streets, textures, lettering and effects are all made in code.

| Where | What's there |
|---|---|
| `src/ps1/` | The PlayStation look: low resolution, wobble, few colours and the video tape effect |
| `src/anim/` | Characters and how they move |
| `src/game/` | Fighting, enemies, bosses, menus and story |
| `src/world/` | The three areas |
| `src/config.js` | Speeds, damage and timing |
| `tools/checks/` | Scripts that play the game to test it. They need the set-up in `tools/checks/README.md` |

## The notes

> **Spoilers:** the notes give away the ending. Play first.

I built this with Claude Code. The working notes are here too, almost as they were written, with a few private lines taken out:

- [CONTEXT.md](CONTEXT.md): the log of every decision and change
- [PLAN.md](PLAN.md): the first plan for the whole game
- [plans/](plans): maps, moves, enemies, reviews and research

Some point to files that aren't in this copy, and some list old controls. The ones above are right.

## What's missing from this copy

The online game has recorded music and sound effects. Their licence doesn't let me share the files, so here the game makes its own sound effects and has no music. The original animation files aren't here either, only the packed version the game plays. The browser's console lists the missing sounds as errors, which is expected.

## Licence

The code is under the [MIT licence](LICENSE), so you can use it, change it and share it.

The pictures, story, characters, name and animations aren't part of that. See [ASSETS.md](ASSETS.md).

Made by [Nesir Muradov](https://nesirmuradov.com).
