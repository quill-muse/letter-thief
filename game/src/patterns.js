// LETTER THIEF — the Wanted patterns.
// Each round the game posts one Wanted card: a word shape the player must match
// to bank points. A valid word that misses the pattern scores nothing, so the
// pattern is the puzzle of the round, not decoration.
import { LETTER_VALUES } from './config.js';

const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

function hasDoubleLetter(word) {
  for (let i = 0; i + 1 < word.length; i += 1) {
    if (word[i] === word[i + 1]) return true;
  }
  return false;
}

function hasTwoVowelsInRow(word) {
  for (let i = 0; i + 1 < word.length; i += 1) {
    if (VOWELS.has(word[i]) && VOWELS.has(word[i + 1])) return true;
  }
  return false;
}

function letterValueSum(word) {
  let sum = 0;
  for (const ch of word) sum += LETTER_VALUES[ch] ?? 1;
  return sum;
}

// Every pattern: an id, a short name for the Wanted card, a one-line rule the
// player reads, and a test the word must pass.
export const PATTERNS = [
  {
    id: 'long-haul',
    name: 'LONG HAUL',
    rule: 'Spell a word of 6 letters or more.',
    hint: 'Long words pay: every letter scores.',
    test: (word) => word.length >= 6,
  },
  {
    id: 'five-alive',
    name: 'FIVE ALIVE',
    rule: 'Spell a word of exactly 5 letters.',
    hint: 'Not 4, not 6 — exactly 5.',
    test: (word) => word.length === 5,
  },
  {
    id: 'starts-with-s',
    name: 'S-TEAM',
    rule: 'Spell a word that starts with S.',
    hint: 'S is the commonest starting letter — use it.',
    test: (word) => word.startsWith('S'),
  },
  {
    id: 'starts-with-vowel',
    name: 'VOWEL LEAD',
    rule: 'Spell a word that starts with a vowel (A, E, I, O, U).',
    hint: 'A, E, I, O or U first.',
    test: (word) => VOWELS.has(word[0]),
  },
  {
    id: 'double-trouble',
    name: 'DOUBLE TROUBLE',
    rule: 'Spell a word with a double letter (LL, EE, OO…).',
    hint: 'Look for twins: LL, SS, EE, OO.',
    test: hasDoubleLetter,
  },
  {
    id: 'ends-in-e',
    name: 'SILENT E',
    rule: 'Spell a word that ends in E.',
    hint: 'Half the dictionary ends in E.',
    test: (word) => word.endsWith('E'),
  },
  {
    id: 'ends-in-ing',
    name: 'IN THE ACT',
    rule: 'Spell a word that ends in ING.',
    hint: 'Verbs in progress: SING, JUMPING…',
    test: (word) => word.endsWith('ING'),
  },
  {
    id: 'high-roller',
    name: 'HIGH ROLLER',
    rule: 'Spell a word holding a J, Q, X or Z.',
    hint: 'Rare letters are worth 8–10 points each.',
    test: (word) => /[JQXZ]/.test(word),
  },
  {
    id: 'vowel-pair',
    name: 'DOUBLE VOWEL',
    rule: 'Spell a word with two vowels side by side (EA, OO, AI…).',
    hint: 'EA, OO, AI, OU — pairs pay.',
    test: hasTwoVowelsInRow,
  },
  {
    id: 'no-e',
    name: 'NO E ALLOWED',
    rule: 'Spell a word with no letter E in it.',
    hint: 'The commonest letter is banned this round.',
    test: (word) => !word.includes('E'),
  },
  {
    id: 'heavyweight',
    name: 'HEAVYWEIGHT',
    rule: 'Spell a word whose letters are worth 12 points or more.',
    hint: 'Rare letters push the value up fast.',
    test: (word) => letterValueSum(word) >= 12,
  },
  {
    id: 'ends-in-t',
    name: 'HARD STOP',
    rule: 'Spell a word that ends in T.',
    hint: 'T is a friendly ending: AT, IT, OUT…',
    test: (word) => word.endsWith('T'),
  },
];

export function patternById(id) {
  return PATTERNS.find((pattern) => pattern.id === id) ?? PATTERNS[0];
}
