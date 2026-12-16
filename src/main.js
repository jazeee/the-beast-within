import { WIDTH, HEIGHT } from './constants.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createWorld } from './world.js';
import { respawnPlayer, updateWorld } from './game.js';
import { renderWorld } from './render.js';
import { drawGameOver, drawTitle, drawVictory } from './screens.js';
import { drawPanelText } from './hud.js';
import { stages } from './stages.js';
import { isDefined } from './util.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = createAudio();
const input = createInput(window);
canvas.focus();
input.onAnyKey(() => audio.unlock());

const highScoreKey = 'altered-states-high-score';
const app = { screen: 'title', time: 0, world: undefined, paused: false, finalScore: 0, highScore: Number(localStorage.getItem(highScoreKey) ?? 0) };

function startStage({ stageIndex, carry }) {
  app.world = createWorld({ audio, input, stageIndex, carry });
  app.screen = 'playing';
}

function recordScore(score) {
  app.finalScore = score;
  if (score > app.highScore) {
    app.highScore = score;
    localStorage.setItem(highScoreKey, String(score));
  }
}

function step(dt) {
  app.time += dt;
  if (input.wasPressed('mute')) audio.toggleMute();

  if (app.screen === 'title' || app.screen === 'gameOver' || app.screen === 'victory') {
    if (input.wasPressed('start')) {
      audio.unlock();
      startStage({ stageIndex: 0 });
    }
    return;
  }

  const world = app.world;
  if (input.wasPressed('pause')) {
    app.paused = !app.paused;
    audio.setSong(app.paused ? undefined : world.phase === 'walk' || world.phase === 'boss' ? world.stage.song : undefined);
  }
  if (app.paused) return;

  const outcome = updateWorld(world, dt);
  if (outcome === 'stageClear') {
    startStage({ stageIndex: world.stageIndex + 1, carry: { lives: world.player.lives, score: world.score + 5000 } });
  } else if (outcome === 'victory') {
    recordScore(world.score + 50000);
    app.screen = 'victory';
  } else if (outcome === 'playerDied') {
    if (world.player.lives > 1) {
      respawnPlayer(world);
    } else {
      world.player.lives = 0;
      recordScore(world.score);
      audio.setSong(undefined);
      audio.play('gameOver');
      app.screen = 'gameOver';
    }
  }
}

function render() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  if (app.screen === 'title') {
    drawTitle(ctx, { time: app.time });
    if (app.highScore > 0) drawPanelText(ctx, { text: `HIGH SCORE ${app.highScore}`, x: WIDTH / 2, y: 530, size: 12, align: 'center', color: '#ffd76a' });
    return;
  }
  if (app.screen === 'victory') {
    drawVictory(ctx, { time: app.time, score: app.finalScore });
    return;
  }
  if (isDefined(app.world)) renderWorld(ctx, app.world);
  if (app.screen === 'gameOver') drawGameOver(ctx, { time: app.time, score: app.finalScore });
  if (app.paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    drawPanelText(ctx, { text: 'PAUSED', x: WIDTH / 2, y: HEIGHT / 2, size: 48, align: 'center' });
  }
}

// Fixed timestep keeps physics deterministic regardless of display refresh rate.
const stepSize = 1 / 120;
let accumulator = 0;
let last = performance.now();
function frame(now) {
  accumulator += Math.min(0.1, (now - last) / 1000);
  last = now;
  input.beginFrame();
  let firstStep = true;
  while (accumulator >= stepSize) {
    step(stepSize);
    if (firstStep) {
      input.endFrame();
      firstStep = false;
    }
    accumulator -= stepSize;
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for debugging and automated smoke tests.
window.alteredStates = { app, stages, startStage };
