// Every game in the app, in the order children see them. See docs/new-game-guide.md.
import { flags } from '../flags.js';
import letters from './letters/game.js';
import pop from './pop/game.js';
import reading from './reading/game.js';
import sight from './sight/game.js';
import spelling from './spelling/game.js';
import victory from './victory/game.js';
import words from './words/game.js';

// Easiest first: letters, then matching words, then reading, then spelling.
export const games = [
  flags.popGame && pop,
  flags.lettersGame && letters,
  flags.wordsGame && words,
  flags.readingGame && reading,
  flags.spellingGame && spelling,
  flags.sightGame && sight,
  flags.victoryGame && victory,
].filter(Boolean);
