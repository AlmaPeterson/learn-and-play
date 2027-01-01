// The app around the games: who is playing, picking a game, and what happens around it.
// Coins, playtime and the shop are in fireworks/.
import { loadMusic, pauseMusic, setUpMusic, startMusic } from './background.js';
import { endDrag } from './core/board.js';
import { playSound, startConfetti } from './core/feedback.js';
import { startOffline } from './core/offline.js';
import { animalArt, choosePlayer, lastPlayer, moveOldPlayers } from './core/players.js';
import { easyPresses } from './core/press.js';
import { stayInGame } from './core/stay.js';
import { read, testing, write } from './core/storage.js';
import { $, overlayOpen, pickerTop, picture, showOverlay, showScreen } from './core/ui.js';
import { addCoins, addMinutes, countLevel, drawCoins, drawPlaytime, drawStars, loadSky, offerPlaytime, openShop, payAnswer, savedMinutes, setUpFireworks, startShow, stopSong, winsOf } from './fireworks/index.js';
import { flags } from './flags.js';
import { games } from './games/index.js';
import { face, showWho } from './players.js';

const OPEN = 'open'; // the screen a child is on, to come back to: { at: 'play', 'shop' or 'show', game }
let player = null; // whose progress and coins are used
let current = null; // the game being played
const remember = (at, game) => write(OPEN, at ? JSON.stringify({ at, game: game?.id }) : '');

// ---- who is playing ----
function usePlayer(chosen) {
  player = chosen;
  choosePlayer(player);
  loadSky();
  loadMusic();
}
function askWho() {
  remember(null);
  leaveGame();
  usePlayer(null);
  pauseMusic();
  showWho(begin);
}
function begin(chosen) {
  usePlayer(chosen);
  showHome();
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
    const wins = winsOf(game.id);
    card.append(picture(game.image), name, line('place', game.progress() || 'Play'));
    const records = [wins && `🏆 Finished: ${wins}`, game.record()].filter(Boolean);
    if (records.length) card.append(line('records', records.join(' · ')));
    card.style.background = game.color;
    card.addEventListener('click', () => choose(game));
    return card;
  }));
  $('player').replaceChildren(face(player), player.name);
  $('player').setAttribute('aria-label', `${player.name} is playing. Change player`);
  drawPlaytime();
  showScreen('home');
  startMusic();
}

function choose(game) {
  // A game with something to pick opens there. Its own screen has "Keep going" and "Start over".
  if (game.choosesFirst) return play(game, { pick: true });
  const place = game.progress();
  if (!place) return play(game);
  showOverlay({
    title: game.name,
    image: game.image,
    first: { text: `Keep going: ${place}`, run: () => play(game) },
    second: { text: 'Start over', run: () => play(game, { fresh: true }) },
  });
}

function leaveGame() {
  endDrag();
  current?.leave();
  current = null;
}

// fresh: start the game over. pick: go to where the child picks what to play.
function play(game, { fresh = false, pick = false } = {}) {
  leaveGame();
  stopSong();
  current = game;
  remember('play', game);
  document.body.style.background = game.color;
  $('play').dataset.game = game.id;
  for (const id of ['learn', 'categories', 'board', 'spell', 'sight', 'reading']) $(id).hidden = true;
  pickerTop();
  drawCoins();
  showScreen('play'); // first, so the game can measure its tiles
  game.start(shared, fresh, pick);
  startMusic();
}

// ---- what every game can use ----
const shared = {
  message: showOverlay,
  rightAnswer: payAnswer,
  // Saves the level toward playtime. Returns the minutes earned, for celebrate().
  finishLevel: (won) => countLevel(won ? current.id : null, current.minuteEachLevel),
  // Confetti and a message, with playtime if it was earned. After a win the game goes home, not back to Level 1.
  celebrate({ title, text, image, next, earned, won }) {
    const game = current;
    const go = won ? showHome : () => play(game);
    startConfetti();
    playSound('tada');
    if (!earned) {
      return showOverlay({ title, image, text, stars: flags.playtime && drawStars, first: { text: won ? 'Hooray!' : next, run: go } });
    }
    if (won) pauseMusic(); // the firework song plays behind this message
    offerPlaytime({ title, text, image, earned, music: won, back: won ? null : game, later: go });
  },
};

// The app was closed in the middle of something: one tap goes back to it. The tap also allows sound and full screen.
// It shows who was playing, so another child can change it.
function comeBack() {
  const last = lastPlayer();
  if (!last) return;
  usePlayer(last);
  let open;
  try { open = JSON.parse(read(OPEN)); } catch { return; }
  const game = games.find((g) => g.id === open?.game) || null;
  const fireworks = ['shop', 'show'].includes(open?.at) && savedMinutes() > 0;
  if (!fireworks && !game) return;
  const place = fireworks ? 'Fireworks' : [game.name, game.place?.() || game.progress()].filter(Boolean).join(': ');
  showWho(begin); // behind the message
  showOverlay({
    title: last.name,
    text: place,
    image: animalArt(last.animal),
    first: { text: 'Keep going', run: () => (!fireworks ? play(game) : open.at === 'show' ? startShow(game) : openShop(game)) },
    second: { text: 'Change player', run: askWho },
  });
  return true;
}

// ---- start ----
stayInGame();
setUpMusic();
easyPresses();
// back is the game to return to, or null for the home screen.
setUpFireworks({
  leave: () => { leaveGame(); pauseMusic(); },
  at: (place, back) => remember(place || (back && 'play'), back),
  goTo: (back) => (back ? play(back) : showHome()),
});
$('quit').addEventListener('click', showHome);
$('player').addEventListener('click', askWho);
moveOldPlayers();
if (!comeBack()) askWho();
if (testing) {
  $('test').hidden = false;
  $('test-skip').addEventListener('click', () => { if (current && !overlayOpen() && !$('play').inert) current.skipLevel(); });
  $('test-minute').addEventListener('click', () => {
    if (overlayOpen() || !$('show').hidden) return;
    addMinutes(1);
    if (!$('home').hidden) showHome();
    if (!$('shop').hidden) openShop();
  });
  $('test-coins').addEventListener('click', () => {
    addCoins(1000);
    if (!$('home').hidden) showHome();
    if (!$('play').hidden) drawCoins();
  });
}
startOffline($('offline'), $('update'));
