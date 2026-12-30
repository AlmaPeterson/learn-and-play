// The app around the games: picking a game, coins, playtime and the shop.
import { endDrag } from './core/board.js';
import { playSound, startConfetti } from './core/feedback.js';
import { startOffline } from './core/offline.js';
import { stayInGame } from './core/stay.js';
import { read, testing, write } from './core/storage.js';
import { $, overlayOpen, picture, showOverlay, showScreen } from './core/ui.js';
import { drawShop } from './fireworks/shop.js';
import { playShow, prepareShow } from './fireworks/show.js';
import { answerCoins, earn, levelsToGo, minutesText, passLevel, restoreSky, restoreTurn, short, spendMinute } from './fireworks/sky.js';
import { coin, loadSong, startSong, stopSong } from './fireworks/song.js';
import { flags } from './flags.js';
import { games } from './games/index.js';

const SKY = 'sky'; // coins, upgrades and playtime, shared by every game
const TURN = 'turn'; // a minute of fireworks cut off when the app closed
const OPEN = 'open'; // the screen a child is on, to come back to: { at: 'play', 'shop' or 'show', game }
let sky = restoreSky(read(SKY));
let current = null; // the game being played
let show = null; // the fireworks being played
const saveSky = (next) => { sky = next; write(SKY, JSON.stringify(sky)); };
const remember = (at, game) => write(OPEN, at ? JSON.stringify({ at, game: game?.id }) : '');
const levelsText = (n) => `${n} more ${n === 1 ? 'level' : 'levels'}`;

// How close the next minute of fireworks is, without words. Screen readers say it.
function drawStars(el) {
  el.textContent = '⭐'.repeat(sky.steps) + '☆'.repeat(levelsToGo(sky));
  el.setAttribute('aria-label', `${levelsText(levelsToGo(sky))} to earn a minute of fireworks`);
}

// ---- home ----
function showHome() {
  remember(null);
  leaveGame();
  stopSong();
  document.body.style.background = '';
  $('games').replaceChildren(...games.map((game) => {
    const card = document.createElement('button');
    card.className = 'game-card';
    const line = (className, text) => { const s = document.createElement('span'); s.className = className; s.textContent = text; return s; };
    const name = document.createElement('b');
    name.textContent = game.name;
    const wins = sky.wins[game.id];
    card.append(picture(game.image), name, line('place', game.progress() || 'Play'));
    const records = [wins && `🏆 Finished: ${wins}`, game.record()].filter(Boolean);
    if (records.length) card.append(line('records', records.join(' · ')));
    card.style.background = game.color;
    card.addEventListener('click', () => choose(game));
    return card;
  }));
  $('playtime').hidden = !flags.playtime;
  drawStars($('stars'));
  $('to-show').hidden = !sky.minutes;
  $('to-show').textContent = `Fireworks: ${minutesText(sky.minutes)}`;
  showScreen('home');
}

function choose(game) {
  const place = game.progress();
  if (!place) return play(game);
  showOverlay({
    title: game.name,
    image: game.image,
    first: { text: `Keep going: ${place}`, run: () => play(game) },
    second: { text: 'Start over', run: () => play(game, true) },
  });
}

function leaveGame() {
  endDrag();
  current?.leave();
  current = null;
}

function play(game, fresh = false) {
  leaveGame();
  stopSong();
  current = game;
  remember('play', game);
  document.body.style.background = game.color;
  $('play').dataset.game = game.id;
  for (const id of ['learn', 'board', 'spell', 'sight']) $(id).hidden = true;
  drawCoins();
  showScreen('play'); // first, so the game can measure its tiles
  game.start(shared, fresh);
}

// ---- what every game can use ----
const shared = {
  message: showOverlay,
  // Pays coins for a right answer. They fly from the tile to the counter.
  rightAnswer(tile) {
    if (!flags.playtime) return;
    saveSky(earn(sky, answerCoins(sky.up.answers)));
    flyCoin(tile);
  },
  // Saves the level toward playtime. Returns the minutes earned, for celebrate().
  finishLevel(won) {
    if (!flags.playtime) return 0;
    const result = passLevel(sky, won ? current.id : null, current.minuteEachLevel);
    saveSky(result.sky);
    return result.earned;
  },
  // Confetti and a message, with playtime if it was earned. After a win the game goes home, not back to Level 1.
  celebrate({ title, text, image, next, earned, won }) {
    const game = current;
    const go = won ? showHome : () => play(game);
    startConfetti();
    playSound('tada');
    if (!earned) {
      return showOverlay({ title, image, text, stars: flags.playtime && drawStars, first: { text: won ? 'Hooray!' : next, run: go } });
    }
    prepareShow();
    loadSong();
    if (won) startSong({ delay: 1.6, loop: true }); // after the trumpets
    showOverlay({
      title,
      image,
      text: `${text} You earned ${minutesText(earned)} of fireworks!${sky.minutes > earned ? ` With what you saved, you have ${sky.minutes}.` : ''}`,
      first: { text: `Play now: ${minutesText(sky.minutes)}`, run: () => openShop(won ? null : game) },
      second: { text: 'Save it for later', run: go },
    });
  },
};

function drawCoins() {
  $('coins').hidden = !flags.playtime;
  $('coin-count').textContent = short(sky.coins);
  $('coins').setAttribute('aria-label', `${sky.coins} ${sky.coins === 1 ? 'coin' : 'coins'}`);
}

