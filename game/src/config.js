// LETTER THIEF — game configuration: every tunable number lives here.
// A round is one "Wanted" pattern to match. A game is ROUNDS_PER_GAME rounds.
export const ROUNDS_PER_GAME = 6;
export const HAND_SIZE = 8;
export const MIN_WORD_LENGTH = 3;
export const MAX_WORD_LENGTH = 8;

// Letter values, in the spirit of classic tile games (rare letters pay more).
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

// How often each letter shows up in the tile bag (roughly English frequency).
export const TILE_BAG = [
  'A', 'A', 'A', 'A', 'A', 'A', 'A', 'A', 'A',
  'B', 'B',
  'C', 'C',
  'D', 'D', 'D', 'D',
  'E', 'E', 'E', 'E', 'E', 'E', 'E', 'E', 'E', 'E', 'E', 'E',
  'F', 'F',
  'G', 'G', 'G',
  'H', 'H',
  'I', 'I', 'I', 'I', 'I', 'I', 'I', 'I', 'I',
  'J',
  'K',
  'L', 'L', 'L', 'L',
  'M', 'M',
  'N', 'N', 'N', 'N', 'N', 'N',
  'O', 'O', 'O', 'O', 'O', 'O', 'O', 'O',
  'P', 'P',
  'Q',
  'R', 'R', 'R', 'R', 'R', 'R',
  'S', 'S', 'S', 'S',
  'T', 'T', 'T', 'T', 'T', 'T',
  'U', 'U', 'U', 'U',
  'V', 'V',
  'W', 'W',
  'X',
  'Y', 'Y',
  'Z',
];

// Bonus for matching the round's Wanted pattern, and for stealing a letter back.
export const PATTERN_BONUS = 10;
export const HOARD_STEALBACK_BONUS = 5;

// End-of-game rank titles by total score.
export const RANKS = [
  { min: 150, title: 'MASTER THIEF', blurb: 'The Hoard is yours. The dictionary fears you.' },
  { min: 110, title: 'CAT BURGLAR', blurb: 'In through the window, out with the vowels.' },
  { min: 75, title: 'PICKPOCKET', blurb: 'Quick fingers, quicker words.' },
  { min: 45, title: 'SHOPPING-LIFTER', blurb: 'Small scores, but you never get caught.' },
  { min: 0, title: 'WINDOW-SHOPPER', blurb: 'You looked at the letters. Next time, take them.' },
];

export function rankForScore(score) {
  for (const rank of RANKS) {
    if (score >= rank.min) return rank;
  }
  return RANKS[RANKS.length - 1];
}
