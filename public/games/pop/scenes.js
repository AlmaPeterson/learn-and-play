// What each of the five games looks like: its picture for every thing, and where the things are or how they move.
// The styles and movement are in style.css. A thing is a button with an svg and the letter on top.
import { lanes, spread } from './rules.js';

const svg = (box, inside) => `<svg viewBox="0 0 ${box}" aria-hidden="true">${inside}</svg>`;
// Colors say nothing about which letter it is.
const bright = ['#e8404a', '#2f7de1', '#f28a1c', '#8a4fd0', '#1f9d57', '#e0559b'];
const dark = ['#b3202c', '#1c57a8', '#b85f06', '#5f2fa0', '#12703a', '#a82f6c'];

const balloon = (i) => svg('100 130', `<path d="M50 100Q42 112 52 120T50 130" fill="none" stroke="#5b7486" stroke-width="2.5"/>
  <path d="M50 92L41 104H59Z" fill="${dark[i % 6]}"/><path d="M50 2C78 2 96 22 96 48 96 74 70 97 50 97S4 74 4 48C4 22 22 2 50 2Z" fill="${bright[i % 6]}"/>
  <path d="M20 40Q22 20 40 14" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".65"/>`);

const kernel = `<g class="kernel"><path d="M50 4C72 4 94 40 93 64 92 86 74 96 50 96S8 86 7 64C6 40 28 4 50 4Z" fill="#ffc31f" stroke="#c98500" stroke-width="4"/>
  <path d="M50 5C59 5 70 14 78 27Q50 38 22 27C30 14 41 5 50 5Z" fill="#fff0b8"/><path d="M18 62Q19 50 26 40" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/></g>`;
const fluffy = `<g class="fluffy"><g fill="#fffdf3" stroke="#e3c46f" stroke-width="4"><circle cx="27" cy="34" r="23"/><circle cx="70" cy="28" r="24"/><circle cx="80" cy="62" r="20"/><circle cx="22" cy="68" r="21"/><circle cx="52" cy="78" r="22"/></g>
  <circle cx="50" cy="51" r="31" fill="#fffdf3"/><path d="M78 74Q86 72 89 62M10 72Q14 82 24 83M58 11Q68 6 78 13" fill="none" stroke="#f2b632" stroke-width="5" stroke-linecap="round"/></g>`;

const fish = (i, left) => svg('130 100', `<g ${left ? 'transform="translate(130 0) scale(-1 1)"' : ''}>
  <path class="tail" d="M34 50L4 20Q14 50 4 80Z" fill="${dark[i % 6]}"/><path d="M58 18Q74 -4 94 16ZM60 82Q72 100 88 84Z" fill="${dark[i % 6]}"/>
  <ellipse cx="76" cy="50" rx="51" ry="39" fill="${bright[i % 6]}"/><ellipse cx="72" cy="52" rx="30" ry="31" fill="#fff" opacity=".93"/>
  <circle cx="111" cy="39" r="8.5" fill="#fff"/><circle cx="113" cy="40" r="4.5" fill="#17324d"/><path d="M110 62Q117 65 122 59" fill="none" stroke="#17324d" stroke-width="3.5" stroke-linecap="round"/></g>`);

const star = svg('100 100', `<g class="rays" stroke="#ffe9a0" stroke-width="5" stroke-linecap="round"><path d="M50 3V-9M97 38L109 34M79 92L87 102M21 92L13 102M3 38L-9 34"/></g>
  <path class="body" d="M50 4L64 33 96 37 72 59 78 92 50 76 22 92 28 59 4 37 36 33Z" stroke-width="6" stroke-linejoin="round"/>
  <g class="face" fill="none" stroke="#7a4b00" stroke-width="3" stroke-linecap="round"><path d="M36 74Q50 84 64 74"/></g>`);

const spots = ['#8fd0ee', '#f6a9c4', '#b7e08a', '#f9cf6a', '#c9b2f0', '#f7b48c'];
const egg = (i) => svg('100 120', `<g class="chick"><path d="M50 -2Q44 -14 50 -18M52 -2Q58 -12 62 -12" fill="none" stroke="#e99a00" stroke-width="4" stroke-linecap="round"/>
    <circle cx="50" cy="30" r="32" fill="#ffd93b"/><circle cx="38" cy="26" r="5" fill="#17324d"/><circle cx="62" cy="26" r="5" fill="#17324d"/><path d="M43 35H57L50 45Z" fill="#f28a1c"/>
    <circle cx="28" cy="37" r="5" fill="#ffb08a"/><circle cx="72" cy="37" r="5" fill="#ffb08a"/></g>
  <path class="low" d="M6 56L20 66 34 54 50 66 66 54 80 66 94 56C96 62 96 68 96 74 96 100 76 117 50 117S4 100 4 74C4 68 4 62 6 56Z" fill="#fffaf0" stroke="#c9b48c" stroke-width="3.5" stroke-linejoin="round"/>
  <g class="top"><path d="M6 57L20 67 34 55 50 67 66 55 80 67 94 57C88 27 70 3 50 3S12 27 6 57Z" fill="#fffaf0" stroke="#c9b48c" stroke-width="3.5" stroke-linejoin="round"/>
    <g fill="${spots[i % 6]}"><circle cx="34" cy="26" r="7"/><circle cx="68" cy="28" r="6"/><circle cx="52" cy="14" r="4"/></g></g>
  <g fill="${spots[i % 6]}"><circle cx="17" cy="86" r="6"/><circle cx="83" cy="88" r="7"/><circle cx="50" cy="111" r="4"/></g>`);

