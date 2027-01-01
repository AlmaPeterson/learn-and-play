// Victory Spelling: every page of the Victory Drill Book. See and hear a word, then put its letters in order.
// A word without a picture has a sentence with a blank instead.
import { spell, stopSpelling } from '../../core/speller.js';
import { read, write } from '../../core/storage.js';
import { $, button, make, picture, pickerTop, say } from '../../core/ui.js';
import { hush, sayWord, sayWordInSentence, voiceOn } from '../../core/voice.js';
import { pages } from './pages.js';
import { findPage, levels, newGame, next, pick, restore, setAt, wordAt } from './rules.js';

const PLACE = 'victory-place';
const TROPHY = 'art/letters/trophy.svg';
let app = null;
let state = newGame();
let timer = null;

const load = () => restore(read(PLACE)) || newGame();
const save = () => write(PLACE, JSON.stringify(state));
const placeOf = (id) => state.at[id] || 0;

function stop() {
  clearTimeout(timer);
  stopSpelling();
  hush();
}

// ---- picking a page ----
// Every page can be picked. Finished ones are green with a check mark, and can be played again.
function showPages() {
  stop();
  const { page, done: finished, at, laps } = state; // page: the one left in the middle
  pickerTop({
    keep: page && { text: findPage(page).title, run: () => play(page) },
    startOver: (page || finished.length || Object.keys(at).length) && {
      text: 'The check marks go away. Your coins stay.',
      run: () => { state = newGame(laps); save(); showPages(); },
    },
  });
  const list = make('div', 'level-list');
  list.append(...levels.map(({ level, pages: all }) => {
    const box = make('section', 'level');
    const row = make('div', 'pages');
    row.append(...all.map(({ id, title, words }) => {
      const done = state.done.includes(id), place = placeOf(id);
      const el = button(`page victory-page${done ? ' done' : ''}`, title, () => play(id));
      el.append(make('small', '', `page ${id}${place ? ` · ${place} of ${words.length}` : ''}${done ? ' ✓' : ''}`));
      return el;
    }));
    box.append(make('h2', '', `Level ${level}`), row);
    return box;
  }));
  $('spell').hidden = true;
  $('reading').hidden = false;
  $('title').textContent = 'Victory Spelling';
  $('status').replaceChildren();
  say(state.done.length ? `Pick a page! ${state.done.length} of ${pages.length} done` : 'Pick a page!');
  $('reading').replaceChildren(list);
  // The first page that is not finished is in sight.
  const open = pages.findIndex(({ id }) => !state.done.includes(id));
  $('reading').scrollTop = 0;
  if (open > 0) list.querySelectorAll('.page')[open].closest('.level').scrollIntoView({ block: 'start' });
}

function play(id) {
  state = pick(state, id);
  save();
  pickerTop();
  $('reading').hidden = true;
  showWord();
}

// ---- spelling ----
function drawStatus() {
  const { title, words } = findPage(state.page);
  const place = placeOf(state.page), { from, to } = setAt(place, words.length);
  $('title').textContent = title;
  const dots = make('div', '', '⭐'.repeat(place - from) + '☆'.repeat(to - place));
  dots.id = 'word-dots';
  dots.setAttribute('role', 'img');
  dots.setAttribute('aria-label', `Word ${place + 1} of ${words.length}`);
  $('status').replaceChildren(button('head-button', 'Pages', showPages), dots);
}

// The sentence, with a line where the word belongs.
export function blank({ word, sentence }) {
  const at = sentence.search(new RegExp(`\\b${word}\\b`, 'i'));
  return [sentence.slice(0, at), sentence.slice(at + word.length)];
}

function clueFor(item) {
  if (item.art) return picture(`art/${item.art}.svg`);
  const [before, after] = blank(item);
  const clue = make('span', 'victory-sentence');
  const line = make('span', 'victory-blank');
  line.setAttribute('role', 'img');
  line.setAttribute('aria-label', 'blank');
  // A full stop or comma after the line stays on the same row as it.
  const [mark] = after.match(/^\S*/);
  const together = make('span', 'victory-together');
  together.append(line, mark);
  clue.append(before, together, after.slice(mark.length));
  return clue;
}

function showWord() {
  const item = wordAt(state);
  const hear = () => (item.art ? sayWord(item.word) : sayWordInSentence(item.word, item.sentence));
  drawStatus();
  spell({
    word: item.word,
    clue: clueFor(item),
    introduce: hear,
    again: hear,
    done(tile) {
      app.rightAnswer(tile);
      const { event, state: after } = next(state);
      passed(event, after, 1700);
    },
  });
}

// Saved right away, so leaving before the message loses nothing.
function passed(event, after, wait) {
  const { title, words } = findPage(state.page), { art } = wordAt(state);
  state = after;
  save();
  if (event === 'word') { timer = setTimeout(showWord, wait); return; }
  const won = event === 'finished';
  const earned = app.finishLevel(won);
  $('play').inert = true;
  const left = words.length - placeOf(state.page);
  timer = setTimeout(() => app.celebrate({
    earned,
    won,
    image: event === 'set' ? (art ? `art/${art}.svg` : '') : TROPHY,
    title: won ? 'Victory! You spelled the whole book!' : event === 'page' ? `You finished ${title}!` : 'Great spelling!',
    text: won ? `All ${pages.length} pages and ${pages.reduce((sum, page) => sum + page.words.length, 0)} words!`
      : event === 'page' ? `${state.done.length} of ${pages.length} pages done.` : `${left} more ${left === 1 ? 'word' : 'words'} on this page.`,
    next: event === 'page' ? 'Pick a page' : 'Next words',
  }), wait);
}

export default {
  id: 'victory',
  name: 'Victory Spelling',
  image: 'art/drill/victory.svg',
  color: '#d8f3ee',
  choosesFirst: true,
  minuteEachLevel: true, // five words to spell is a long level
  // Shown on the home screen. Empty when there is nothing to go back to.
  progress() {
    const s = load();
    if (s.page) return findPage(s.page).title;
    return s.done.length || s.laps || Object.keys(s.at).length ? `${s.done.length} of ${pages.length} pages` : '';
  },
  record: () => '',
  start(shared, fresh, pick) {
    app = shared;
    voiceOn(true);
    state = load();
    if (fresh) { state = newGame(state.laps); save(); }
    if (state.page && !pick) play(state.page);
    else showPages();
  },
  leave() {
    stop();
    $('play').inert = false;
    voiceOn(false);
  },
  skipLevel() { // test button: the rest of these five words
    if (!state.page || $('spell').hidden) return;
    stop();
    const { to } = setAt(placeOf(state.page), findPage(state.page).words.length);
    state = { ...state, at: { ...state.at, [state.page]: to - 1 } };
    const { event, state: after } = next(state);
    passed(event, after, 0);
  },
};
