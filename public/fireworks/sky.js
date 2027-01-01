// Rules for the firework game: the sky, prices, coins and saving. No screen code here.
export const skyRules = {
  levelsPerMinute: 3, // finish this many levels, in any game, to earn a minute of playtime
  bonusMinutes: 1, // extra for finishing a whole game
  seconds: 60, // in one minute of playtime
  fingers: 2, // how many spots can be pressed at once
  climbSeconds: 30, coinPerAnswer: 1, doubleSeconds: 5,
  // How hard it is to tap things:
  groups: 0.15, // how often small things arrive as a group, ready for a chain
  pace: 1.5, // how fast everything moves
  rush: 0.5, // how much faster by the end of the minute
  climb: 0.06, // how much faster in each higher zone, up to 10 zones
  warning: 1, // seconds a picture shows at the edge before something fast flies in
};
// The zooming rocket comes to every zone. In seconds: the first one, the wait between them, and how long it takes to cross.
export const zoomRules = { first: [6, 9], every: [13, 19], crosses: 1.1 };

// coins and hits are for the first zone a thing appears in. size is a share of the screen.
// hits is how many pokes it takes at first. leaves: flies out of the explosion, so no animal is hurt.
// warns: so fast that a picture shows where it will come in. oneTap: never gets tougher.
export const things = {
  balloon: { zone: 0, coins: 1, hits: 1, size: 0.13, speed: 0.1 },
  kite: { zone: 0, coins: 2, hits: 1, size: 0.14, speed: 0.16 },
  bird: { zone: 1, coins: 2, hits: 1, size: 0.11, speed: 0.24, leaves: true },
  cloud: { zone: 2, coins: 3, hits: 4, size: 0.2, speed: 0.1 },
  plane: { zone: 2, coins: 4, hits: 4, size: 0.15, speed: 0.3 },
  helicopter: { zone: 3, coins: 5, hits: 5, size: 0.15, speed: 0.16 },
  rocket: { zone: 4, coins: 6, hits: 6, size: 0.15, speed: 0.34, warns: true },
  satellite: { zone: 4, coins: 5, hits: 5, size: 0.13, speed: 0.13 },
  ufo: { zone: 5, coins: 14, hits: 12, size: 0.16, speed: 0.28 },
  moon: { zone: 5, coins: 20, hits: 20, size: 0.34, speed: 0.1 },
  planet: { zone: 6, coins: 16, hits: 20, size: 0.25, speed: 0.13 },
  comet: { zone: 6, coins: 9, hits: 8, size: 0.14, speed: 0.42, warns: true },
  star: { zone: 4, coins: 4, hits: 3, size: 0.1, speed: 0.12 },
  galaxy: { zone: 8, coins: 28, hits: 36, size: 0.3, speed: 0.1 },
  zoomer: { zone: 0, coins: 8, hits: 1, size: 0.15, warns: true, oneTap: true }, // its speed is in zoomRules
};

const zones = [
  { name: 'Over the town', has: ['balloon', 'balloon', 'kite'] },
  { name: 'Up with the birds', has: ['bird', 'bird', 'kite', 'balloon'] },
  { name: 'In the clouds', has: ['cloud', 'cloud', 'plane', 'bird'] },
  { name: 'Where airplanes fly', has: ['plane', 'helicopter', 'cloud'] },
  { name: 'The edge of space', has: ['rocket', 'satellite', 'star'] },
  { name: 'The Moon', has: ['moon', 'rocket', 'ufo', 'star', 'star'] },
  { name: 'The planets', has: ['planet', 'planet', 'comet', 'satellite', 'ufo'] },
  { name: 'The stars', has: ['star', 'star', 'comet', 'planet', 'ufo'] },
];
const deepSpace = ['galaxy', 'planet', 'planet', 'star', 'comet', 'ufo', 'rocket'];
// The sky has no top: after the stars, every zone is a new galaxy.
export const zoneAt = (n) => zones[n] || { name: `Galaxy ${n - zones.length + 1}`, has: deepSpace };

export const coinsFor = (kind, zone) => Math.round(things[kind].coins * 1.3 ** Math.max(0, zone - things[kind].zone));
export const hitsFor = (kind, zone) => things[kind].oneTap ? 1 : Math.ceil(things[kind].hits * 1.2 ** Math.max(0, zone - things[kind].zone));

// Does something that flew off the screen come back? times: how often it already did. returned: how many that came back are
// out there now. Past the most, they would fill the sky and make older iPads stutter.
export const mostReturned = 24;
export const comesBack = (level, times, returned) => times < level && returned < mostReturned;

