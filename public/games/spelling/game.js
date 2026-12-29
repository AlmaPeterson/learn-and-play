// Special Sounds Spelling: see and hear a word, then put its letters in order. Five words for each sound.
import { playSound } from '../../core/feedback.js';
import { read, write } from '../../core/storage.js';
import { $, overlayOpen, picture, say } from '../../core/ui.js';
import { hush, sayWord, voiceOn } from '../../core/voice.js';
import { flags } from '../../flags.js';
import { check, newGame, next, restore, rules, scramble, wordAt } from './rules.js';
import { artFor, sounds } from './sounds.js';

const PLACE = 'spelling-place';
const DRAG_DISTANCE = 10; // fingers wobble, so a small movement still counts as a tap
let app = null;
let state = newGame();
let word = '';
let tiles = []; // { letter, el, slot: number or null, fixed }
let misses = 0;
let busy = false; // checking a finished word
let drag = null; // { tile, id, x, y, moved }
let ignoreClicksUntil = 0;
let timer = null;

const place = () => sounds[state.level];
const inSlot = (i) => tiles.find((t) => t.slot === i);

function drawProgress() {
  const { sound, words } = place();
  $('title').textContent = `Sound ${state.level + 1} of ${sounds.length}: ${sound}`;
  const dots = document.createElement('div');
  dots.id = 'word-dots';
  dots.setAttribute('role', 'img');
  dots.setAttribute('aria-label', `Word ${state.word + 1} of ${words.length}`);
  dots.textContent = '⭐'.repeat(state.word) + '☆'.repeat(words.length - state.word);
  $('status').replaceChildren(dots);
}

// ---- first look: the whole word, with its special sound in blue ----
function showWord() {
  endDrag();
  busy = false;
  word = wordAt(state);
  tiles = [];
  $('spell').hidden = false;
  drawProgress();
  say('Look, listen and remember');
  $('spell-picture').replaceChildren(picture(artFor(word)));
  const { sound } = place();
  const whole = document.createElement('div');
  whole.id = 'whole-word';
  const blue = document.createElement('b');
  blue.textContent = sound;
  whole.append(blue, word.slice(sound.length));
  $('slots').replaceChildren(whole);
  $('tray').replaceChildren();
  button('I’m ready!', () => { misses = 0; showLetters(); }, true);
  sayWord(word);
}

function button(text, run, big) {
  $('spell-button').textContent = text;
  $('spell-button').classList.toggle('big', big);
  $('spell-button').onclick = run;
}

// ---- spelling ----
function showLetters() {
  say('Put the letters in order');
  $('slots').replaceChildren(...[...word].map((letter) => {
    const slot = document.createElement('div');
    slot.className = 'slot';
    slot.dataset.letter = letter; // shown faintly after a few misses
    return slot;
  }));
  const homes = [];
  tiles = scramble(word).map((letter) => {
    const el = document.createElement('button');
    el.className = 'letter';
    el.textContent = letter;
    el.setAttribute('aria-label', `Letter ${letter}`);
    const home = document.createElement('div'); // keeps its place in the tray while the letter is away
    home.className = 'home';
    home.append(el);
    homes.push(home);
    const tile = { letter, el, home, slot: null, fixed: false };
    el.addEventListener('click', () => { if (!drag && performance.now() > ignoreClicksUntil) tap(tile); });
    el.addEventListener('pointerdown', (event) => startDrag(event, tile));
    return tile;
  });
  $('tray').replaceChildren(...homes);
  help();
  button('See the word again', showWord, false);
}

const help = () => $('slots').classList.toggle('help', misses >= rules.missesForHelp);
const locked = (tile) => busy || tile.fixed || overlayOpen();

function put(tile, slot) {
  tile.slot = slot;
  (slot === null ? tile.home : $('slots').children[slot]).append(tile.el);
}

// A tap sends a letter to the first open place, or back again.
function tap(tile) {
  if (locked(tile)) return;
  if (tile.slot !== null) return put(tile, null);
  const open = [...word].findIndex((_, i) => !inSlot(i));
  if (open === -1) return;
  put(tile, open);
  checkWord();
}

// Dropping on a letter that is not fixed trades places with it.
function drop(tile, slot) {
  const there = inSlot(slot);
  if (there === tile || there?.fixed) return;
  const from = tile.slot;
  if (there) put(there, from);
  put(tile, slot);
  checkWord();
}

