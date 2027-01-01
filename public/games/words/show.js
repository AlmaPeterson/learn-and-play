// The end of Word Match: a picture from every category climbs into a rocket, and it flies to space,
// where they all float around. Tap one and it spins and says its name.
import { playSound } from '../../core/feedback.js';
import { button, make, picture, say } from '../../core/ui.js';
import { hush, sayWord } from '../../core/voice.js';
import { boom, whoosh } from '../../fireworks/song.js';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ROCKET = `<svg viewBox="0 0 200 320" aria-hidden="true">
<g class="show-fire"><path d="M62 236Q100 372 138 236Z" fill="#f97316"/><path d="M78 236Q100 322 122 236Z" fill="#ffe14d"/></g>
<g stroke="#17324d" stroke-width="6" stroke-linejoin="round"><path d="M54 150L10 226V262L60 236ZM146 150L190 226V262L140 236Z" fill="#e8404a"/>
<path d="M100 8C160 62 166 160 144 240H56C34 160 40 62 100 8Z" fill="#fff"/><path d="M100 8C126 32 142 62 149 92H51C58 62 74 32 100 8Z" fill="#e8404a"/>
<circle cx="100" cy="136" r="27" fill="#9fdcff"/><path d="M76 240V206Q76 184 100 184Q124 184 124 206V240Z" fill="#ffd027"/></g></svg>`;
const PLANETS = [['#ffb06b', 12, 16, 15], ['#8fd6a4', 84, 12, 11], ['#c9a2ff', 90, 74, 18], ['#7cc4ff', 8, 80, 12]];

// riders: [{ word, art }], one of each category. Draws the show in el. done() is called when the child taps the button
// at the end. Gives a function that stops it.
export function startShow(el, riders, done) {
  const timers = [], moves = [];
  const later = (run, ms) => timers.push(setTimeout(run, ms));
  const move = (what, frames, options) => { const m = what.animate(frames, { fill: 'both', ...options }); moves.push(m); return m; };

  const space = make('div', 'show-space');
  const sky = make('div', 'show-sky');
  space.append(...Array.from({ length: 70 }, (_, i) => {
    const star = make('i', 'show-star');
    star.style.cssText = `left:${(i * 61.8) % 100}%;top:${(i * 37.3) % 100}%;--wait:${-(i % 9) * 0.4}s;--size:${2 + (i % 4) * 1.5}px`;
    return star;
  }), ...PLANETS.map(([color, x, y, size]) => {
    const planet = make('i', 'show-planet');
    planet.style.cssText = `left:${x}%;top:${y}%;--size:${size}vmin;--color:${color}`;
    return planet;
  }));
  sky.append(...[[8, 12], [66, 6], [38, 24], [80, 34]].map(([x, y]) => { const cloud = make('i', 'show-cloud'); cloud.style.cssText = `left:${x}%;top:${y}%`; return cloud; }), make('i', 'show-ground'));
  const rocket = make('div', 'show-rocket');
  rocket.innerHTML = ROCKET;
  const number = make('b', 'show-number');
  const crowd = make('div', 'show-crowd');
  const end = button('big show-end', 'Hooray!', done);
  end.style.visibility = 'hidden';
  const friends = riders.map(({ word, art }, i) => {
    const friend = button('show-friend', '', () => {
      sayWord(word);
      say(`${word[0].toUpperCase()}${word.slice(1)}!`);
      if (!calm()) friend.firstChild.animate([{ transform: 'none' }, { transform: 'rotate(360deg) scale(1.5)' }, { transform: 'rotate(720deg)' }], { duration: 900, easing: 'ease-out' });
    });
    friend.setAttribute('aria-label', word);
    friend.style.setProperty('--wait', `${-(i % 7) * 0.6}s`);
    friend.append(picture(`art/${art}.svg`));
    friend.disabled = true;
    return friend;
  });
  crowd.append(...friends);
  el.replaceChildren(space, sky, rocket, number, crowd, end);

  // How far a friend's own place is from the rocket's door.
  const toDoor = (friend) => {
    const a = friend.getBoundingClientRect(), b = rocket.getBoundingClientRect();
    return `translate(${b.x + b.width / 2 - a.x - a.width / 2}px, ${b.y + b.height * 0.68 - a.y - a.height / 2}px) scale(.1)`;
  };

  function board() {
    say('All aboard!');
    friends.forEach((friend, i) => {
      const side = i % 2 ? 110 : -110;
      move(friend, [{ transform: `translate(${side}vw, 0)` }, { transform: 'none', offset: 0.55 }, { transform: 'none', offset: 0.7 }, { transform: toDoor(friend), opacity: 1, offset: 0.99 }, { transform: toDoor(friend), opacity: 0 }],
        { duration: 2200, delay: i * 130, easing: 'ease-in-out' });
      later(() => playSound('right'), i * 130 + 2100);
    });
    later(() => count(10), friends.length * 130 + 2500);
  }

  function count(n) {
    number.textContent = n || '';
    if (!n) return blastOff();
    say('Count with me!');
    sayWord(String(n));
    if (!calm()) move(number, [{ transform: 'scale(2)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'ease-out' });
    if (n === 3) el.classList.add('ready'); // the fire starts
    later(() => count(n - 1), 1000);
  }

  function blastOff() {
    say('Blast off!');
    boom(2);
    whoosh(true);
    el.classList.add('ready', 'flying');
    if (calm()) return float();
    for (let i = 1; i < 5; i++) later(() => boom(1.4), i * 350);
    move(rocket, [{ transform: 'none' }, { transform: 'translateY(-6%)', offset: 0.2 }, { transform: 'translateY(-14%)', offset: 0.75 }, { transform: 'translateY(-130vh)' }], { duration: 5200, easing: 'ease-in' });
    move(sky, [{ transform: 'none' }, { transform: 'translateY(110%)' }], { duration: 4200, easing: 'ease-in' });
    later(float, 4700);
  }

  // In space: everyone comes out and can be tapped.
  function float() {
    el.classList.add('space');
    playSound('tada');
    say('You made it to space! Tap your friends.');
    friends.forEach((friend, i) => {
      friend.disabled = false;
      if (!calm()) move(friend, [{ transform: 'translateY(-60vh) scale(.1)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 1100, delay: i * 50, easing: 'cubic-bezier(.2,.9,.3,1.1)', fill: 'backwards' });
    });
    moves.forEach((m) => { if (friends.includes(m.effect?.target) && m.effect.getTiming().duration === 2200) m.cancel(); });
    later(() => { end.style.visibility = ''; }, calm() ? 0 : 2500);
  }

  if (calm()) { say('All aboard!'); later(() => count(10), 1500); } else board();
  return () => {
    timers.forEach(clearTimeout);
    moves.forEach((m) => m.cancel());
    hush();
    el.className = '';
    el.replaceChildren();
  };
}
