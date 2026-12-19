# The Beast Within

A side-scrolling browser beat-'em-up drawn with CC0/CC-BY pixel art (see [CREDITS.md](CREDITS.md)).

Choose one of four heroes (Diana, Marcus, Erika or Dante). Zeus raises you from the grave to rescue Athena from the sorcerer Neff. Kill the glowing white wolves to collect Spirit Balls. Each one makes you stronger, and the third one transforms you into that stage's beast. Watch for the second and fourth wolves coming from behind while you're human. Turn left and strike, or use Whirlwind to hit both sides. Wolves left alive at the boss entrance won't drop a Spirit Ball.

## Deployment

[Play on Jazeee Arcade](https://games.jazeee.com/the-beast-within/). The [arcade workflow](https://github.com/jazeee/games/actions/workflows/pages.yml) builds this game's `main` branch and publishes it alongside the arcade. It also checks for updates hourly.

For immediate deployment requests on pushes to `main`, configure `ARCADE_DISPATCH_TOKEN` in [Actions secrets](https://github.com/jazeee/the-beast-within/settings/secrets/actions). Use a fine-grained token restricted to the [arcade repository](https://github.com/jazeee/games) with **Actions: Read and write**. Without it the scheduled check still runs. Check publication against the [live game revision](https://games.jazeee.com/game-version.txt).

## Run

```sh
npm install
npm run dev       # http://localhost:8080
npm run build     # static site in dist/
```

The curated assets are committed under `public/media`. To regenerate them from the original packs (needs Python 3 with Pillow, and ffmpeg):

```sh
npm run assets
```

Voice lines are generated with Piper TTS (needs `pip install piper-tts faster-whisper` and ffmpeg built with Rubber Band). The script renders several takes per line and keeps the deepest one that speech recognition understands:

```sh
npm run voices
```

## Difficulty

Click or tap a hero and difficulty, then **Start Game**. With a keyboard, use ◀ ▶ and Enter to confirm each choice.

For testing, press **1–5** on the title screen to start that stage immediately with the selected hero and difficulty. The shortcut is disabled during play.

| | Lives | Health | Enemy speed | Boss HP | Health drops |
| --- | --- | --- | --- | --- | --- |
| Easy | 5 | 10 | 72% | 55% | 14% |
| Normal | 4 | 8 | 85% | 75% | 8% |
| Hard | 3 | 6 | 100% | 100% | 4% |

On every difficulty: Game Over lets you continue from the current stage, dying during a boss fight keeps your beast form, Spirit Balls drift toward you, and the white wolves keep returning until you have transformed.

## Controls

| Action | Keys | Gamepad |
| --- | --- | --- |
| Move | ← → / A D | D-pad / stick |
| Jump (fly up as dragon) | Space, or tap ↑ / W | A, or D-pad up |
| Crouch (fly down) | ↓ / S | D-pad down |
| Punch, or the beast's power shot | Ctrl / J / Z | X |
| Kick (crouch / jump kick), or the beast's move | Shift / K / X | B / Y |
| Attack upward (anti-air) | hold ↑ + punch / kick | hold up + X / B |
| Switch beast | B | LB / RB |
| Pause / Mute | P / M | Start / Select |

### Combos

Press attacks in rhythm; presses made mid-move are buffered.

| Input | Move |
| --- | --- |
| Punch, Punch | Jab → Cross |
| Punch, Punch, Punch | … → **Thunder Fist**: heavy blast that sends enemies flying |
| Punch, Punch, Kick | … → **Rising Dragon**: leaping kick that hits everything above you |
| Kick, Kick | Kick → **Whirlwind**: spinning kick that hits both sides |
| ↑ + Punch / ↑ + Kick | Uppercut / High kick for flying enemies |

Chained hits build a hit counter, and every hit past the second scores a bonus. As a beast, holding ↑ aims the power shot upward.

### Extra lives

Once per stage, a green **Life Hound** enters from the left at a random point. It retreats after seven seconds. Turn around, kill it and double back for the **1UP**. It stays where it drops for ten seconds, so keep it on screen.

### Beast form

Spirit Balls caught while already transformed grant **Beast Fury**: health, bonus score, and double damage for 10 seconds. Once you have transformed, every other Spirit Ball carrier is replaced by an **ambush** of two red-glowing elite enemies worth double points.

### Bosses

Every boss has two forms. Deplete the first health bar and it rises again **enraged**: blood-red, larger, 30% faster, and with extra attacks (more projectiles, wider spreads, chained charges and leaps). The two pips beside the health bar show how many forms remain.

The opening health bar is about 25% larger than the second one, except for the Crocodile Worm. Shoot down the Moldy Snail’s eggs before they hit the floor or they’ll hatch into attacking slugs.

In stage 4, watch for the orange patch before the worm erupts. Its fireballs can be destroyed and no longer bounce. In stage 5, each aimed orb has a 50% chance to resist beast shots, even a whole volley. Jump over the ground waves from the boss's landing; those cannot be blocked.

Each stage you reach unlocks its beast. Once you have transformed, **B** cycles through every beast unlocked so far, so from stage 2 onward you can swap between, say, the Werewolf's spinning axes and the Weredragon's flight.

## Stages

| # | Stage | Beast | Punch | Kick | Boss |
| - | --- | --- | --- | --- | --- |
| 1 | Graveyard | Werewolf | Spinning axe | Flaming dash | Aggar |
| 2 | Crystal Caverns | Weredragon (flies) | Soul skull | Skull storm | Octeyes |
| 3 | Sunken Palace | Stone Golem | Bouncing boulder | Spinning slam | Moldy Snail |
| 4 | Underworld | Hell Beast | Blood wave | Flaming uppercut | Crocodile Worm |
| 5 | Neff's Domain | Golden Werewolf | Spinning axe and two fireballs | Super dash | Van Vader |

## Layout

- `src/main.js`: loading, screens and fixed-timestep loop
- `src/game.js`: per-stage simulation (intro → walk → Neff → boss → clear)
- `src/difficulty.js`: difficulty tunables
- `src/assets/`: sprite manifest, loader and sprite drawing
- `src/player/`, `src/enemies/`, `src/bosses/`: one file per concern or creature
- `src/background.js`: parallax scenery for each stage
- `tools/prepare_assets.py`: downloads and slices the source packs into `public/media`
