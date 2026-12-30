// The firework game itself: minutes of tapping the sky. Rules and prices are in sky.js.
import { flags } from '../flags.js';
import { BEAT, beatAt, beatNow, cannons, notesAt, windowLight } from './music.js';
import { boom, heardPlace, inTime, popNote, whoosh } from './song.js';
import { loadSprites, sprite } from './sprites.js';
import { blastHit, chainBonus, coinsFor, fireworkAt, hitsFor, pokeStrength, rainbowBonus, short, sizeAt, skyRules, things, tricks, tricksOf, zoneAt, zoomRules } from './sky.js';

const $ = (id) => document.getElementById(id);
const between = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const facesLeft = ['bird', 'comet'];
// Which way the front points in each picture once it faces right: up is negative. These turn to where they are going.
// The rest have no front (UFO, satellite) or hang from a string (kite).
const UP = -Math.PI / 4;
const fronts = { plane: UP, rocket: UP, zoomer: UP, comet: -UP, bird: 0, helicopter: 0 };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const FUSE = 0.14; // seconds for an explosion to spread to what it touches. With the song on, it waits for the beat:
const SHORTEST = 0.08;
const FINALE = 3.5;

// Where each spark of a firework goes: [x, y] with 1 as the edge of the burst, and a hue.
const patterns = {
  classic: (hue) => scatter(46, hue),
  ring: (hue) => circle(38, 1, hue),
  star: (hue) => Array.from({ length: 50 }, (_, i) => {
    const corner = Math.floor(i / 5), along = (i % 5) / 5;
    const at = (n) => { const r = n % 2 ? 0.42 : 1, a = n * Math.PI / 5 - Math.PI / 2; return [Math.cos(a) * r, Math.sin(a) * r]; };
    const [a, b] = [at(corner), at(corner + 1)];
    return { x: a[0] + (b[0] - a[0]) * along, y: a[1] + (b[1] - a[1]) * along, hue };
  }),
  heart: (hue) => Array.from({ length: 44 }, (_, i) => {
    const t = i / 44 * Math.PI * 2;
    return { x: 16 * Math.sin(t) ** 3 / 17, y: -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17, hue };
  }),
  crackle: (hue) => scatter(54, hue).map((s) => ({ ...s, flicker: true })),
  willow: () => scatter(50, 44).map((s) => ({ ...s, heavy: true })),
  rainbow: () => [0, 60, 120, 200, 280].flatMap((hue, i) => circle(12 + i * 3, 1 - i * 0.17, hue)),
  spiral: (hue) => Array.from({ length: 54 }, (_, i) => { const a = i * 0.36, r = (i + 4) / 58; return { x: Math.cos(a) * r, y: Math.sin(a) * r, hue: hue + i * 2 }; }),
  saturn: (hue) => [...scatter(28, hue, 0.55), ...circle(34, 1, hue + 150).map((s) => ({ ...s, x: s.x * 0.95 - s.y * 0.12, y: s.y * 0.3 - s.x * 0.3 }))],
  giant: (hue) => [...scatter(50, hue), ...circle(30, 1, hue + 40), ...circle(18, 0.55, hue + 180)],
};
function scatter(n, hue, reach = 1) {
  return Array.from({ length: n }, () => { const a = between(0, Math.PI * 2), r = reach * Math.sqrt(Math.random()); return { x: Math.cos(a) * r, y: Math.sin(a) * r, hue: hue + between(-14, 14) }; });
}
function circle(n, r, hue) {
  return Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return { x: Math.cos(a) * r, y: Math.sin(a) * r, hue }; });
}
export function sparksFor(firework) {
  const outer = patterns[firework.shape](firework.hue);
  if (!firework.inner) return outer;
  return [...outer, ...patterns[firework.inner](firework.hue + 140).map((s) => ({ ...s, x: s.x * 0.5, y: s.y * 0.5 }))];
}

// A small still picture of a firework, for the shop.
export function paintPreview(canvas, firework) {
  const size = canvas.width = canvas.height = 120;
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#0d1b45';
  pen.fillRect(0, 0, size, size);
  pen.lineCap = 'round';
  pen.lineWidth = 3.5;
  for (const s of sparksFor(firework)) {
    pen.strokeStyle = `hsl(${s.hue} 95% 68%)`;
    pen.beginPath();
    pen.moveTo(60 + s.x * 40, 60 + s.y * 40);
    pen.lineTo(60 + s.x * 48, 60 + s.y * 48);
    pen.stroke();
  }
}

// Sky colors for each zone: top, then bottom.
const colors = [
  [[12, 26, 78], [74, 74, 146]], [[14, 34, 96], [52, 92, 164]], [[16, 32, 92], [66, 88, 158]], [[12, 24, 76], [42, 60, 130]],
  [[6, 12, 44], [24, 42, 104]], [[5, 8, 30], [22, 28, 74]], [[6, 5, 28], [38, 18, 72]], [[4, 5, 24], [12, 34, 74]],
];
function skyColor(zone) {
  if (colors[zone]) return colors[zone];
  const turn = zone * 2.1; // every galaxy has its own glow
  return [[6, 4, 26], [45 + 35 * Math.sin(turn), 26 + 18 * Math.sin(turn + 2), 72 + 28 * Math.sin(turn + 4)]];
}

export const prepareShow = loadSprites;

