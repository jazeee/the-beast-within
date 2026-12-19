#!/usr/bin/env python3
"""Download the third-party art/audio packs and curate them into public/assets.

Usage: python3 tools/prepare_assets.py [cache_dir]

Every source is CC0 or CC-BY; see CREDITS.md. Requires Pillow and ffmpeg.
"""
import glob
import json
import re
import os
import subprocess
import sys
import urllib.request
import zipfile

from PIL import Image
from costumes import dress_fighter
from projectiles import build_projectiles
from hell_run import build_hell_run
from pathlib import Path

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'media')
CACHE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '.asset-cache')
OGA = 'https://opengameart.org/sites/default/files/'

ZIPS = {
    'cemetery': 'gothicvania-cemetery-files_1.zip',
    'church': 'gothicvania%20church%20files.zip',
    'patreon': '%20gothicvania%20patreon%20collection.zip',
    'magic': 'magic_pack_9_files.zip',
    'sideview': 'Sideview%20Fantasy%20Patreon%20Collection.zip',
    'underwater': 'underwater-diving-files.zip',
    'warped': 'warped-files_1.zip',
    'explosions': 'explosions-pack.zip',
    'sfx': 'The%20Essential%20Retro%20Video%20Game%20Sound%20Effects%20Collection%20%5B512%20sounds%5D.zip',
}
FILES = {
    'wartaur.png': 'redshrike-wartaur-alpha.png',
    'golem.png': 'redshrike-thompson-golem-pal2-alpha.png',
    'frogman.png': 'redshrike-evert-pufalotti-frogman-pal2-alpha.png',
    'blatty.png': 'redshrike-blatty-alpha.png',
    'andromalius.png': 'balmer-andromalius-57x88-alpha.png',
    'spitsnail.png': 'surt-emceeflesher-spitsnail-alpha_0.png',
    'worm.png': 'calciumtrice-emceeflesher-worm-alpha.png',
    'minotaur.png': 'minotaur%20spritesheet%20calciumtrice.png',
    'music-title.mp3': 'title%20screen.mp3',
    'music-level2.mp3': 'level2.mp3',
    'music-level3.mp3': 'level3.mp3',
    'music-ending.mp3': 'ending.mp3',
    'music-monstervania1.mp3': '8bit-monstervania_2.mp3',
    'music-monstervania2.mp3': '13._monstervania_2_0.mp3',
    'music-void-estate.ogg': 'void_estate_0.ogg',
    'music-boss.wav': 'Juhani%20Junkala%20-%20Epic%20Boss%20Battle%20%5BSeamlessly%20Looping%5D.wav',
    # Puffolotti's "Universal Prototype" beat-'em-up fighters (CC0). They share one rig and one cel layout.
    'up-base.png': 'spritesheet_38.png',
    'up-erika.png': 'erika_spritesheet.png',
    'up-diana.png': 'diana_spritesheet.png',
}

# Cel indices into the Universal Prototype layout for every animation the hero needs.
HERO_CELS = {
    'idle': [240, 241, 242, 243, 244, 245, 246, 247],
    'run': [155, 156, 157, 158, 159, 160],
    'punch': [250, 251, 252, 253, 254, 255],
    'cross': [280, 281, 282, 283, 284, 285],
    'kick': [376, 377, 378, 379, 380, 381, 382],
    'highKick': [400, 401, 402, 403, 404, 405, 406],
    'uppercut': [270, 271, 272, 273, 274, 275, 276],
    'crouch': [163, 164, 165],
    'crouchKick': [709, 710, 711, 712, 713, 714],
    'jump': [560, 561, 562, 563, 564],
    'fall': [565, 566, 567, 568, 569],
    'jumpKick': [644, 645, 646, 653, 654, 655],
    'hurt': [57, 58, 59, 60, 61, 62],
    'whirlwind': [552, 553, 554, 555, 556, 557],
}
# Four selectable heroes: two men (the base rig and a recoloured brawler) and two women.
HEROES = {
    'heroDrifter': ('up-base.png', 40, 80, None),
    'heroBrawler': ('up-base.png', 40, 80, {37: (60, 60, 64), 38: (40, 40, 44), 39: (26, 26, 30), 40: (14, 14, 16), 25: (160, 30, 30), 26: (120, 20, 20), 27: (80, 12, 12), 28: (40, 6, 6), 9: (20, 16, 12), 10: (14, 11, 8), 11: (9, 7, 5), 12: (5, 4, 3)}),
    'heroRanger': ('up-erika.png', 30, 180, None),
    'heroValkyrie': ('up-diana.png', 30, 180, None),
}
HERO_HEIGHT = 96


