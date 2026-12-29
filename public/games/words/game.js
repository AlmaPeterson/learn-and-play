// Word Match: match words to pictures. Hearts are lost by mistakes and won by perfect rounds.
import { drawBoard, drawLines, findChoice, finishPair, markWrong, pairsMade } from '../../core/board.js';
import { playSound } from '../../core/feedback.js';
import { read, write } from '../../core/storage.js';
import { $, picture, say } from '../../core/ui.js';
import { hush, sayWord, voiceOn } from '../../core/voice.js';
import { flags } from '../../flags.js';
import {
  answer, dealLevel, findLevel, medalFor, newGame, nextLevel, nextRound, packPlace, restore, restoreBest, rules, shuffle, unpackPlace,
} from './rules.js';
import { levels, lookalikes } from './words.js';

const SAVE = 'words-game', PLACE = 'words-place', BEST = 'words-best';
let app = null;
let state = newGame();
let rounds = [];
let round = 0;
let done = []; // words matched in this round
let beatBest = false; // did this game set the record?
let timer = null;

// ---- saving ----
const best = () => restoreBest(read(BEST)); // most hearts ever reached on this iPad
const place = () => unpackPlace(read(PLACE), levels[state.level].items);
function save() {
  write(SAVE, JSON.stringify({ ...state, beatBest }));
  write(PLACE, packPlace(rounds, round, done));
}
function load() {
  const saved = restore(read(SAVE), levels.length);
  if (saved) saved.level = findLevel(read(PLACE), levels, saved.level);
  return saved;
}
function loadBeatBest() {
  try { return JSON.parse(read(SAVE)).beatBest === true; } catch { return false; }
}
function hasMatches() {
  try { const p = JSON.parse(read(PLACE)); return p.round > 0 || p.done.length > 0; } catch { return false; }
}
function checkBest() {
  if (state.peak <= best()) return false;
  const first = !beatBest;
  write(BEST, state.peak);
  beatBest = true;
  return first;
}
function heartReport(peak) {
  if (!flags.heartRecord) return '';
  return beatBest ? `New record: ${peak} hearts!` : `Your most hearts: ${peak}. Record: ${best()}.`;
}
function newPlace() {
  rounds = dealLevel(levels[state.level].items, lookalikes);
  round = 0;
  done = [];
  save();
}

// ---- screens ----
function resume() {
  state = load() || newGame();
  beatBest = loadBeatBest();
  const saved = place();
  if (saved) ({ rounds, round, done } = saved);
  else newPlace();
  $('board').hidden = false;
  drawHealth();
  startRound();
}

function drawHealth(health = state.health) {
  const heart = '<svg viewBox="0 0 24 24"><path d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z"/></svg>';
  // Past 40, the hearts would be too small to see. The number still counts them all.
  const shown = Math.min(health, 40);
  $('status').innerHTML = `<div id="health" role="img" aria-label="${health} ${health === 1 ? 'heart' : 'hearts'}">${heart.repeat(shown)}</div><div id="count" aria-hidden="true">${health}</div>`;
  $('health').style.setProperty('--per-row', Math.max(11, Math.ceil(shown / 2)));
}

// Medals won in this game: gold for each time through, then bronze and silver on the way to the next.
function medalsWon() {
  if (!flags.medals) return '';
  let won = state.lap ? `🥇${state.lap > 1 ? state.lap : ''}` : '';
  for (let n = 1; n <= state.level; n++) {
    const medal = medalFor(n, levels.length);
    if (medal) won += { bronze: '🥉', silver: '🥈' }[medal];
  }
  return won && `${won} `;
}

