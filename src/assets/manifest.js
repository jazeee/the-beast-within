import frames from '../player/frames.json' with { type: 'json' };

/**
 * Sprite sheets keyed by name. `frame` is the cell size; `anchorX`/`anchorY` locate the feet
 * (or the visual centre for flyers) inside a cell, facing right.
 */
export const sheets = {
  ...Object.fromEntries(Object.entries(frames.heroes).map(([name, layout]) => [name, {
    ...layout, file: `sprites/${name}.png`, facesRight: true,
  }])),
  wartaur: { file: 'sprites/wartaur.png', frame: [80, 80], anchor: [50, 80], facesRight: false },
  golem: { file: 'sprites/golem.png', frame: [64, 72], anchor: [41, 72], facesRight: false },
  hellBeastRun: { file: 'sprites/hell-beast-run.png', frame: [64, 70], anchor: [33, 70], facesRight: false },
  hellBeastIdle: { file: 'sprites/hell-beast-idle.png', frame: [55, 67], anchor: [29, 67], facesRight: false },
  hellBeastBreath: { file: 'sprites/hell-beast-breath.png', frame: [64, 64], anchor: [34, 64], facesRight: false },
  dragon: { file: 'sprites/dragon.png', frame: [192, 176], anchor: [95, 100], facesRight: false },
  minotaur: { file: 'sprites/minotaur.png', frame: [48, 48], anchor: [26, 48], facesRight: false },
  skeleton: { file: 'sprites/skeleton.png', frame: [44, 52], anchor: [22, 52], facesRight: false },
  skeletonRise: { file: 'sprites/skeleton-rise.png', frame: [44, 52], anchor: [22, 52], facesRight: false },
  hellGato: { file: 'sprites/hell-gato.png', frame: [96, 53], anchor: [48, 53], facesRight: false },
  ghostHalo: { file: 'sprites/ghost-halo.png', frame: [37, 65], anchor: [18, 34], facesRight: false },
  whiteWolf: { file: 'sprites/white-wolf.png', frame: [56, 32], anchor: [28, 31], facesRight: true },
  blatty: { file: 'sprites/blatty.png', frame: [64, 64], anchor: [32, 28], facesRight: false },
  octopus: { file: 'sprites/octopus.png', frame: [28, 37], anchor: [15, 34], facesRight: false },
  jumper: { file: 'sprites/jumper.png', frame: [47, 32], anchor: [24, 20], facesRight: false },
  frogman: { file: 'sprites/frogman.png', frame: [80, 40], anchor: [36, 40], facesRight: false },
  fish: { file: 'sprites/fish.png', frame: [54, 49], anchor: [27, 24], facesRight: false },
  burningGhoul: { file: 'sprites/burning-ghoul.png', frame: [57, 60], anchor: [24, 60], facesRight: false },
  hellHound: { file: 'sprites/hell-hound.png', frame: [67, 32], anchor: [35, 32], facesRight: false },
  fireSkull: { file: 'sprites/fire-skull.png', frame: [96, 112], anchor: [46, 66], facesRight: false },
  ghost: { file: 'sprites/ghost.png', frame: [64, 80], anchor: [32, 42], facesRight: false },
  wizard: { file: 'sprites/wizard.png', frame: [81, 66], anchor: [38, 66], facesRight: false },
  angel: { file: 'sprites/angel.png', frame: [122, 117], anchor: [61, 100], facesRight: true },
  andromalius: { file: 'sprites/andromalius.png', frame: [57, 88], anchor: [28, 88], facesRight: true },
  spitsnail: { file: 'sprites/spitsnail.png', frame: [32, 32], anchor: [16, 32], facesRight: false },
  worm: { file: 'sprites/worm.png', frame: [32, 32], anchor: [16, 32], facesRight: true },
  demonIdle: { file: 'sprites/demon-idle.png', frame: [160, 144], anchor: [85, 128], facesRight: false },
  demonAttack: { file: 'sprites/demon-attack.png', frame: [192, 176], anchor: [109, 171], facesRight: false },
  death: { file: 'fx/death.png', frame: [81, 66], anchor: [40, 50] },
  fireball: { file: 'fx/fireball.png', frame: [26, 26], anchor: [13, 13], facesRight: true },
  enemyFireball: { file: 'fx/enemy-fireball.png', frame: [20, 16], anchor: [10, 8], facesRight: false },
  skull: { file: 'fx/skull.png', frame: [45, 70], anchor: [22, 35] },
  slashUp: { file: 'fx/slash-upward.png', frame: [52, 56], anchor: [24, 50], facesRight: true },
  slashCircle: { file: 'fx/slash-circular.png', frame: [52, 48], anchor: [26, 24] },
  slashSide: { file: 'fx/slash-horizontal.png', frame: [65, 40], anchor: [10, 22], facesRight: true },
  energySmack: { file: 'fx/energy-smack.png', frame: [128, 96], anchor: [64, 58] },
  electroShock: { file: 'fx/electro-shock.png', frame: [128, 96], anchor: [64, 48] },
  explosion: { file: 'fx/explosion.png', frame: [130, 80], anchor: [65, 80] },
  explosionBig: { file: 'fx/explosion-big.png', frame: [128, 128], anchor: [64, 128] },
  orb: { file: 'fx/orb.png', frame: [18, 21], anchor: [9, 10] },
  impact: { file: 'fx/impact.png', frame: [12, 12], anchor: [6, 6] },
  spark: { file: 'fx/spark.png', frame: [32, 32], anchor: [16, 16] },
  lightning: { file: 'fx/lightning.png', frame: [64, 128], anchor: [32, 128] },
  darkBolt: { file: 'fx/dark-bolt.png', frame: [64, 88], anchor: [32, 88] },
  axe: { file: 'fx/axe.png', frame: [32, 32], anchor: [16, 16] },
  goldAxe: { file: 'fx/goldAxe.png', frame: [32, 32], anchor: [16, 16] },
  rock: { file: 'fx/rock.png', frame: [32, 32], anchor: [16, 16] },
  eyeball: { file: 'fx/eyeball.png', frame: [28, 28], anchor: [14, 14] },
  egg: { file: 'fx/egg.png', frame: [28, 28], anchor: [14, 14] },
  hellBurn: { file: 'fx/hell-beast-burn.png', frame: [74, 160], anchor: [37, 160] },
};