const SIZE_TOP = 25; // explosions would fill the screen after this
export const upgrades = {
  strength: { price: 15, grows: 1.35 },
  height: { price: 30, grows: 1.5 },
  size: { price: 20, grows: 1.45, top: SIZE_TOP },
  answers: { price: 25, grows: 1.5 },
  back: { price: 500, grows: 3, top: 5 }, // what flies off the screen comes back, once more for each level
};
export const upgradePrice = (key, level) => Math.round(upgrades[key].price * upgrades[key].grows ** level);

export const answerCoins = (level) => skyRules.coinPerAnswer + level; // for each right answer
export const strengthAt = (level) => Math.round(level + 1.2 ** level);
// A poke is as strong as the best firework owned, whichever is used, so children can pick their favorite.
const bestPower = (sky) => Math.max(...sky.owned.map((i) => fireworkAt(i).power));
export const pokeStrength = (sky) => strengthAt(sky.up.strength) + bestPower(sky);
// Explosions get stronger with "Bigger explosions", not with "Stronger poke".
export const blastStrength = (sky) => strengthAt(sky.up.size) + bestPower(sky);
export const sizeAt = (level) => 0.1 + 0.2 * (1 - 0.92 ** level); // how far an explosion reaches, as a share of the screen
// Each thing in a chain is worth more than the one before.
export const chainBonus = (worth, link) => Math.ceil(worth * 0.25 * Math.min(8, link - 1));

const base = ['Classic', 'Ring', 'Star', 'Heart', 'Crackle', 'Willow', 'Rainbow', 'Spiral', 'Saturn', 'Giant'];
const extra = ['Cosmic', 'Golden', 'Electric', 'Magic', 'Frozen', 'Lava', 'Jungle', 'Royal'];
// Fireworks never run out either: after the first ten, each is a new color and mix of two shapes.
export function fireworkAt(i) {
  const shape = base[i < base.length ? i : (i * 7) % base.length].toLowerCase();
  const more = i < base.length ? {} : { inner: base[(i * 3 + 1) % base.length].toLowerCase() };
  const name = i < base.length ? base[i] : `${extra[i % extra.length]} ${base[(i * 7) % base.length]} ${i - base.length + 1}`;
  return { name, shape, hue: (i * 67 + 45) % 360, power: i, price: i ? Math.round(25 * 1.5 ** i) : 0, ...more };
}
// What a firework can do, by its shape. Classic has no trick. Only the thing a finger pops does it, not the rest of the chain.
// Lengths are shares of the screen, and times are in seconds.
export const tricks = {
  ring: { wide: 1.8, weak: 0.5 }, // Its blast reaches far away. how much farther, and how strong out there
  star: { speed: 10, size: 0.065, again: 0.3, chain: 4 }, // Keep a finger down and it follows, popping what it touches. speed: screens a second, so fast that it stays under the finger. again: between hits on the same thing. chain: then a new chain starts, so it does not pay more and more
  heart: { seconds: 0.45, pull: 0.17, grows: 1.25, biggest: 0.22 }, // Pulls things in, then BOOM. bigger things are not pulled
  crackle: { pops: 5, every: 0.15, size: 0.5 }, // Little pops keep popping. size: next to the first explosion
  willow: { sparks: 5, fall: 0.55 }, // Sparks rain down and pop things
  rainbow: {}, // Extra coins for popping different things
  spiral: { seconds: 0.8, pull: 0.12, turn: 7 }, // Spins things until they pop
  saturn: { seconds: 2.5, far: 0.2, turn: 6, size: 0.035, hits: 4, again: 0.3, most: 2 }, // A moon circles around and pops things. most: moons at once
  giant: { seconds: 0.8, grows: 1.7 }, // One huge, slow explosion
};
// Fireworks made of two shapes can do both tricks.
export const tricksOf = ({ shape, inner }) => [...new Set([shape, inner])].filter((s) => tricks[s]);
// How hard an explosion hits something this far from its middle. 0 is a miss.
export function blastHit(distance, reach, strength, isRing) {
  if (distance < reach) return strength;
  return isRing && distance < reach * tricks.ring.wide ? Math.ceil(strength * tricks.ring.weak) : 0;
}
// The spot on the way from a to b that is closest to p. A fast star pops what it passes, not only what it lands on.
export function closestOnWay(a, b, p) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const along = ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1);
  const share = Math.max(0, Math.min(1, along));
  return { x: a.x + dx * share, y: a.y + dy * share };
}
// Rainbow: each new kind of thing in a chain pays double. seen: the kinds popped so far.
export function rainbowBonus(worth, seen, kind) {
  const extra = seen.size && !seen.has(kind) ? worth : 0;
  seen.add(kind);
  return extra;
}
// The shop shows what you have and the next three.
export const shopSize = (sky) => Math.max(...sky.owned) + 4;

