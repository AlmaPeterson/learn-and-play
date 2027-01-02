// Sight Words: put three words into their sentences, then spell them.
import { draggable, stopDrag } from '../../core/drag.js';
import { playSound } from '../../core/feedback.js';
import { spell, stopSpelling } from '../../core/speller.js';
import { read, write } from '../../core/storage.js';
import { $, overlayOpen, picture, say } from '../../core/ui.js';
import { hush, saySentence, sayWord, voiceOn } from '../../core/voice.js';
import { allPlaced, fill, itemsOf, newGame, next, place, restore, shuffle, STARS, starsFor, wordToSpell } from './rules.js';
import { sets } from './sentences.js';
import { soundsOf } from './sounds.js';

const PLACE = 'sight-place';
let app = null;
let state = newGame();
let rows = []; // { item, el, gap }
let tiles = []; // { word, el }
let selected = null; // the tapped word
let tried = []; // { tile, row } that do not belong together. They cannot be tried again
let busy = false; // a sentence is being read, or the set is done
let timer = null;

const locked = () => busy || overlayOpen();
const placed = (word) => state.placed.includes(word);

function save(after) {
  state = after;
  write(PLACE, JSON.stringify(state));
}

function drawProgress() {
  $('title').textContent = `Set ${state.set + 1} of ${sets.length}`;
  drawStars(starsFor(state));
}

function drawStars(stars) {
  const dots = document.createElement('div');
  dots.id = 'word-dots';
  dots.setAttribute('role', 'img');
  dots.setAttribute('aria-label', `${stars} of ${STARS} stars`);
  dots.textContent = '⭐'.repeat(stars) + '☆'.repeat(STARS - stars);
  $('status').replaceChildren(dots);
}

function showSet() {
  if (allPlaced(state)) return showSpelling();
  wait(false);
  selected = null;
  tried = [];
  drawProgress();
  say('Drag each word to its sentence');
  $('spell').hidden = true;
  $('sight').hidden = false;
  rows = shuffle(itemsOf(state)).map(drawRow);
  tiles = shuffle(itemsOf(state)).map(drawTile);
  $('sentences').replaceChildren(...rows.map((row) => row.el));
  $('sight-words').replaceChildren(...tiles.map((tile) => tile.home));
}

// A sentence with a gap. The gap is always the same width, so it does not give the word away.
function sentenceText({ sentence }) {
  const text = document.createElement('span');
  text.className = 'sentence';
  const gap = document.createElement('span');
  gap.className = 'gap';
  gap.setAttribute('aria-label', 'missing word');
  const [before, after] = sentence.split('___');
  text.append(before, gap, after);
  return { text, gap };
}

function drawRow(item) {
  const { text, gap } = sentenceText(item);
  const el = document.createElement('button');
  el.className = 'sentence-row';
  el.append(picture(item.art), text);
  const row = { item, el, gap };
  el.addEventListener('click', () => tapRow(row));
  if (placed(item.word)) fillRow(row);
  return row;
}

function fillRow({ item, el, gap }) {
  gap.textContent = item.word;
  gap.removeAttribute('aria-label');
  gap.classList.add('filled');
  el.classList.add('done');
}

const wasTried = (tile, row) => tried.some((t) => t.tile === tile && t.row === row);
// Dims the sentences that were already tried with the word that is picked now.
const dim = (tile) => { for (const row of rows) row.el.classList.toggle('tried', !!tile && !placed(row.item.word) && wasTried(tile, row)); };

function drawTile({ word }) {
  const el = document.createElement('button');
  el.className = 'sight-word';
  el.textContent = word;
  el.setAttribute('aria-pressed', 'false');
  el.hidden = placed(word);
  const home = document.createElement('div'); // keeps its place while the word is away
  home.className = 'word-home';
  home.append(el);
  const tile = { word, el, home };
  const open = () => rows.filter((row) => !placed(row.item.word) && !wasTried(tile, row));
  draggable(el, {
    locked,
    places: () => open().map((row) => row.el),
    reach: [0.55, 0.6], // not far, because the words wait just under the last sentence
    lift() { select(null); dim(tile); sayWord(word); },
    end() { dim(selected); },
    tap() { select(selected === tile ? null : tile); sayWord(word); },
    drop(i) { if (i >= 0) tryWord(tile, open()[i]); },
  });
  return tile;
}

