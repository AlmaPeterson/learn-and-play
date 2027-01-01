// Every game in the app, in the order children see them. See docs/new-game-guide.md.
import { flags } from '../flags.js';
import letters from './letters/game.js';
import pop from './pop/game.js';
import reading from './reading/game.js';
import sight from './sight/game.js';
import spelling from './spelling/game.js';
import victory from './victory/game.js';
import words from './words/game.js';

export const games = [flags.lettersGame && letters, flags.wordsGame && words, flags.popGame && pop, flags.spellingGame && spelling, flags.victoryGame && victory, flags.sightGame && sight, flags.readingGame && reading].filter(Boolean);
