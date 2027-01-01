// Word Match: pick a category, then match words to pictures. Hearts are lost by mistakes and won by perfect rounds.
import { drawBoard, drawLines, endDrag, findChoice, finishPair, markWrong, pairsMade } from '../../core/board.js';
import { playSound } from '../../core/feedback.js';
import { read, write } from '../../core/storage.js';
import { $, make, picture, pickerTop, say } from '../../core/ui.js';
import { hush, sayWord, voiceOn } from '../../core/voice.js';
import { flags } from '../../flags.js';
import {
  answer, dealLevel, finishCategory, markMatched, medalFor, newGame, nextRound, packPlace, pick, restore, restoreBest, restoreLeft, restoreMatched, rules, shuffle, unpackPlace,
} from './rules.js';
import { startShow } from './show.js';
import { levels, lookalikes } from './words.js';

const SAVE = 'words-game', PLACE = 'words-place', BEST = 'words-best', MATCHED = 'words-matched', LEFT = 'words-left';
let app = null;
let state = newGame();
let rounds = [];
let round = 0;
let done = []; // words matched in this round
let beatBest = false; // did this game set the record?
let timer = null;
let stopShow = null;

// ---- saving ----
const best = () => restoreBest(read(BEST)); // most hearts this player ever reached
const level = () => levels.find((l) => l.name === state.category);
const place = () => unpackPlace(read(PLACE), level().items);
const leftOf = () => restoreLeft(read(LEFT)); // other categories left in the middle
// How many were matched in a category that was left in the middle, or 0.
function matchedIn({ name, items }, left) {
  const saved = unpackPlace(name === state.category ? read(PLACE) : left[name]?.place, items);
  return saved ? saved.round * rules.pairsPerRound + saved.done.length : 0;
}
function save() {
  write(SAVE, JSON.stringify({ ...state, beatBest }));
  write(PLACE, packPlace(rounds, round, done));
}
const load = () => restore(read(SAVE), levels, read(PLACE));
function loadBeatBest() {
  try { return JSON.parse(read(SAVE)).beatBest === true; } catch { return false; }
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
  rounds = dealLevel(level().items, lookalikes, Math.random, restoreMatched(read(MATCHED))[state.category]);
  round = 0;
  done = [];
  save();
}

// ---- screens ----
function resume() {
  state = load() || newGame();
  beatBest = loadBeatBest();
  if (!state.category) return showCategories();
  const saved = place();
  if (saved) ({ rounds, round, done } = saved);
  else newPlace();
  pickerTop();
  $('categories').hidden = true;
  $('board').hidden = false;
  drawStatus(true);
  startRound();
}

// Every category as a card. Finished ones are green with a check mark, and can be played again.
function showCategories() {
  $('board').hidden = true;
  $('categories').hidden = false;
  drawStatus(false);
  $('title').textContent = `${medalsWon()}Word Match`;
  say(state.done.length ? `Pick one! ${state.done.length} of ${levels.length} done` : 'Pick one!');
  const { category, lap, done: finishedOnes } = state, left = leftOf();
  pickerTop({
    keep: category && { text: category, run: () => play(category) },
    startOver: (category || finishedOnes.length || Object.keys(left).length) && { text: 'The check marks and hearts go away. Your coins and medals for finishing stay.', run: startOver },
  });
  $('categories').replaceChildren(...levels.map((one) => {
    const { name, items, cover = items[0].art } = one;
    const card = document.createElement('button');
    card.className = 'category';
    const finished = state.done.includes(name);
    card.classList.toggle('done', finished);
    card.setAttribute('aria-label', finished ? `${name}, done` : name);
    const label = document.createElement('b');
    label.textContent = name;
    card.append(items[0].color ? swatch(`conic-gradient(${items.slice(0, 6).map((i, n) => `${i.color} ${n * 60}deg ${n * 60 + 60}deg`).join(', ')})`) : picture(`art/${cover}.svg`), label);
    const matched = matchedIn(one, left);
    if (matched) {
      card.append(make('small', '', `${matched} of ${rules.pairsPerRound * rules.roundsPerLevel}`));
      card.setAttribute('aria-label', `${card.getAttribute('aria-label')}, ${matched} matched so far`);
    }
    card.addEventListener('click', () => play(name));
    return card;
  }));
  if (lap) { // earned once, the trip to space can always be seen again
    const again = document.createElement('button');
    again.className = 'category again';
    again.textContent = '🚀';
    again.setAttribute('aria-label', 'Fly to space again');
    again.addEventListener('click', () => space(showCategories));
    $('categories').prepend(again);
  }
  $('categories').scrollTop = 0;
}

// Every category was finished: one picture of each flies to space.
function space(after) {
  pickerTop();
  $('board').hidden = true;
  $('categories').hidden = true;
  $('title').textContent = 'Word Match';
  $('status').replaceChildren();
  const stage = make('section');
  stage.id = 'words-show';
  $('play').append(stage);
  const riders = levels.map(({ items, cover }) => items.find((i) => i.art && i.art === cover) || items.find((i) => i.art)).filter(Boolean);
  const stop = startShow(stage, riders, () => { stopShow(); after(); });
  stopShow = () => { stop(); stage.remove(); stopShow = null; };
}

function startOver() {
  state = { ...newGame(), lap: state.lap };
  beatBest = false;
  write(LEFT, '{}');
  rounds = [];
  round = 0;
  done = [];
  save();
  showCategories();
}

