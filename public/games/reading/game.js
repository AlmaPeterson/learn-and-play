// Level Reading: a grown-up says which level to play, and the child matches words to pictures, round after round.
// Three minutes of learning earn a minute of fireworks.
import { drawBoard, drawLines, findChoice, finishPair, markWrong } from '../../core/board.js';
import { playSound, startConfetti } from '../../core/feedback.js';
import { $, picture, say } from '../../core/ui.js';
import { hush, sayWord, soundOut, voiceOn } from '../../core/voice.js';
import { flags } from '../../flags.js';
import { button, face, make, now, progressOf, saveProgress, setNow } from './children.js';
import { answer, finishRound, roundDone, rules, shuffle, startPage } from './rules.js';
import { showLevels, showWho } from './screens.js';

let app = null;
let child = null; // null when nobody is playing yet
let progress = null;
let timer = null;
let since = 0; // when the last pair was matched, or the round began

const save = () => saveProgress(child.id, progress);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

function stop() {
  clearTimeout(timer);
  hush();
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
  bar.append(make('div'));
  bar.hidden = !flags.playtime;
  $('status').replaceChildren(button('head-button', 'Levels', () => levelsOf(child)), bar);
  drawRound();
}

// How close the next minute of fireworks is.
function drawBar() {
  const percent = Math.min(100, Math.round((progress.learned / rules.learnSeconds) * 100));
  $('reading-bar').firstChild.style.width = `${percent}%`;
  $('reading-bar').setAttribute('aria-label', `${percent} percent of the way to a minute of fireworks`);
}

function drawRound() {
  const { words, done } = progress.round;
  say('Tap or drag a word to its picture');
  drawBar();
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
  if (roundDone(progress)) return;
  const word = left.item, correct = word === right.item;
  const time = performance.now();
  progress = answer(progress, word, correct, (time - since) / 1000, today());
  save();
  playSound(correct ? 'right' : 'wrong');
  if (!correct) {
    say('Listen, and try again!');
    markWrong(left, right);
    soundOut(word, 0.5);
    return;
  }
  since = time;
  finishPair(left, right);
  say(`Yes, ${word}!`);
  drawLines(); // after the message, because it can move the board
  sayWord(word, 0.35); // just after the right-answer sound starts
  app.rightAnswer(right.tile);
  drawBar();
  if (roundDone(progress)) timer = setTimeout(endRound, 1300);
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
  minuteEachLevel: true, // each three minutes of learning, that is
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
  skipLevel() { // test button: a minute's worth of learning
    if (!child || $('board').hidden || roundDone(progress)) return;
    progress = { ...progress, learned: rules.learnSeconds, round: { ...progress.round, done: [...progress.round.words], missed: ['skipped'] } };
    endRound();
  },
};
