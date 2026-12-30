// Every game in the app, in the order children see them. See docs/new-game-guide.md.
import { flags } from '../flags.js';
import letters from './letters/game.js';
import reading from './reading/game.js';
import sight from './sight/game.js';
import spelling from './spelling/game.js';
import words from './words/game.js';

export const games = [flags.lettersGame && letters, flags.wordsGame && words, flags.spellingGame && spelling, flags.sightGame && sight, flags.readingGame && reading].filter(Boolean);