function checkWord() {
  const letters = [...word].map((_, i) => inSlot(i)?.letter);
  if (letters.includes(undefined)) return;
  const right = check(word, letters);
  busy = true;
  for (const tile of tiles) if (right[tile.slot]) { tile.fixed = true; tile.el.classList.add('right'); }
  if (right.every(Boolean)) return finishWord();
  misses += 1;
  playSound('wrong');
  say('Almost! The green letters are right. Try the others again.');
  const back = tiles.filter((t) => !t.fixed);
  for (const { el } of back) el.classList.add('wrong');
  timer = setTimeout(() => {
    for (const tile of back) { tile.el.classList.remove('wrong'); put(tile, null); }
    help();
    busy = false;
    sayWord(word);
  }, 900);
}

// Saved right away, so leaving before the message loses nothing.
function finishWord() {
  say(`Yes! You spelled ${word}!`);
  playSound('right');
  sayWord(word, 0.35);
  $('spell-button').onclick = null;
  app.rightAnswer($('spell-picture'));
  const { event, state: after } = next(state);
  passed(event, after, 1700);
}

function passed(event, after, wait) {
  const { sound } = place();
  busy = true;
  state = after;
  write(PLACE, JSON.stringify(state));
  if (event === 'word') { timer = setTimeout(showWord, wait); return; }
  const won = event === 'finished';
  const earned = app.finishLevel(won);
  $('play').inert = true;
  timer = setTimeout(() => app.celebrate({
    earned,
    won,
    image: won ? 'art/letters/trophy.svg' : artFor(word),
    title: won ? 'You spelled them all!' : `You know the ${sound} sound!`,
    text: won ? `You learned all ${sounds.length} special sounds!` : `Next sound: ${place().sound}.`,
    next: 'Next sound',
  }), wait);
}

// ---- dragging ----
function startDrag(event, tile) {
  if (drag || event.button !== 0 || locked(tile) || !flags.dragToConnect) return;
  drag = { tile, id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
}

function moveDrag(event) {
  if (!drag || event.pointerId !== drag.id) return;
  const x = event.clientX - drag.x;
  const y = event.clientY - drag.y;
  if (!drag.moved && Math.hypot(x, y) < DRAG_DISTANCE) return;
  drag.moved = true;
  drag.tile.el.classList.add('dragging');
  drag.tile.el.style.transform = `translate(${x}px, ${y}px)`;
  const over = slotNear(event);
  [...$('slots').children].forEach((slot, i) => slot.classList.toggle('target', i === over));
}

// The closest place, if the finger is on or near it. Small fingers miss by a little.
function slotNear({ clientX, clientY }) {
  let best = -1;
  let least = Infinity;
  [...$('slots').children].forEach((slot, i) => {
    const box = slot.getBoundingClientRect();
    const across = Math.abs(clientX - box.left - box.width / 2);
    const down = Math.abs(clientY - box.top - box.height / 2);
    if (across < box.width * 0.8 && down < box.height * 0.9 && across + down < least) { best = i; least = across + down; }
  });
  return best;
}

function dropDrag(event) {
  if (!drag || event.pointerId !== drag.id) return;
  const { tile, moved } = drag;
  if (!moved) return endDrag(); // the click that follows handles it
  const slot = slotNear(event);
  endDrag();
  ignoreClicksUntil = performance.now() + 80;
  if (locked(tile)) return;
  if (slot >= 0) drop(tile, slot);
  else put(tile, null);
}

function endDrag() {
  if (!drag) return;
  drag.tile.el.classList.remove('dragging');
  drag.tile.el.style.transform = '';
  drag = null;
  for (const slot of $('slots').children) slot.classList.remove('target');
}

window.addEventListener('pointermove', moveDrag);
window.addEventListener('pointerup', dropDrag);
window.addEventListener('pointercancel', (event) => { if (drag?.id === event.pointerId) endDrag(); });

export default {
  id: 'spelling',
  name: 'Special Sounds Spelling',
  image: 'art/spelling/splash.svg',
  color: '#fdf1d6',
  minuteEachLevel: true, // five words to spell is a long level
  progress() { const s = restore(read(PLACE)); return s ? `Sound: ${sounds[s.level].sound}` : ''; },
  record: () => '',
  start(shared, fresh) {
    app = shared;
    voiceOn(true);
    if (fresh) write(PLACE, '');
    state = restore(read(PLACE)) || newGame();
    $('spell-picture').onclick = () => { if (!busy) sayWord(word); };
    showWord();
  },
  leave() {
    clearTimeout(timer);
    endDrag();
    hush();
    voiceOn(false);
  },
  skipLevel() { // test button
    clearTimeout(timer);
    const { event, state: after } = next({ ...state, word: place().words.length - 1 });
    passed(event, after, 0);
  },
};
