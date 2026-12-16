# Altered States

A browser beat-'em-up in the spirit of Sega's *Altered Beast*. Everything is drawn procedurally on a canvas, and all audio is synthesized with Web Audio. There are no assets and no dependencies.

Zeus raises you from the grave to rescue Athena from the sorcerer Neff. Kill the glowing white two-headed wolves to collect Spirit Balls. Each one makes you stronger, and the third one transforms you into that stage's beast.

## Run

```sh
npm start        # http://localhost:8080
```

(Any static file server works too, because ES modules need http:// and won't load from file://.)

## Controls

| Action | Keys | Gamepad |
| --- | --- | --- |
| Move | ← → / A D | D-pad / stick |
| Jump (fly up as dragon) | Space / ↑ / W | A |
| Crouch (fly down) | ↓ / S | D-pad down |
| Punch, or the beast's ranged power | J / Z | X |
| Kick (crouch / jump kick), or the beast's movement power | K / X | B / Y |
| Pause / Mute | P / M | Start / Select |

## Stages

| # | Stage | Beast | Ranged (punch) | Move (kick) | Boss |
| - | --- | --- | --- | --- | --- |
| 1 | Graveyard | Werewolf | Fireball | Flaming dash | Aggar (throws heads) |
| 2 | Crystal Caverns | Weredragon (flies) | Lightning bolt | Electric aura | Octeyes |
| 3 | Sunken Palace | Werebear | Petrifying breath | Spinning body slam | Moldy Snail |
| 4 | Underworld | Weretiger | Fire pillars | Flaming uppercut | Crocodile Worm |
| 5 | Neff's Domain | Golden Werewolf | Triple fireball | Super dash | Van Vader |

## Layout

- `src/main.js`: screen state machine and fixed-timestep loop
- `src/game.js`: per-stage simulation (intro → walk → Neff → boss → clear)
- `src/player/`: forms, input handling, melee and beast specials, drawing
- `src/enemies/`, `src/bosses/`: one file per creature
- `src/rig.js`: jointed figure renderer that all the humanoids share
- `src/background.js`: parallax scenery for each stage
