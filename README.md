# HyperLoot Homestead

A cozy idle game on a small floating island, made to be left open beside your work. A little hero cuts grass, fishes, looks after the garden, mines Etherite and climbs down a dungeon with a boss on every 10th floor.

- Free. No wallet, no sign-up, no email.
- The save stays in your own browser. Back it up with the **Save** button in the game.
- The page loads nothing from other sites.

**Fan-made game. Not an official HyperLoot project.**

## Run it on your computer

You need [Node.js](https://nodejs.org). There is nothing to install or build.

```
node serve.mjs
```

Then open http://localhost:8123

## Where things are

| Path | What it is |
| --- | --- |
| `game/` | the whole website, plain JavaScript modules |
| `game/main.js` | the hero, jobs, bag, shop, saving |
| `game/hero.js`, `gear.js`, `suits.js`, `jewels.js` | the hero, armour and jewels |
| `game/weapons.js` | weapons and their skills |
| `game/world/` | the island, animals, monsters and the dungeon |
| `game/engine/` | drawing: light, outlines, water, plants |
| `game/sound.js`, `sound-deep.js` | music and sounds, all made in code |
| `game/vendor/` | three.js and the font |

## Put it online

Any static host works. On Cloudflare Pages: no framework, no build command, output directory `game`.

## Credits and licences

- Code: MIT, see [LICENSE](LICENSE).
- Island and engine: [pixel-worlds](https://github.com/aimrdy/pixel-worlds) by aimrdy (MIT).
- Hero artwork: [HyperLoot assets](https://github.com/hyperloot-nft/hyperloot-assets) (CC0 1.0).
- Some dungeon bosses are our own models, made as a tribute to CC0 collections: Nouns, CrypToadz, 1337 Skulls, Blitmap, Chain Runners, mfers, goblintown. This game is not connected to any of them.
- [three.js](https://threejs.org) (MIT) and the Mitr font (SIL Open Font License), with their licence files in `game/vendor/`.