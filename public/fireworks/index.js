// Playtime: coins, saved minutes, the shop and the fireworks. This is the only file an app needs to import.
// From outside this folder it uses only flags.js, core/feedback.js, core/storage.js and core/ui.js.
// The page needs two empty places, <div id="playtime"> and <div id="coins">, and an #overlay for messages.
import { read, write } from '../core/storage.js';
import { $, showOverlay, showScreen } from '../core/ui.js';
import { flags } from '../flags.js';
import { drawShop } from './shop.js';
import { playShow, prepareShow } from './show.js';
import { answerCoins, earn, levelsToGo, minutesText, passLevel, restoreSky, restoreTurn, short, spendMinute } from './sky.js';
import { songNow, songs, useSong } from './music.js';
import { coin, loadSong, startSong, stopSong } from './song.js';

export { stopSong };

const SKY = 'sky'; // coins, upgrades and playtime of whoever is playing, shared by every game
const SONG = 'song'; // the song this player picked
const TURN = 'turn'; // a minute of fireworks cut off when the app closed
const screens = `
<main id="shop" class="screen" hidden>
  <div id="shop-top"><h1>Firework shop</h1><div id="shop-coins" role="img"></div><div class="sound-place"></div></div>
  <p id="shop-result" role="status"></p>
  <div id="shop-list">
    <div id="songs" role="group" aria-label="Pick a song"></div>
    <h2>Upgrades</h2>
    <div id="upgrades" class="cards"></div>
    <h2>Get new fireworks</h2>
    <div id="fireworks" class="cards"></div>
  </div>
  <div id="shop-buttons"><button id="shop-play" class="big"></button><button id="shop-home"></button></div>
</main>
<main id="show" hidden>
  <canvas id="sky" tabindex="0" aria-label="The night sky. Tap things to blow them up, or press Space."></canvas>
  <div id="sky-bar"><div id="sky-time"></div><div id="sky-zone"></div><div><span class="coin" aria-hidden="true"></span><span id="sky-coins"></span></div><div class="sound-place"></div><button id="stop">Stop</button></div>
</main>`;

let app = null; // what the app gave to setUpFireworks()
let sky = restoreSky(null);
let show = null; // the fireworks being played
const saveSky = (next) => { sky = next; write(SKY, JSON.stringify(sky)); };
const levelsText = (n) => `${n} more ${n === 1 ? 'level' : 'levels'}`;

// Call once, before anything else here. back is where to go afterwards: anything the app likes, or null for home.
// leave(): a game may be open; close it.
// at(place, back): the child is now in the 'shop' or the 'show', or done (null).
// goTo(back): go there.
export function setUpFireworks(given) {
  app = given;
  $('overlay').insertAdjacentHTML('beforebegin', screens);
  $('playtime').innerHTML = '<div class="row"><button id="to-show"></button></div>';
  $('coins').innerHTML = '<span class="coin" aria-hidden="true"></span><span id="coin-count"></span>';
  $('to-show').addEventListener('click', () => openShop());
  $('stop').addEventListener('click', pressStop);
  document.addEventListener('visibilitychange', saveTurn);
}

// Call when another player is chosen: storage.js then reads that player's.
export function loadSky() {
  sky = restoreSky(read(SKY));
  useSong(flags.songPicker ? read(SONG) : null);
}

// ---- coins and minutes ----
export const savedMinutes = () => (flags.playtime ? sky.minutes : 0);
export const winsOf = (game) => sky.wins[game];

// The button on the home screen. It shows only when there are minutes to play.
export function drawPlaytime() {
  $('playtime').hidden = !savedMinutes();
  $('to-show').textContent = `Fireworks: ${minutesText(sky.minutes)}`;
}

export function drawCoins() {
  $('coins').hidden = !flags.playtime;
  $('coin-count').textContent = short(sky.coins);
  $('coins').setAttribute('aria-label', `${sky.coins} ${sky.coins === 1 ? 'coin' : 'coins'}`);
}

// How close the next minute of fireworks is, without words. Screen readers say it.
export function drawStars(el) {
  el.textContent = '⭐'.repeat(sky.steps) + '☆'.repeat(levelsToGo(sky));
  el.setAttribute('aria-label', `${levelsText(levelsToGo(sky))} to earn a minute of fireworks`);
}

