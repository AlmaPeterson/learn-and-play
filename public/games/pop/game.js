// Letter Pop: tap every A, in five little games, then every B, up to Z. A child picks capital or small letters first.
import { playSound } from '../../core/feedback.js';
import { read, write } from '../../core/storage.js';
import { $, button, make, pickerTop, say } from '../../core/ui.js';
import { hush, sayLetter, sayTapEvery, tapEvery, voiceOn } from '../../core/voice.js';
import { games, sets } from './letters.js';
import { startParade } from './parade.js';
import { chooseSet, finishLetter, newGame, pickLetter, restore, rules, tap } from './rules.js';
import { layout, scenes, still } from './scenes.js';
import { popSound } from './sounds.js';

const SAVE = 'pop-game';
const SHOW_OFF = 1900; // ms to look at the finished game before the next one
const names = { upper: 'ABC', lower: 'abc' };
let app = null;
let state = newGame();
let section = null; // this game's part of the page. It is there only while the game is open
let things = []; // { el, item, place } for everything on the stage
let timer = null;
let resting = null; // the timer of the short rest after a wrong letter
let over = false; // all found: the state is already the next game, so taps must not count until that is shown
let frame = 0;
let begun = 0; // when the things on the stage began to move
let stopParade = null;
let watcher = null; // follows the size of the stage

const load = () => restore(read(SAVE));
const save = () => write(SAVE, JSON.stringify(state));
const now = () => state[state.set];
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function stop() {
  clearTimeout(timer);
  clearTimeout(resting);
  resting = null;
  cancelAnimationFrame(frame);
  watcher?.disconnect();
  stopParade?.();
  stopParade = null;
  things = [];
  hush();
}
function show(className, ...inside) {
  section.className = className;
  section.replaceChildren(...inside);
}

// ---- choosing ----
function resume() {
  stop();
  if (!state.set) return showSets();
  startGame();
}

const started = () => Object.keys(names).some((set) => state[set].letter || state[set].done.length);
function showTop() {
  pickerTop({
    keep: state.set && { text: `Letter ${now().letter}`, run: startGame },
    startOver: started() && {
      text: 'The check marks go away. Your coins and trophies stay.',
      run: () => { state = newGame(state); save(); showSets(); },
    },
  });
}

function showSets() {
  stop();
  showTop();
  $('status').replaceChildren();
  say('Pick your letters');
  show('pop-sets', ...Object.keys(names).map((set) => {
    const { done, laps } = state[set];
    const card = button('pop-set', '', () => { state = chooseSet(state, set); save(); startGame(); });
    card.setAttribute('aria-label', `${set === 'upper' ? 'Capital' : 'Small'} letters, ${done.length} of 26 done${laps ? `, finished ${laps} times` : ''}`);
    const bar = make('span', 'pop-bar');
    bar.style.setProperty('--done', `${(done.length / 26) * 100}%`);
    card.append(make('b', '', names[set]), bar, make('span', 'pop-laps', laps ? `🏆${laps > 1 ? ` ${laps}` : ''}` : `${done.length} of 26`));
    return card;
  }));
}

// All 26 letters. Finished ones are green with a check mark, and can be played again.
function showLetters() {
  stop();
  showTop();
  const { done, laps, letter } = now();
  const back = button('head-button', names[state.set === 'upper' ? 'lower' : 'upper'], () => { state = chooseSet(state, state.set === 'upper' ? 'lower' : 'upper'); save(); showLetters(); });
  back.setAttribute('aria-label', state.set === 'upper' ? 'Small letters' : 'Capital letters');
  $('status').replaceChildren(back);
  say('Pick a letter');
  const grid = make('div', 'pop-letters');
  grid.append(...sets[state.set].map((l) => {
    const card = button('pop-letter', l, () => { state = pickLetter(state, l); save(); startGame(); });
    card.classList.toggle('done', done.includes(l));
    card.classList.toggle('now', l === letter);
    card.setAttribute('aria-label', `Letter ${l}${done.includes(l) ? ', done' : ''}`);
    return card;
  }));
  if (laps) { // earned once, it can always be seen again
    const again = button('pop-letter pop-again', '🎆', () => parade(state.set, showLetters));
    again.setAttribute('aria-label', 'See the letter party again');
    grid.append(again);
  }
  show('pop-pick', grid);
}