def fetch():
    os.makedirs(CACHE, exist_ok=True)
    for name, remote in ZIPS.items():
        target = os.path.join(CACHE, name)
        if os.path.isdir(target):
            continue
        archive = target + '.zip'
        print('downloading', name)
        urllib.request.urlretrieve(OGA + remote, archive)
        with zipfile.ZipFile(archive) as zf:
            zf.extractall(target)
    for name, remote in FILES.items():
        target = os.path.join(CACHE, name)
        if not os.path.exists(target):
            print('downloading', name)
            urllib.request.urlretrieve(OGA + remote, target)


def find(pack, pattern):
    matches = sorted(
        (m for m in glob.glob(os.path.join(CACHE, pack, '**', pattern), recursive=True) if '__MACOSX' not in m),
        key=lambda p: [int(t) if t.isdigit() else t for t in re.split(r'(\d+)', p)],
    )
    if not matches:
        raise FileNotFoundError(f'{pack}: {pattern}')
    return matches


def save(image, name):
    path = os.path.join(OUT, name)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    image.save(path, optimize=True)


def copy(pack, pattern, name):
    save(Image.open(find(pack, pattern)[0]).convert('RGBA'), name)


def strip(paths, name):
    frames = [Image.open(p).convert('RGBA') for p in paths]
    width, height = frames[0].size
    sheet = Image.new('RGBA', (width * len(frames), height))
    for index, frame in enumerate(frames):
        sheet.paste(frame, (index * width, 0))
    save(sheet, name)


def clear_colors(path, name, colors):
    image = Image.open(path).convert('RGBA')
    pixels = image.load()
    for y in range(image.height):
        for x in range(image.width):
            if pixels[x, y][:3] in colors:
                pixels[x, y] = (0, 0, 0, 0)
    save(image, name)


