// Makes every button easy to press with a finger. Browsers ignore a long press, a finger that slides a little,
// and often a second finger. Here all of those press the button when the finger is lifted.
const SLIP = 24; // pixels outside the button where lifting the finger still counts
const WAIT = 60; // ms for the browser's own click to come first
const LATE = 500; // ms in which a click from the browser would be the same press again

const presses = new Map(); // finger -> the button it is on
let waiting = null; // { el, timer }: a finger was lifted and the browser has not clicked yet
let ignoreUntil = 0;

function release(id) {
  const el = presses.get(id);
  presses.delete(id);
  if (el && ![...presses.values()].includes(el)) el.classList.remove('pressed');
  return el;
}

// A finger that started to drag a tile is not pressing it.
export const cancelPress = (id) => { release(id); };

function clickNow() {
  if (!waiting) return;
  const { el, timer } = waiting;
  clearTimeout(timer);
  waiting = null;
  // The screen may have changed since the finger went down.
  if (!el.isConnected || el.disabled || el.closest('[hidden], [inert]')) return;
  el.click();
  ignoreUntil = performance.now() + LATE;
}

function down(event) {
  clickNow(); // a quick next press does not lose the one before
  ignoreUntil = 0;
  if (event.pointerType === 'mouse') return;
  const el = event.target.closest?.('button');
  if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
  presses.set(event.pointerId, el);
  el.classList.add('pressed');
}

function up(event) {
  const el = release(event.pointerId);
  if (!el) return;
  const box = el.getBoundingClientRect();
  const { clientX: x, clientY: y } = event;
  if (x < box.left - SLIP || x > box.right + SLIP || y < box.top - SLIP || y > box.bottom + SLIP) return;
  clickNow();
  waiting = { el, timer: setTimeout(clickNow, WAIT) };
}

function clicked(event) {
  if (!event.isTrusted) return;
  if (performance.now() < ignoreUntil) {
    event.preventDefault();
    event.stopImmediatePropagation();
  } else if (waiting?.el.contains(event.target)) {
    clearTimeout(waiting.timer);
    waiting = null;
  }
}

export function easyPresses() {
  window.addEventListener('pointerdown', down, true);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', (event) => { release(event.pointerId); }); // the page is scrolling
  window.addEventListener('click', clicked, true);
  // Holding a picture would open the browser's menu and end the press.
  window.addEventListener('contextmenu', (event) => { if (presses.size) event.preventDefault(); });
}
