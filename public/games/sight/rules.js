// Sight Words rules only: no screen code here, so everything can be tested.
// A set is played in two parts: put each word in its sentence, then spell each word.
import { sets } from './sentences.js';

// placed: words already in their sentences. spelled: how many are spelled.
export const newGame = () => ({ set: 0, placed: [], spelled: 0 });
export const itemsOf = ({ set }) => sets[set];
export const allPlaced = (state) => state.placed.length === itemsOf(state).length;
export const wordToSpell = (state) => itemsOf(state)[state.spelled].word;
// One star to start with, one for all three sentences, and one for spelling all three words.
export const STARS = 3;
export const starsFor = (state) => (allPlaced(state) ? 2 : 1);
export const fill = ({ word, sentence }) => sentence.replace('___', word);

// Tries a word in a sentence. A word that is wrong, or already placed, changes nothing.
export function place(state, word, item) {
  const right = item.word === word && !state.placed.includes(word);
  return { right, state: right ? { ...state, placed: [...state.placed, word] } : state };
}

// After a word is spelled: the next place, and what happened: word, set or finished.
export function next(state) {
  if (state.spelled + 1 < itemsOf(state).length) return { state: { ...state, spelled: state.spelled + 1 }, event: 'word' };
  if (state.set + 1 < sets.length) return { state: { ...newGame(), set: state.set + 1 }, event: 'set' };
  return { state: newGame(), event: 'finished' };
}

export function shuffle(list, random = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Saved data may be missing or damaged. The placed words are kept too, so leaving
// and coming back does not pay for the same sentence twice.
export function restore(text) {
  try {
    const { set, placed, spelled } = JSON.parse(text);
    const words = sets[set].map((item) => item.word);
    const good = Number.isInteger(set) && Array.isArray(placed) && new Set(placed).size === placed.length
      && placed.every((word) => words.includes(word))
      && Number.isInteger(spelled) && spelled >= 0 && spelled < words.length
      && (!spelled || placed.length === words.length);
    if (good && (set || placed.length)) return { set, placed, spelled };
  } catch { /* fall through */ }
  return null;
}
