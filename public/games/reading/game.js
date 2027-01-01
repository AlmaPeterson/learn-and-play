// Level Reading: a grown-up says which level to play, and the child matches words to pictures, round after round.
// Five words earn a star, and five stars earn a minute of fireworks.
import { drawBoard, drawLines, endDrag, findChoice, finishPair, markWrong } from '../../core/board.js';
import { playSound, startConfetti } from '../../core/feedback.js';
import { read, write } from '../../core/storage.js';
import { $, button, make, picture, pickerTop, say } from '../../core/ui.js';
import { hush, sayWord, soundOut, soundParts, voiceOn } from '../../core/voice.js';
import { flags } from '../../flags.js';
import { findPage } from './levels.js';
import { drawReport } from './report.js';
import { answer, finishRound, newStar, restore, roundDone, rules, shuffle, starsOf, startOver, startPage, wordsForMinute } from './rules.js';
import { showLevels } from './screens.js';
import { art, sounded } from './words.js';

const SAVE = 'reading', PAGE = 'reading-page'; // PAGE: what is being played, or empty while picking
let app = null;
let progress = null;
let timer = null;
let since = 0; // when the last pair was matched, or the round began. Listening after a mistake is left out
let listening = null; // { word, tile, from } while a word is sounded out after a mistake

const load = () => restore(read(SAVE));
const save = () => write(SAVE, JSON.stringify(progress));
const openPage = () => { const page = read(PAGE); return findPage(page) ? page : ''; };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

function stop() {
  clearTimeout(timer);
  hush();
  doneListening();
}

// ---- choosing ----
function pickPage() {
  stop();
  write(PAGE, '');
  progress = load();
  const { page, pages } = progress;
  showLevels(progress, playPage);
  pickerTop({
    keep: page && { text: page, run: () => playPage(page) },
    startOver: (page || Object.values(pages).some(({ rounds }) => rounds)) && {
      text: 'The check marks go away. Your coins and stars stay.',
      run: () => { progress = startOver(progress); save(); pickPage(); },
    },
  });
}

// ---- playing ----
function playPage(page) {
  write(PAGE, page);
  progress = load();
  if (progress.page !== page || !progress.round) progress = startPage(progress, page);
  save();
  pickerTop();
  $('reading').hidden = true;
  $('board').hidden = false;
  $('title').textContent = page;
  const bar = make('div');
  bar.id = 'reading-bar';
  bar.setAttribute('role', 'img');
  bar.append(...starsOf(progress).map(() => {
    const star = make('span', 'reading-star');
    star.append(make('span'));
    return star;
  }));
  bar.hidden = !flags.playtime;
  $('status').replaceChildren(button('head-button', 'Levels', pickPage), bar);
  drawRound();
}

// Five stars, each filling up a little with every word.
function drawStars() {
  const stars = starsOf(progress);
  [...$('reading-bar').children].forEach((star, i) => {
    star.firstChild.style.width = `${stars[i] * 100}%`;
    star.classList.toggle('full', stars[i] === 1);
  });
  $('reading-bar').setAttribute('aria-label', `${stars.filter((s) => s === 1).length} of ${rules.stars} stars for a minute of fireworks`);
}

function drawRound() {
  const { words, done } = progress.round;
  say('Tap or drag a word to its picture');
  drawStars();
  drawBoard({
    left: { items: shuffle(words), decorate: (tile, word) => { tile.textContent = word; tile.style.setProperty('--letters', word.length); } },
    right: {
      items: shuffle(words),
      decorate: (tile, word) => {
        tile.setAttribute('aria-label', `Picture: ${word}`);
        tile.append(picture(`art/${art[word] || `reading/${word}`}.svg`));
      },
    },
    connect,
    // Hearing the word before it is matched would give it away.
    touch: ({ item, tile }) => { if (tile.classList.contains('done')) sayWord(item); },
  });
  for (const word of done) finishPair(findChoice('left', word), findChoice('right', word));
  since = performance.now();
}