// ---- playing ----
function drawStatus({ letter, game, found }) {
  const grid = button('head-button pop-to-letters', '', showLetters);
  grid.setAttribute('aria-label', 'Pick a letter');
  grid.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 2h9v9H2zM13 2h9v9h-9zM2 13h9v9H2zM13 13h9v9h-9z"/></svg>';
  const goal = make('div', 'pop-goal');
  const big = button('pop-target', letter, () => sayTapEvery(letter, { sound: true }));
  big.setAttribute('aria-label', `Hear it again: ${tapEvery(letter)}`);
  const left = make('div', 'pop-left');
  left.setAttribute('role', 'img');
  left.setAttribute('aria-label', `${rules.find - found} left`);
  left.append(make('b', '', String(rules.find - found)), ...Array.from({ length: rules.find }, (_, i) => make('i', i < found ? 'found' : '')));
  const marks = make('div', 'pop-marks');
  marks.setAttribute('role', 'img');
  marks.setAttribute('aria-label', `Game ${game + 1} of ${games.length}`);
  marks.append(...games.map((name, i) => make('span', i < game ? 'done' : i === game ? 'now' : '', scenes[name].mark)));
  goal.append(big, left, marks);
  $('status').replaceChildren(grid, goal);
}

function startGame() {
  stop();
  pickerTop();
  const { letter, game, place } = now(), name = games[game], scene = scenes[name];
  drawStatus({ letter, game, found: place.tapped.length });
  say(tapEvery(letter));
  const stage = make('div', `pop-stage ${name}`);
  const back = make('div', 'pop-back');
  back.innerHTML = scene.back;
  stage.append(back);
  things = place.items.map((item, i) => {
    const el = button('pop-thing', '', () => { if (!el.byFinger) touched(i); el.byFinger = false; });
    el.setAttribute('aria-label', `Letter ${item}`);
    el.style.setProperty('--wait', `${-(i * 0.37) % 3}s`);
    el.append(make('b', '', item));
    // At once, not when the finger is lifted: a balloon is somewhere else by then. The click that follows is the same tap.
    el.addEventListener('pointerdown', () => { el.byFinger = true; touched(i); });
    const thing = { el, item, stopped: false };
    if (place.tapped.includes(i)) finish(thing, scene);
    if (place.missed.includes(i)) miss(thing);
    return thing;
  });
  stage.append(...things.map(({ el }) => el));
  show('pop-play', stage);
  over = false;
  begun = performance.now();
  arrange(name, stage);
  watcher = new ResizeObserver(() => arrange(name, stage));
  watcher.observe(stage);
  sayTapEvery(letter, { sound: true });
}

