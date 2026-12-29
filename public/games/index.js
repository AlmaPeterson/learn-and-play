// Every game in the app, in the order children see them. See docs/new-game-guide.md.
import { flags } from '../flags.js';
import letters from './letters/game.js';
import words from './words/game.js';

export const games = [flags.lettersGame && letters, flags.wordsGame && words].filter(Boolean);