// Scenery behind the things. Only the sides and the bottom, so it is never in the way.
const cloud = (x, y, size) => `<svg class="cloud" style="left:${x}%;top:${y}%;width:${size}px" viewBox="0 0 120 60" aria-hidden="true"><path d="M28 54A20 20 0 0 1 26 15 28 28 0 0 1 78 14 21 21 0 0 1 96 54Z" fill="#fff" opacity=".8"/></svg>`;
const weed = (x, height, color) => `<svg class="weed" style="left:${x}%;height:${height}%" viewBox="0 0 40 120" aria-hidden="true"><path d="M20 120Q4 96 20 76T20 36 22 4M20 86Q34 76 34 62M19 58Q6 50 7 36" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round"/></svg>`;
const dots = Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 61.8) % 100}" cy="${(i * 37.7 + 5) % 96}" r="${0.25 + (i % 3) * 0.16}"/>`).join('');

// size(width, height): how big the things are. bits: the colors that fly out after a tap.
// moves: 'up' or 'along'. thing: how long a thing is along the way it moves, in sizes.
export const scenes = {
  balloons: {
    mark: '🎈', find: 'Pop', bits: bright, moves: 'up', speed: 38, thing: 1.35, gone: true,
    draw: balloon, back: cloud(6, 10, 130) + cloud(66, 24, 170) + cloud(28, 62, 110),
  },
  corn: {
    mark: '🍿', find: 'Pop', bits: ['#fffdf3', '#ffe08a', '#ffc31f'],
    draw: () => svg('100 100', kernel + fluffy), back: '<div class="flames"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="handle"></div><div class="pan"></div>',
  },
  fish: {
    mark: '🐟', find: 'Tap', bits: ['#ffffff', '#c9f0ff', '#9fdcf5'], moves: 'along', speed: 42, thing: 1.3, gone: true,
    draw: fish, back: `<div class="sand"></div>${weed(3, 34, '#1f8a5b')}${weed(13, 22, '#37a86f')}${weed(82, 28, '#1f8a5b')}${weed(91, 38, '#37a86f')}`,
  },
  stars: {
    mark: '⭐', find: 'Light', bits: ['#ffd84d', '#fff3b8', '#ffffff'],
    draw: () => star, back: `<svg class="sky" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" fill="#cfd8ff" aria-hidden="true">${dots}</svg><div class="hills"></div>`,
  },
  eggs: {
    mark: '🐣', find: 'Tap', bits: ['#ffd93b', '#fffaf0', '#f6a9c4'],
    draw: egg, back: '<div class="grass"></div>',
  },
};

// Where everything is, for a screen of this size: the middle of each thing, and for things that move, how.
export function layout(name, count, width, height) {
  const { moves, thing } = scenes[name];
  if (!moves) {
    const sides = name === 'corn' ? panRoom(width, height) : { left: 6, top: name === 'eggs' ? 18 : 10, right: 6, bottom: 8 };
    const high = name === 'eggs' ? 1.2 : 1; // an egg is higher than it is wide
    return spread(count, width - sides.left - sides.right, (height - sides.top - sides.bottom) / high, { biggest: 140, loose: name === 'stars' ? 0.9 : 0.5 })
      .map(({ x, y, size }) => ({ x: x + sides.left, y: y * high + sides.top, size }));
  }
  const up = moves === 'up';
  const size = Math.max(64, Math.min(125, up ? Math.min(width / 4.5, height / 3.4) : Math.min(width / 3.6, height / 4.3)));
  return lanes(count, up ? height : width, up ? width : height, { size, thing, gap: up ? 1.14 : 1.06 });
}
// The inside of the pan. Keep the same as .pan in style.css.
export const panRoom = (width, height) => (width > height ? { left: 30, top: 24, right: width * 0.14 + 30, bottom: 44 } : { left: 24, top: 24, right: 24, bottom: height * 0.14 + 34 });

// When nothing may move, things that travel wait in rows instead.
export const still = (name, count, width, height) => spread(count, width, height / (name === 'balloons' ? 1.3 : 1), { biggest: 110, loose: 0.4 })
  .map(({ x, y, size }) => ({ x, y: y * (name === 'balloons' ? 1.3 : 1), size: name === 'fish' ? size * 0.78 : size }));