def regrid(name, count):
    """Re-slice an unevenly-spaced strip into `count` equal cells by detecting opaque columns."""
    path = os.path.join(OUT, name)
    image = Image.open(path).convert('RGBA')
    alpha = image.split()[3]
    filled = [any(alpha.getpixel((x, y)) for y in range(image.height)) for x in range(image.width)]
    runs, start = [], None
    for x, on in enumerate(filled + [False]):
        if on and start is None:
            start = x
        elif not on and start is not None:
            runs.append([start, x])
            start = None
    while len(runs) > count:
        gaps = [runs[i + 1][0] - runs[i][1] for i in range(len(runs) - 1)]
        i = gaps.index(min(gaps))
        runs[i] = [runs[i][0], runs[i + 1][1]]
        del runs[i + 1]
    width = max(b - a for a, b in runs) + 4
    sheet = Image.new('RGBA', (width * count, image.height))
    for index, (a, b) in enumerate(runs):
        sheet.paste(image.crop((a, 0, b, image.height)), (index * width + (width - (b - a)) // 2, 0))
    sheet.save(path, optimize=True)
    return width


def tile(source, box, name, size=None):
    crop = Image.open(source).convert('RGBA').crop(box)
    if size:
        canvas = Image.new('RGBA', size)
        for x in range(0, size[0], crop.width):
            canvas.paste(crop, (x, 0))
        crop = canvas
    save(crop, name)


def encode(source, name, bitrate='96k'):
    target = os.path.join(OUT, 'audio', name)
    os.makedirs(os.path.dirname(target), exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', source, '-b:a', bitrate, target], check=True)


def build_sprites():
    church = 'church'
    patreon = 'patreon'
    copy(church, 'wizard/spritesheet/wizard.png', 'sprites/wizard.png')
    copy(church, 'angel/spritesheet/angel.png', 'sprites/angel.png')
    copy(church, 'burning-ghoul/spritesheet/v2/burning-ghoul.png', 'sprites/burning-ghoul.png')
    copy(church, 'fx/enemy-death/enemy-death-spritesheet/enemy-death.png', 'fx/death.png')
    copy(church, 'fx/fireball/fireball-spritesheet/fireball.png', 'fx/fireball.png')
    strip(find('cemetery', 'PNG/Sprites/skeleton-clothed/skeleton-clothed-*.png'), 'sprites/skeleton.png')
    strip(find('cemetery', 'PNG/Sprites/skeleton-rise-clothed/skeleton-rise-clothed-*.png'), 'sprites/skeleton-rise.png')
    strip(find('cemetery', 'PNG/Sprites/hell-gato/hell-gato-*.png'), 'sprites/hell-gato.png')
    strip(find('cemetery', 'PNG/Sprites/ghost-halo/ghost-halo-*.png'), 'sprites/ghost-halo.png')
    copy(patreon, 'wolf-runing-cycle/sprites/wolf-runing-cycle.png', 'sprites/white-wolf.png')
    copy(patreon, 'Hell-Hound-Files/PNG/hell-hound-run.png', 'sprites/hell-hound.png')
    copy(patreon, 'Hell-Beast-Files/PNG/without-stroke/hell-beast-idle.png', 'sprites/hell-beast-idle.png')
    copy(patreon, 'Hell-Beast-Files/PNG/without-stroke/hell-beast-breath.png', 'sprites/hell-beast-breath.png')
    copy(patreon, 'Hell-Beast-Files/PNG/without-stroke/hell-beast-burn.png', 'fx/hell-beast-burn.png')
    copy(patreon, 'Hell-Beast-Files/PNG/fire-ball.png', 'fx/enemy-fireball.png')
    copy(patreon, 'Fire-Skull-Files/PNG/fire-skull.png', 'sprites/fire-skull.png')
    copy(patreon, 'Fire-Skull-Files/PNG/fire-skull-no-fire.png', 'fx/skull.png')
    copy(patreon, 'Ghost-Files/PNG/ghost-idle.png', 'sprites/ghost.png')
    copy(patreon, 'demon-Files/PNG/demon-idle.png', 'sprites/demon-idle.png')
    copy(patreon, 'demon-Files/PNG/demon-attack-no-breath.png', 'sprites/demon-attack.png')
    build_hell_run(Path(OUT) / 'sprites')
    build_projectiles()
    copy('sideview', 'sunny-dragon/PNG/spritesheets/sunny-dragon-fly.png', 'sprites/dragon.png')
    strip(find('sideview', 'Grotto-escape-2-FX/PNG/sprites/electro-shock/*.png'), 'fx/electro-shock.png')
    for effect in ['slash-upward', 'slash-circular', 'slash-horizontal', 'energy-smack']:
        strip(find('sideview', f'Grotto-escape-2-FX/PNG/sprites/{effect}/*.png'), f'fx/{effect}.png')
    copy('underwater', 'PNG/enemies/fish-big.png', 'sprites/fish.png')
    copy('warped', 'PNG/spritesheets/enemies/octopus.png', 'sprites/octopus.png')
    copy('warped', 'PNG/spritesheets/enemies/jumper-idle.png', 'sprites/jumper.png')
    copy('warped', 'PNG/spritesheets/Fx/power-up.png', 'fx/orb.png')
    copy('warped', 'PNG/spritesheets/Fx/impact.png', 'fx/impact.png')
    copy('explosions', 'spritesheets/explosion-3.png', 'fx/explosion.png')
    copy('explosions', 'spritesheets/explosion-4.png', 'fx/explosion-big.png')
    copy('magic', 'spritesheets/spark.png', 'fx/spark.png')
    copy('magic', 'spritesheets/Lightning.png', 'fx/lightning.png')
    copy('magic', 'spritesheets/Dark-Bolt.png', 'fx/dark-bolt.png')
    for name, count in [('fx/explosion.png', 12), ('fx/enemy-fireball.png', 3), ('fx/skull.png', 4), ('fx/orb.png', 7)]:
        print(name, 'cell width', regrid(name, count))
    # Redshrike-style sheets mark unused cells and labels with solid blue or purple boxes.
    blue = {(0, 0, 255), (128, 0, 255), (64, 0, 128)}
    for name in ['wartaur', 'golem', 'frogman', 'blatty', 'andromalius', 'spitsnail', 'worm', 'minotaur']:
        clear_colors(os.path.join(CACHE, f'{name}.png'), f'sprites/{name}.png', blue)


def build_heroes():
    """Slices each Universal Prototype sheet into one horizontal strip of fixed cells, in HERO_CELS order."""
    Image.MAX_IMAGE_PIXELS = None
    order = [cel for cels in HERO_CELS.values() for cel in cels]
    layout = {}
    for name, (source, columns, rows, recolor) in HEROES.items():
        sheet = Image.open(os.path.join(CACHE, source))
        if recolor:
            palette = sheet.getpalette()
            for index, rgb in recolor.items():
                palette[index * 3:index * 3 + 3] = rgb
            sheet.putpalette(palette)
        cell_w, cell_h = sheet.width // columns, sheet.height // rows
        cells = []
        for cel in order:
            # The 30-column sheets include an extra standing pose before the run cycle.
            if columns == 30 and cel in HERO_CELS['run']:
                cel += 1
            x, y = cel % columns * cell_w, cel // columns * cell_h
            cells.append(sheet.crop((x, y, x + cell_w, y + cell_h)))
        sheet.close()
        # Scale so a standing idle pose is HERO_HEIGHT pixels tall, and align every frame on one shared box.
        idle_box = cells[0].convert('RGBA').getbbox()
        scale = HERO_HEIGHT / (idle_box[3] - idle_box[1])
        union = [min(c.getbbox()[i] for c in cells if c.getbbox()) if i < 2 else max(c.getbbox()[i] for c in cells if c.getbbox()) for i in range(4)]
        frame_w, frame_h = round((union[2] - union[0]) * scale), round((union[3] - union[1]) * scale)
        strip = Image.new('RGBA', (frame_w * len(cells), frame_h))
        for index, cell in enumerate(cells):
            scaled = dress_fighter(name, cell).crop(union).resize((frame_w, frame_h), Image.LANCZOS)
            strip.paste(scaled, (index * frame_w, 0))
        # Quantizing keeps these large strips small without visible loss (the sources are indexed art anyway).
        save(strip.quantize(colors=128, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE), f'sprites/{name}.png')
        anchor_x = round((cells[0].getbbox()[0] + cells[0].getbbox()[2]) / 2 - union[0]) * scale
        layout[name] = {'frame': [frame_w, frame_h], 'anchor': [round(anchor_x), round((idle_box[3] - union[1]) * scale)]}
    starts, cursor = {}, 0
    for action, cels in HERO_CELS.items():
        starts[action] = list(range(cursor, cursor + len(cels)))
        cursor += len(cels)
    with open(os.path.join(ROOT, 'src', 'player', 'frames.json'), 'w') as out:
        json.dump({'animations': starts, 'heroes': layout}, out, indent=1)
    print('heroes', layout)


def build_backgrounds():
    cemetery = find('cemetery', 'PNG/Environment/background.png')[0].rsplit('/', 1)[0]
    for name in ['background', 'mountains', 'graveyard']:
        tile(f'{cemetery}/{name}.png', None, f'bg/graveyard-{name}.png')
    for name in ['stone-1', 'stone-2', 'stone-3', 'stone-4', 'tree-1', 'tree-3', 'statue', 'bush-large', 'bush-small']:
        tile(f'{cemetery}/sliced-objects/{name}.png', None, f'bg/graveyard-{name}.png')
    tile(f'{cemetery}/tileset.png', (64, 64, 128, 96), 'bg/graveyard-ground.png')

    warped = find('warped', 'PNG/environment/layers/background.png')[0].rsplit('/', 1)[0]
    tile(f'{warped}/background.png', None, 'bg/caverns-background.png')
    tile(f'{warped}/middleground.png', None, 'bg/caverns-middleground.png')
    tile(f'{warped}/tilesets.png', (224, 112, 256, 144), 'bg/caverns-ground.png')

    ships = find('sideview', 'ships-graveyard/PNG/mockup/background.png')[0].rsplit('/', 1)[0]
    for name in ['background', 'back', 'middle', 'front']:
        tile(f'{ships}/{name}.png', None, f'bg/palace-{name}.png')

    lava = find('sideview', 'lava-background/PNG/background.png')[0].rsplit('/', 1)[0]
    for name in ['background', 'middle-rocks', 'lava-tile']:
        tile(f'{lava}/{name}.png', None, f'bg/underworld-{name}.png')

    castle = find('patreon', 'old-dark-castle-interior-background.png')[0]
    tile(castle, None, 'bg/domain-background.png')
    church_tiles = find('church', 'ENVIRONMENT/tileset.png')[0]
    tile(church_tiles, (64, 160, 112, 208), 'bg/domain-ground.png')
    tile(church_tiles, (192, 96, 272, 144), 'bg/domain-balustrade.png')


def build_audio():
    sfx = {
        'punch': 'sfx_wpn_punch3.wav',
        'swing': 'sfx_wpn_dagger.wav',
        'hit': 'sfx_damage_hit2.wav',
        'enemyDie': 'sfx_exp_short_soft2.wav',
        'hurt': 'sfx_sounds_damage1.wav',
        'jump': 'sfx_movement_jump1.wav',
        'orb': 'sfx_sounds_powerup2.wav',
        'powerUp': 'sfx_sounds_powerup16.wav',
        'transform': 'sfx_movement_portal1.wav',
        'fire': 'sfx_wpn_laser8.wav',
        'zap': 'sfx_wpn_laser2.wav',
        'bossHit': 'sfx_sounds_impact3.wav',
        'explode': 'sfx_exp_long1.wav',
        'roar': 'sfx_deathscream_alien4.wav',
        'stageClear': 'sfx_sounds_fanfare1.wav',
        'gameOver': 'sfx_sounds_negative2.wav',
        'select': 'sfx_menu_select1.wav',
        'move': 'sfx_menu_move1.wav',
        'pause': 'sfx_sounds_pause1_in.wav',
    }
    for key, filename in sfx.items():
        encode(find('sfx', filename)[0], f'sfx-{key}.mp3', '64k')
    music = {
        'title': 'music-title.mp3',
        'stage1': 'music-monstervania1.mp3',
        'stage2': 'music-void-estate.ogg',
        'stage3': 'music-level2.mp3',
        'stage4': 'music-level3.mp3',
        'stage5': 'music-monstervania2.mp3',
        'boss': 'music-boss.wav',
        'ending': 'music-ending.mp3',
    }
    for key, filename in music.items():
        encode(os.path.join(CACHE, filename), f'music-{key}.mp3')


if __name__ == '__main__':
    fetch()
    build_heroes()
    build_sprites()
    build_backgrounds()
    build_audio()
    print('assets written to', OUT)
