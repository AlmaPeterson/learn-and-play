// Level Reading: a grown-up says which level to play, and the child matches words to pictures, round after round.
// Five words earn a star, and five stars earn a minute of fireworks.
import { drawBoard, drawLines, endDrag, findChoice, finishPair, markWrong } from '../../core/board.js';
import { playSound, startConfetti } from '../../core/feedback.js';
import { $, picture, say } from '../../core/ui.js';
import { hush, sayWord, soundOut, soundParts, voiceOn } from '../../core/voice.js';
import { flags } from '../../flags.js';
import { button, face, make, now, progressOf, saveProgress, setNow } from './children.js';
import { answer, finishRound, newStar, roundDone, rules, shuffle, starsOf, startPage, wordsForMinute } from './rules.js';
import { showLevels, showWho } from './screens.js';

let app = null;
let child = null; // null when nobody is playing yet
let progress = null;
let timer = null;
let since = 0; // when the last pair was matched, or the round began. Listening after a mistake is left out
let listening = null; // { word, tile, from } while a word is sounded out after a mistake

const save = () => saveProgress(child.id, progress);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

function stop() {
  clearTimeout(timer);
  hush();
  doneListening();
}

// ---- choosing ----
function who() {
  stop();
  child = null;
  setNow(null);
  showWho(levelsOf);
}
function levelsOf(chosen) {
  stop();
  child = chosen;
  setNow(child);
  showLevels(child, { play: playPage, change: who });
}

// ---- playing ----
function playPage(page) {
  setNow(child, page);
  progress = progressOf(child.id);
  if (progress.page !== page || !progress.round) progress = startPage(progress, page);
  save();
  $('reading').hidden = true;
  $('board').hidden = false;
  $('title').replaceChildren(face(child), `${child.name}: ${page}`);
  const bar = make('div');
  bar.id = 'reading-bar';
  bar.setAttribute('role', 'img');
  bar.append(...starsOf(progress).map(() => {
    const star = make('span', 'reading-star');
    star.append(make('span'));
    return star;
  }));
  bar.hidden = !flags.playtime;
  $('status').replaceChildren(button('head-button', 'Levels', () => levelsOf(child)), bar);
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
    left: { items: shuffle(words), decorate: (tile, word) => { tile.textContent = word; } },
    right: {
      items: shuffle(words),
      decorate: (tile, word) => {
        tile.setAttribute('aria-label', `Picture: ${word}`);
        tile.append(picture(`art/reading/${word}.svg`));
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

// Sounds the word out and lights up each sound. Then, as the whole word is said, it fills with light
// from the first letter to the last, like reading it. Nothing can be pressed until it is done.
function listen(word, tile) {
  listening = { word, tile, from: performance.now() };
  $('play').inert = true;
  $('play').classList.add('listening'); // older iPads do not know inert
  endDrag(); // another finger may be dragging
  const whole = make('span', 'sounds');
  const parts = soundParts(word).map((letters) => { const part = make('span'); part.textContent = letters; return part; });
  whole.append(...parts);
  tile.replaceChildren(whole);
  tile.classList.add('heard');
  const light = (i, reading) => {
    whole.classList.toggle('whole', reading);
    parts.forEach((el, n) => el.classList.toggle('now', reading ? n <= i : n === i));
  };
  const longest = setTimeout(stop, 10000); // never stuck, even if a recording does not load
  timer = longest;
  soundOut(word, 0.5, light).then((seconds) => {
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

export default {
  id: 'reading',
  name: 'Level Reading',
  image: 'art/reading/book.svg',
  color: '#fde6ee',
  minuteEachLevel: true, // each five stars, that is
  choosesFirst: true, // from the home screen it always asks who is playing
  progress: () => '',
  record: () => '',
  place() { // shown when the app was closed in the middle
    const { child: c, page } = now();
    return c ? [c.name, page].filter(Boolean).join(': ') : '';
  },
  start(shared, fresh) {
    app = shared;
    voiceOn(true);
    const { child: last, page } = now();
    if (fresh || !last) return who();
    child = last;
    if (page) playPage(page);
    else levelsOf(child);
  },
  leave() {
    stop();
    voiceOn(false);
  },
  skipLevel() { // test button: a minute's worth of stars
    if (!child || $('board').hidden || roundDone(progress)) return;
    progress = { ...progress, count: wordsForMinute, round: { ...progress.round, done: [...progress.round.words], missed: ['skipped'] } };
    endRound();
  },
};
