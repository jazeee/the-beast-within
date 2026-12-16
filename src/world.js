import { createPlayer } from './player/create.js';
import { stages } from './stages.js';

export function createWorld({ audio, input, stageIndex, carry, difficulty }) {
  const stage = stages[stageIndex];
  return {
    audio,
    input,
    stage,
    stageIndex,
    difficulty,
    player: createPlayer({ x: 160, lives: carry?.lives ?? difficulty.lives, maxHp: difficulty.maxHp }),
    score: carry?.score ?? 0,
    cameraX: 0,
    enemies: [],
    projectiles: [],
    particles: [],
    pickups: [],
    timers: [],
    boss: undefined,
    arenaX: undefined,
    spawnedOrbs: new Set(),
    spawnTimer: 1.5,
    phase: 'intro',
    phaseTimer: 0,
    transform: undefined,
    shake: 0,
    hitStop: 0,
    flash: 0,
    time: 0,
    controlsLocked: true,
  };
}
