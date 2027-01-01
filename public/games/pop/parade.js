// The end of Letter Pop: all 26 letters fly in and sing the ABC song while fireworks go off. Tap one to hear it dance.
import { button, make } from '../../core/ui.js';
import { hush, sayLetter, soundOut } from '../../core/voice.js';
import { abcTune, sets } from './letters.js';
import { songNote } from './sounds.js';

const COLORS = ['#ff5d62', '#4ea3ff', '#ffb02e', '#b488ff', '#45cf82', '#ff86c0'];
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Draws the parade in el. done() is called when the child taps the button at the end. Returns a function that stops it.
export function startParade(el, set, done) {
  const letters = sets[set];
  const canvas = make('canvas', 'pop-sky');
  canvas.setAttribute('aria-hidden', 'true');
  const crowd = make('div', 'pop-crowd');
  const timers = [];
  const later = (run, ms) => timers.push(setTimeout(run, ms));

  let over = false; // the song is over: now a tap says the letter, which would stop the song before
  const dancers = letters.map((letter, i) => {
    const dancer = button('pop-dancer', '', () => { if (over) sayLetter(letter); jump(dancer, true); });
    dancer.setAttribute('aria-label', `Letter ${letter}`);
    dancer.style.setProperty('--color', COLORS[i % COLORS.length]);
    dancer.style.setProperty('--wait', `${(i % 9) * 0.11}s`);
    dancer.innerHTML = '<i class="arms"></i><i class="legs"></i><i class="eyes"></i>';
    dancer.append(make('b', '', letter));
    return dancer;
  });
  crowd.append(...dancers);
  const end = button('big pop-hooray', 'Hooray!', done);
  end.style.visibility = 'hidden'; // its room is kept, so the letters do not move when it comes
  el.replaceChildren(canvas, crowd, end);

  // ---- fireworks ----
  const pen = canvas.getContext('2d');
  let sparks = [], frame = 0, last = 0;
  const fit = () => { canvas.width = el.clientWidth; canvas.height = el.clientHeight; };
  const burst = (x, y, color, many = 46) => {
    if (calm()) return;
    for (let i = 0; i < many; i++) {
      const way = (i / many) * Math.PI * 2, fast = (0.55 + Math.random() * 0.45) * Math.min(260, canvas.width / 2.4);
      sparks.push({ x, y, dx: Math.cos(way) * fast, dy: Math.sin(way) * fast, age: 0, life: 0.9 + Math.random() * 0.6, color: i % 5 ? color : '#fff' });
    }
    sparks = sparks.slice(-700);
  };
  const anywhere = () => burst(canvas.width * (0.08 + Math.random() * 0.84), canvas.height * (0.08 + Math.random() * 0.6), COLORS[Math.floor(Math.random() * COLORS.length)], 60);
  function draw(now) {
    const step = Math.min(0.05, (now - last) / 1000);
    last = now;
    pen.clearRect(0, 0, canvas.width, canvas.height);
    for (const s of sparks) {
      s.age += step; s.dx *= 1 - 1.6 * step; s.dy = s.dy * (1 - 1.6 * step) + 130 * step; s.x += s.dx * step; s.y += s.dy * step;
      pen.globalAlpha = Math.max(0, 1 - s.age / s.life);
      pen.fillStyle = s.color;
      pen.beginPath();
      pen.arc(s.x, s.y, 3.2, 0, 7);
      pen.fill();
    }
    sparks = sparks.filter((s) => s.age < s.life);
    frame = requestAnimationFrame(draw);
  }

  // ---- the song ----
  function jump(dancer, big = false) {
    const box = dancer.getBoundingClientRect(), home = el.getBoundingClientRect();
    burst(box.x + box.width / 2 - home.x, box.y + box.height / 2 - home.y, getComputedStyle(dancer).getPropertyValue('--color'), big ? 60 : 30);
    if (calm()) return;
    dancer.animate([{ transform: 'none' }, { transform: `translateY(-45%) rotate(${big ? 180 : 12}deg) scale(1.25)` }, { transform: `rotate(${big ? 360 : 0}deg)` }], { duration: big ? 800 : 500, easing: 'ease-out' });
  }
  let sung = 0; // letters that came in so far
  function sing(i) {
    for (; sung <= i; sung++) {
      const dancer = dancers[sung];
      dancer.classList.add('in');
      if (!calm()) {
        const side = [[-120, 30], [0, -120], [120, 30], [0, 120]][sung % 4];
        dancer.animate([{ transform: `translate(${side[0]}vw, ${side[1]}vh) rotate(${side[0] * 4}deg) scale(2.4)` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.9,.3,1.15)' });
      }
      later(() => jump(dancer), calm() ? 0 : 420);
    }
    songNote(abcTune[i]);
  }
  function finale() {
    if (over) return;
    over = true;
    if (sung < letters.length) sing(letters.length - 1);
    el.classList.add('dance');
    end.style.visibility = '';
    for (let i = 0; i < 14; i++) later(anywhere, i * 260);
    const more = () => { anywhere(); later(more, 900); };
    later(more, 14 * 260);
  }

  fit();
  addEventListener('resize', fit);
  last = performance.now();
  if (!calm()) frame = requestAnimationFrame(draw);
  let heard = false;
  // Each letter comes in when its name is said, and at the end the voice says "great".
  const song = soundOut('great', 0.4, (i, whole) => { heard = true; if (whole) finale(); else sing(i); }, letters.map((l) => [`letter-${l.toLowerCase()}`]));
  const silent = () => { if (!heard && !over) letters.forEach((_, i) => later(() => { if (sung <= i) sing(i); if (i === 25) later(finale, 700); }, i * 330)); };
  song.then((seconds) => {
    if (!seconds) return silent(); // there is no sound
    later(finale, seconds * 1000 + 600);
  });
  return () => {
    hush();
    over = true;
    cancelAnimationFrame(frame);
    removeEventListener('resize', fit);
    timers.forEach(clearTimeout);
    el.classList.remove('dance');
  };
}
