/**
 * Player forms. `scale` is world units per art pixel; `body` is the hurtbox in world units.
 */
export const forms = {
  human: { label: 'Centurion', speed: 230, jump: 760, scale: 2.6, body: { w: 40, h: 112, crouchH: 66 } },
  werewolf: { label: 'Werewolf', speed: 275, jump: 800, scale: 2.4, body: { w: 56, h: 118, crouchH: 118 } },
  weredragon: { label: 'Weredragon', speed: 285, jump: 0, scale: 1, canFly: true, body: { w: 120, h: 64, crouchH: 64 } },
  stoneGolem: { label: 'Stone Golem', speed: 220, jump: 720, scale: 2.4, body: { w: 64, h: 140, crouchH: 140 } },
  hellBeast: { label: 'Hell Beast', speed: 290, jump: 820, scale: 2.4, body: { w: 56, h: 128, crouchH: 128 } },
  goldenWerewolf: { label: 'Golden Werewolf', speed: 305, jump: 840, scale: 2.6, body: { w: 60, h: 128, crouchH: 128 } },
};

export const MAX_POWER = 3;