function select(tile) {
  selected = tile;
  dim(tile);
  for (const { el } of tiles) {
    el.classList.toggle('selected', el === tile?.el);
    el.setAttribute('aria-pressed', String(el === tile?.el));
  }
}

// A finished sentence is read again. Any other needs a word first.
function tapRow(row) {
  if (locked()) return;
  if (placed(row.item.word)) return void saySentence(fill(row.item));
  if (!selected) return say('Tap a word first, then its sentence');
  if (!wasTried(selected, row)) tryWord(selected, row);
}

function tryWord(tile, row) {
  select(null);
  const { right, state: after } = place(state, tile.word, row.item);
  if (!right) {
    tried.push({ tile, row });
    playSound('wrong');
    say('Not that one. Try again!');
    for (const el of [tile.el, row.el]) {
      el.classList.add('wrong');
      setTimeout(() => el.classList.remove('wrong'), 700);
    }
    return;
  }
  save(after); // right away, so leaving loses nothing
  tile.el.hidden = true;
  fillRow(row);
  drawProgress();
  say(`Yes! ${fill(row.item)}`);
  playSound('right');
  app.rightAnswer(row.el);
  listen(saySentence(fill(row.item), 0.45));
}

// The words wait until the sentence has been read, so children hear all of it.
// Before spelling there is time to read the last one, even without sound.
async function listen(reading) {
  wait(true);
  const seconds = await reading;
  if (seconds === null) return; // the child left
  timer = allPlaced(state)
    ? setTimeout(showSpelling, Math.max(2000, seconds * 1000 + 500))
    : setTimeout(() => wait(false), seconds * 1000);
}

function wait(on) {
  busy = on;
  $('sight-words').classList.toggle('waiting', on);
}

// ---- spelling, as in Special Sounds Spelling, and then the word is sounded out ----
function showSpelling() {
  $('sight').hidden = true;
  drawProgress();
  const item = itemsOf(state)[state.spelled];
  const clue = document.createElement('span');
  clue.className = 'clue';
  clue.append(picture(item.art), sentenceText(item).text);
  spell({
    word: wordToSpell(state),
    clue,
    sounds: soundsOf(wordToSpell(state)),
    done(tile, heard) {
      app.rightAnswer(tile);
      const { event, state: after } = next(state);
      passed(event, after, heard);
    },
  });
}

// Saved right away. The next word or the message waits until the word has been sounded out.
function passed(event, after, heard) {
  const items = itemsOf(state);
  save(after);
  if (event === 'word') { heard.then(showSpelling); return; }
  drawStars(STARS);
  const won = event === 'finished';
  const earned = app.finishLevel(won);
  $('play').inert = true;
  const list = (set) => set.map((item) => item.word).join(', ');
  heard.then(() => app.celebrate({
    earned,
    won,
    image: won ? 'art/letters/trophy.svg' : items.at(-1).art,
    title: won ? 'You know them all!' : `You know ${items.length} more words!`,
    text: won ? 'You learned 100 sight words!' : `You learned: ${list(items)}.`,
    next: 'Next words',
  }));
}

export default {
  id: 'sight',
  name: 'Sight Words',
  image: 'art/sight/splash.svg',
  color: '#e6e3fb',
  progress() { const s = restore(read(PLACE)); return s ? `Set ${s.set + 1} of ${sets.length}` : ''; },
  record: () => '',
  start(shared, fresh) {
    app = shared;
    voiceOn(true);
    if (fresh) write(PLACE, '');
    state = restore(read(PLACE)) || newGame();
    showSet();
  },
  leave() {
    clearTimeout(timer);
    stopDrag();
    stopSpelling();
    hush();
    voiceOn(false);
  },
  skipLevel() { // test button
    clearTimeout(timer);
    stopSpelling();
    hush();
    busy = true;
    const { event, state: after } = next({ ...state, spelled: itemsOf(state).length - 1 });
    passed(event, after, Promise.resolve());
  },
};
