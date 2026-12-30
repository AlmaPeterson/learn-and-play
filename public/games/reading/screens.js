// Before playing: who is playing, a new player, and the levels.
import { $, picture, say } from '../../core/ui.js';
import { addChild, animalArt, animals, button, children, face, make, progressOf } from './children.js';
import { levels } from './levels.js';
import { drawReport } from './report.js';
import { MAX_NAME, cleanName } from './rules.js';

function show(title, message, status, ...content) {
  $('board').hidden = true;
  $('reading').hidden = false;
  $('title').textContent = title;
  $('status').replaceChildren(...status);
  say(message);
  $('reading').replaceChildren(...content);
  $('reading').scrollTop = 0;
}

// choose(child) is called when a child is picked or added.
export function showWho(choose) {
  const list = children();
  const cards = make('div', 'child-cards');
  cards.append(...list.map((child) => {
    const card = button('child-card', '', () => choose(child));
    card.append(face(child), make('b', '', child.name));
    return card;
  }));
  const add = button('child-card add', '', () => showNew(choose));
  add.append(make('span', 'plus', '+'), make('b', '', 'New player'));
  cards.append(add);
  const report = () => { show('For grown-ups', 'How they are doing', [button('head-button', 'Back', () => showWho(choose))], drawReport()); };
  show('Level Reading', 'Who is playing?', list.length ? [button('head-button', 'For grown-ups', report)] : [], cards);
}

function showNew(choose) {
  const used = children().map((c) => c.animal);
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
  const start = make('button', 'big', 'Start');
  form.append(input, row, start);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!cleanName(input.value)) return input.focus();
    input.blur(); // puts the keyboard away
    choose(addChild(input.value, animal));
  });
  show('New player', 'Type your name and pick an animal', [button('head-button', 'Back', () => showWho(choose))], form);
}

export function showLevels(child, { play, change }) {
  const { pages, page: last } = progressOf(child.id);
  const list = make('div', 'level-list');
  list.append(...levels.map(({ name, pages: all }, i) => {
    const ready = all.some((page) => page.sets);
    const box = make('section', ready ? 'level' : 'level later');
    box.append(make('h2', '', `${i + 1}. ${name}`));
    if (!ready) {
      box.append(make('p', '', 'Coming later'));
      return box;
    }
    const row = make('div', 'pages');
    row.append(...all.map((page) => {
      const el = button('page', page.label, () => play(page.name));
      el.disabled = !page.sets;
      if (page.name === last) el.classList.add('last');
      if (pages[page.name]?.rounds) el.append(' ✓');
      return el;
    }));
    box.append(row);
    return box;
  }));
  show('', 'Pick what to read', [button('head-button', 'Change player', change)], list);
  $('title').replaceChildren(face(child), child.name);
}