export const images = {
  graveyardBackground: 'bg/graveyard-background.png',
  graveyardMountains: 'bg/graveyard-mountains.png',
  graveyardHills: 'bg/graveyard-graveyard.png',
  graveyardGround: 'bg/graveyard-ground.png',
  graveyardStone1: 'bg/graveyard-stone-1.png',
  graveyardStone2: 'bg/graveyard-stone-2.png',
  graveyardStone3: 'bg/graveyard-stone-3.png',
  graveyardStone4: 'bg/graveyard-stone-4.png',
  graveyardTree1: 'bg/graveyard-tree-1.png',
  graveyardTree3: 'bg/graveyard-tree-3.png',
  graveyardStatue: 'bg/graveyard-statue.png',
  graveyardBushLarge: 'bg/graveyard-bush-large.png',
  graveyardBushSmall: 'bg/graveyard-bush-small.png',
  cavernsBackground: 'bg/caverns-background.png',
  cavernsMiddle: 'bg/caverns-middleground.png',
  cavernsGround: 'bg/caverns-ground.png',
  palaceBackground: 'bg/palace-background.png',
  palaceBack: 'bg/palace-back.png',
  palaceMiddle: 'bg/palace-middle.png',
  palaceFront: 'bg/palace-front.png',
  underworldBackground: 'bg/underworld-background.png',
  underworldRocks: 'bg/underworld-middle-rocks.png',
  underworldLava: 'bg/underworld-lava-tile.png',
  domainBackground: 'bg/domain-background.png',
  domainGround: 'bg/domain-ground.png',
  domainBalustrade: 'bg/domain-balustrade.png',
};

export const sounds = [
  'punch', 'swing', 'hit', 'enemyDie', 'hurt', 'jump', 'orb', 'powerUp', 'transform', 'fire', 'zap',
  'bossHit', 'explode', 'roar', 'stageClear', 'gameOver', 'select', 'move', 'pause',
];

export const voices = [
  'powerUp', 'transform', 'rise', 'werewolf', 'weredragon', 'stoneGolem', 'hellBeast', 'goldenWerewolf',
  'fury', 'stageClear', 'gameOver', 'victory', 'doom', 'taunt', 'neffDefeated',
];

export const music = ['title', 'stage1', 'stage2', 'stage3', 'stage4', 'stage5', 'boss', 'ending'];
