import { HEIGHT, WIDTH } from '../constants.js';
import { difficulties } from '../difficulty.js';
import { heroes } from '../player/heroes.js';
import { stages } from '../stages.js';
import { isDefined } from '../util.js';

export const titleHeroes = heroes.map((_, index) => ({ x: WIDTH / 2 + (index - 1.5) * 200, y: 206, w: 176, h: 228 }));
export const titleModes = difficulties.map((_, index) => ({ x: WIDTH / 2 + (index - 1) * 170, y: 446, w: 140, h: 32 }));
export const titleStart = { x: WIDTH / 2, y: 488, w: 190, h: 42 };

export function bindTitleControls({ app, canvas, audio, startStage }) {
  const heroKey = 'the-beast-within-hero';
  const difficultyKey = 'the-beast-within-difficulty';
  const savedHero = localStorage.getItem(heroKey);
  const legacyOrder = ['drifter', 'brawler', 'ranger', 'valkyrie'];
  app.heroIndex = Math.max(0, heroes.findIndex((hero) => hero.key === (legacyOrder[savedHero] ?? savedHero)));
  app.difficultyIndex = Number(localStorage.getItem(difficultyKey) ?? 0);
  app.titleStep = 'hero';

  function chooseHero(index) {
    app.heroIndex = index;
    localStorage.setItem(heroKey, heroes[index].key);
    audio.play('move');
  }

  function chooseMode(index) {
    app.difficultyIndex = index;
    localStorage.setItem(difficultyKey, String(index));
    audio.play('move');
  }

  function beginGame(stageIndex) {
    audio.play('select');
    app.titleStep = 'hero';
    canvas.style.cursor = '';
    startStage({ stageIndex });
  }

  for (const type of ['pointermove', 'click']) {
    canvas.addEventListener(type, (event) => {
      if (app.screen !== 'title' || !isDefined(app.artReady)) return;
      const rect = canvas.getBoundingClientRect();
      const px = (event.clientX - rect.left - canvas.clientLeft) * WIDTH / canvas.clientWidth;
      const py = (event.clientY - rect.top - canvas.clientTop) * HEIGHT / canvas.clientHeight;
      const containsPointer = ({ x, y, w, h }) => Math.abs(px - x) <= w / 2 && py >= y && py <= y + h;
      const hero = titleHeroes.findIndex(containsPointer);
      const mode = titleModes.findIndex(containsPointer);
      const start = containsPointer(titleStart);
      canvas.style.cursor = hero >= 0 || mode >= 0 || start ? 'pointer' : '';
      if (type !== 'click') return;
      if (hero >= 0) chooseHero(hero);
      else if (mode >= 0) chooseMode(mode);
      else if (start) return beginGame(0);
      else return;
      app.titleStep = 'difficulty';
    });
  }

  window.addEventListener('keydown', (event) => {
    if (app.screen !== 'title' || !isDefined(app.artReady) || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
    const stageIndex = Number(event.key) - 1;
    if (Number.isInteger(stageIndex) && isDefined(stages[stageIndex])) beginGame(stageIndex);
  });

  return function stepTitle(input) {
    const delta = input.wasPressed('left') ? -1 : input.wasPressed('right') ? 1 : 0;
    if (app.titleStep === 'hero') {
      if (delta !== 0) chooseHero((app.heroIndex + delta + heroes.length) % heroes.length);
      if (input.wasPressed('start')) {
        audio.play('select');
        app.titleStep = 'difficulty';
      }
      return;
    }
    if (delta !== 0) chooseMode((app.difficultyIndex + delta + difficulties.length) % difficulties.length);
    if (input.wasPressed('pause')) {
      app.titleStep = 'hero';
      audio.play('move');
    } else if (input.wasPressed('start')) beginGame(0);
  };
}
