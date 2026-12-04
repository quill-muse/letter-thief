// LETTER THIEF — game state: one object, plain data, no DOM in here.
// The flow: 6 rounds. Each round posts a Wanted pattern. The player spells a
// word from the hand (8 tiles) plus the Thief's Hoard. A word that matches the
// pattern banks its letters' value + the pattern bonus; letters stolen back
// from the Hoard pay double and add a steal-back bonus. After every banked
// word the Thief steals the best tile left in the hand into the Hoard, and the
// hand is refilled. A word that is not in the word list, cannot be built from
// the tiles, or misses the pattern scores nothing and costs nothing.
import {
  HAND_SIZE, LETTER_VALUES, MIN_WORD_LENGTH, PATTERN_BONUS,
  HOARD_STEALBACK_BONUS, ROUNDS_PER_GAME, TILE_BAG, rankForScore,
} from './config.js';
import { makeRng, pick, shuffle } from './random.js';
import { PATTERNS, patternById } from './patterns.js';
import { isKnownWord, WORD_LIST } from './words.js';

export function letterValue(letter) {
  return LETTER_VALUES[letter] ?? 1;
}

// Count how many of each letter a list of tiles holds.
function letterCounts(tiles) {
  const counts = {};
  for (const tile of tiles) counts[tile] = (counts[tile] ?? 0) + 1;
  return counts;
}

// Can `word` be spelled from the tiles on offer (hand + hoard)?
export function canSpell(word, tiles) {
  const counts = letterCounts(tiles);
  for (const ch of word) {
    if (!counts[ch]) return false;
    counts[ch] -= 1;
  }
  return true;
}

export function createGame(seed) {
  const rng = makeRng(seed);
  const game = {
    seed,
    rng,
    phase: 'start', // 'start' | 'play' | 'end'
    round: 1,
    score: 0,
    hand: [],
    hoard: [],
    pattern: null,
    patternDeck: shuffle(rng, PATTERNS.map((p) => p.id)),
    currentWord: [], // tiles the player has picked this turn: {letter, from: 'hand'|'hoard', index}
    played: [], // banked words: {word, patternId, points, detail}
    feedback: null, // {kind: 'good'|'bad'|'info', text}
    thiefNote: null, // what the thief just stole, shown after a banked word
    lastBanked: null,
  };
  dealHand(game);
  game.pattern = patternById(game.patternDeck[0]);
  ensurePlayable(game);
  return game;
}

// Guarantee the round is winnable: if no word in the list matches the current
// pattern from the tiles on offer, swap hand tiles for the letters of a random
// pattern-matching word, one at a time, until one becomes spellable. At most
// the whole hand is swapped, so this always terminates with a playable word.
export function ensurePlayable(game) {
  if (findPlayableWord(game)) return;
  const matching = WORD_LIST.filter((word) => word.length >= MIN_WORD_LENGTH && word.length <= HAND_SIZE && game.pattern.test(word));
  if (matching.length === 0) return;
  const target = matching[Math.floor(game.rng() * matching.length)];
  // Swap the target word's letters into the first slots of the hand, one at
  // a time, so the word is spellable from the hand by the last swap at the
  // latest (distinct slots: a random slot could overwrite a letter just set).
  for (let i = 0; i < target.length; i += 1) {
    game.hand[i] = target[i];
    if (findPlayableWord(game)) return;
  }
}

function dealHand(game) {
  game.hand = [];
  for (let i = 0; i < HAND_SIZE; i += 1) game.hand.push(pick(game.rng, TILE_BAG));
}

export function availableTiles(game) {
  return [...game.hand, ...game.hoard];
}

// Add one tile to the word being built. `from` is 'hand' or 'hoard'.
export function pickTile(game, from, index) {
  if (game.phase !== 'play') return false;
  const pool = from === 'hand' ? game.hand : game.hoard;
  const letter = pool[index];
  if (letter === undefined) return false;
  if (game.currentWord.length >= 12) return false;
  game.currentWord.push({ letter, from, index });
  // Remove the tile from its pool so it cannot be picked twice.
  pool.splice(index, 1);
  return true;
}

// Remove the last letter of the word being built, returning its tile.
export function unpickLastTile(game) {
  const tile = game.currentWord.pop();
  if (!tile) return false;
  const pool = tile.from === 'hand' ? game.hand : game.hoard;
  pool.splice(tile.index, 0, tile.letter);
  return true;
}

// Put every picked tile back where it came from.
export function clearWord(game) {
  while (game.currentWord.length > 0) unpickLastTile(game);
  game.feedback = null;
}

