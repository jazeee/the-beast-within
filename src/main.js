import '@fontsource/pirata-one/400.css';
import '@fontsource/silkscreen/400.css';
import './style.css';
import { HEIGHT, WIDTH } from './constants.js';
import { createAudio } from './audio.js';
import { loadArt } from './assets/load.js';
import { setArt } from './assets/sprite.js';
import { difficulties } from './difficulty.js';
import { heroes } from './player/heroes.js';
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
canvas.addEventListener('pointerdown', () => audio.unlock());

const highScoreKey = 'the-beast-within-high-score';
const difficultyKey = 'the-beast-within-difficulty';
const heroKey = 'the-beast-within-hero';
const savedHero = localStorage.getItem(heroKey);
const legacyOrder = ['drifter', 'brawler', 'ranger', 'valkyrie'];
const app = {
  screen: 'title',
  time: 0,
  world: undefined,
  paused: false,
  finalScore: 0,
  highScore: Number(localStorage.getItem(highScoreKey) ?? 0),
  difficultyIndex: Number(localStorage.getItem(difficultyKey) ?? 0),
  heroIndex: Math.max(0, heroes.findIndex((hero) => hero.key === (legacyOrder[savedHero] ?? savedHero))),
  titleStep: 'hero',
  loading: 0,
};

function resizeCanvas() {
  const ratio = window.devicePixelRatio || 1;
  const available = Math.min(window.innerWidth * 0.98, (window.innerHeight - 50) * (WIDTH / HEIGHT));
  canvas.style.width = `${Math.floor(available)}px`;
  canvas.style.height = `${Math.floor((available * HEIGHT) / WIDTH)}px`;
  canvas.width = Math.round(available * ratio);
  canvas.height = Math.round((available * ratio * HEIGHT) / WIDTH);
  ctx.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function startStage({ stageIndex, carry }) {
  app.world = createWorld({ audio, input, stageIndex, carry, difficulty: difficulties[app.difficultyIndex], heroIndex: app.heroIndex });
  app.screen = 'playing';
}

function recordScore(score) {
  app.finalScore = score;
  if (score > app.highScore) {
    app.highScore = score;
    localStorage.setItem(highScoreKey, String(score));
  }
}

function stepTitle() {
  const delta = input.wasPressed('left') ? -1 : input.wasPressed('right') ? 1 : 0;
  if (app.titleStep === 'hero') {
    if (delta !== 0) {
      app.heroIndex = (app.heroIndex + delta + heroes.length) % heroes.length;
      localStorage.setItem(heroKey, heroes[app.heroIndex].key);
      audio.play('move');
    }
    if (input.wasPressed('start')) {
      audio.unlock();
      audio.play('select');
      app.titleStep = 'difficulty';
    }
    return;
  }
  if (delta !== 0) {
    app.difficultyIndex = (app.difficultyIndex + delta + difficulties.length) % difficulties.length;
    localStorage.setItem(difficultyKey, String(app.difficultyIndex));
    audio.play('move');
  }
  if (input.wasPressed('pause')) {
    app.titleStep = 'hero';
    audio.play('move');
  } else if (input.wasPressed('start')) {
    audio.play('select');
    app.titleStep = 'hero';
    startStage({ stageIndex: 0 });
  }
}

function step(dt) {
  app.time += dt;
  if (input.wasPressed('mute')) audio.toggleMute();
  if (typeof app.loading === 'number') return;

  if (app.screen === 'title') {
    audio.playMusic('title');
    stepTitle();
    return;
  }
  if (app.screen === 'victory') {
    audio.playMusic('ending');
    if (input.wasPressed('start')) app.screen = 'title';
    return;
  }
  if (app.screen === 'gameOver') {
    if (input.wasPressed('start')) {
      startStage({ stageIndex: app.world.stageIndex, carry: { score: 0 } });
    } else if (input.wasPressed('pause')) {
      app.screen = 'title';
    }
    return;
  }

  const world = app.world;
  if (input.wasPressed('pause')) {
    app.paused = !app.paused;
    audio.play('pause');
  }
  if (app.paused) return;

  const outcome = updateWorld(world, dt);
  if (outcome === 'stageClear') {
    startStage({ stageIndex: world.stageIndex + 1, carry: { lives: world.player.lives, score: world.score + 5000 } });
  } else if (outcome === 'victory') {
    recordScore(world.score + 50000);
    app.screen = 'victory';
    audio.say('victory');
  } else if (outcome === 'playerDied') {
    if (world.player.lives > 1) {
      respawnPlayer(world);
    } else {
      world.player.lives = 0;
      recordScore(world.score);
      audio.playMusic(undefined);
      audio.play('gameOver');
      audio.say('gameOver');
      app.screen = 'gameOver';
    }
  }
}

function render() {
  ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  if (typeof app.loading === 'number' && app.loading < 1 && !isDefined(app.artReady)) {
    ctx.fillStyle = '#0a0410';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    drawPanelText(ctx, { text: `LOADING ${Math.round(app.loading * 100)}%`, x: WIDTH / 2, y: HEIGHT / 2, size: 20, align: 'center' });
    return;
  }
  if (app.screen === 'title') {
    drawTitle(ctx, { time: app.time, heroIndex: app.heroIndex, difficultyIndex: app.difficultyIndex, step: app.titleStep, highScore: app.highScore, loading: app.loading });
    return;
  }
  if (app.screen === 'victory') {
    drawVictory(ctx, { time: app.time, score: app.finalScore, heroIndex: app.heroIndex });
    return;
  }
  if (isDefined(app.world)) renderWorld(ctx, app.world);
  if (app.screen === 'gameOver') drawGameOver(ctx, { time: app.time, score: app.finalScore });
  if (app.paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    drawPanelText(ctx, { text: 'PAUSED', x: WIDTH / 2, y: HEIGHT / 2, size: 40, align: 'center' });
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

Promise.all([loadArt((progress) => (app.loading = progress)), document.fonts.load('20px Silkscreen'), document.fonts.load('40px "Pirata One"')]).then(([art]) => {
  setArt(art);
  app.artReady = true;
  app.loading = undefined;
});

// Exposed for debugging and automated smoke tests.
window.beastWithin = { app, stages, startStage, difficulties };
