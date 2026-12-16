import { GROUND_Y } from '../constants.js';

export function createPlayer({ x, lives = 3, score = 0 }) {
  return {
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    w: 34,
    h: 108,
    facing: 1,
    hp: 5,
    maxHp: 5,
    lives,
    score,
    power: 0,
    form: 'human',
    onGround: true,
    crouching: false,
    isFlying: false,
    attack: undefined,
    special: undefined,
    cooldown: 0,
    invulnTimer: 0,
    hurtTimer: 0,
    dead: false,
    animTime: 0,
    pumpTimer: 0,
  };
}