function startRound() {
  const level = levels[state.level];
  $('title').textContent = `${medalsWon()}Level ${state.level + 1}: ${level.name}`;
  say(level.hint || 'Tap or drag a word to its picture');
  // Five colors spread around the wheel, dealt at random, so a shape's color is never a clue.
  const turn = Math.random() * 360;
  const hues = shuffle([0, 72, 144, 216, 288]).map((h) => Math.round(h + turn) % 360);
  drawBoard({
    left: { items: shuffle(rounds[round]), decorate: (tile, item) => { tile.textContent = item.label || item.word; } },
    right: {
      items: shuffle(rounds[round]),
      decorate: (tile, item) => {
        tile.setAttribute('aria-label', `Picture: ${item.word}`);
        let pic;
        if (item.color) {
          pic = document.createElement('span');
          pic.className = 'swatch';
          pic.style.background = item.color;
        } else {
          pic = picture(`art/${item.art}.svg`);
          if (level.mixColors) pic.style.filter = `hue-rotate(${hues.pop()}deg)`;
        }
        tile.append(pic);
      },
    },
    connect,
  });
  for (const word of done) {
    const item = rounds[round].find((i) => i.word === word);
    finishPair(findChoice('left', item), findChoice('right', item));
  }
  if (done.length === rules.pairsPerRound) timer = setTimeout(finishRound, 600);
}

// ---- playing ----
function connect(word, pic) {
  const correct = word.item === pic.item;
  const { peak } = state;
  const result = answer(state, correct);
  state = result.state;
  if (correct) done.push(word.item.word);
  const newRecord = checkBest();
  playSound(result.event === 'heart' ? 'heart' : correct ? 'right' : 'wrong');

  if (result.event === 'gameover') {
    drawHealth(0);
    const report = heartReport(peak);
    beatBest = false;
    newPlace();
    return app.message({
      title: 'Out of hearts',
      text: `${report} Every try helps you learn. Let’s go again from Level 1.`,
      first: { text: 'Try again', run: resume },
    });
  }
  save();
  drawHealth();
  if (!correct) {
    say('Not quite. Try again!');
    return markWrong(word, pic);
  }
  finishPair(word, pic);
  const yes = word.item.yes || `Yes, ${word.item.word}!`;
  if (newRecord && flags.heartRecord) say(`${yes} New record: ${best()} hearts!`);
  else say(result.event === 'heart' ? `${yes} All ${rules.pairsPerRound} right! You earned a heart!` : yes);
  drawLines(); // after the message, because a long one can move the board
  sayWord(word.item.word, 0.35); // just after the right-answer sound starts
  app.rightAnswer(pic.tile);
  if (pairsMade() === rules.pairsPerRound) timer = setTimeout(finishRound, 1200);
}

function finishRound() {
  if (round + 1 < rounds.length) {
    round += 1;
    state = nextRound(state);
    done = [];
    save();
    return startRound();
  }
  const finished = state.level + 1;
  const won = finished === levels.length;
  const medal = flags.medals && medalFor(finished, levels.length);
  const { health, peak } = state;
  const report = won ? heartReport(peak) : '';
  state = nextLevel(state, levels.length);
  if (won) beatBest = false;
  newPlace();
  const earned = app.finishLevel(won);
  app.celebrate({
    earned,
    won,
    image: medal ? `art/medal-${medal}.svg` : '',
    title: medal ? `You won the ${medal} medal!` : won ? 'You did it!' : `Level ${finished} done!`,
    text: won ? `You finished all ${levels.length} levels with ${health} ${health === 1 ? 'heart' : 'hearts'}! ${report}`
      : `${medal ? `Level ${finished} done! ` : ''}Next: ${levels[state.level].name}.`,
    next: 'Next level',
  });
}

export default {
  id: 'words',
  name: 'Word Match',
  image: 'art/animal-cat.svg',
  color: '#dff1fb',
  // Shown on the home screen. Empty when there is nothing to go back to.
  progress() {
    const s = load();
    const started = s && (s.level > 0 || s.lap > 0 || s.health !== rules.startHealth || s.peak > rules.startHealth || hasMatches());
    return started ? `Level ${s.level + 1}` : '';
  },
  record: () => (flags.heartRecord && best() > rules.startHealth ? `Most hearts: ${best()}` : ''),
  start(shared, fresh) {
    app = shared;
    voiceOn(true);
    if (fresh) {
      state = newGame();
      beatBest = false;
      newPlace();
    }
    resume();
  },
  leave() {
    clearTimeout(timer);
    hush();
    voiceOn(false);
  },
  skipLevel() { // test button
    clearTimeout(timer);
    round = rounds.length - 1;
    finishRound();
  },
};
