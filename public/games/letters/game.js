// Alphabet Animals: learn three letters, then match each to its animal twice. One mistake goes back to A B C.
import { drawBoard, findChoice, finishPair, markWrong } from '../../core/board.js';
import { playSound } from '../../core/feedback.js';
import { read, write } from '../../core/storage.js';
import { $, picture, say } from '../../core/ui.js';
import { hush, sayLetter, sayLetterAndWord, sayWord, voiceOn } from '../../core/voice.js';
import { alphabet, animals, artFor } from './letters.js';
import { answer, deal, levels, newGame, restore } from './rules.js';

const LEVEL = 'letters-level', PLACE = 'letters-place';
const PAUSE = 1300; // the shortest wait before the next round or message
let app = null;
let state = newGame();
let timer = null;
const load = () => restore(read(LEVEL), read(PLACE));
function save() {
  write(LEVEL, state.level);
  write(PLACE, JSON.stringify(state));
}
const names = (level) => levels[level].join(' ');
const isFor = (letter) => `${letter} is for ${animals[letter]}`;
const sayWithAnimal = (letters, delay) => sayLetterAndWord(letters.map((l) => [l, animals[l]]), delay);
const both = (letter) => `${letter}${letter.toLowerCase()}`;

function drawProgress() {
  const known = levels.slice(0, state.level).flat().length;
  const now = levels[state.level];
  const bar = document.createElement('div');
  bar.id = 'progress';
  bar.setAttribute('role', 'img');
  bar.setAttribute('aria-label', `Level ${state.level + 1} of ${levels.length}, letters ${names(state.level)}`);
  bar.append(...alphabet.map((letter, i) => {
    const mark = document.createElement('span');
    mark.textContent = letter;
    mark.className = i < known ? 'known' : now.includes(letter) ? 'now' : '';
    return mark;
  }));
  $('status').replaceChildren(bar);
}

// Shows the new letters with their animals before testing them. Skips that in the middle of a level.
function resume() {
  state = load() || newGame();
  $('learn').hidden = false;
  $('board').hidden = true;
  $('title').textContent = '';
  drawProgress();
  if (state.round || state.matched.length) return startRound();
  say('Learn these. Tap to hear them');
  $('learn-cards').replaceChildren(...levels[state.level].map((letter) => {
    const card = document.createElement('button');
    card.className = 'learn-card';
    const big = document.createElement('b');
    big.textContent = both(letter);
    const name = document.createElement('span');
    name.textContent = animals[letter];
    card.append(big, picture(artFor(letter)), name);
    card.addEventListener('click', () => sayWithAnimal([letter]));
    return card;
  }));
  $('ready').onclick = startRound;
  sayWithAnimal(levels[state.level]);
}

function startRound() {
  hush();
  $('learn').hidden = true;
  $('board').hidden = false;
  say(state.round === 0 ? 'Match each letter to its animal' : 'One more time!');
  const { left, right } = deal(levels[state.level]);
  drawBoard({
    left: {
      items: left,
      decorate: (tile, letter) => { tile.textContent = both(letter); tile.setAttribute('aria-label', `Letter ${letter}`); },
    },
    right: {
      items: right,
      decorate: (tile, letter) => { tile.setAttribute('aria-label', `Picture: ${animals[letter]}`); tile.append(picture(artFor(letter))); },
    },
    connect,
    touch: ({ side, item }) => (side === 'left' ? sayLetter(item) : sayWord(animals[item])),
  });
  for (const letter of state.matched) join(findChoice('left', letter), findChoice('right', letter));
}

function join(letter, animal) {
  finishPair(letter, animal);
  for (const { tile } of [letter, animal]) tile.removeAttribute('aria-disabled'); // they can still be tapped to hear them
}

function connect(letter, animal) {
  const learned = levels[state.level];
  const result = answer(state, letter.item, animal.item);
  state = result.state;
  save(); // right away, so leaving loses nothing

  if (result.event === 'restart') {
    playSound('wrong');
    markWrong(letter, animal);
    $('play').inert = true;
    timer = setTimeout(() => {
      sayWithAnimal([letter.item]);
      // Show the right answer, so a mistake teaches something.
      app.message({
        image: artFor(letter.item),
        title: isFor(letter.item),
        text: 'Good try! Let’s practice from A B C.',
        first: { text: 'Start at A B C', run: resume },
      });
    }, 800);
    return;
  }

  join(letter, animal);
  say(`Yes! ${isFor(letter.item)}`);
  playSound('right');
  const spoken = sayWithAnimal([letter.item], 0.35); // just after the right-answer sound starts
  app.rightAnswer(animal.tile);
  if (result.event === 'right') return;
  if (result.event === 'round') return afterWords(spoken, startRound);
  passed(result.event === 'finished', learned, spoken);
}

// Goes on when the letter, sound and word have been said. Without sound, after a moment.
function afterWords(spoken, next) {
  const go = () => { hush(); next(); };
  timer = setTimeout(go, PAUSE);
  spoken.then((seconds) => {
    if (seconds === null) return; // something else was said, or the child left
    clearTimeout(timer);
    timer = setTimeout(go, Math.max(PAUSE, seconds * 1000));
  });
}

// Saved right away, so leaving before the message loses nothing.
function passed(won, learned, spoken = Promise.resolve(0)) {
  save();
  const earned = app.finishLevel(won);
  $('play').inert = true;
  afterWords(spoken, () => app.celebrate({
    earned,
    won,
    image: won ? 'art/letters/trophy.svg' : artFor(learned[0]),
    title: won ? 'You know your ABCs!' : `You know ${learned.join(' ')}!`,
    text: won ? 'You matched every letter from A to Z!' : `Next: ${names(state.level)}.`,
    next: 'Next letters',
  }));
}

export default {
  id: 'letters',
  name: 'Alphabet Animals',
  image: 'art/letters/lion.svg',
  color: '#e6f6e4',
  progress() { const s = load(); return s ? names(s.level) : ''; },
  record: () => '',
  start(shared, fresh) {
    app = shared;
    voiceOn(true);
    if (fresh) { state = newGame(); save(); }
    resume();
  },
  leave() {
    clearTimeout(timer);
    hush();
    voiceOn(false);
  },
  skipLevel() { // test button
    clearTimeout(timer);
    hush();
    const learned = levels[state.level];
    const won = state.level + 1 === levels.length;
    state = won ? newGame() : { ...newGame(), level: state.level + 1 };
    passed(won, learned);
  },
};
