// Game rules only: no screen code here, so everything can be tested.
import { games, sets, tooAlike } from './letters.js';

export const rules = {
  find: 7, // how many of the letter to tap in each game
  others: 4, // other letters on the screen, all different
  rest: 1000, // ms in which nothing can be tapped after a wrong letter, so tapping everything does not help
  // Coins are paid on these taps only: 2 in each game, 10 for a letter, like the 10 answers of a level in other games.
  payOn: [4, 7],
};

// place: the letters on the screen now, and which were tapped, right and wrong: { items: ['A', 'B', ...], tapped: [0, 4], missed: [1] }
const newSet = (laps = 0) => ({ done: [], laps, letter: null, game: 0, place: null });
// set: 'upper' or 'lower', or null while choosing. laps: how many times all 26 were finished.
export const newGame = (old = null) => ({ set: null, upper: newSet(old?.upper.laps), lower: newSet(old?.lower.laps) });

export function shuffle(list, random = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function deal(set, letter, random = Math.random) {
  const not = [letter, ...tooAlike(set, letter)];
  const others = shuffle(sets[set].filter((l) => !not.includes(l)), random).slice(0, rules.others);
  return { items: shuffle([...Array(rules.find).fill(letter), ...others], random), tapped: [], missed: [] };
}

// The next letter that is not finished, after this one, and then from A again.
export function nextLetter(set, done, after = null) {
  const all = sets[set], from = all.indexOf(after) + 1;
  return [...all.slice(from), ...all.slice(0, from)].find((l) => !done.includes(l)) ?? null;
}

const change = (state, part) => ({ ...state, [state.set]: { ...state[state.set], ...part } });
export const begin = (state, letter, random) => change(state, { letter, game: 0, place: deal(state.set, letter, random) });
// Picks capital or small letters, and goes on where that set was left.
export function chooseSet(state, set, random) {
  const next = { ...state, set };
  return next[set].letter ? next : begin(next, nextLetter(set, next[set].done), random);
}
// Picking the letter that was left in the middle goes on with it.
export const pickLetter = (state, letter, random) => (state[state.set].letter === letter ? state : begin(state, letter, random));

// Returns the next state and what happened: 'wrong', 'again' (was tapped before, right or wrong: the same mistake cannot be made twice), 'right', 'game', 'letter' or 'set'.
// After a game the next one is ready in the state, so closing the app then loses nothing.
export function tap(state, index, random = Math.random) {
  const now = state[state.set];
  const { items, tapped, missed } = now.place;
  if (tapped.includes(index) || missed.includes(index)) return { state, event: 'again' };
  if (items[index] !== now.letter) return { state: change(state, { place: { items, tapped, missed: [...missed, index] } }), event: 'wrong' };
  const count = tapped.length + 1, pays = rules.payOn.includes(count);
  if (count < rules.find) return { state: change(state, { place: { items, tapped: [...tapped, index], missed } }), event: 'right', pays };
  if (now.game + 1 < games.length) return { state: change(state, { game: now.game + 1, place: deal(state.set, now.letter, random) }), event: 'game', pays };
  return { ...finishLetter(state, random), pays };
}

export function finishLetter(state, random = Math.random) {
  const now = state[state.set];
  const done = sets[state.set].filter((l) => l === now.letter || now.done.includes(l));
  if (done.length === sets[state.set].length) return { state: { ...state, set: null, [state.set]: newSet(now.laps + 1) }, event: 'set' };
  const next = nextLetter(state.set, done, now.letter);
  return { state: begin(change(state, { done }), next, random), event: 'letter' };
}

// Saved data may be missing, damaged, or from an older version. Whatever is fine is kept.
export function restore(text) {
  let s;
  try { s = JSON.parse(text); } catch { return null; }
  if (!s || typeof s !== 'object') return null;
  const state = { set: sets[s.set] ? s.set : null };
  for (const set of Object.keys(sets)) {
    const { done, laps, letter, game, place } = s[set] || {};
    const out = newSet(Number.isInteger(laps) && laps > 0 && laps < 10000 ? laps : 0);
    if (Array.isArray(done)) out.done = sets[set].filter((l) => done.includes(l));
    if (out.done.length === sets[set].length) out.done = [];
    if (sets[set].includes(letter)) {
      out.letter = letter;
      out.game = Number.isInteger(game) && games[game] ? game : 0;
      out.place = fairPlace(place, set, letter) ? { items: place.items, tapped: place.tapped, missed: missedIn(place, letter) } : deal(set, letter);
    }
    state[set] = out;
  }
  if (state.set && !state[state.set].letter) state.set = null;
  return state;
}
// Saves from before this was kept have none.
const missedIn = ({ items, missed }, letter) => (Array.isArray(missed) ? items.flatMap((l, i) => (l !== letter && missed.includes(i) ? [i] : [])) : []);
function fairPlace(place, set, letter) {
  if (!Array.isArray(place?.items) || !Array.isArray(place.tapped)) return false;
  const { items, tapped } = place;
  return items.length === rules.find + rules.others && items.every((l) => sets[set].includes(l)) &&
    items.filter((l) => l === letter).length === rules.find &&
    tapped.length < rules.find && new Set(tapped).size === tapped.length && tapped.every((i) => items[i] === letter);
}

// ---- where things are on the screen ----
// Places for count things in a box, as { x, y, size } from the middle of each. They never overlap or leave the box.
// wide: how many times wider than high a thing is. loose: how much of the free room is used to scatter them.
export function spread(count, width, height, { biggest = 150, loose = 0.8 } = {}) {
  let best = { size: 0 };
  for (let columns = 1; columns <= count; columns++) {
    const rows = Math.ceil(count / columns);
    const size = Math.min(width / columns, height / rows);
    if (size > best.size) best = { size, columns, rows };
  }
  const { columns, rows } = best;
  const size = Math.min(best.size * 0.9, biggest);
  const extra = columns * rows - count; // rows with one thing less, in the middle
  const places = [];
  for (let row = 0; row < rows; row++) {
    const here = columns - Math.floor((extra + row) / rows);
    const cell = width / here, high = height / rows;
    for (let i = 0; i < here; i++) {
      const n = places.length;
      // Always the same scatter for the same place, so turning the iPad does not mix things up.
      const off = (k, room) => (((n * k) % 1) - 0.5) * loose * Math.max(0, room - size);
      places.push({ x: cell * (i + 0.5) + off(0.618, cell), y: high * (row + 0.5) + off(0.377, high), size });
    }
  }
  return places;
}

// Things that travel go around in lanes: up for balloons, sideways for fish. At every moment everything is
// on the screen or about to come back. long: the way they travel. across: the other way.
// Gives { lane, at, size, turn }: at is where in the lane's loop it starts, loop is how long the loop is.
export function lanes(count, long, across, { size, gap = 1.12, thing = 1 } = {}) {
  const many = Math.max(1, Math.min(count, Math.floor(across / (size * gap))));
  const loop = long + size * thing;
  return Array.from({ length: count }, (_, i) => {
    const lane = i % many, inLane = Math.ceil((count - lane) / many);
    return { lane, lanes: many, size, loop, middle: (across * (lane + 0.5)) / many, at: loop * (((Math.floor(i / many)) / inLane + lane * 0.382) % 1) };
  });
}
