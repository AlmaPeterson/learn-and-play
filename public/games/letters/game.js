// Alphabet Animals: learn three letters, then match each to its animal twice. One mistake goes back to A B C.
import { drawBoard, finishPair, markWrong } from '../../core/board.js';
import { playSound } from '../../core/feedback.js';
import { read, write } from '../../core/storage.js';
import { $, picture, say } from '../../core/ui.js';
import { alphabet, animals, artFor } from './letters.js';
import { answer, deal, levels, newGame, restore } from './rules.js';
import { hush, saySound, sayWithAnimal } from './voice.js';

const LEVEL = 'letters-level';
let app = null;
let state = newGame();
let timer = null;
const names = (level) => levels[level].join(' ');
const isFor = (letter) => `${letter} is for ${animals[letter]}`;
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

// Shows the new letters with their animals before testing them.
function resume() {
  state = restore(read(LEVEL)) || newGame();
  $('learn').hidden = false;
  $('board').hidden = true;
  $('title').textContent = '';
  drawProgress();
  say('Learn these. Tap to hear them');
  $('learn-cards').replaceChildren(...levels[state.level].map((letter) => {
    const card = document.createElement('button');
    card.className = 'learn-card';
    const big = document.createElement('b');
    big.textContent = both(letter);
    const name = document.createElement('span');
    name.textContent = animals[letter];
    card.append(big, picture(artFor(letter)), name);
    card.addEventListener('click', () => sayWithAnimal(letter));
    return card;
  }));
  $('ready').onclick = startRound;
  sayWithAnimal(...levels[state.level]);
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
    touch: (choice) => { if (choice.side === 'left') saySound(choice.item); },
  });
}

function connect(letter, animal) {
  const learned = levels[state.level];
  const result = answer(state, letter.item, animal.item);
  state = result.state;

  if (result.event === 'restart') {
    write(LEVEL, 0);
    playSound('wrong');
    markWrong(letter, animal);
    $('play').inert = true;
    timer = setTimeout(() => {
      sayWithAnimal(letter.item);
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

  finishPair(letter, animal);
  letter.tile.removeAttribute('aria-disabled'); // it can still be tapped to hear it
  say(`Yes! ${isFor(letter.item)}`);
  playSound('right');
  app.rightAnswer(animal.tile);
  if (result.event === 'right') return;
  if (result.event === 'round') { timer = setTimeout(startRound, 1300); return; }
  passed(result.event === 'finished', learned);
}

// Saved right away, so leaving before the message loses nothing.
function passed(won, learned) {
  write(LEVEL, state.level);
  const earned = app.finishLevel(won);
  $('play').inert = true;
  timer = setTimeout(() => app.celebrate({
    earned,
    won,
    image: won ? 'art/letters/trophy.svg' : artFor(learned[0]),
    title: won ? 'You know your ABCs!' : `You know ${learned.join(' ')}!`,
    text: won ? 'You matched every letter from A to Z!' : `Next: ${names(state.level)}.`,
    next: 'Next letters',
  }), 1300);
}

// iPads mute web sounds in silent mode. Hearing the letters is the point of this game, so play them anyway.
const audioMode = (type) => { if (navigator.audioSession) navigator.audioSession.type = type; };

export default {
  id: 'letters',
  name: 'Alphabet Animals',
  image: 'art/letters/lion.svg',
  color: '#e6f6e4',
  progress() { const s = restore(read(LEVEL)); return s ? names(s.level) : ''; },
  record: () => '',
  start(shared, fresh) {
    app = shared;
    audioMode('playback');
    if (fresh) write(LEVEL, 0);
    resume();
  },
  leave() {
    clearTimeout(timer);
    hush();
    audioMode('auto');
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
