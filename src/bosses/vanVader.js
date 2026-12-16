import { GRAVITY, GROUND_Y } from '../constants.js';
import { createProjectile } from '../projectiles.js';
import { buildPose, drawFigure } from '../rig.js';
import { applyBossFlash, createBossBase, hurtPlayerOnTouch } from './base.js';

/** Neff transformed into a horned rhino-man: leaps, charges and hurls dark orbs. */
export function createVanVader({ arenaX }) {
  const left = arenaX + 120;
  const right = arenaX + 840;
  return createBossBase({
    name: 'Van Vader',
    hp: 80,
    x: arenaX + 800,
    y: GROUND_Y,
    vy: 0,
    w: 70,
    h: 190,
    facing: -1,
    state: 'transform',
    stateTimer: 2.5,
    entering: true,
    update(world, dt) {
      const player = world.player;
      const rage = 1 - this.hp / this.maxHp;
      this.stateTimer -= dt;
      if (this.entering) {
        if (this.stateTimer <= 0) {
          this.entering = false;
          this.state = 'idle';
          this.stateTimer = 1;
          world.audio.play('roar');
          world.shake = 12;
        }
        return;
      }
      if (this.state === 'idle') {
        this.facing = player.x < this.x ? -1 : 1;
        if (this.stateTimer <= 0) {
          const roll = Math.random();
          if (roll < 0.35) {
            this.state = 'charge';
            this.stateTimer = 1.6;
            world.audio.play('roar');
          } else if (roll < 0.65) {
            this.state = 'leap';
            this.vy = -900;
            this.leapVx = (player.x - this.x) / 1.05;
          } else {
            this.state = 'cast';
            this.stateTimer = 0.9;
            const count = 3 + Math.round(rage * 3);
            for (let i = 0; i < count; i++) {
              world.timers.push({
                delay: i * 0.18,
                run: () => {
                  const angle = Math.atan2(player.y - 70 - (this.y - 150), player.x - this.x);
                  world.projectiles.push(createProjectile({ kind: 'darkOrb', owner: 'enemy', x: this.x + this.facing * 40, y: this.y - 150, vx: Math.cos(angle) * 330, vy: Math.sin(angle) * 330, r: 12, damage: 1, destructible: true }));
                  world.audio.play('zap');
                },
              });
            }
          }
        }
      } else if (this.state === 'charge') {
        this.x += this.facing * (480 + rage * 200) * dt;
        if (this.x < left || this.x > right || this.stateTimer <= 0) {
          this.x = Math.max(left, Math.min(right, this.x));
          this.state = 'idle';
          this.stateTimer = 1.1 - rage * 0.5;
          world.shake = 8;
        }
      } else if (this.state === 'leap') {
        this.vy += GRAVITY * dt;
        this.y += this.vy * dt;
        this.x = Math.max(left, Math.min(right, this.x + this.leapVx * dt));
        if (this.y >= GROUND_Y) {
          this.y = GROUND_Y;
          this.state = 'idle';
          this.stateTimer = 0.9 - rage * 0.4;
          world.shake = 14;
          world.audio.play('explode');
          [-1, 1].forEach((direction) => world.projectiles.push(createProjectile({ kind: 'fireball', owner: 'enemy', x: this.x + direction * 40, y: GROUND_Y - 14, vx: direction * 360, vy: 0, r: 12, damage: 1, color: '#b040ff' })));
        }
      } else if (this.state === 'cast' && this.stateTimer <= 0) {
        this.state = 'idle';
        this.stateTimer = 1.2 - rage * 0.5;
      }
      hurtPlayerOnTouch(world, { box: { x: this.x - 45, y: this.y - 190, w: 90, h: 190 }, fromX: this.x });
    },
    draw(ctx) {
      ctx.save();
      applyBossFlash(ctx, this);
      if (this.entering) {
        const flicker = Math.random() < this.stateTimer / 2.5;
        if (flicker) {
          drawFigure(ctx, {
            x: this.x,
            y: this.y,
            facing: -1,
            pose: buildPose({ name: 'cast', t: this.t, progress: 0.5 }),
            skin: '#d8c0a8',
            skinDark: '#4a1a5a',
            paintTorso: (c, { hip, shoulder }) => {
              c.fillStyle = '#3a0a4a';
              c.fillRect(Math.min(hip.x, shoulder.x) - 18, shoulder.y - 4, 36, hip.y - shoulder.y + 50);
            },
            paintHead: (c) => {
              c.fillStyle = '#d8c0a8';
              c.beginPath();
              c.arc(0, 0, 10, 0, Math.PI * 2);
              c.fill();
              c.fillStyle = '#3a0a4a';
              c.beginPath();
              c.arc(0, -2, 13, Math.PI, 0);
              c.fill();
            },
          });
          ctx.restore();
          return;
        }
      }
      const charging = this.state === 'charge';
      const pose = buildPose({ name: charging ? 'walk' : this.state === 'leap' ? 'jump' : this.state === 'cast' ? 'cast' : 'idle', t: this.t * (charging ? 1.6 : 1), progress: 0.5 });
      if (charging) pose.lean = 0.7;
      drawFigure(ctx, {
        x: this.x,
        y: this.y,
        facing: this.facing,
        pose,
        scale: 1.9,
        skin: '#5a5a7a',
        skinDark: '#3a3a52',
        limbWidth: 14,
        shoulderWidth: 46,
        hipWidth: 28,
        paintHead: (c) => {
          c.fillStyle = '#5a5a7a';
          c.beginPath();
          c.ellipse(6, 2, 16, 12, 0.2, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = '#e8e0c8';
          c.beginPath();
          c.moveTo(14, -2);
          c.quadraticCurveTo(28, -10, 26, -26);
          c.lineTo(20, -4);
          c.fill();
          c.beginPath();
          c.moveTo(4, -8);
          c.lineTo(8, -20);
          c.lineTo(10, -8);
          c.fill();
          c.fillStyle = '#ff2020';
          c.shadowColor = '#ff2020';
          c.shadowBlur = 10;
          c.fillRect(4, -4, 5, 3);
          c.shadowBlur = 0;
        },
        paintHips: (c, { hip }) => {
          c.fillStyle = '#2a0a3a';
          c.fillRect(hip.x - 15, hip.y - 8, 30, 20);
        },
      });
      ctx.restore();
    },
  });
}

