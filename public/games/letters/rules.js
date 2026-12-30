// Game rules only: no screen code here, so everything can be tested.
import { alphabet } from './letters.js';

export const rules = { lettersPerLevel: 3, roundsPerLevel: 2 };

// ABC, DEF, ... and YZ, which only has two letters left.
export const levels = [];
for (let i = 0; i < alphabet.length; i += rules.lettersPerLevel) {
  levels.push(alphabet.slice(i, i + rules.lettersPerLevel));
}

export const newGame = () => ({ level: 0, round: 0, matched: [] });

// Returns the next state and what happened: right, round, level, finished or restart.
export function answer(state, letter, animalLetter) {
  if (letter !== animalLetter) return { state: newGame(), event: 'restart' };
  const matched = [...state.matched, letter];
  if (matched.length < levels[state.level].length) return { state: { ...state, matched }, event: 'right' };
  if (state.round + 1 < rules.roundsPerLevel) {
    return { state: { ...state, round: state.round + 1, matched: [] }, event: 'round' };
  }
  if (state.level + 1 < levels.length) {
    return { state: { level: state.level + 1, round: 0, matched: [] }, event: 'level' };
  }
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

// With three letters, the pictures never all sit straight across from their letters.
// With two (Y Z) that rule would give the answer away, so it is left to chance.
export function deal(letters, random = Math.random) {
  const left = shuffle(letters, random);
  let right = shuffle(letters, random);
  while (letters.length > 2 && right.every((x, i) => x === left[i])) right = shuffle(letters, random);
  return { left, right };
}

// place: the round and the letters matched in it, so coming back goes on from there.
// Without it, a level starts from its learning page.
export function restore(text, place = null) {
  const level = restoreLevel(text) || newGame();
  try {
    const { level: n, round, matched } = JSON.parse(place);
    const letters = levels[level.level];
    if (n === level.level && Number.isInteger(round) && round >= 0 && round < rules.roundsPerLevel
      && Array.isArray(matched) && new Set(matched).size === matched.length && matched.length < letters.length
      && matched.every((letter) => letters.includes(letter)) && (round || matched.length)) return { level: n, round, matched };
  } catch { /* fall through */ }
  return level.level ? level : null;
}
function restoreLevel(text) {
  const n = text === null || text === '' ? NaN : Number(text);
  return Number.isInteger(n) && n > 0 && n < levels.length ? { ...newGame(), level: n } : null;
}
