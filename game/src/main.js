// LETTER THIEF — bootstrap: read the URL, build the game, render it.
// ?seed= sets the deal (default: a fresh random seed). ?shot=start|play|end
// stages a deterministic scene for screenshots and sets window.__shotReady
// once it is painted, so the screenshot driver knows when to shoot.
import { createGame } from './game-state.js';
import { attachInput } from './input.js';
import { renderGame } from './render.js';
import { randomSeed } from './random.js';
import { stageScene } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? '') || randomSeed();
const shot = params.get('shot');

const game = shot ? stageScene(shot, seed) : createGame(seed);
const app = document.querySelector('#app');

function render() {
  renderGame(game, app);
}

attachInput(game, render);
render();

// The screenshot driver waits on this flag; set it after the first paint.
requestAnimationFrame(() => {
  window.__shotReady = true;
});

// Test hooks the playtest driver uses (harmless in normal play).
window.__letterThief = { game, render };
