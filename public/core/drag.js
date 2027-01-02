// Picks a tile up and drops it on a place. A small slip of the finger still counts as a tap.
import { flags } from '../flags.js';
import { cancelPress } from './press.js';

const DRAG_DISTANCE = 16; // fingers wobble, more so when they hold
let drag = null; // { el, id, x, y, moved, ...what the game gave }
let ignoreClicksUntil = 0;

// places(): the elements it can be dropped on. reach: how far from the middle of a place still
// counts, as a part of its width and height. drop(index) is given -1 when it was let go elsewhere.
// lift() and end(): it begins to move, and it is no longer held, also when that was cut off.
export function draggable(el, { locked, places, reach, tap, drop, lift = () => {}, end = () => {} }) {
  el.addEventListener('click', () => { if (!drag && performance.now() > ignoreClicksUntil && !locked()) tap(); });
  el.addEventListener('pointerdown', (event) => {
    if (drag || event.button !== 0 || locked() || !flags.dragToConnect) return;
    drag = { el, id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, locked, places, reach, drop, lift, end };
  });
}

function move(event) {
  if (!drag || event.pointerId !== drag.id) return;
  const x = event.clientX - drag.x;
  const y = event.clientY - drag.y;
  if (!drag.moved) {
    if (Math.hypot(x, y) < DRAG_DISTANCE) return;
    drag.moved = true;
    cancelPress(drag.id);
    drag.el.classList.add('dragging');
    drag.lift();
  }
  drag.el.style.transform = `translate(${x}px, ${y}px)`;
  const over = nearest(event);
  drag.places().forEach((place, i) => place.classList.toggle('target', i === over));
}

// The closest place, if the finger is on or near it. Small fingers miss by a little.
function nearest({ clientX, clientY }) {
  let best = -1;
  let least = Infinity;
  drag.places().forEach((place, i) => {
    const box = place.getBoundingClientRect();
    const across = Math.abs(clientX - box.left - box.width / 2);
    const down = Math.abs(clientY - box.top - box.height / 2);
    if (across < box.width * drag.reach[0] && down < box.height * drag.reach[1] && across + down < least) { best = i; least = across + down; }
  });
  return best;
}

function letGo(event) {
  if (!drag || event.pointerId !== drag.id) return;
  const { moved, locked, drop } = drag;
  if (!moved) return stopDrag(); // the click that follows handles it
  const place = nearest(event);
  stopDrag();
  ignoreClicksUntil = performance.now() + 80;
  if (!locked()) drop(place);
}

export function stopDrag() {
  if (!drag) return;
  const { el, places, end } = drag;
  drag = null;
  el.classList.remove('dragging');
  el.style.transform = '';
  for (const place of places()) place.classList.remove('target');
  end();
}

window.addEventListener('pointermove', move);
window.addEventListener('pointerup', letGo);
window.addEventListener('pointercancel', (event) => { if (drag?.id === event.pointerId) stopDrag(); });
