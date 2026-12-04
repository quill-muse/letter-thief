// LETTER THIEF — render: every pixel the player sees, built from game state.
// Three screens: the start screen (the how-to-play panel: rules, controls and
// the twist, all on screen), the play screen (Wanted card, hand, Hoard, word
// tray, feedback, played-words log), and the end screen (final score, rank,
// every banked word). Re-rendered from scratch after every action.
import { HAND_SIZE, HOARD_STEALBACK_BONUS, LETTER_VALUES, PATTERN_BONUS, ROUNDS_PER_GAME } from './config.js';
import {
  availableTiles, currentWordString, finalRank, letterValue,
} from './game-state.js';

function tileHtml(letter, from, index, extraClass = '') {
  const value = LETTER_VALUES[letter] ?? 1;
  return `<button type="button" class="tile ${from === 'hoard' ? 'tile-hoard' : ''} ${extraClass}" data-pick="${from}" data-index="${index}" aria-label="Pick ${letter}"><span class="tile-letter">${letter}</span><span class="tile-value">${value}</span></button>`;
}

function handHtml(game) {
  return game.hand.map((letter, index) => tileHtml(letter, 'hand', index)).join('');
}

function hoardHtml(game) {
  if (game.hoard.length === 0) {
    return '<span class="hoard-empty">The Hoard is empty — for now.</span>';
  }
  return game.hoard.map((letter, index) => tileHtml(letter, 'hoard', index)).join('');
}

function wordTrayHtml(game) {
  if (game.currentWord.length === 0) {
    return '<span class="tray-hint">Click tiles or type letters to spell a word…</span>';
  }
  return game.currentWord.map((tile, i) => {
    const value = letterValue(tile.letter);
    return `<button type="button" class="tile ${tile.from === 'hoard' ? 'tile-hoard' : ''} tile-tray" data-tray-index="${i}" aria-label="Take back ${tile.letter}"><span class="tile-letter">${tile.letter}</span><span class="tile-value">${value}</span></button>`;
  }).join('');
}

function feedbackHtml(game) {
  if (!game.feedback) return '<p class="feedback feedback-idle">Spell a word that matches the Wanted card.</p>';
  return `<p class="feedback feedback-${game.feedback.kind}" role="status">${game.feedback.text}</p>`;
}

function playedHtml(game) {
  if (game.played.length === 0) {
    return '<li class="played-empty">No words banked yet.</li>';
  }
  return game.played.map((entry) => `<li><b>${entry.word}</b><span>${entry.points} pts</span></li>`).join('');
}

function headerHtml(game) {
  return `
  <header class="topbar">
    <div class="brand"><span class="brand-mark">🕵️</span><span class="brand-name">LETTER THIEF</span></div>
    <div class="top-stats">
      <span class="stat">ROUND <b>${Math.min(game.round, ROUNDS_PER_GAME)} / ${ROUNDS_PER_GAME}</b></span>
      <span class="stat">SCORE <b>${game.score}</b></span>
    </div>
  </header>`;
}

function helpPanelHtml() {
  return `
  <section class="help" id="help-panel">
    <h2>HOW TO PLAY</h2>
    <ol class="rules">
      <li><b>Spell a word</b> from your hand of ${HAND_SIZE} tiles — click tiles or type the letters.</li>
      <li>Your word must <b>match the Wanted card</b> of the round (a word shape, like “ends in E” or “has a double letter”). A real word that misses the pattern banks nothing.</li>
      <li><b>Bank it:</b> letters score their tile value, matching the pattern adds +10.</li>
      <li><b>The twist — the Thief:</b> after every banked word, the Thief steals your best unused tile into his <b>Hoard</b>. Hoard letters stay in play: spell with one and you <b>steal it back</b> — it scores double, +5 bonus.</li>
      <li><b>${ROUNDS_PER_GAME} rounds.</b> Best total wins the rank of Master Thief.</li>
    </ol>
    <p class="controls"><b>Controls:</b> type letters · <b>Enter</b> bank the word · <b>Backspace</b> take a letter back · <b>Esc</b> clear · <b>?</b> this panel · mouse works for everything.</p>
    <p class="twist-line">The twist: your own best letters keep getting stolen — and stealing them back is where the points are.</p>
  </section>`;
}

function startHtml(game) {
  return `
  ${headerHtml(game)}
  <main class="screen screen-start">
    <h1 class="title">LETTER THIEF</h1>
    <p class="tagline">Steal the letters. Spell the loot.</p>
    <p class="pitch">A word game with a thief in it. You spell words to match the Wanted card — and after every word, the Thief steals your best tile. Win it back by spelling with it.</p>
    ${helpPanelHtml()}
    <button type="button" class="big-button" id="start-button">START THE HEIST →</button>
    <p class="foot-note">6 rounds · no timer · words from a built-in list of common English words</p>
  </main>`;
}