export function currentWordString(game) {
  return game.currentWord.map((tile) => tile.letter).join('');
}

// Score a word: letter values (hoard letters doubled) + pattern bonus +
// steal-back bonus per hoard letter used. `picked` is the word's tiles as
// picked (each knows whether it came from the hand or the Hoard), because
// picked tiles have already left their pools by the time a word is scored.
export function scoreWord(word, picked) {
  const used = picked.filter((tile) => tile.from === 'hoard').map((tile) => tile.letter);
  const hoardCounts = letterCounts(used);
  let points = 0;
  for (const ch of word) {
    let value = letterValue(ch);
    if (hoardCounts[ch] > 0) {
      hoardCounts[ch] -= 1;
      value *= 2;
    }
    points += value;
  }
  points += PATTERN_BONUS;
  points += used.length * HOARD_STEALBACK_BONUS;
  return { points, hoardUsed: used };
}

// Validate and bank the word being built. Returns true when it banks.
export function submitWord(game) {
  if (game.phase !== 'play') return false;
  const word = currentWordString(game);
  if (word.length < MIN_WORD_LENGTH) {
    game.feedback = { kind: 'bad', text: `"${word || '…'}" is too short — words need at least ${MIN_WORD_LENGTH} letters.` };
    return false;
  }
  if (!isKnownWord(word)) {
    game.feedback = { kind: 'bad', text: `"${word}" is not in the word list — try another word.` };
    return false;
  }
  if (!game.pattern.test(word)) {
    game.feedback = {
      kind: 'bad',
      text: `"${word}" is a real word, but it misses the Wanted pattern — ${game.pattern.rule}`,
    };
    return false;
  }
  const { points, hoardUsed } = scoreWord(word, game.currentWord);
  game.score += points;
  const detailParts = [`${points} pts`];
  if (hoardUsed.length > 0) detailParts.push(`stole back ${hoardUsed.join('')} (+${hoardUsed.length * HOARD_STEALBACK_BONUS})`);
  game.played.push({ word, patternId: game.pattern.id, points, detail: detailParts.join(' · ') });
  game.lastBanked = { word, points, hoardUsed };
  game.feedback = {
    kind: 'good',
    text: `${word} banks ${points} points! Pattern matched (+${PATTERN_BONUS})${hoardUsed.length > 0 ? `, stole back ${hoardUsed.join('')} from the Hoard.` : ''}`,
  };
  game.currentWord = [];
  thiefSteals(game);
  refillHand(game);
  advanceRound(game);
  return true;
}

// The Thief steals the best-value tile left in the hand into the Hoard.
export function thiefSteals(game) {
  if (game.hand.length === 0) {
    game.thiefNote = null;
    return;
  }
  let bestIndex = 0;
  for (let i = 1; i < game.hand.length; i += 1) {
    if (letterValue(game.hand[i]) > letterValue(game.hand[bestIndex])) bestIndex = i;
  }
  const stolen = game.hand.splice(bestIndex, 1)[0];
  game.hoard.push(stolen);
  game.thiefNote = `The Thief stole your ${stolen} (${letterValue(stolen)} pts) into the Hoard — spell with it to steal it back!`;
}

// Draw tiles until the hand is full again.
export function refillHand(game) {
  while (game.hand.length < HAND_SIZE) game.hand.push(pick(game.rng, TILE_BAG));
}

function advanceRound(game) {
  if (game.round >= ROUNDS_PER_GAME) {
    game.phase = 'end';
    game.pattern = null;
    return;
  }
  game.round += 1;
  game.pattern = patternById(game.patternDeck[game.round - 1]);
  ensurePlayable(game);
}

export function finalRank(game) {
  return rankForScore(game.score);
}

// Find a word the current tiles can spell that matches the current pattern.
// Used by the deterministic screenshot staging (and by nobody else).
export function findPlayableWord(game) {
  const tiles = availableTiles(game);
  const candidates = [];
  // Prefer longer, higher-value words so the staged play shot looks strong.
  for (const word of WORD_LIST) {
    if (word.length < MIN_WORD_LENGTH) continue;
    if (!game.pattern.test(word)) continue;
    if (!canSpell(word, tiles)) continue;
    candidates.push(word);
  }
  candidates.sort((a, b) => {
    const scoreA = [...a].reduce((sum, ch) => sum + letterValue(ch), 0);
    const scoreB = [...b].reduce((sum, ch) => sum + letterValue(ch), 0);
    return scoreB - scoreA || b.length - a.length;
  });
  return candidates[0] ?? null;
}
