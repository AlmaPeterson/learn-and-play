// Where the child is in the game. No screen code here, so it can be tested.
// The rules of the letters themselves are in core/letters.js.
import { sounds } from './sounds.js';

export const newGame = () => ({ level: 0, word: 0 });
export const wordAt = ({ level, word }) => sounds[level].words[word];

// The next place, and what happened: word, level or finished.
export function next(state) {
  if (state.word + 1 < sounds[state.level].words.length) return { state: { ...state, word: state.word + 1 }, event: 'word' };
  if (state.level + 1 < sounds.length) return { state: { level: state.level + 1, word: 0 }, event: 'level' };
  return { state: newGame(), event: 'finished' };
}

// Saved data may be missing or damaged.
export function restore(text) {
  try {
    const { level, word } = JSON.parse(text);
    if (Number.isInteger(level) && Number.isInteger(word) && sounds[level]?.words[word] && (level || word)) return { level, word };
  } catch { /* fall through */ }
  return null;
}
