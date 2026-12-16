/**
 * Tunables per difficulty. `tempo` slows enemies and bosses (movement and attack cadence),
 * `spawnInterval` multiplies time between spawns, and `projectileSpeed` scales enemy shots.
 */
export const difficulties = [
  { key: 'easy', label: 'Easy', lives: 5, maxHp: 10, tempo: 0.72, spawnInterval: 1.7, maxEnemiesDelta: -2, projectileSpeed: 0.7, enemyHp: 0.7, bossHp: 0.55, heartChance: 0.14, invuln: 2 },
  { key: 'normal', label: 'Normal', lives: 4, maxHp: 8, tempo: 0.85, spawnInterval: 1.3, maxEnemiesDelta: -1, projectileSpeed: 0.85, enemyHp: 0.85, bossHp: 0.75, heartChance: 0.08, invuln: 1.7 },
  { key: 'hard', label: 'Hard', lives: 3, maxHp: 6, tempo: 1, spawnInterval: 1, maxEnemiesDelta: 0, projectileSpeed: 1, enemyHp: 1, bossHp: 1, heartChance: 0.04, invuln: 1.3 },
];