function playHtml(game) {
  const pattern = game.pattern;
  return `
  ${headerHtml(game)}
  <main class="screen screen-play">
    <section class="wanted" aria-label="Wanted pattern">
      <div class="wanted-label">🔎 WANTED — ROUND ${game.round}</div>
      <div class="wanted-name">${pattern.name}</div>
      <div class="wanted-rule">${pattern.rule}</div>
      <div class="wanted-hint">${pattern.hint}</div>
    </section>
    <section class="hoard" aria-label="Thief's hoard">
      <div class="hoard-label">🎩 THE THIEF'S HOARD <span class="hoard-sub">— stolen letters you can steal back: double value, +5 each</span></div>
      <div class="hoard-tiles">${hoardHtml(game)}</div>
      ${game.thiefNote ? `<p class="thief-note">${game.thiefNote}</p>` : ''}
    </section>
    <section class="tray" aria-label="Your word">
      <div class="tray-word" id="word-tray">${wordTrayHtml(game)}</div>
      <div class="tray-actions">
        <button type="button" class="action-button action-submit" id="submit-button">BANK IT ⏎</button>
        <button type="button" class="action-button" id="clear-button">CLEAR ⎋</button>
        <button type="button" class="action-button" id="help-button">HOW TO PLAY (?)</button>
      </div>
    </section>
    ${feedbackHtml(game)}
    <section class="hand" aria-label="Your hand">
      <div class="hand-label">YOUR HAND</div>
      <div class="hand-tiles">${handHtml(game)}</div>
      <p class="scoring-strip">Scoring: each letter pays its tile value · matching the Wanted card +${PATTERN_BONUS} · a Hoard letter scores double, +${HOARD_STEALBACK_BONUS} for stealing it back.</p>
    </section>
    <aside class="log" aria-label="Banked words">
      <div class="log-label">BANKED WORDS</div>
      <ul class="played">${playedHtml(game)}</ul>
    </aside>
  </main>`;
}

function endHtml(game) {
  const rank = finalRank(game);
  const rows = game.played.map((entry) => `<li><b>${entry.word}</b><span>${entry.detail}</span></li>`).join('');
  return `
  ${headerHtml(game)}
  <main class="screen screen-end">
    <h1 class="title">THE HEIST IS OVER</h1>
    <p class="final-score">FINAL SCORE <b>${game.score}</b></p>
    <p class="final-rank">🏆 ${rank.title}</p>
    <p class="final-blurb">${rank.blurb}</p>
    <section class="log log-end">
      <div class="log-label">YOUR LOOT — ${game.played.length} WORDS BANKED</div>
      <ul class="played">${rows || '<li class="played-empty">No words banked.</li>'}</ul>
    </section>
    <button type="button" class="big-button" id="play-again-button">PLAY AGAIN ↻</button>
    <p class="foot-note">Press Enter to play again · the Thief is already casing your next hand</p>
  </main>`;
}

// Render the whole screen from the current game state. Buttons and tiles are
// wired by input.js through delegation on #app, so nothing here attaches
// listeners of its own.
export function renderGame(game, root) {
  let html;
  if (game.phase === 'start') html = startHtml(game);
  else if (game.phase === 'end') html = endHtml(game);
  else html = playHtml(game);
  root.innerHTML = html;
  updateStatusLine(game);
}

// Keep the screen-reader status line in sync (read aloud, never shown).
function updateStatusLine(game) {
  const status = document.querySelector('#status');
  if (!status) return;
  if (game.phase === 'end') {
    status.textContent = `Game over. Final score ${game.score}.`;
  } else if (game.phase === 'play') {
    status.textContent = `Round ${game.round} of ${ROUNDS_PER_GAME}. Score ${game.score}. `
      + `Wanted: ${game.pattern.name}, ${game.pattern.rule} Current word: ${currentWordString(game) || 'none'}.`;
  } else {
    status.textContent = 'Letter Thief. Start screen. Press Enter or the start button to play.';
  }
}

// Tiles the player can still reach, for the playtest driver.
export function debugState(game) {
  return {
    phase: game.phase,
    round: game.round,
    score: game.score,
    hand: game.hand.slice(),
    hoard: game.hoard.slice(),
    pattern: game.pattern ? game.pattern.id : null,
    word: currentWordString(game),
    played: game.played.map((entry) => entry.word),
    available: availableTiles(game),
  };
}
