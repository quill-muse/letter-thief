// LETTER THIEF — input: keyboard and mouse, both driving the same actions.
// Everything is delegated from #app and the document, because render.js
// rebuilds the DOM after every action: no listener is ever attached to a
// tile or button that a re-render will throw away.
// Keyboard: type a letter to pick that tile from the hand (or the Hoard when
// the hand has none of it), Backspace to take a letter back, Enter to bank
// the word (or start / play again), Escape to clear the word, '?' for help.
// Mouse: click tiles to pick them, click the word tray to take a letter back,
// click the buttons. Every action re-renders through render.js.
import {
  clearWord, pickTile, submitWord, unpickLastTile,
} from './game-state.js';

// Pick the first matching tile of `letter`: hand first, then the Hoard.
function pickLetter(game, letter) {
  const handIndex = game.hand.indexOf(letter);
  if (handIndex !== -1) return pickTile(game, 'hand', handIndex);
  const hoardIndex = game.hoard.indexOf(letter);
  if (hoardIndex !== -1) return pickTile(game, 'hoard', hoardIndex);
  return false;
}

export function toggleHelp() {
  const panel = document.querySelector('#help-panel');
  if (panel) panel.classList.toggle('open');
}

export function attachInput(game, render) {
  const app = document.querySelector('#app');

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (game.phase === 'start') {
        game.phase = 'play';
        game.feedback = { kind: 'info', text: 'Round 1 — match the Wanted card. Click tiles or type letters.' };
      } else if (game.phase === 'end') {
        window.location.reload();
        return;
      } else {
        submitWord(game);
      }
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      unpickLastTile(game);
    } else if (event.key === 'Escape') {
      clearWord(game);
    } else if (event.key === '?') {
      // '?' alone opens help. ('H' is a playable letter, so it must stay one.)
      toggleHelp();
    } else if (/^[a-zA-Z]$/.test(event.key) && game.phase === 'play') {
      pickLetter(game, event.key.toUpperCase());
    }
    render();
  });

  // One delegated click handler for everything inside #app.
  app.addEventListener('click', (event) => {
    const pick = event.target.closest('[data-pick]');
    if (pick) {
      if (pickTile(game, pick.dataset.pick, Number(pick.dataset.index))) render();
      return;
    }
    const trayTile = event.target.closest('[data-tray-index]');
    if (trayTile) {
      const index = Number(trayTile.dataset.trayIndex);
      while (game.currentWord.length > index) unpickLastTile(game);
      render();
      return;
    }
    if (event.target.closest('#submit-button')) {
      submitWord(game);
      render();
      return;
    }
    if (event.target.closest('#clear-button')) {
      clearWord(game);
      render();
      return;
    }
    if (event.target.closest('#help-button')) {
      toggleHelp();
      render();
      return;
    }
    if (event.target.closest('#start-button')) {
      game.phase = 'play';
      game.feedback = { kind: 'info', text: 'Round 1 — match the Wanted card. Click tiles or type letters.' };
      render();
      return;
    }
    if (event.target.closest('#play-again-button')) {
      window.location.reload();
    }
  });
}
