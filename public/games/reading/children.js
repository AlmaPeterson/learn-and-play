// Who plays Level Reading on this iPad, and how each child is doing. Coins and fireworks are shared by everyone.
import { read, write } from '../../core/storage.js';
import { picture } from '../../core/ui.js';
import { findPage } from './levels.js';
import { cleanName, nextId, restore, restoreChildren } from './rules.js';

export const animals = ['lion', 'frog', 'elephant', 'penguin', 'rabbit', 'turtle', 'dolphin', 'giraffe', 'squirrel', 'duck'];
export const animalArt = (animal) => (animal === 'penguin' ? 'art/penguin.svg' : `art/animal-${animals.includes(animal) ? animal : animals[0]}.svg`);
export const face = (child) => picture(animalArt(child.animal));

const LIST = 'reading-children', LAST_ID = 'reading-last-id', NOW = 'reading-now';
export const children = () => restoreChildren(read(LIST));
const save = (list) => write(LIST, JSON.stringify(list));

export function addChild(name, animal) {
  const list = children();
  const child = { id: nextId(list, read(LAST_ID)), name: cleanName(name), animal };
  write(LAST_ID, child.id.slice(1));
  save([...list, child]);
  return child;
}
export function removeChild(id) {
  save(children().filter((child) => child.id !== id));
  write(`reading-${id}`, '');
  if (now().child?.id === id) setNow(null);
}

export const progressOf = (id) => restore(read(`reading-${id}`));
export const saveProgress = (id, progress) => write(`reading-${id}`, JSON.stringify(progress));

// Who is playing and which page, to come back to after the fireworks or after the app was closed.
export const setNow = (child, page = '') => write(NOW, child ? JSON.stringify({ child: child.id, page }) : '');
export function now() {
  try {
    const { child: id, page } = JSON.parse(read(NOW));
    const child = children().find((c) => c.id === id) || null;
    return { child, page: child && findPage(page) ? page : '' };
  } catch { return { child: null, page: '' }; }
}

export function make(tag, className = '', text = '') {
  const el = document.createElement(tag);
  if (className) el.className = className;
  el.textContent = text;
  return el;
}
export function button(className, text, run) {
  const el = make('button', className, text);
  el.type = 'button';
  el.addEventListener('click', run);
  return el;
}
