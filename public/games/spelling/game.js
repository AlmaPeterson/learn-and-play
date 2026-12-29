// Special Sounds Spelling: see and hear a word, then put its letters in order. Five words for each sound.
import { read, write } from '../../core/storage.js';
import { spell, stopSpelling } from '../../core/speller.js';
import { $, picture } from '../../core/ui.js';
import { hush, sayBlendAndWord, voiceOn } from '../../core/voice.js';
import { newGame, next, restore, wordAt } from './rules.js';
import { artFor, sounds } from './sounds.js';

const PLACE = 'spelling-place';
let app = null;
let state = newGame();
let timer = null;

const place = () => sounds[state.level];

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

function showWord() {
  const word = wordAt(state);
  const { sound } = place();
  drawProgress();
  spell({
    word,
    clue: picture(artFor(word)),
    blue: sound.length, // the special sound is blue
    introduce: () => sayBlendAndWord(sound, word),
    done(tile) {
      app.rightAnswer(tile);
      const { event, state: after } = next(state);
      passed(event, after, 1700);
    },
  });
}

// Saved right away, so leaving before the message loses nothing.
function passed(event, after, wait) {
  const { sound } = place();
  const word = wordAt(state);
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

export default {
  id: 'spelling',
  name: 'Special Sounds Spelling',
  image: 'art/spelling/splash.svg',
  color: '#fdf1d6',
  minuteEachLevel: 'for each sound', // five words to spell is a long level
  progress() { const s = restore(read(PLACE)); return s ? `Sound: ${sounds[s.level].sound}` : ''; },
  record: () => '',
  start(shared, fresh) {
    app = shared;
    voiceOn(true);
    if (fresh) write(PLACE, '');
    state = restore(read(PLACE)) || newGame();
    showWord();
  },
  leave() {
    clearTimeout(timer);
    stopSpelling();
    hush();
    voiceOn(false);
  },
  skipLevel() { // test button
    clearTimeout(timer);
    stopSpelling();
    const { event, state: after } = next({ ...state, word: place().words.length - 1 });
    passed(event, after, 0);
  },
};
