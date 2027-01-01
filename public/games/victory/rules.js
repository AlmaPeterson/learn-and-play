// Where the child is in the book. No screen code here, so it can be tested.
// The rules of the letters themselves are in core/letters.js.
import { pages } from './pages.js';

export const SET = 5; // words for a minute of fireworks
const SHORTEST = 3; // a shorter set at the end of a page joins the one before

export const findPage = (id) => pages.find((page) => page.id === id) || null;
export const levels = [...new Set(pages.map((page) => page.level))].map((level) => ({ level, pages: pages.filter((page) => page.level === level) }));

// page: the one being spelled, or null while picking. at: { page id: words spelled there so far }.
// done: ids of the finished pages. laps: times the whole book was finished.
export const newGame = (laps = 0) => ({ page: null, at: {}, done: [], laps });
export const wordAt = ({ page, at }) => findPage(page).words[at[page] || 0];
export const pick = (state, page) => ({ ...state, page });

// The set that the word at this place is in: { from, to }, and to is the first word after it.
export function setAt(place, count) {
  let from = Math.floor(place / SET) * SET;
  if (from && count - from < SHORTEST) from -= SET;
  const to = count - (from + SET) < SHORTEST ? count : from + SET;
  return { from, to };
}

// The word was spelled. What happened: word, set, page or finished (the whole book).
export function next(state) {
  const { page, at, done, laps } = state, count = findPage(page).words.length, place = (at[page] || 0) + 1;
  if (place < count) return { state: { ...state, at: { ...at, [page]: place } }, event: place === setAt(place - 1, count).to ? 'set' : 'word' };
  const { [page]: _, ...others } = at; // a finished page starts over when it is picked again
  const after = { page: null, at: others, done: done.includes(page) ? done : [...done, page], laps };
  if (after.done.length === pages.length) return { state: newGame(laps + 1), event: 'finished' };
  return { state: after, event: 'page' };
}

// Saved data may be missing, damaged, or about a page that has changed since.
export function restore(text) {
  try {
    const { page, at, done, laps } = JSON.parse(text);
    const whole = (n, most) => Number.isInteger(n) && n > 0 && n < most;
    return {
      page: findPage(page) ? page : null,
      at: Object.fromEntries(Object.entries(at).filter(([id, place]) => findPage(id) && whole(place, findPage(id).words.length))),
      done: pages.map(({ id }) => id).filter((id) => done.includes(id)),
      laps: whole(laps, 10000) ? laps : 0,
    };
  } catch { return null; }
}
