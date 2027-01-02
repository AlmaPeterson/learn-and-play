// Spelling one word: see and hear it, then put its letters in order. Any game can use it.
import { draggable, stopDrag } from './drag.js';
import { playSound } from './feedback.js';
import { check, scramble, stuck } from './letters.js';
import { $, overlayOpen, say } from './ui.js';
import { hush, sayWord, soundOut } from './voice.js';

const MISSES_FOR_HELP = 2;
const LONGEST = 10000; // ms to wait for a word to be sounded out, even if a recording does not load
let word = '';
let show = null; // what the game gave to spell()
let tiles = []; // { letter, el, home, slot: number or null, fixed }
let misses = 0;
let tried = []; // for each place, the letters that were wrong there. They cannot go there again
let looking = false; // at the whole word
let busy = false; // checking a finished word, or done with it
let timer = null;

const inSlot = (i) => tiles.find((t) => t.slot === i);

// clue: what to show above the letters. blue: how many letters at the start are blue.
// introduce(): what to say while the whole word is shown, instead of just the word.
// again(): what to say when the picture is tapped while spelling, instead of just the word.
// sounds: [{ letters, files }], to sound the word out once it is spelled, lighting up the letters.
// done(clueButton, heard): the word was spelled right. heard: a promise for when it has been sounded out, never if the child left.
export function spell({ word: next, clue, blue = 0, introduce = () => sayWord(next), again = () => sayWord(next), sounds = null, done }) {
  stopSpelling();
  word = next;
  show = { clue, blue, introduce, again, sounds, done };
  misses = 0;
  tried = [...word].map(() => new Set());
  $('spell').hidden = false;
  $('spell').style.setProperty('--letters', word.length);
  $('spell').classList.toggle('long', word.length > 8);
  $('spell').style.setProperty('--row', word.length > 10 ? Math.ceil(word.length / 2) : word.length); // letters in a row on a narrow screen
  $('spell-picture').onclick = () => {
    if (busy) return;
    if (looking) show.introduce(); else show.again();
  };
  showWord();
}

export function stopSpelling() {
  clearTimeout(timer);
  stopDrag();
  busy = true;
}

// ---- first look: the whole word ----
function showWord() {
  stopDrag();
  busy = false;
  looking = true;
  tiles = [];
  say('Look, listen and remember');
  $('spell-picture').replaceChildren(show.clue);
  const whole = document.createElement('div');
  whole.id = 'whole-word';
  const start = document.createElement('b');
  start.textContent = word.slice(0, show.blue);
  whole.append(start, word.slice(show.blue));
  $('slots').replaceChildren(whole);
  $('tray').replaceChildren();
  button('I’m ready!', () => { hush(); misses = 0; showLetters(); }, true);
  show.introduce();
}

function button(text, run, big) {
  $('spell-button').textContent = text;
  $('spell-button').classList.toggle('big', big);
  $('spell-button').onclick = run;
}

// ---- spelling ----
function showLetters() {
  looking = false;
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
    draggable(el, {
      locked: () => busy || tile.fixed || overlayOpen(),
      places: () => [...$('slots').children],
      reach: [0.8, 0.9],
      tap: () => tap(tile),
      drop: (slot) => { if (slot >= 0) return drop(tile, slot); put(tile, null); dim(); },
    });
    return tile;
  });
  $('tray').replaceChildren(...homes);
  help();
  dim();
  button('See the word again', showWord, false);
}

const help = () => $('slots').classList.toggle('help', misses >= MISSES_FOR_HELP);

function put(tile, slot) {
  tile.slot = slot;
  (slot === null ? tile.home : $('slots').children[slot]).append(tile.el);
}

const nextOpen = () => [...word].findIndex((_, i) => !inSlot(i));
// Dims the letters that were already wrong in the place where a tap would send them.
function dim() {
  const open = nextOpen();
  for (const { el, slot, letter } of tiles) el.classList.toggle('tried', slot === null && open >= 0 && tried[open].has(letter));
}

// A tap sends a letter to the first open place, or back again.
function tap(tile) {
  if (tile.slot !== null) { put(tile, null); return dim(); }
  const open = nextOpen();
  if (open === -1 || tried[open].has(tile.letter)) return;
  put(tile, open);
  checkWord();
}

// Dropping on a letter that is not fixed trades places with it.
function drop(tile, slot) {
  const there = inSlot(slot);
  if (there === tile || there?.fixed || tried[slot].has(tile.letter)) return;
  const from = tile.slot;
  if (there) put(there, from !== null && tried[from].has(there.letter) ? null : from);
  put(tile, slot);
  checkWord();
}

function checkWord() {
  const letters = [...word].map((_, i) => inSlot(i)?.letter);
  dim();
  // With no letter left that may go in an open place, there is a mistake already.
  if (letters.includes(undefined) && !stuck(letters, tiles.filter((t) => t.slot === null).map((t) => t.letter), tried)) return;
  const right = check(word, letters);
  busy = true;
  for (const tile of tiles) if (tile.slot !== null && !right[tile.slot]) tried[tile.slot].add(tile.letter);
  for (const tile of tiles) if (right[tile.slot]) { tile.fixed = true; tile.el.classList.add('right'); }
  if (right.every(Boolean)) {
    say(`Yes! You spelled ${word}!`);
    playSound('right');
    $('spell-button').onclick = null;
    if (!show.sounds) sayWord(word, 0.35);
    show.done($('spell-picture'), show.sounds && readAloud(show.sounds));
    return;
  }
  misses += 1;
  playSound('wrong');
  say('Almost! The green letters are right. Try the others again.');
  const back = tiles.filter((t) => !t.fixed && t.slot !== null);
  for (const { el } of back) el.classList.add('wrong');
  timer = setTimeout(() => {
    for (const tile of back) { tile.el.classList.remove('wrong'); put(tile, null); }
    help();
    dim();
    busy = false;
    sayWord(word);
  }, 900);
}

// Each sound lights up its letters as it is said. Then the whole word is said, and lights up from the first letter to the last.
function readAloud(sounds) {
  const parts = sounds.flatMap(({ letters }, part) => [...letters].map(() => part)); // the part each letter belongs to
  const light = (now, reading) => parts.forEach((part, slot) => inSlot(slot).el.classList.toggle('now', reading ? part <= now : part === now));
  return new Promise((resolve) => {
    const longest = setTimeout(() => { hush(); resolve(); }, LONGEST);
    timer = longest; // stopSpelling() stops it
    soundOut(word, 0.6, light, sounds.map(({ files }) => files)).then((seconds) => {
      if (seconds === null || timer !== longest) return;
      clearTimeout(longest);
      timer = setTimeout(resolve, Math.max(1700, seconds * 1000 + 500));
    });
  });
}
