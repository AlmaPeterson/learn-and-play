// The first screen: who is playing, a new player, and the page for grown-ups.
import { MAX_NAME, addPlayer, animalArt, animals, cleanName, players, removePlayer } from './core/players.js';
import { $, button, make, picture, showScreen } from './core/ui.js';
import { games } from './games/index.js';

export const face = (player) => picture(animalArt(player.animal));

function show(title, headButton, ...content) {
  $('who-title').textContent = title;
  $('who-button').replaceChildren(...(headButton ? [headButton] : []));
  $('who-list').replaceChildren(...content);
  $('about').hidden = title !== WHO;
  showScreen('who');
  $('who-list').scrollTop = 0;
}

// choose(player) is called when a player is picked or added.
const WHO = 'Who is playing?';
export function showWho(choose) {
  const list = players();
  const back = () => button('head-button', 'Back', () => showWho(choose));
  const cards = make('div', 'child-cards');
  cards.append(...list.map((player) => {
    const card = button('child-card', '', () => choose(player));
    card.append(face(player), make('b', '', player.name));
    return card;
  }));
  const add = button('child-card add', '', () => showNew(choose, back()));
  add.append(make('span', 'plus', '+'), make('b', '', 'New player'));
  cards.append(add);
  show(WHO, list.length ? button('head-button', 'For grown-ups', () => show('For grown-ups', back(), drawReport())) : null, cards);
}

function showNew(choose, back) {
  const used = players().map((p) => p.animal);
  let animal = animals.find((a) => !used.includes(a)) || animals[0];
  const form = make('form', 'new-player');
  const input = make('input');
  Object.assign(input, { id: 'new-name', maxLength: MAX_NAME, autocomplete: 'off', spellcheck: false });
  input.setAttribute('autocapitalize', 'words');
  input.setAttribute('aria-label', 'Name');
  input.placeholder = 'Name';
  const mark = () => faces.forEach((el, i) => el.setAttribute('aria-pressed', String(animals[i] === animal)));
  const faces = animals.map((name) => {
    const el = button('animal', '', () => { animal = name; mark(); });
    el.setAttribute('aria-label', name);
    el.append(picture(animalArt(name)));
    return el;
  });
  mark();
  const row = make('div', 'animals');
  row.append(...faces);
  form.append(input, row, make('button', 'big', 'Start'));
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!cleanName(input.value)) return input.focus();
    input.blur(); // puts the keyboard away
    choose(addPlayer(input.value, animal));
  });
  show('New player', back, form);
}

// ---- for grown-ups ----
// Each player, with what the games say about them.
function drawReport() {
  const list = make('div', 'report');
  list.append(...players().map((player) => {
    const card = make('section', 'report-card');
    const top = make('h2');
    top.append(face(player), player.name);
    card.append(top, ...games.flatMap((game) => game.report?.(player.id) || []), removeButton(player, card));
    return card;
  }));
  return list;
}

// The first tap only asks, because the player's progress cannot be brought back.
function removeButton(player, card) {
  const text = `Remove ${player.name}`;
  let sure = false;
  const el = button('remove', text, () => {
    if (sure) {
      removePlayer(player.id);
      return card.remove();
    }
    sure = true;
    el.textContent = `Really erase all progress and coins of ${player.name}?`;
    setTimeout(() => { sure = false; el.textContent = text; }, 4000);
  });
  return el;
}