// Pays coins for a right answer. They fly from the tile to the counter.
export function payAnswer(tile) {
  if (!flags.playtime) return;
  saveSky(earn(sky, answerCoins(sky.up.answers)));
  flyCoin(tile);
}

// Counts a level toward playtime. wonGame: the id of a game that is now finished. Returns the minutes earned.
export function countLevel(wonGame, ownMinute) {
  if (!flags.playtime) return 0;
  const result = passLevel(sky, wonGame, ownMinute);
  saveSky(result.sky);
  return result.earned;
}

export const addMinutes = (n) => saveSky({ ...sky, minutes: sky.minutes + n });

export function addCoins(n) {
  saveSky(earn(sky, n));
  if (!$('shop').hidden) drawShop(sky, bought);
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

// The message after earning minutes: play now, or save them. later(): what to do if they are saved.
// back: where to go after playing. music: start the song behind the message.
export function offerPlaytime({ title, text, image, earned, music, back, later }) {
  prepareShow();
  loadSong(sky.minutes);
  if (music) startSong({ delay: 1.6, loop: true, minutes: sky.minutes }); // after the trumpets
  showOverlay({
    title,
    image,
    text: `${text} You earned ${minutesText(earned)} of fireworks!${sky.minutes > earned ? ` With what you saved, you have ${sky.minutes}.` : ''}`,
    first: { text: `Play now: ${minutesText(sky.minutes)}`, run: () => openShop(back) },
    second: { text: 'Save it for later', run: later },
  });
}

// ---- the shop ----
// The way in to the fireworks, so it only opens when there are minutes to play.
export function openShop(back = null) {
  app.leave();
  app.at('shop', back);
  stopSong();
  prepareShow();
  loadSong(sky.minutes);
  showScreen('shop');
  $('shop-result').textContent = '';
  $('shop-play').textContent = `Play fireworks: ${minutesText(sky.minutes)}`;
  $('shop-play').onclick = () => startShow(back);
  $('shop-home').textContent = back ? 'Keep going' : 'Home';
  $('shop-home').onclick = () => app.goTo(back);
  drawSongs();
  drawShop(sky, bought);
  $('shop-list').scrollTop = 0;
}

// Tapping a song picks it and plays it, so children can choose by ear. It plays until they leave the shop.
function drawSongs() {
  $('songs').hidden = !flags.songPicker;
  $('songs').replaceChildren(...songs.map(({ id, name, mark }) => {
    const button = document.createElement('button');
    const picked = id === songNow().id;
    button.id = `song-${id}`;
    button.className = 'song';
    button.setAttribute('aria-pressed', picked);
    button.innerHTML = `<span aria-hidden="true">${mark}</span> ${name}${picked ? ' <span aria-hidden="true">✓</span>' : ''}`;
    button.addEventListener('click', () => {
      stopSong();
      useSong(id);
      write(SONG, id);
      startSong({ loop: true, minutes: sky.minutes });
      drawSongs();
      $(`song-${id}`).focus({ preventScroll: true });
    });
    return button;
  }));
}

// message: what the child just got, for screen readers. Everyone else sees the new level and hears a coin.
function bought(next, message) {
  saveSky(next);
  if (!message) return;
  coin(true);
  $('shop-result').textContent = message;
}

// ---- the fireworks ----
// Plays every saved minute in one turn.
export function startShow(back = null) {
  if (!sky.minutes) return app.goTo(null);
  app.leave();
  stopSong();
  app.at('show', back);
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
      if (!begun) return openShop(back);
      app.at(null, back);
      const record = oldBest > 0 && sky.best > oldBest ? ' Your best minute yet!' : '';
      showOverlay({
        title: 'Great fireworks!',
        text: `You got ${short(coins)} ${coins === 1 ? 'coin' : 'coins'}!${record}`,
        first: { text: back ? 'Keep going' : 'Home', run: () => app.goTo(back) },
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
function pressStop() {
  if (stopTimer) { resetStop(); stopSong(); show?.stop(); return; }
  $('stop').textContent = 'Really stop?';
  stopTimer = setTimeout(resetStop, 3000);
}

// The app may be closed while it is out of sight, so the fireworks are saved as it goes.
function saveTurn() {
  if (show && document.hidden) write(TURN, JSON.stringify(show.turnSoFar()));
}