// Plays one turn of one or more minutes. The clock and onBegin wait for the first tap.
// onMinute(coins) is called as each minute is used up, with what it earned. onDone gets the totals.
// Returns a function that stops the show early.
export function playShow(sky, { minutes = 1, onMinute, onDone, onBegin = () => {} }) {
  const seconds = skyRules.seconds * minutes;
  let used = 0, paid = 0;
  loadSprites();
  const canvas = $('sky');
  const pen = canvas.getContext('2d');
  const strength = pokeStrength(sky);
  let width, height, unit, scale;
  let flying = [], blasts = [], taps = [], rings = [], sparks = [], glows = [], words = [];
  let star = null, spent = null; // the star being dragged, and the finger whose star ran out
  let heard = null, bump = null; // where the song is, and what its beat looks like now
  let coming = []; // fast things about to fly in
  let embers = [], moons = [], waves = []; // for Willow, Saturn and Giant
  let clock = 0, last = null, frame = 0, begun = false, nextThing = 0.01, nextDouble = 9, nextZoom = between(...zoomRules.first), doubleUntil = 0;
  let finaleShot = 0, zone = -1;
  let coins = 0, hits = 0, most = calm.matches ? 160 : 600, slow = 0, sharpest = 1.5;
  const stars = Array.from({ length: 90 }, () => [Math.random(), Math.random(), between(0.6, 2.2)]);
  const town = Array.from({ length: 16 }, (_, i) => [i / 16, between(0.05, 0.15), Math.random()]);

  function resize() {
    const box = canvas.getBoundingClientRect();
    width = box.width;
    height = box.height;
    scale = Math.min(devicePixelRatio || 1, sharpest); // sharper than this makes older iPads stutter
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    unit = Math.min(width, height * 1.3);
  }

  const altitude = () => sky.up.height * Math.min(1, clock / skyRules.climbSeconds);

  // Everything flies in its own way, even in a group: how fast and how far it sways.
  const ownMoves = () => ({ beat: between(0.7, 1.4), sway: between(0.6, 1.3) });

  function addThing() {
    const kind = pick(zoneAt(zone).has);
    const { size, speed } = things[kind];
    const dir = kind === 'comet' ? -1 : Math.random() < 0.5 ? 1 : -1;
    const big = size * unit;
    // Only one very large thing at a time leaves room for the rest.
    if (size > 0.22 && flying.some((f) => f.size > 0.22 * unit)) return;
    const look = kind === 'planet' ? (zone < 8 ? Math.floor(Math.random() * 6) : zone * 3 + Math.floor(Math.random() * 4)) : kind === 'galaxy' ? zone : kind === 'balloon' ? Math.floor(Math.random() * 6) : 0;
    const rises = kind === 'balloon';
    const y = rises ? height + big * 0.4 : between(0.16, 0.66) * height;
    const thing = {
      kind, look, dir, zone, size: big, y, y0: y, x: rises ? between(0.1, 0.9) * width : dir > 0 ? -big / 2 : width + big / 2,
      vx: rises ? 0 : dir * speed * unit * between(0.8, 1.25), vy: rises ? -height * 0.12 : kind === 'comet' ? height * 0.13 : kind === 'rocket' ? -height * 0.05 : 0,
      phase: between(0, 6), hp: hitsFor(kind, zone), full: hitsFor(kind, zone), coins: coinsFor(kind, zone), age: 0, gone: 0,
    };
    enter({ ...thing, ...ownMoves() });
    if (size > 0.16 || Math.random() > skyRules.groups) return;
    // Two or three more follow behind, spread out a little.
    const more = Math.random() < 0.5 ? 2 : 3;
    for (let i = 1; i <= more; i++) {
      const back = big * 1.05 * i, side = big * 0.35 * (i % 2 ? 1 : -1);
      const y1 = rises ? y + back : y + side;
      const balloonLook = kind === 'balloon' ? (look + i) % 6 : look;
      enter({ ...thing, ...ownMoves(), phase: thing.phase + between(-1.5, 1.5), vx: thing.vx * between(0.8, 1.15), vy: thing.vy * between(0.8, 1.15), look: balloonLook, x: rises ? thing.x + side : thing.x - dir * back, y: y1, y0: y1 }, true);
    }
  }
  // Something fast first shows a picture where it will come in.
  function enter(thing, follows = false) {
    if (!things[thing.kind].warns || !flags.fastWarnings) return flying.push(thing);
    coming.push({ thing, left: skyRules.warning, follows });
    if (!follows) whoosh(thing.kind === 'zoomer');
  }
  // It flies straight, so it goes where the picture points.
  function addZoomer() {
    const dir = Math.random() < 0.5 ? 1 : -1, size = things.zoomer.size * unit, y = between(0.2, 0.62) * height;
    enter({ kind: 'zoomer', look: 0, dir, zone, size, x: dir > 0 ? -size / 2 : width + size / 2, y, y0: y, vx: dir * width / zoomRules.crosses, vy: 0,
      phase: 0, hp: 1, full: 1, coins: coinsFor('zoomer', zone), age: 0, gone: 0 });
  }
  function moveComing(dt) {
    for (const c of coming) if ((c.left -= dt) <= 0) flying.push(c.thing);
    coming = coming.filter((c) => c.left > 0);
  }
  function addDouble() {
    flying.push({ kind: 'double', look: 0, dir: 1, size: unit * 0.12, x: between(0.2, 0.8) * width, y: -30, y0: 0, vx: unit * between(-0.06, 0.06), vy: height * 0.17, phase: 0, hp: 1, full: 1, coins: 0, age: 0, gone: 0 });
  }

  const nextFirework = () => fireworkAt(sky.using === 'mix' ? pick(sky.owned) : sky.using);

  // The look and sound of an explosion.
  // share: how many of its sparks to show.
  function burst(x, y, reach, firework, share = 1) {
    const list = sparksFor(firework);
    const keep = share * Math.max(0.25, Math.min(1, (most - sparks.length) / list.length));
    for (const s of list) {
      if (sparks.length >= most || Math.random() > keep) continue;
      sparks.push({ x, y, vx: s.x * reach * 2.6, vy: s.y * reach * 2.6, hue: s.hue, age: 0, life: s.heavy ? 1.5 : between(0.75, 1.1), heavy: s.heavy, flicker: s.flicker });
    }
    if (!calm.matches && slow < 48 && glows.length < 4) glows.push({ x, y, reach, hue: firework.hue, age: 0 });
    boom(0.7 + Math.min(0.3, sky.up.strength * 0.03));
  }

  // A finger touches the sky: the closest thing under it is poked.
  function poke(x, y, finger = null) {
    // The zooming rocket has moved on by the time a child's finger lands, so close is enough.
    const near = (f) => f.size * (f.kind === 'zoomer' ? 0.9 : 0.42) + 18;
    const [f] = flying.filter((f) => !f.gone && Math.hypot(f.x - x, f.y - y) < near(f))
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
    rings.push({ x, y, reach: 26, age: 0 });
    const firework = nextFirework(), chain = { links: 0, won: 0, word: null };
    const does = tricksOf(firework);
    if (f) { f.safe = f.age + tricks.star.again; hurt(f, firework, chain, { does, beat: takeBeat(f) }); }
    // The star comes to any touch, and stays until its points are used or the finger is lifted.
    if (!star && down.has(finger) && does.includes('star')) star = { finger, firework, chain, x, y, points: tricks.star.points, age: 0 };
  }

  // chain: everything set off by the same tap. does: the tricks this explosion can do.
  // small: popped by a point of the star, so it does not set off anything else.
  function hurt(f, firework, chain, { hit = strength, does = [], small = false, beat = null } = {}) {
    f.hp -= hit;
    f.shake = 0.25;
    if (f.hp > 0) return;
    if (beat) cheer(f, beat, chain);
    f.gone = 0.001;
    const reach = sizeAt(sky.up.size) * unit * (firework.shape === 'giant' ? 1.2 : 1) * (beat?.cannon ? 1.3 : 1) + f.size * 0.25;
    if (small) burst(f.x, f.y, f.size * 0.6, firework, 0.4);
    else {
      const pulls = does.includes('heart'), spins = does.includes('spiral'), ring = does.includes('ring'), waits = pulls || spins;
      const blast = { x: f.x, y: f.y, reach, wait: inTime(FUSE, SHORTEST), chain, ring };
      if (spins) { const pull = reach + tricks.spiral.pull * unit; Object.assign(blast, { reach: pull, wait: inTime(tricks.spiral.seconds), pull, spins, small: true, late: firework }); }
      if (pulls) Object.assign(blast, { reach: reach * tricks.heart.grows, wait: inTime(tricks.heart.seconds), pull: reach + tricks.heart.pull * unit, pulls, small: false, late: firework });
      blast.full = blast.wait;
      blasts.push(blast);
      burst(f.x, f.y, waits ? reach * 0.4 : reach, firework, waits ? 0.4 : 1);
      if (!waits) showReach(blast);
      startTricks(f, reach, firework, chain, does);
    }
    if (f.kind === 'double') {
      doubleUntil = clock + skyRules.doubleSeconds;
      words.push({ text: 'Double coins!', x: f.x, y: f.y, age: 0, big: true });
      for (const step of [0, 2, 4]) popNote(step, true);
      return;
    }
    chain.links += 1;
    hits += 1;
    if (f.kind === 'zoomer') chain.cheer = `${chain.cheer || ''}Zoom! `;
    const worth = f.coins * (clock < doubleUntil ? 2 : 1);
    const extra = chain.seen ? rainbowBonus(worth, chain.seen, f.kind + f.look) : 0;
    if (extra) chain.rainbow = true;
    const won = worth * (beat ? 2 : 1) + chainBonus(worth, chain.links) + extra;
    chain.won += won;
    coins += won;
    $('sky-coins').textContent = short(coins);
    chain.step ??= Math.floor(Math.random() * 3);
    popNote(chain.step + chain.links - 1, chain.links > 1, Boolean(beat));
    if (chain.links === 1) { words.push(chain.word = { text: `${chain.cheer || ''}+${short(won)}`, x: f.x, y: f.y, age: 0, big: Boolean(chain.cheer) }); return; }
    // One message for the whole chain, which grows as it spreads.
    words = words.filter((w) => w !== chain.word);
    words.push(chain.word = { text: `${chain.cheer || ''}${chain.rainbow ? 'Rainbow! ' : ''}${chain.links} in a chain! +${short(chain.won)}`, x: f.x, y: f.y, age: 0, big: true });
  }

  // ---- playing on the beat ----
  function moveBeats() {
    heard = begun ? heardPlace() : null; // no song, no beat
    bump = heard !== null && flags.beatBonus && clock < seconds ? beatAt(heard) : null;
  }
  // Is a pop now on the beat? The gold star has its own reward.
  function takeBeat(f) {
    const beat = bump && f.kind !== 'double' ? beatNow(heard) : null;
    return beat === null ? null : { cannon: cannons.has(beat) };
  }
  function cheer(f, { cannon }, chain) {
    chain.cheer = cannon ? 'Cannon! ' : 'On the beat! ';
    if (cannon) boom(1.8);
    for (let i = 0; i < 14 && sparks.length < most; i++) {
      const a = i * Math.PI / 7;
      sparks.push({ x: f.x, y: f.y, vx: Math.cos(a) * unit * 0.8, vy: Math.sin(a) * unit * 0.8, hue: 48, age: 0, life: 0.6 });
    }
  }
  // The tune as small stars, going across once for each line. High notes are higher.
  function paintTune() {
    if (heard === null || !flags.skySong) return;
    for (const { at, key, age, left } of notesAt(heard)) {
      const x = width * (0.08 + 0.84 * (at % 4) / 4), y = height * (0.66 - (key - 58) / 31 * 0.5);
      const waiting = age < 0;
      const r = Math.max(9, unit * 0.022) * (waiting ? 0.45 : calm.matches ? 0.8 : 0.7 + left * 0.6);
      pen.globalAlpha = waiting ? 0.4 * (1 + age) : 0.95 * left;
      pen.fillStyle = waiting ? '#9fb8ff' : '#e6f0ff';
      pen.beginPath();
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, far = i % 2 ? r * 0.35 : r; pen.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far); }
      pen.closePath();
      pen.fill();
    }
    pen.globalAlpha = 1;
  }

  // Everything bumps together, so nothing looks like the only right one to tap.
  const swell = (up) => (up && !calm.matches ? 1 + up.size * (up.gold ? 0.14 : 0.08) : 1);
  const drumSize = () => Math.max(44, Math.min(76, unit * 0.09));
  // A ball that lands on a drum on every beat. y is the bottom of the drum. Gold when a cannon fires.
  function paintDrum(x, y, d, { high, size, gold }) {
    const wide = d * 0.8, tall = d * 0.62, flat = d * 0.2, r = d * 0.25;
    const top = y - tall - flat;
    pen.save();
    pen.globalAlpha = 1; // the sparks before it may be fading
    pen.lineJoin = 'round';
    pen.lineWidth = 3;
    pen.strokeStyle = '#fff';
    pen.fillStyle = gold ? '#f0a500' : '#d93a3a';
    pen.beginPath();
    pen.moveTo(x - wide, top); pen.lineTo(x - wide, top + tall);
    pen.ellipse(x, top + tall, wide, flat, 0, Math.PI, 0, true);
    pen.lineTo(x + wide, top);
    pen.fill(); pen.stroke();
    pen.beginPath();
    for (let i = 0; i <= 6; i++) pen.lineTo(x - wide + wide * i / 3, i % 2 ? top + tall + flat * 0.6 : top + flat * 0.8);
    pen.stroke();
    pen.fillStyle = size > 0.3 ? (gold ? '#ffd027' : '#fff') : '#f3e6c8'; // the top lights up when it is hit
    pen.beginPath(); pen.ellipse(x, top, wide, flat, 0, 0, 7); pen.fill(); pen.stroke();
    pen.fillStyle = gold ? '#ffd027' : '#5ad1ff';
    pen.beginPath(); pen.arc(x, top - r - high * d * 1.5, r, 0, 7); pen.fill(); pen.stroke();
    pen.restore();
  }

  // Turns the pen so a picture points along its way. slope: 0 is level, up is negative.
  // The pen must already be flipped for things that fly to the left.
  function point(kind, slope) {
    if (kind in fronts) pen.rotate(slope - fronts[kind]);
    if (facesLeft.includes(kind)) pen.scale(-1, 1);
  }

  // Where something fast is about to fly in: its picture at the edge, and a streak along its way.
  function paintComing() {
    for (const { thing: f, left, follows } of coming) {
      if (follows) continue; // one picture for the whole group
      const slope = Math.atan2(f.vy, Math.abs(f.vx));
      const zooms = f.kind === 'zoomer', size = f.size * (zooms ? 0.8 : 0.55);
      const x = f.dir > 0 ? size * 0.6 : width - size * 0.6, long = width * (zooms ? 0.45 : 0.25);
      const shown = calm.matches ? 0.85 : 0.6 + 0.4 * Math.sin((skyRules.warning - left) * 18);
      const color = zooms ? '255,208,39' : '255,255,255';
      pen.save();
      pen.translate(x, f.y);
      if (f.dir < 0) pen.scale(-1, 1);
      pen.save();
      pen.rotate(slope);
      const streak = pen.createLinearGradient(0, 0, long, 0);
      streak.addColorStop(0, `rgba(${color},.6)`);
      streak.addColorStop(1, `rgba(${color},0)`);
      pen.fillStyle = streak;
      pen.beginPath(); pen.moveTo(0, -size * 0.3); pen.lineTo(long, 0); pen.lineTo(0, size * 0.3); pen.fill();
      pen.restore();
      pen.globalAlpha = shown;
      const image = sprite(f.kind, f.look);
      point(f.kind, slope);
      if (image) pen.drawImage(image, -size / 2, -size / 2, size, size);
      pen.restore();
    }
  }

  // Tricks that go on after the first explosion.
  function startTricks({ x, y }, reach, firework, chain, does) {
    if (does.includes('rainbow')) chain.seen = new Set();
    if (does.includes('crackle')) {
      const { pops, every, size } = tricks.crackle;
      for (let i = 1; i <= pops; i++) {
        const a = between(0, Math.PI * 2), far = reach * between(0.7, 1.4);
        blasts.push({ x: x + Math.cos(a) * far, y: y + Math.sin(a) * far, reach: reach * size, wait: inTime(FUSE + every * i), chain, late: firework });
      }
    }
    if (does.includes('willow')) {
      const { sparks: n, fall } = tricks.willow;
      for (let i = 0; i < n; i++) embers.push({ x, y, vx: (i - (n - 1) / 2) * unit * 0.13, vy: -unit * 0.15, fall: fall * height, chain, firework });
    }
    if (does.includes('saturn') && moons.length < tricks.saturn.most) moons.push({ cx: x, cy: y, x, y, turn: between(0, 6), left: tricks.saturn.seconds, hits: tricks.saturn.hits, chain, firework });
    if (does.includes('giant')) waves.push({ x, y, r: 0, reach: reach * tricks.giant.grows, hit: new Set(), chain, firework });
  }

  const touching = (f, x, y, size) => !f.gone && f.age >= (f.safe || 0) && Math.hypot(f.x - x, f.y - y) < f.size * 0.42 + size;
  function moveTricks(dt) {
    for (const e of embers) {
      e.vy = Math.min(e.fall, e.vy + e.fall * 2 * dt);
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      const f = flying.find((f) => touching(f, e.x, e.y, 6));
      if (f) { e.done = true; f.safe = f.age + 0.1; hurt(f, e.firework, e.chain, { small: true }); }
    }
    embers = embers.filter((e) => !e.done && e.y < height + 20);
    const { far, turn, size, again } = tricks.saturn;
    for (const m of moons) {
      m.left -= dt;
      m.turn += turn * dt;
      m.x = m.cx + Math.cos(m.turn) * far * unit;
      m.y = m.cy + Math.sin(m.turn) * far * unit;
      const f = flying.find((f) => touching(f, m.x, m.y, size * unit));
      if (f) { m.hits -= 1; f.safe = f.age + again; hurt(f, m.firework, m.chain, { small: true }); }
    }
    moons = moons.filter((m) => m.left > 0 && m.hits > 0);
    for (const w of waves) {
      w.r += w.reach / tricks.giant.seconds * dt;
      for (const f of flying) {
        if (f.gone || w.hit.has(f) || Math.hypot(f.x - w.x, f.y - w.y) - f.size * 0.35 > w.r) continue;
        w.hit.add(f);
        hurt(f, w.firework, w.chain, { small: true });
      }
    }
    waves = waves.filter((w) => w.r < w.reach);
  }

  function showReach({ x, y, reach, ring }) {
    rings.push({ x, y, reach, age: 0 });
    if (ring) rings.push({ x, y, reach: reach * tricks.ring.wide, age: 0, strong: true });
  }

  // A heart pulls small things toward it until it explodes. A spiral swings them around it.
  function pullIn(b, dt) {
    const share = 1 - Math.exp(-(b.pulls ? 6 : 1.5) * dt);
    const turn = b.spins ? tricks.spiral.turn * dt : 0, cos = Math.cos(turn), sin = Math.sin(turn);
    for (const f of flying) {
      const dx = f.x - b.x, dy = f.y - b.y;
      if (f.gone || f.size > tricks.heart.biggest * unit || Math.hypot(dx, dy) > b.pull) continue;
      const up = (dx * sin + dy * cos) * (1 - share) - dy;
      f.x = b.x + (dx * cos - dy * sin) * (1 - share);
      f.y += up;
      f.y0 += up; // the middle of its sway moves too
    }
  }

  // The star flies after the finger. Each point can hit one thing.
  function moveStar(dt) {
    const rule = tricks.star, finger = down.get(star.finger);
    star.age += dt;
    if (finger) {
      const dx = finger.x - star.x, dy = finger.y - star.y, far = Math.hypot(dx, dy);
      const go = Math.min(1, rule.speed * unit * dt / (far || 1));
      star.x += dx * go;
      star.y += dy * go;
      if (sparks.length < most) sparks.push({ x: star.x, y: star.y, vx: between(-50, 50), vy: between(-50, 50), hue: 48, age: 0, life: 0.5 });
      for (const f of flying) {
        if (!star.points || !touching(f, star.x, star.y, rule.size * unit * 0.7)) continue;
        f.safe = f.age + rule.again;
        star.points -= 1;
        hurt(f, star.firework, star.chain, { small: true, beat: takeBeat(f) });
      }
    }
    if (finger && star.points && clock < seconds) return;
    if (finger && !star.points) spent = { finger: star.finger, age: 0 };
    // After a quick tap the star was hardly there, so it just goes.
    if (star.age > 0.25) burst(star.x, star.y, unit * 0.12, star.firework, 0.7);
    star = null;
  }

  // Things speed up as the turn goes on, and most change speed as they fly.
  const pace = (f) => f.kind === 'zoomer' ? 1 : skyRules.pace * (1 + skyRules.rush * Math.min(1, clock / seconds))
    * (1 + skyRules.climb * Math.min(10, f.zone || 0))
    * (f.size > 0.22 * unit || f.kind === 'double' ? 0.8 : 1 + 0.4 * Math.sin(f.age * 2.3 + f.phase));
  const onScreen = () => flying.find((f) => !f.gone && f.x > 0 && f.x < width && f.y > 0 && f.y < height);
  function update(dt) {
    if (begun) clock += dt;
    else lesson += dt;
    const left = seconds - clock;
    if (used + 1 < minutes && clock >= (used + 1) * skyRules.seconds) useMinute();
    const here = Math.floor(altitude() + 0.0001);
    if (here !== zone) { zone = here; $('sky-zone').textContent = zoneAt(zone).name; }
    $('sky-time').textContent = left > 0 ? timeText(Math.ceil(left)) : 'Finale!';
    moveBeats();
    if (left > 0) {
      if (begun) nextThing -= dt;
      if (!begun && taps.length) { begun = true; onBegin(); }
      if (nextThing <= 0 && flying.length + coming.length < 16) { addThing(); nextThing = clock < 1 ? 0.2 : between(0.285, 0.525); }
      if (clock > nextDouble) { addDouble(); nextDouble = clock + between(11, 16); }
      if (flags.zoomingRocket && clock > nextZoom && left > 3) { addZoomer(); nextZoom = clock + between(...zoomRules.every); }
      moveComing(dt);
      for (const { x, y, finger } of taps) poke(x, y, finger);
    } else {
      coming = [];
      // The finale goes off by itself and blows up whatever is left.
      finaleShot -= dt;
      if (finaleShot <= 0 && left > -FINALE + 1) {
        const target = onScreen();
        if (target) poke(target.x, target.y);
        burst(between(0.1, 0.9) * width, between(0.12, 0.6) * height, unit * 0.2, nextFirework());
        finaleShot = 0.2;
      }
      if (left < -FINALE) return finish();
    }
    taps = [];
    // Explosions set off everything they touch, which explode in turn.
    for (const b of blasts) if (b.pull) pullIn(b, dt);
    const due = blasts.filter((b) => (b.wait -= dt) <= 0);
    blasts = blasts.filter((b) => b.wait > 0);
    for (const b of due) {
      if (b.late) { burst(b.x, b.y, b.reach, b.late, b.pull ? 1 : 0.35); showReach(b); }
      for (const f of flying) {
        const hit = f.gone ? 0 : blastHit(Math.hypot(f.x - b.x, f.y - b.y) - f.size * 0.35, b.reach, strength, b.ring);
        if (hit) hurt(f, nextFirework(), b.chain, { hit, small: b.small });
      }
    }
    for (const r of rings) r.age += dt;
    rings = rings.filter((r) => r.age < 0.3);
    for (const f of flying) {
      const fromX = f.x, fromY = f.y, fresh = !f.age;
      f.age += dt;
      f.shake = Math.max(0, (f.shake || 0) - dt);
      if (f.gone) f.gone += dt;
      if (f.kind === 'zoomer' && !f.gone && sparks.length < most) sparks.push({ x: f.x - f.dir * f.size * 0.45, y: f.y + between(-6, 6), vx: -f.dir * between(60, 200), vy: between(-50, 50), hue: between(20, 50), age: 0, life: 0.5 });
      const hurry = f.gone && things[f.kind]?.leaves ? 1 + f.gone * 9 : 1;
      f.x += f.vx * dt * hurry * pace(f);
      f.y += f.vy * dt * pace(f);
      if (f.gone && things[f.kind]?.leaves) f.y -= height * 0.5 * f.gone * dt;
      else if (f.kind === 'kite') f.y = f.y0 + Math.sin(f.age * 2.6 * f.beat + f.phase) * height * 0.13 * f.sway;
      else if (f.kind === 'ufo') f.y = f.y0 + Math.sin(f.age * 5 * f.beat + f.phase) * height * 0.09 * f.sway;
      else if (f.kind === 'bird') f.y = f.y0 + Math.sin(f.age * 4 * f.beat + f.phase) * height * 0.06 * f.sway;
      else if (f.kind === 'balloon') f.x += Math.sin(f.age * 1.5 * f.beat + f.phase) * unit * 0.12 * f.sway * dt;
      else if (f.beat && f.size < 0.22 * unit) f.y += Math.sin(f.age * 2 * f.beat + f.phase) * height * 0.07 * f.sway * dt;
      if (dt && !fresh) f.slope = Math.atan2(f.y - fromY, Math.abs(f.x - fromX)); // the first step may jump to its place in the sway
    }
    moveTricks(dt);
    if (star) moveStar(dt);
    if (spent && (spent.age += dt) && (!down.has(spent.finger) || clock >= seconds)) spent = null;
    // Only what has passed the far side is dropped; the rest of a group may still be on its way in.
    flying = flying.filter((f) => f.gone < 0.9 && (f.vx >= 0 || f.x > -f.size) && (f.vx <= 0 || f.x < width + f.size)
      && (f.vy >= 0 || f.y > -f.size) && (f.vy <= 0 || f.y < height + f.size));
    for (const s of sparks) {
      s.age += dt;
      const drag = Math.exp(-2.6 * dt);
      s.vx *= drag;
      s.vy = s.vy * drag + (s.heavy ? 150 : 55) * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
    sparks = sparks.filter((s) => s.age < s.life);
    for (const g of glows) g.age += dt;
    glows = glows.filter((g) => g.age < 0.3);
    for (const w of words) w.age += dt;
    words = words.filter((w) => w.age < (w.big ? 1.4 : 0.9));
    return true;
  }

  // Before the first tap: a moving picture of how to play.
  let lesson = 0;
  function drawLesson() {
    const say = (text, y, size, color = '#fff') => {
      pen.font = `bold ${size}px "Chalkboard SE", "Comic Neue", sans-serif`;
      pen.fillStyle = color;
      pen.fillText(text, width / 2, y);
    };
    const put = (kind, x, y, size) => { const image = sprite(kind); if (image) pen.drawImage(image, x - size / 2, y - size / 2, size, size); };
    const big = Math.min(44, width / 17, height / 9);
    const size = Math.min(110, height * 0.17, width * 0.2);
    const y = height * 0.41, tap = 1, gap = 0.4;
    const t = lesson % (BEAT * 7); // whole beats, so the ball never jumps: a finger taps the kite, and the explosion spreads along the row
    const beat = flags.beatBonus ? { ...beatAt(t - tap + BEAT * 7), gold: false } : null; // the ball lands as the finger taps
    pen.textAlign = 'center';
    const drags = sky.using !== 'mix' && tricksOf(fireworkAt(sky.using)).includes('star'); // show dragging, not tapping
    ['kite', 'balloon', 'balloon'].forEach((kind, i) => {
      const x = width / 2 + (i - 1) * size * 1.25;
      const age = t - tap - i * gap;
      if (age < 0) put(kind, x, y + Math.sin(lesson * 2 + i) * 4, size * swell(beat));
      else if (age < 1) {
        pen.globalAlpha = 1 - age;
        pen.strokeStyle = ['#ffd027', '#7df09a', '#ff9ad5'][i];
        pen.lineWidth = 5;
        for (let k = 0; k < 18; k++) {
          const a = k * Math.PI / 9, r = size * (0.25 + Math.min(age * 1.6, 0.75));
          pen.beginPath(); pen.moveTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7); pen.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); pen.stroke();
        }
        pen.globalAlpha = 1;
      }
    });
    say(drags ? 'Drag the star to pop things!' : 'Tap things to blow them up!', height * 0.22, big, '#ffd027');
    if (drags) {
      const x = width / 2 + Math.max(-2, Math.min(1, (t - tap) / gap - 1)) * size * 1.25;
      const points = 3 - Math.max(0, Math.min(3, Math.floor((t - tap) / gap) + 1));
      if (points) paintStar(x, y, size * 0.4, points, 0);
      if (t < tap + gap * 2 + 0.3) { pen.fillStyle = '#fff'; pen.font = `${size * 0.6}px sans-serif`; pen.fillText('👆', x, y + size * 0.75); }
    } else if (t < tap + 0.3) {
      pen.fillStyle = '#fff';
      pen.font = `${size * 0.6}px sans-serif`;
      pen.fillText('👆', width / 2 - size * 1.25, y + size * (t < tap - 0.15 ? 0.85 : 0.6));
    }
    if (t > tap + gap * 2 + 0.3) say('3 in a chain!', y + big / 3, big);
    const small = Math.min(26, width / 22, height / 19);
    const line = height * 0.63;
    say('Catch the gold star for double coins', line, small);
    put('double', width / 2 - pen.measureText('Catch the gold star for double coins').width / 2 - small * 0.8, line - small * 0.35, small * 1.5);
    say('Big things need more taps', line + small * 1.5, small);
    const [trick] = sky.using === 'mix' ? [] : tricksOf(fireworkAt(sky.using));
    // The third line takes turns.
    if (beat && Math.floor(lesson / (BEAT * 7)) % 2 === 0) say('Pop when the ball lands for more coins!', line + small * 3, small, '#ffd027');
    else if (trick) say(`Your ${trick}: ${tricks[trick].about}`, line + small * 3, small, '#ffd027');
    else if (sky.using === 'mix') say('Fireworks can do different tricks!', line + small * 3, small, '#ffd027');
    pen.font = `bold ${big * 0.8}px "Chalkboard SE", "Comic Neue", sans-serif`;
    const half = pen.measureText('Tap to start').width / 2 + big * 0.6;
    pen.fillStyle = '#17603a';
    pen.fillRect(width / 2 - half, height * 0.92 - big * 0.9, half * 2, big * 1.3);
    say('Tap to start', height * 0.92, big * 0.8);
    if (beat) paintDrum((width / 2 - half) / 2, height * 0.92 + big * 0.4, Math.min(drumSize(), (width / 2 - half) * 0.5), beat);
  }

  function draw() {
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    const a = altitude();
    const mix = a % 1;
    const [low, high] = [skyColor(Math.floor(a)), skyColor(Math.floor(a) + 1)];
    const shade = (i) => `rgb(${low[i].map((v, k) => Math.round(v + (high[i][k] - v) * mix)).join()})`;
    const back = pen.createLinearGradient(0, 0, 0, height);
    back.addColorStop(0, shade(0));
    back.addColorStop(1, shade(1));
    pen.fillStyle = back;
    pen.fillRect(0, 0, width, height);
    pen.fillStyle = '#fff';
    pen.globalAlpha = Math.min(0.9, 0.35 + a * 0.1);
    for (const [x, y, r] of stars) pen.fillRect(x * width, ((y + a * 0.35 * r / 2) % 1) * height, r, r);
    pen.globalAlpha = 1;
    // The town drops away as the sky climbs.
    const drop = a * height * 0.5;
    if (drop < height * 0.2) {
      const dance = heard !== null && flags.skySong; // the windows light up with the drums
      for (const [i, [x, h, w]] of town.entries()) {
        const top = height * (1 - h) + drop;
        pen.fillStyle = '#0a1130';
        pen.fillRect(x * width - 1, top, width / 16 + 2, height);
        pen.fillStyle = '#ffd97a';
        for (let k = 0; k < 3; k++) {
          if (!dance) { if ((w * 10 + k) % 3 > 1) pen.fillRect(x * width + width / 64 * (k + 0.4), top + 10 + k * 9, 5, 6); continue; }
          for (let row = 0; row < 3; row++) {
            pen.globalAlpha = 0.12 + 0.88 * windowLight(heard, i, row * 3 + k);
            pen.fillRect(x * width + width / 64 * (k + 0.7), top + 8 + row * 13, 6, 8);
          }
        }
        pen.globalAlpha = 1;
      }
    }
    paintTune();
    for (const f of flying) {
      const image = sprite(f.kind, f.look);
      const leaves = things[f.kind]?.leaves;
      pen.save();
      pen.globalAlpha = f.gone ? Math.max(0, 1 - f.gone / (leaves ? 0.9 : 0.35)) : 1;
      pen.translate(f.x + (f.shake ? Math.sin(f.shake * 90) * 5 : 0), f.y);
      if (f.kind === 'double') pen.rotate(Math.sin(f.age * 3) * 0.3);
      if (files(f.kind)) {
        if (f.dir < 0) pen.scale(-1, 1);
        point(f.kind, f.slope || 0);
      }
      const size = f.size * (f.gone ? (leaves ? 1 : 1 + f.gone * 1.5) : swell(bump));
      if (image) pen.drawImage(image, -size / 2, -size / 2, size, size);
      else { pen.fillStyle = '#dfe9ff'; pen.beginPath(); pen.arc(0, 0, size / 3, 0, 7); pen.fill(); }
      pen.restore();
      if (f.hp < f.full && f.hp > 0) {
        const w = f.size * 0.6;
        pen.fillStyle = 'rgba(0,0,0,.6)';
        pen.fillRect(f.x - w / 2 - 2, f.y + f.size * 0.5, w + 4, 10);
        pen.fillStyle = '#ffd027';
        pen.fillRect(f.x - w / 2, f.y + f.size * 0.5 + 2, w * f.hp / f.full, 6);
      }
    }
    paintComing(); // on top, so a cloud cannot hide it
    pen.lineCap = 'round';
    pen.lineWidth = 3;
    // How far each explosion reaches
    for (const r of rings) {
      pen.globalAlpha = 1 - r.age / 0.3;
      pen.strokeStyle = r.strong ? '#ffd027' : '#fff';
      pen.lineWidth = r.strong ? 8 : 3;
      pen.beginPath(); pen.arc(r.x, r.y, r.reach * Math.min(1, 0.4 + r.age / FUSE * 0.6), 0, 7); pen.stroke();
    }
    pen.globalAlpha = 1;
    pen.lineWidth = 3;
    // A spiral spinning: curved lines that go around
    for (const b of blasts) {
      if (!b.spins) continue;
      pen.strokeStyle = '#9fe8ff';
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + (b.full - b.wait) * tricks.spiral.turn; pen.beginPath(); pen.arc(b.x, b.y, b.pull * (i % 2 ? 0.95 : 0.6), a, a + 0.7); pen.stroke(); }
    }
    // A heart pulling: circles that close in
    for (const b of blasts) {
      if (!b.pulls) continue;
      pen.strokeStyle = '#ff9ad5';
      for (const k of [1, 0.7]) { pen.beginPath(); pen.arc(b.x, b.y, b.pull * k * Math.max(0, b.wait / b.full), 0, 7); pen.stroke(); }
    }
    for (const g of glows) {
      const r = g.reach * (0.35 + g.age * 2);
      const light = pen.createRadialGradient(g.x, g.y, 0, g.x, g.y, r);
      light.addColorStop(0, `hsla(${g.hue} 100% 88% / ${0.75 * (1 - g.age / 0.3)})`);
      light.addColorStop(1, `hsla(${g.hue} 100% 60% / 0)`);
      pen.fillStyle = light;
      pen.fillRect(g.x - r, g.y - r, r * 2, r * 2);
    }
    pen.lineWidth = 4;
    pen.lineCap = 'butt'; // quicker to draw than round
    for (const s of sparks) {
      if (s.flicker && Math.random() < 0.35) continue;
      pen.globalAlpha = Math.min(1, (1 - s.age / s.life) * 1.6);
      pen.strokeStyle = `hsl(${s.hue} 95% ${s.age < 0.15 ? 90 : 68}%)`;
      pen.beginPath(); pen.moveTo(s.x - s.vx * 0.11, s.y - s.vy * 0.11); pen.lineTo(s.x, s.y); pen.stroke();
    }
    if (bump) paintDrum(width / 2, height - 10, drumSize(), bump);
    drawTricks();
    pen.textAlign = 'center';
    pen.lineJoin = 'round';
    for (const w of words) {
      pen.globalAlpha = Math.min(1, (w.big ? 1.4 : 0.9) - w.age);
      pen.font = `bold ${w.big ? 30 : 26}px "Chalkboard SE", "Comic Neue", sans-serif`;
      const half = pen.measureText(w.text).width / 2 + 8;
      const x = Math.max(half, Math.min(width - half, w.x)), y = Math.max(90, w.y - w.age * 45);
      pen.strokeStyle = '#0a1130'; pen.lineWidth = 6; pen.strokeText(w.text, x, y);
      pen.fillStyle = w.big ? '#ffd027' : '#fff'; pen.fillText(w.text, x, y);
    }
    pen.globalAlpha = 1;
    if (!begun) return drawLesson();
    pen.fillStyle = '#ffd027';
    if (clock < doubleUntil) { pen.font = 'bold 24px "Chalkboard SE", sans-serif'; pen.fillText(`Double coins! ${Math.ceil(doubleUntil - clock)}`, width / 2, height - (bump ? drumSize() * 2.9 + 24 : 24)); }
  }

  // A star with only the points it can still use, over a faint whole one.
  function paintStar(x, y, r, points, turn) {
    const all = tricks.star.points;
    const at = (n, far) => { const a = n * Math.PI / 5 - Math.PI / 2; return [Math.cos(a) * r * far, Math.sin(a) * r * far]; };
    pen.save();
    pen.globalAlpha = 1;
    pen.translate(x, y);
    pen.rotate(turn);
    for (const [left, color] of [[5, 'rgba(255,228,92,.35)'], [Math.ceil(points / all * 5), '#ffe45c']]) {
      pen.fillStyle = color;
      pen.beginPath();
      for (let i = 0; i < 5; i++) {
        if (i < left) pen.lineTo(...at(i * 2, 1));
        pen.lineTo(...at(i * 2 + 1, 0.5));
      }
      pen.closePath();
      pen.fill();
    }
    pen.fillStyle = '#17324d';
    pen.rotate(-turn);
    pen.textAlign = 'center';
    pen.font = `bold ${r * 0.8}px "Chalkboard SE", "Comic Neue", sans-serif`;
    pen.fillText(points, 0, r * 0.28); // how many more it can pop
    pen.restore();
  }

  function drawTricks() {
    pen.globalAlpha = 1;
    for (const e of embers) {
      pen.fillStyle = '#ffd97a';
      pen.beginPath(); pen.arc(e.x, e.y, 7, 0, 7); pen.fill();
      pen.strokeStyle = 'rgba(255,190,80,.6)'; pen.lineWidth = 5;
      pen.beginPath(); pen.moveTo(e.x, e.y); pen.lineTo(e.x - e.vx * 0.12, e.y - e.vy * 0.12); pen.stroke();
    }
    for (const m of moons) {
      pen.strokeStyle = 'rgba(255,217,122,.45)'; pen.lineWidth = 5;
      pen.beginPath(); pen.arc(m.cx, m.cy, tricks.saturn.far * unit, 0, 7); pen.stroke();
      pen.fillStyle = '#ffe9b0';
      pen.beginPath(); pen.arc(m.x, m.y, tricks.saturn.size * unit, 0, 7); pen.fill();
    }
    for (const w of waves) {
      pen.globalAlpha = 1 - w.r / w.reach * 0.7;
      pen.strokeStyle = `hsl(${w.firework.hue} 95% 70%)`; pen.lineWidth = 14;
      pen.beginPath(); pen.arc(w.x, w.y, w.r, 0, 7); pen.stroke();
    }
    pen.globalAlpha = 1;
    if (star) paintStar(star.x, star.y, tricks.star.size * unit, star.points, calm.matches ? 0 : Math.sin(star.age * 5) * 0.3);
    // Still dragging with no star: show a finger lifting and touching again.
    const finger = spent && spent.age > 0.4 && down.get(spent.finger);
    if (!finger) return;
    const x = Math.max(110, Math.min(width - 110, finger.x)), y = Math.max(170, finger.y - 70);
    pen.textAlign = 'center';
    pen.fillStyle = '#fff';
    pen.font = '52px sans-serif';
    pen.fillText('👆', x, y - 24 - Math.abs(Math.sin(spent.age * 5)) * 22);
    pen.font = 'bold 24px "Chalkboard SE", "Comic Neue", sans-serif';
    pen.lineJoin = 'round'; pen.lineWidth = 6; pen.strokeStyle = '#0a1130';
    pen.strokeText('Lift and touch again!', x, y + 8);
    pen.fillText('Lift and touch again!', x, y + 8);
  }

  function step(now) {
    // Time only passes while the game is on screen, so nobody loses their minute.
    const real = last === null ? 0 : (now - last) / 1000;
    last = now;
    // Too much for this iPad: fewer sparks, then no glow and a slightly softer picture.
    if (real > 0.028 && real < 0.2) {
      slow += 1;
      if (slow % 12 === 0) most = Math.max(120, most * 0.75);
      if (slow === 48) { sharpest = 1; resize(); }
    }
    if (update(Math.min(0.05, real)) === undefined) return;
    draw();
    frame = requestAnimationFrame(step);
  }

  const place = (event) => { const box = canvas.getBoundingClientRect(); return { x: event.clientX - box.left, y: event.clientY - box.top }; };
  // Only so many fingers count at once. Another one does nothing until one is lifted.
  const down = new Map(); // where each finger is
  const lift = (event) => down.delete(event.pointerId);
  const drag = (event) => { if (down.has(event.pointerId)) down.set(event.pointerId, place(event)); };
  const everywhere = { pointermove: drag, pointerup: lift, pointercancel: lift };
  const listeners = {
    pointerdown: (event) => {
      if (event.isPrimary) down.clear(); // the first finger down, so none can be left over
      if (down.size >= skyRules.fingers) return;
      down.set(event.pointerId, place(event));
      taps.push({ ...place(event), finger: event.pointerId });
    },
    keydown: (event) => {
      if (event.key !== ' ' && event.key !== 'Enter') return;
      event.preventDefault();
      if (event.repeat) return;
      const target = onScreen();
      taps.push(target ? { x: target.x, y: target.y } : { x: width / 2, y: height * 0.4 });
    },
  };
  for (const [type, run] of Object.entries(listeners)) canvas.addEventListener(type, run);
  window.addEventListener('resize', resize);
  for (const [type, run] of Object.entries(everywhere)) window.addEventListener(type, run);

  function useMinute() {
    used += 1;
    onMinute(coins - paid);
    paid = coins;
  }

  let over = false;
  function finish() {
    if (over) return;
    over = true;
    if (begun) useMinute(); // stopping before the first tap costs nothing
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', resize);
    for (const [type, run] of Object.entries(everywhere)) window.removeEventListener(type, run);
    for (const [type, run] of Object.entries(listeners)) canvas.removeEventListener(type, run);
    onDone({ coins, hits, begun });
  }

  $('sky-coins').textContent = '0';
  resize();
  canvas.focus();
  frame = requestAnimationFrame(step);
  return finish;
}
const timeText = (s) => (s > 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : s);
const files = (kind) => ['kite', 'bird', 'plane', 'helicopter', 'rocket', 'satellite', 'comet', 'zoomer'].includes(kind);
