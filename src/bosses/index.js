import { createAggar } from './aggar.js';
import { createOcteyes } from './octeyes.js';
import { createMoldySnail } from './moldySnail.js';
import { createCrocodileWorm } from './crocodileWorm.js';
import { createVanVader } from './vanVader.js';

export const bossFactories = {
  aggar: createAggar,
  octeyes: createOcteyes,
  moldySnail: createMoldySnail,
  crocodileWorm: createCrocodileWorm,
  vanVader: createVanVader,
};
