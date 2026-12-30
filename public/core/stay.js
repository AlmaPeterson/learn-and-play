// Keeps a child in the game on a phone or tablet: full screen, and a Back button that does nothing the first time.
import { flags } from '../flags.js';

// On iPads a finger sliding down would close full screen, and games here are played by dragging.
// The Home Screen icon has no browser bars there, so it is not needed.
const apple = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function fillScreen() {
  const page = document.documentElement;
  if (document.fullscreenElement || !page.requestFullscreen || apple()) return;
  if (matchMedia('(display-mode: fullscreen)').matches) return; // opened from its icon
  page.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); // play on without it
}

// Back only goes to an extra step in the same page. Browsers skip steps that were not made after a touch,
// so the next touch makes a new one.
function guardBack() {
  if (!history.state?.stay) history.pushState({ stay: true }, '');
}

// Browsers only allow both after a touch. Every touch tries, so a child who got out of full screen goes back in.
export function stayInGame() {
  if (!flags.stayInGame) return;
  window.addEventListener('touchend', () => { guardBack(); fillScreen(); }, true);
}
