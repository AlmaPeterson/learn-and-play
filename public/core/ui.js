// Small screen helpers shared by the app and every game.
import { stopConfetti } from './feedback.js';

export const $ = (id) => document.getElementById(id);
export const say = (text) => { $('message').textContent = text; };
const screens = ['who', 'home', 'play', 'shop', 'show'];

export function showScreen(name) {
  for (const id of screens) $(id).hidden = id !== name;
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

export function picture(src) {
  const img = document.createElement('img');
  img.src = src;
  img.alt = '';
  img.draggable = false;
  return img;
}

export const overlayOpen = () => !$('overlay').hidden;

// A message with one button, or two if second is given. Each button is { text, run }. stars(el) draws a row of stars under the text.
export function showOverlay({ title, text = '', image = '', stars = null, first, second = null }) {
  $('overlay-picture').hidden = !image;
  if (image) $('overlay-picture').src = image;
  $('overlay-title').textContent = title;
  $('overlay-text').textContent = text;
  $('overlay-stars').hidden = !stars;
  if (stars) stars($('overlay-stars'));
  const set = (id, button) => {
    $(id).hidden = !button;
    if (!button) return;
    $(id).textContent = button.text;
    $(id).onclick = () => {
      stopConfetti();
      $('overlay').hidden = true;
      for (const s of screens) $(s).inert = false;
      button.run();
    };
  };
  set('overlay-first', first);
  set('overlay-second', second);
  for (const s of screens) $(s).inert = true;
  $('overlay').hidden = false;
  $('overlay-first').focus();
}
