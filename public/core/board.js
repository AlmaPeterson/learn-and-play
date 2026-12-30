// Two columns of tiles to connect, by tapping or dragging. Any matching game can use it.
// A choice is { side: 'left' or 'right', item, tile }.
import { flags } from '../flags.js';
import { cancelPress } from './press.js';
import { $, overlayOpen } from './ui.js';

const DRAG_DISTANCE = 16; // fingers wobble, more so when they hold, so a small movement still counts as a tap
let onConnect = () => {};
let onTouch = () => {};
let selected = null;
let pairs = []; // connected tiles
let drag = null; // { choice, id, x, y, moved, target }
let ignoreClicksUntil = 0;
let choices = new Map(); // tile -> choice

// left and right: { items, decorate(tile, item) }, in the order to show them.
// connect(leftChoice, rightChoice): two tiles were joined. touch(choice): one was tapped or picked up.
export function drawBoard({ left, right, connect, touch = () => {} }) {
  endDrag();
  selected = null;
  pairs = [];
  choices = new Map();
  onConnect = connect;
  onTouch = touch;
  fill('left', left);
  fill('right', right);
  drawLines();
}

function fill(side, { items, decorate }) {
  $(side).replaceChildren(...items.map((item) => {
    const tile = document.createElement('button');
    tile.className = 'tile';
    tile.setAttribute('aria-pressed', 'false');
    decorate(tile, item);
    const choice = { side, item, tile };
    choices.set(tile, choice);
    tile.addEventListener('click', () => {
      if (!drag && performance.now() > ignoreClicksUntil) tap(choice);
    });
    if (flags.dragToConnect) tile.addEventListener('pointerdown', (event) => startDrag(event, choice));
    return tile;
  }));
}

export const findChoice = (side, item) => [...choices.values()].find((c) => c.side === side && c.item === item);
export const pairsMade = () => pairs.length;

export function finishPair(left, right) {
  for (const { tile } of [left, right]) {
    tile.classList.remove('wrong');
    tile.classList.add('done');
    tile.setAttribute('aria-disabled', 'true');
  }
  pairs.push([left.tile, right.tile]);
  drawLines();
}

export function markWrong(...wrong) {
  for (const { tile } of wrong) {
    tile.classList.add('wrong');
    setTimeout(() => tile.classList.remove('wrong'), 700);
  }
}

const isDone = (choice) => choice.tile.classList.contains('done');
const connect = (a, b) => (a.side === 'left' ? onConnect(a, b) : onConnect(b, a));

function select(choice) {
  if (selected) {
    selected.tile.classList.remove('selected');
    selected.tile.setAttribute('aria-pressed', 'false');
  }
  selected = choice;
  if (choice) {
    choice.tile.classList.add('selected');
    choice.tile.setAttribute('aria-pressed', 'true');
  }
}

function tap(choice, touched = false) {
  if (overlayOpen()) return;
  if (!touched) onTouch(choice);
  if (isDone(choice)) return;
  if (selected && selected.side !== choice.side) {
    const first = selected;
    select(null);
    return connect(first, choice);
  }
  select(selected?.tile === choice.tile ? null : choice);
}

function startDrag(event, choice) {
  if (drag || event.button !== 0 || isDone(choice)) return;
  drag = { choice, id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, target: null };
}

function moveDrag(event) {
  if (!drag || event.pointerId !== drag.id) return;
  if (!drag.moved) {
    if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < DRAG_DISTANCE) return;
    drag.moved = true;
    cancelPress(drag.id);
    drag.choice.tile.classList.add('selected');
    onTouch(drag.choice);
  }
  const over = choiceAt(event.clientX, event.clientY);
  const target = over && over.side !== drag.choice.side && !isDone(over) ? over : null;
  if (target !== drag.target) {
    drag.target?.tile.classList.remove('target');
    target?.tile.classList.add('target');
    drag.target = target;
  }
  drawLines(event);
}

function dropDrag(event) {
  if (!drag || event.pointerId !== drag.id) return;
  if (!drag.moved) return endDrag(); // the click that follows handles it
  moveDrag(event);
  const { choice, target } = drag;
  const over = choiceAt(event.clientX, event.clientY);
  endDrag();
  ignoreClicksUntil = performance.now() + 80;
  if (over === choice) return tap(choice, true); // slid around inside one tile
  select(null);
  if (target) connect(choice, target);
}

export function endDrag() {
  if (!drag) return;
  const { choice, target } = drag;
  drag = null;
  if (selected?.tile !== choice.tile) choice.tile.classList.remove('selected');
  target?.tile.classList.remove('target');
  drawLines();
}

const choiceAt = (x, y) => choices.get(document.elementFromPoint(x, y)?.closest('.tile')) || null;

export function drawLines(finger) {
  const box = $('board').getBoundingClientRect();
  const lines = pairs.map(([left, right]) => {
    const l = left.getBoundingClientRect();
    const r = right.getBoundingClientRect();
    return `<line x1="${l.right - box.left}" y1="${l.top + l.height / 2 - box.top}" x2="${r.left - box.left}" y2="${r.top + r.height / 2 - box.top}"/>`;
  });
  if (finger && drag) {
    const t = drag.choice.tile.getBoundingClientRect();
    const x = drag.choice.side === 'left' ? t.right : t.left;
    lines.push(`<line class="dragging" x1="${x - box.left}" y1="${t.top + t.height / 2 - box.top}" x2="${finger.clientX - box.left}" y2="${finger.clientY - box.top}"/>`);
  }
  $('lines').innerHTML = lines.join('');
}

window.addEventListener('resize', () => drawLines());
window.addEventListener('pointermove', moveDrag);
window.addEventListener('pointerup', dropDrag);
window.addEventListener('pointercancel', (event) => { if (drag?.id === event.pointerId) endDrag(); });