export const newSky = () => ({
  coins: 0, best: 0, // best: most coins from one minute
  minutes: 0, steps: 0, // playtime saved, and levels finished toward the next minute
  wins: {}, // times each game was finished
  up: { strength: 0, height: 0, size: 0, answers: 0, back: 0 },
  owned: [0], using: 0, // a firework number, or 'mix'
});

export function buyUpgrade(sky, key) {
  const level = sky.up[key];
  const price = upgradePrice(key, level);
  if (sky.coins < price || level >= (upgrades[key].top ?? Infinity)) return null;
  return { ...sky, coins: sky.coins - price, up: { ...sky.up, [key]: level + 1 } };
}
export function buyFirework(sky, i) {
  const { price } = fireworkAt(i);
  if (sky.owned.includes(i) || i >= shopSize(sky) || sky.coins < price) return null;
  return { ...sky, coins: sky.coins - price, owned: [...sky.owned, i], using: i };
}
export const earn = (sky, coins) => ({ ...sky, coins: Math.min(Number.MAX_SAFE_INTEGER, sky.coins + coins) });
// A level was finished. wonGame is the id of the game if that was its last level.
// ownMinute: this level is long enough to earn a minute by itself, apart from the count of three.
export function passLevel(sky, wonGame = null, ownMinute = false) {
  const steps = sky.steps + (ownMinute ? 0 : 1);
  const full = ownMinute || steps >= skyRules.levelsPerMinute;
  const earned = (full ? 1 : 0) + (wonGame ? skyRules.bonusMinutes : 0);
  const wins = wonGame ? { ...sky.wins, [wonGame]: (sky.wins[wonGame] || 0) + 1 } : sky.wins;
  return { sky: { ...sky, steps: full && !ownMinute ? 0 : steps, minutes: sky.minutes + earned, wins }, earned };
}
export const levelsToGo = (sky) => skyRules.levelsPerMinute - sky.steps;
// Each minute is used up and paid for as it ends, so stopping early keeps the rest.
export const spendMinute = (sky, coins) => ({ ...earn(sky, coins), minutes: Math.max(0, sky.minutes - 1), best: Math.max(sky.best, coins) });
// A minute that was cut off when the app closed: seconds played, and coins not paid yet. Null if there is none.
export function restoreTurn(text) {
  try {
    const { clock, coins } = JSON.parse(text);
    if (clock >= 0 && clock < skyRules.seconds && Number.isSafeInteger(coins) && coins >= 0) return { clock, coins };
  } catch { /* fall through */ }
  return null;
}
export const minutesText = (n) => `${n} ${n === 1 ? 'minute' : 'minutes'}`;

// Saved data may be missing, damaged, or from an older version. Keep whatever is good.
export function restoreSky(text) {
  const sky = newSky();
  let s;
  try { s = JSON.parse(text); } catch { return sky; }
  if (!s || typeof s !== 'object') return sky;
  const whole = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  for (const key of ['coins', 'minutes', 'best']) if (whole(s[key], Number.MAX_SAFE_INTEGER)) sky[key] = s[key];
  for (const key of Object.keys(sky.up)) if (whole(s.up?.[key], upgrades[key].top ?? 80)) sky.up[key] = s.up[key];
  if (whole(s.steps, skyRules.levelsPerMinute - 1)) sky.steps = s.steps;
  for (const [game, n] of Object.entries(s.wins || {})) if (whole(n, 9999)) sky.wins[game] = n;
  if (Array.isArray(s.owned)) sky.owned = [...new Set([0, ...s.owned.filter((i) => whole(i, 80))])];
  if (s.using === 'mix' || sky.owned.includes(s.using)) sky.using = s.using;
  return sky;
}

// 950, 1.2K, 34K, 5.6M
export function short(n) {
  const names = ['', 'K', 'M', 'B', 'T', 'Q'];
  let k = 0;
  while (n >= 1000 && k < names.length - 1) { n /= 1000; k += 1; }
  return `${k && n < 10 ? Math.floor(n * 10) / 10 : Math.floor(n)}${names[k]}`;
}