function flyCoin(tile) {
  if (!tile.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return drawCoins();
  const from = tile.getBoundingClientRect();
  const to = $('coins').getBoundingClientRect();
  const flying = document.createElement('div');
  flying.className = 'flying-coin';
  flying.setAttribute('aria-hidden', 'true');
  flying.innerHTML = `+${short(answerCoins(sky.up.answers))}<span class="coin"></span>`;
  flying.style.left = `${from.left + from.width / 2}px`;
  flying.style.top = `${from.top + from.height / 2}px`;
  document.body.append(flying);
  const x = to.left + to.width / 2 - from.left - from.width / 2;
  const y = to.top + to.height / 2 - from.top - from.height / 2;
  flying.animate([
    { transform: 'translate(-50%, -50%) scale(.6)' },
    { transform: 'translate(-50%, -50%) scale(1.5)', offset: 0.35 },
    { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(.7)` },
  ], { duration: 850, easing: 'ease-in-out' }).onfinish = () => {
    flying.remove();
    drawCoins();
    $('coins').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], 250);
  };
}

// ---- fireworks ----
// The shop is the way in to the fireworks, so it only opens when there are minutes to play.
// game: where to go back to afterwards, or null for the home screen.
function openShop(game = null) {
  leaveGame();
  remember('shop', game);
  stopSong();
  prepareShow();
  loadSong();
  showScreen('shop');
  $('shop-result').textContent = '';
  $('shop-play').textContent = `Play fireworks: ${minutesText(sky.minutes)}`;
  $('shop-play').onclick = () => startShow(game);
  $('shop-home').textContent = game ? 'Keep going' : 'Home';
  $('shop-home').onclick = () => (game ? play(game) : showHome());
  drawShop(sky, bought);
  $('shop-list').scrollTop = 0;
}

// message: what the child just got, for screen readers. Everyone else sees the new level and hears a coin.
function bought(next, message) {
  saveSky(next);
  if (!message) return;
  coin(true);
  $('shop-result').textContent = message;
}

// Plays every saved minute in one turn.
function startShow(game = null) {
  if (!sky.minutes) return showHome();
  leaveGame();
  stopSong();
  remember('show', game);
  showScreen('show');
  const { minutes } = sky;
  const oldBest = sky.best;
  resetStop();
  const from = restoreTurn(read(TURN)) || undefined;
  show = playShow(sky, {
    minutes,
    from,
    onBegin: () => startSong({ minutes, played: from?.clock }),
    onMinute: (coins) => { write(TURN, ''); saveSky(spendMinute(sky, coins)); },
    onDone: ({ coins, begun }) => {
      show = null;
      if (!begun || sky.minutes) stopSong(); // stopped early
      if (!begun) return openShop(game);
      remember(game && 'play', game);
      const record = oldBest > 0 && sky.best > oldBest ? ' Your best minute yet!' : '';
      showOverlay({
        title: 'Great fireworks!',
        text: `You got ${short(coins)} ${coins === 1 ? 'coin' : 'coins'}!${record}`,
        first: { text: game ? 'Keep going' : 'Home', run: () => (game ? play(game) : showHome()) },
      });
      // The button waits a second, so a child still tapping at the sky does not miss the score.
      const button = $('overlay-first');
      button.disabled = true;
      setTimeout(() => { button.disabled = false; button.focus(); }, 1000);
    },
  });
}

// The first tap only asks, so a stray finger does not end the turn.
let stopTimer = null;
function resetStop() {
  clearTimeout(stopTimer);
  stopTimer = null;
  $('stop').textContent = 'Stop';
}
$('stop').addEventListener('click', () => {
  if (stopTimer) { resetStop(); stopSong(); show?.stop(); return; }
  $('stop').textContent = 'Really stop?';
  stopTimer = setTimeout(resetStop, 3000);
});

// The app may be closed while it is out of sight, so the fireworks are saved as it goes.
function saveTurn() {
  if (show && document.hidden) write(TURN, JSON.stringify(show.turnSoFar()));
}
document.addEventListener('visibilitychange', saveTurn);

// The app was closed in the middle of something: one tap goes back to it. The tap also allows sound and full screen.
function comeBack(text) {
  let open;
  try { open = JSON.parse(text); } catch { return; }
  const game = games.find((g) => g.id === open?.game) || null;
  const fireworks = ['shop', 'show'].includes(open?.at) && flags.playtime && sky.minutes > 0;
  if (!fireworks && !game) return;
  remember(open.at, game); // still there if the app closes again before the tap
  showOverlay({
    title: fireworks ? 'Fireworks' : game.name,
    image: fireworks ? '' : game.image,
    first: { text: 'Keep going', run: () => (!fireworks ? play(game) : open.at === 'show' ? startShow(game) : openShop(game)) },
    second: { text: 'Home', run: showHome },
  });
}

// ---- start ----
stayInGame();
const wasOpen = read(OPEN);
$('quit').addEventListener('click', showHome);
$('to-show').addEventListener('click', () => openShop());
showHome();
comeBack(wasOpen);
if (testing) {
  $('test').hidden = false;
  $('test-skip').addEventListener('click', () => { if (current && !overlayOpen() && !$('play').inert) current.skipLevel(); });
  $('test-minute').addEventListener('click', () => {
    if (overlayOpen() || !$('show').hidden) return;
    saveSky({ ...sky, minutes: sky.minutes + 1 });
    if (!$('home').hidden) showHome();
    if (!$('shop').hidden) openShop();
  });
  $('test-coins').addEventListener('click', () => {
    saveSky(earn(sky, 1000));
    if (!$('shop').hidden) drawShop(sky, bought);
    if (!$('home').hidden) showHome();
    if (!$('play').hidden) drawCoins();
  });
}
startOffline($('offline'), $('update'));