function connect(left, right) {
  if (listening || roundDone(progress)) return;
  const word = left.item, correct = word === right.item;
  const time = performance.now();
  progress = answer(progress, word, correct, (time - since) / 1000, today());
  save();
  const star = correct && flags.playtime && newStar(progress);
  playSound(star ? 'heart' : correct ? 'right' : 'wrong');
  if (!correct) {
    say('Listen, and try again!');
    markWrong(left, right);
    listen(word, left.tile);
    return;
  }
  since = time;
  finishPair(left, right);
  say(`Yes, ${word}!${star ? ' You got a star!' : ''}`);
  drawLines(); // after the message, because it can move the board
  sayWord(word, 0.35); // just after the right-answer sound starts
  app.rightAnswer(right.tile);
  drawStars();
  if (roundDone(progress)) timer = setTimeout(endRound, star ? 2000 : 1300);
}

// Sounds the word out and lights up each sound (a word like cake is only said, because its letters do not sound alone). Then, as the whole word is said, it fills with light
// from the first letter to the last, like reading it. Nothing can be pressed until it is done.
function listen(word, tile) {
  listening = { word, tile, from: performance.now() };
  $('play').inert = true;
  $('play').classList.add('listening'); // older iPads do not know inert
  endDrag(); // another finger may be dragging
  const whole = make('span', 'sounds');
  const alone = sounded.includes(word);
  const parts = (alone ? soundParts(word) : [word]).map((letters) => { const part = make('span'); part.textContent = letters; return part; });
  whole.append(...parts);
  tile.replaceChildren(whole);
  tile.classList.add('heard');
  const light = (i, reading) => {
    whole.classList.toggle('whole', reading);
    parts.forEach((el, n) => el.classList.toggle('now', reading ? n <= i : n === i));
  };
  const longest = setTimeout(stop, 10000); // never stuck, even if a recording does not load
  timer = longest;
  soundOut(word, 0.5, light, alone ? undefined : []).then((seconds) => {
    if (seconds === null || timer !== longest) return;
    clearTimeout(longest);
    timer = setTimeout(stop, seconds * 1000);
  });
}

function doneListening() {
  if (!listening) return;
  const { word, tile, from } = listening;
  listening = null;
  tile.textContent = word;
  tile.classList.remove('heard');
  $('play').classList.remove('listening');
  $('play').inert = false;
  const time = performance.now();
  since = Math.min(time, since + time - from);
}

function endRound() {
  const { fastest, earned, progress: next } = finishRound(progress);
  progress = startPage(next, next.page);
  save();
  if (earned) {
    return app.celebrate({ earned: app.finishLevel(false), title: fastest ? 'Your fastest yet!' : 'Great reading!', text: '', next: 'Keep going' });
  }
  drawRound();
  if (!fastest) return;
  startConfetti();
  playSound('tada');
  say('⚡ Your fastest yet!');
}

// Time out of sight is not learning time.
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden) since = performance.now(); });
if (typeof document !== 'undefined') document.addEventListener('back-to-game', () => { since = performance.now(); });

export default {
  id: 'reading',
  name: 'Level Reading',
  image: 'art/reading/book.svg',
  color: '#fde6ee',
  minuteEachLevel: true, // each five stars, that is
  choosesFirst: true,
  progress: () => '',
  record: () => '',
  place: openPage, // shown when the app was closed in the middle
  report: drawReport,
  start(shared, fresh, pick) {
    app = shared;
    voiceOn(true);
    const page = openPage();
    if (page && !pick) playPage(page);
    else pickPage();
  },
  leave() {
    stop();
    voiceOn(false);
  },
  skipLevel() { // test button: a minute's worth of stars
    if ($('board').hidden || roundDone(progress)) return;
    progress = { ...progress, count: wordsForMinute, round: { ...progress.round, done: [...progress.round.words], missed: ['skipped'] } };
    endRound();
  },
};