// Puts everything where it belongs, and starts what moves.
function arrange(name, stage) {
  cancelAnimationFrame(frame);
  const scene = scenes[name], width = stage.clientWidth, height = stage.clientHeight;
  if (!width || !height) return;
  stage.classList.toggle('tall', width <= height);
  const moving = scene.moves && !calm();
  const places = moving ? layout(name, things.length, width, height) : (scene.moves ? still : layout)(name, things.length, width, height);
  const put = (thing, x, y) => { thing.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`; };
  things.forEach((thing, i) => {
    const left = moving && places[i].lane % 2 === 1;
    thing.place = places[i];
    thing.el.style.setProperty('--size', `${places[i].size}px`);
    if (!thing.el.querySelector('svg') || thing.left !== left) { thing.el.querySelector('svg')?.remove(); thing.el.insertAdjacentHTML('afterbegin', scene.draw(i, left)); }
    thing.left = left;
    thing.el.classList.toggle('left', left);
    if (!moving) put(thing, places[i].x, places[i].y);
  });
  if (!moving) return;
  const move = (time) => {
    const seconds = Math.max(0, time - begun) / 1000;
    for (const thing of things) {
      if (thing.stopped) continue;
      const { at, loop, size, middle, lane } = thing.place;
      const way = ((at + seconds * scene.speed) % loop) - (size * scene.thing) / 2; // the middle of the thing, along its way
      const sway = Math.sin(seconds * 1.3 + lane * 2 + at) * size * 0.04;
      if (scene.moves === 'up') put(thing, middle + sway, height - way);
      else put(thing, thing.left ? width - way : way, middle + sway);
    }
    frame = requestAnimationFrame(move);
  };
  move(performance.now());
}

// Looks found: popped, lit or hatched. Balloons and fish are gone.
function finish(thing, scene) {
  thing.stopped = true;
  thing.el.classList.add('found');
  thing.el.disabled = scene.gone === true;
  thing.el.setAttribute('aria-disabled', 'true');
}

// After a wrong letter: nothing can be tapped for a moment, while the voice says again what to do.
function rest(letter) {
  const stage = section.firstChild;
  stage.classList.add('resting');
  resting = setTimeout(() => { resting = null; stage.classList.remove('resting'); }, rules.rest);
  sayTapEvery(letter, { delay: 0.3 }); // after the soft wrong sound
}

// A wrong letter stays dim, and does nothing when it is tapped again.
function miss({ el }) {
  el.classList.add('missed');
  el.setAttribute('aria-disabled', 'true');
}

function touched(index) {
  if (!state.set || over || resting || !things[index] || things[index].stopped || $('play').inert) return;
  const { letter, game, place } = now(), set = state.set, name = games[game];
  const thing = things[index];
  const result = tap(state, index);
  if (result.event === 'again') return;
  if (result.event === 'wrong') {
    state = result.state;
    save();
    miss(thing);
    playSound('wrong');
    say(`That is ${thing.item}. ${tapEvery(letter)}!`);
    thing.el.classList.remove('no');
    void thing.el.offsetWidth; // starts the wiggle again
    thing.el.classList.add('no');
    rest(letter);
    return;
  }
  state = result.state;
  save(); // right away, so leaving loses nothing
  const found = place.tapped.length + 1;
  if (result.pays) app.rightAnswer(thing.el);
  finish(thing, scenes[name]);
  thing.el.classList.remove('no');
  thing.el.classList.add('just');
  if (name === 'fish') blowBubbles(thing);
  else fly(thing.el, scenes[name].bits);
  popSound(name, found);
  drawStatus({ letter, game, found });
  sayLetter(letter);
  if (result.event === 'right') return say(tapEvery(letter));
  // The game is over: what is left joins the fun, but nothing can be tapped.
  over = true;
  for (const other of things) other.el.disabled = true;
  section.firstChild.classList.add('over');
  say(['Hooray!', 'Yes!', 'Wow!', 'Super!', 'Great!'][game]);
  if (result.event === 'game') timer = setTimeout(startGame, SHOW_OFF);
  else passed(letter, set, result.event === 'set');
}

// Little pieces fly out of what was tapped.
function fly(el, colors) {
  if (calm() || !el.animate) return;
  const stage = section.firstChild, home = stage.getBoundingClientRect(), box = el.getBoundingClientRect();
  for (let i = 0; i < 14; i++) {
    const bit = make('i', 'pop-bit');
    bit.style.background = colors[i % colors.length];
    bit.style.left = `${box.x + box.width / 2 - home.x}px`;
    bit.style.top = `${box.y + box.height / 2 - home.y}px`;
    stage.append(bit);
    const way = (i / 14) * Math.PI * 2, far = box.width * (0.7 + (i % 3) * 0.25);
    bit.animate([{ transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
      { transform: `translate(${Math.cos(way) * far}px, ${Math.sin(way) * far + 20}px) scale(.3)`, opacity: 0 }], { duration: 650, easing: 'ease-out' }).onfinish = () => bit.remove();
  }
}

// Bubbles come out of the fish's mouth one after another, and wobble up to the top of the water.
function blowBubbles({ el, left }) {
  if (calm() || !el.animate) return;
  const stage = section.firstChild, home = stage.getBoundingClientRect(), box = el.getBoundingClientRect();
  const x = box.x - home.x + box.width * (left ? 0.02 : 0.98), y = box.y - home.y + box.height * 0.6, way = left ? -1 : 1;
  for (let i = 0; i < 10; i++) {
    const bubble = make('i', 'pop-bubble'), size = box.height * (0.14 + ((i * 3) % 5) * 0.05);
    bubble.style.width = bubble.style.height = `${size}px`;
    bubble.style.left = `${x - size / 2}px`;
    bubble.style.top = `${y - size / 2}px`;
    stage.append(bubble);
    const out = way * box.width * (0.12 + (i % 4) * 0.09), wobble = size * 0.5 * (i % 2 ? 1 : -1);
    const at = (across, up, scale) => `translate(${across}px, ${-up}px) scale(${scale})`;
    bubble.animate([{ transform: at(0, 0, 0.1), opacity: 1 }, { transform: at(out, y * 0.1, 1), opacity: 1, offset: 0.2 },
      { transform: at(out + wobble, y * 0.4, 1), opacity: 1, offset: 0.5 }, { transform: at(out - wobble, y * 0.7, 1), opacity: 1, offset: 0.8 },
      { transform: at(out, y * 0.9, 1.4), opacity: 0 }], { duration: 1500 + (i % 3) * 250, delay: i * 60, fill: 'backwards' }).onfinish = () => bubble.remove();
  }
}

// A letter is finished. Saved right away, so leaving before the message loses nothing.
function passed(letter, set, won) {
  save();
  const earned = app.finishLevel(won);
  if (!won) $('play').inert = true;
  timer = setTimeout(() => {
    if (!won) {
      return app.celebrate({
        earned, won, image: letterPicture(letter), title: `You found every ${letter}!`,
        text: `${now().done.length} of 26 letters done. Next: ${now().letter}.`, next: 'Next letter',
      });
    }
    parade(set, () => app.celebrate({
      earned, won, image: 'art/pop/balloons.svg', title: 'You found them all!',
      text: `Every ${set === 'upper' ? 'big' : 'small'} letter from ${sets[set][0]} to ${sets[set][25]}!`,
    }));
  }, SHOW_OFF);
}
const letterPicture = (letter) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M60 2L74 20 96 14 100 37 120 48 108 68 114 91 91 95 80 116 60 105 40 116 29 95 6 91 12 68 0 48 20 37 24 14 46 20Z" fill="#ffd027"/><circle cx="60" cy="59" r="38" fill="#fff"/><text x="60" y="80" text-anchor="middle" font-family="Chalkboard SE, Comic Neue, Comic Sans MS, sans-serif" font-weight="bold" font-size="60" fill="#17324d">${letter}</text></svg>`)}`;

function parade(set, done) {
  stop();
  pickerTop();
  $('status').replaceChildren();
  say('The letters are having a party!');
  const stage = make('div', 'pop-party');
  show('pop-play', stage);
  stopParade = startParade(stage, set, () => { stop(); done(); });
}

export default {
  id: 'pop',
  name: 'Letter Pop',
  image: 'art/pop/balloons.svg',
  color: '#ffe9d6',
  choosesFirst: true,
  // Shown on the home screen. Empty when there is nothing to go back to.
  progress() { const s = load(); return s?.set ? `Letter ${s[s.set].letter}` : ''; },
  record: () => '',
  start(shared, fresh, pick) {
    app = shared;
    voiceOn(true);
    section = make('section');
    section.id = 'pop';
    $('play').append(section);
    $('title').textContent = '';
    state = load() || newGame();
    if (fresh) { state = newGame(state); save(); } // trophies are kept
    if (pick && state.set) showLetters();
    else resume();
  },
  leave() {
    stop();
    $('play').inert = false;
    section?.remove();
    section = null;
    voiceOn(false);
  },
  skipLevel() { // test button
    if (!state.set || stopParade) return;
    stop();
    const { letter } = now(), { set } = state;
    const result = finishLetter(state);
    state = result.state;
    passed(letter, set, result.event === 'set');
  },
};
