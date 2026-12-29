// Spelling rules only: no screen code here, so everything can be tested.
import { sounds } from './sounds.js';

export const rules = { missesForHelp: 2 };
export const newGame = () => ({ level: 0, word: 0 });
export const wordAt = ({ level, word }) => sounds[level].words[word];

// The next place, and what happened: word, level or finished.
export function next(state) {
  if (state.word + 1 < sounds[state.level].words.length) return { state: { ...state, word: state.word + 1 }, event: 'word' };
  if (state.level + 1 < sounds.length) return { state: { level: state.level + 1, word: 0 }, event: 'level' };
  return { state: newGame(), event: 'finished' };
}

// The letters in a mixed order that never already spells the word.
export function scramble(word, random = Math.random) {
  const out = [...word];
  do {
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
  } while (out.join('') === word);
  return out;
}

// Which places are right. Letters are compared, not tiles, so either e in "sleep" may go first.
export const check = (word, letters) => [...word].map((letter, i) => letters[i] === letter);

// Saved data may be missing or damaged.
export function restore(text) {
  try {
    const { level, word } = JSON.parse(text);
    if (Number.isInteger(level) && Number.isInteger(word) && sounds[level]?.words[word] && (level || word)) return { level, word };
  } catch { /* fall through */ }
  return null;
}