// Picking a category that was left in the middle goes on where it was.
function play(name) {
  if (name !== state.category) {
    const left = leftOf(), { [name]: before, ...others } = left;
    if (state.category) others[state.category] = { place: read(PLACE), streak: state.streak, missed: state.missed };
    const saved = before && unpackPlace(before.place, levels.find((l) => l.name === name).items);
    state = pick(state, name, saved && before);
    if (saved) { ({ rounds, round, done } = saved); save(); }
    else newPlace();
    write(LEFT, JSON.stringify(others));
  }
  resume();
}

function leaveCategory() {
  if ($('board').hidden) return;
  clearTimeout(timer);
  endDrag(); // another finger may be dragging
  hush();
  // The last pair was just matched: count the round first, so picking something else cannot lose it.
  if (done.length === rules.pairsPerRound) {
    if (round + 1 === rounds.length) return finishRound();
    nextRoundNow();
  }
  showCategories();
}

function swatch(background) {
  const el = document.createElement('span');
  el.className = 'swatch';
  el.style.background = background;
  return el;
}

function drawStatus(playing) {
  $('status').innerHTML = `${playing ? '<button id="to-categories" class="head-button" aria-label="Pick a category"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 2h9v9H2zM13 2h9v9h-9zM2 13h9v9H2zM13 13h9v9h-9z"/></svg></button>' : ''}<div id="health" role="img"></div><div id="count" aria-hidden="true"></div>`;
  if (playing) $('to-categories').addEventListener('click', leaveCategory);
  drawHealth();
}

function drawHealth(health = state.health) {
  const heart = '<svg viewBox="0 0 24 24"><path d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z"/></svg>';
  // Past 40, the hearts would be too small to see. The number still counts them all.
  const shown = Math.min(health, 40);
  $('health').innerHTML = heart.repeat(shown);
  $('health').setAttribute('aria-label', `${health} ${health === 1 ? 'heart' : 'hearts'}`);
  $('count').textContent = health;
  $('health').style.setProperty('--per-row', Math.max(11, Math.ceil(shown / 2)));
}

// Medals won in this game: gold for each time through, then bronze and silver on the way to the next.
function medalsWon() {
  if (!flags.medals) return '';
  let won = state.lap ? `🥇${state.lap > 1 ? state.lap : ''}` : '';
  for (let n = 1; n <= state.done.length; n++) {
    const medal = medalFor(n, levels.length);
    if (medal) won += { bronze: '🥉', silver: '🥈' }[medal];
  }
  return won && `${won} `;
}

function startRound() {
  const { name, hint, mixColors } = level();
  $('title').textContent = `${medalsWon()}${name}`;
  say(hint || 'Tap or drag a word to its picture');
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
          pic = swatch(item.color);
        } else {
          pic = picture(`art/${item.art}.svg`);
          if (mixColors) pic.style.filter = `hue-rotate(${hues.pop()}deg)`;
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
  if (correct) {
    done.push(word.item.word);
    write(MATCHED, JSON.stringify(markMatched(restoreMatched(read(MATCHED)), state.category, word.item.word, level().items)));
  }
  const newRecord = checkBest();
  playSound(result.event === 'heart' ? 'heart' : correct ? 'right' : 'wrong');

  if (result.event === 'gameover') {
    drawHealth(0);
    const report = heartReport(peak);
    beatBest = false;
    newPlace();
    return app.message({
      title: 'Out of hearts',
      text: `${report} Every try helps you learn. Let’s go again!`,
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

function nextRoundNow() {
  round += 1;
  state = nextRound(state);
  done = [];
  save();
}

function finishRound() {
  if (round + 1 < rounds.length) {
    nextRoundNow();
    return startRound();
  }
  const { health, peak, category } = state;
  const result = finishCategory(state, levels.length);
  const { won, finished } = result;
  const medal = flags.medals && result.medal;
  const report = won ? heartReport(peak) : '';
  state = result.state;
  if (won) beatBest = false;
  rounds = [];
  round = 0;
  done = [];
  save();
  const earned = app.finishLevel(won);
  const celebrate = () => app.celebrate({
    earned,
    won,
    image: medal ? `art/medal-${medal}.svg` : '',
    title: medal ? `You won the ${medal} medal!` : won ? 'You did it!' : `${category} done!`,
    text: won ? `You finished all ${levels.length} categories with ${health} ${health === 1 ? 'heart' : 'hearts'}! ${report}`
      : `${medal ? `${category} done! ` : ''}${finished} of ${levels.length} done.`,
    next: 'Pick another',
  });
  if (won) space(celebrate);
  else celebrate();
}

export default {
  id: 'words',
  name: 'Word Match',
  image: 'art/animal-cat.svg',
  color: '#dff1fb',
  choosesFirst: true,
  // Shown on the home screen. Empty when there is nothing to go back to.
  progress() {
    const s = load();
    if (!s) return '';
    if (s.category) return s.category;
    const started = s.done.length > 0 || s.lap > 0 || s.health !== rules.startHealth || s.peak > rules.startHealth;
    return started ? `${s.done.length} of ${levels.length} done` : '';
  },
  record: () => (flags.heartRecord && best() > rules.startHealth ? `Most hearts: ${best()}` : ''),
  start(shared, fresh, toPick) {
    app = shared;
    voiceOn(true);
    if (fresh) startOver();
    else if (toPick) {
      state = load() || newGame();
      beatBest = loadBeatBest();
      showCategories();
    } else resume();
  },
  leave() {
    clearTimeout(timer);
    stopShow?.();
    hush();
    voiceOn(false);
  },
  skipLevel() { // test button
    if ($('board').hidden) return;
    clearTimeout(timer);
    round = rounds.length - 1;
    finishRound();
  },
};
