// LETTER THIEF — deterministic scenes for screenshots.
// ?shot=start shows the how-to-play screen. ?shot=play shows a round in
// progress with a word already banked and a fresh word half-spelled.
// ?shot=end shows a finished game: six banked words, final score and rank.
// Every scene uses the real game-state functions with the URL seed, so the
// screenshots show the genuine game, never a mock-up.
import {
  createGame, findPlayableWord, pickTile, submitWord,
} from './game-state.js';

// Spell `word` by picking its tiles one at a time from the hand or Hoard.
function spellWord(game, word) {
  for (const letter of word) {
    const handIndex = game.hand.indexOf(letter);
    if (handIndex !== -1) {
      pickTile(game, 'hand', handIndex);
      continue;
    }
    const hoardIndex = game.hoard.indexOf(letter);
    if (hoardIndex !== -1) pickTile(game, 'hoard', hoardIndex);
  }
}

// Stage one scene on a fresh game. Returns the game, ready to render.
export function stageScene(shot, seed) {
  const game = createGame(seed);
  if (shot === 'start') {
    return game;
  }
  game.phase = 'play';
  if (shot === 'play') {
    // Bank one real word so the log, the Hoard and the thief note all show.
    const first = findPlayableWord(game);
    if (first) {
      spellWord(game, first);
      submitWord(game);
    }
    // Then half-spell the next round's word, so the tray shows a word in progress.
    const second = findPlayableWord(game);
    if (second) {
      const half = second.slice(0, Math.max(2, second.length - 2));
      spellWord(game, half);
      game.feedback = { kind: 'info', text: `Building “${half}…” — finish the word to match ${game.pattern.name}.` };
    }
    return game;
  }
  if (shot === 'end') {
    // Play a whole game through the real submit path.
    for (let round = 0; round < 6; round += 1) {
      const word = findPlayableWord(game);
      if (!word) break;
      spellWord(game, word);
      submitWord(game);
    }
    return game;
  }
  return game;
}
