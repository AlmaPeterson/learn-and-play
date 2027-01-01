import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import {
  answerCoins, blastHit, blastStrength, buyFirework, buyUpgrade, chainBonus, closestOnWay, coinsFor, comesBack, mostReturned, earn, fireworkAt, hitsFor, levelsToGo, minutesText, newSky, passLevel, pokeStrength, rainbowBonus, restoreSky, restoreTurn, shopSize, short, sizeAt, spendMinute, strengthAt, things, tricks, tricksOf, upgradePrice, upgrades, zoneAt,
} from '../public/fireworks/sky.js';

test('buying takes the coins and never goes below zero', () => {
  assert.equal(buyUpgrade(newSky(), 'height'), null);
  const rich = earn(newSky(), 100);
  const next = buyUpgrade(rich, 'height');
  assert.equal(next.coins, 100 - upgradePrice('height', 0));
  assert.equal(next.up.height, 1);
  assert.equal(rich.up.height, 0); // the old state is not changed
});

test('a new firework is used right away and cannot be bought twice', () => {
  const next = buyFirework(earn(newSky(), 1000), 1);
  assert.equal(next.using, 1);
  assert.deepEqual(next.owned, [0, 1]);
  assert.equal(buyFirework(next, 1), null);
  assert.equal(buyFirework(earn(newSky(), 1e9), shopSize(newSky())), null);
});

test('the sky and the shop never run out', () => {
  const names = new Set(), fireworks = new Set();
  for (let n = 0; n < 80; n++) {
    const zone = zoneAt(n);
    names.add(zone.name);
    for (const kind of zone.has) {
      assert.ok(things[kind].zone <= n, `${kind} in ${zone.name}`);
      assert.ok(hitsFor(kind, n) >= 1 && Number.isFinite(coinsFor(kind, n)));
    }
    fireworks.add(fireworkAt(n).name);
    if (n) assert.ok(fireworkAt(n).price > fireworkAt(n - 1).price);
    for (const key of Object.keys(upgrades)) assert.ok(upgradePrice(key, n + 1) > upgradePrice(key, n));
    assert.ok(strengthAt(n + 1) > strengthAt(n) && sizeAt(n + 1) > sizeAt(n));
  }
  assert.equal(names.size, 80);
  assert.equal(fireworks.size, 80);
});

test('strength keeps up with the sky when both are upgraded', () => {
  for (let n = 0; n < 60; n++) for (const kind of zoneAt(n).has) assert.ok(hitsFor(kind, n) / strengthAt(n) <= 9, `${kind} at ${n}`);
});

test('bursts have a biggest size', () => {
  let sky = earn(newSky(), Number.MAX_SAFE_INTEGER);
  for (let i = 0; i < upgrades.size.top; i++) sky = buyUpgrade(sky, 'size');
  assert.equal(buyUpgrade(sky, 'size'), null);
});

test('every third level earns a minute, and minutes add up when saved', () => {
  let sky = newSky();
  const earned = [];
  for (let i = 0; i < 7; i++) { const r = passLevel(sky); sky = r.sky; earned.push(r.earned); }
  assert.deepEqual(earned, [0, 0, 1, 0, 0, 1, 0]);
  assert.deepEqual([sky.minutes, sky.steps, levelsToGo(sky)], [2, 1, 2]);
});

test('finishing a whole game earns an extra minute and counts the win', () => {
  const early = passLevel(newSky(), 'words');
  assert.deepEqual([early.earned, early.sky.minutes, early.sky.steps, early.sky.wins.words], [1, 1, 1, 1]);
  const third = passLevel({ ...newSky(), steps: 2, wins: { words: 1 } }, 'letters');
  assert.deepEqual([third.earned, third.sky.steps], [2, 0]);
  assert.deepEqual(third.sky.wins, { words: 1, letters: 1 });
});

test('a long level earns its own minute and leaves the count of three alone', () => {
  const r = passLevel({ ...newSky(), steps: 2, minutes: 1 }, null, true);
  assert.deepEqual([r.earned, r.sky.minutes, r.sky.steps], [1, 2, 2]);
  assert.equal(passLevel(newSky(), 'spelling', true).earned, 2);
});

test('a minute is used and paid for on its own, so the rest stay saved', () => {
  const sky = spendMinute({ ...newSky(), minutes: 3, coins: 5 }, 50);
  assert.deepEqual([sky.minutes, sky.coins, sky.best], [2, 55, 50]);
  assert.equal(spendMinute(newSky(), 0).minutes, 0);
  assert.deepEqual([minutesText(1), minutesText(3)], ['1 minute', '3 minutes']);
});

test('saving keeps everything, and damaged parts fall back', () => {
  const sky = buyFirework(earn(passLevel({ ...newSky(), steps: 1 }, 'words').sky, 500), 2);
  assert.deepEqual(restoreSky(JSON.stringify(sky)), sky);
  for (const bad of [null, '', '{', '5', 'null', '[]']) assert.deepEqual(restoreSky(bad), newSky());
  const mended = restoreSky('{"coins":-5,"minutes":3,"steps":3,"wins":{"words":2,"letters":-1},"up":{"height":"x","size":999,"strength":4},"owned":[2,2,-1,"a"],"using":7}');
  assert.deepEqual(mended, { ...newSky(), minutes: 3, wins: { words: 2 }, up: { strength: 4, height: 0, size: 0, answers: 0, back: 0 }, owned: [0, 2] });
});

test('longer chains pay more, up to a limit', () => {
  assert.deepEqual([1, 2, 3, 9, 50].map((n) => chainBonus(4, n)), [0, 1, 2, 8, 8]);
});

test('big numbers are short', () => {
  assert.deepEqual([0, 950, 1234, 34000, 5600000].map(short), ['0', '950', '1.2K', '34K', '5.6M']);
});

test('every flying picture exists', () => {
  for (const name of ['kite', 'bird', 'cloud', 'plane', 'helicopter', 'rocket', 'satellite', 'ufo', 'comet']) {
    assert.ok(existsSync(new URL(`../public/fireworks/art/${name}.svg`, import.meta.url)), name);
  }
});

test('each More coins upgrade adds one coin per right answer', () => {
  assert.deepEqual([0, 1, 2, 10].map(answerCoins), [1, 2, 3, 11]);
  assert.equal(buyUpgrade(earn(newSky(), 25), 'answers').up.answers, 1);
});

test('higher and bigger things are tougher', () => {
  const taps = (kind, level) => Math.ceil(hitsFor(kind, things[kind].zone) / strengthAt(level));
  // With strength upgraded as often as height, the big things still take several taps.
  for (const kind of ['moon', 'planet', 'galaxy']) assert.ok(taps(kind, things[kind].zone) >= 3, kind);
  assert.ok(things.moon.hits > things.ufo.hits && things.ufo.hits > things.rocket.hits && things.galaxy.hits > things.moon.hits);
  for (const kind of ['balloon', 'kite', 'bird']) assert.equal(things[kind].hits, 1, kind); // easy for beginners
});

test('every firework but Classic has a trick, and mixed fireworks can have two', () => {
  assert.deepEqual(tricksOf(fireworkAt(0)), []);
  for (let i = 1; i < 10; i++) assert.deepEqual(tricksOf(fireworkAt(i)), [fireworkAt(i).shape]);
  for (let i = 10; i < 80; i++) assert.ok(tricksOf(fireworkAt(i)).length, fireworkAt(i).name);
  assert.deepEqual(tricksOf({ shape: 'star', inner: 'heart' }), ['star', 'heart']);
  assert.deepEqual(tricksOf({ shape: 'star', inner: 'star' }), ['star']);
});

test('a poke is as strong as the best firework owned, whichever is used', () => {
  const sky = { ...newSky(), owned: [0, 3, 1] };
  assert.equal(pokeStrength(sky), strengthAt(0) + 3);
  assert.equal(pokeStrength({ ...sky, using: 1 }), pokeStrength({ ...sky, using: 'mix' }));
  assert.equal(pokeStrength(newSky()), 1);
});

test('Stronger poke only helps pokes, and Bigger explosions only helps explosions', () => {
  const sky = newSky(), up = (key) => ({ ...sky, up: { ...sky.up, [key]: 5 } });
  assert.ok(pokeStrength(up('strength')) > pokeStrength(sky) && blastStrength(up('size')) > blastStrength(sky));
  assert.equal(blastStrength(up('strength')), blastStrength(sky));
  assert.equal(pokeStrength(up('size')), pokeStrength(sky));
});

test('only a ring reaches past the explosion, and it is weaker there', () => {
  assert.deepEqual([blastHit(50, 100, 10, false), blastHit(150, 100, 10, false)], [10, 0]);
  assert.deepEqual([blastHit(50, 100, 10, true), blastHit(150, 100, 10, true), blastHit(190, 100, 10, true)], [10, 5, 0]);
});

test('a rainbow pays double for each new kind of thing after the first', () => {
  const seen = new Set();
  assert.deepEqual(['kite0', 'kite0', 'balloon1', 'balloon2', 'balloon1'].map((kind) => rainbowBonus(3, seen, kind)), [0, 0, 3, 3, 0]);
});

test('the zooming rocket pops with one tap in every zone, and the fastest things warn', () => {
  for (const zone of [0, 5, 30]) assert.equal(hitsFor('zoomer', zone), 1);
  assert.ok(coinsFor('zoomer', 5) > coinsFor('zoomer', 0));
  const fastest = Object.values(things).filter((t) => t.speed > 0.3);
  assert.ok(fastest.length && fastest.every((t) => t.warns));
});

test('a fast star touches what it flies past, but nothing beyond its ends', () => {
  const a = { x: 0, y: 0 }, b = { x: 100, y: 0 };
  assert.deepEqual(closestOnWay(a, b, { x: 50, y: 5 }), { x: 50, y: 0 });
  assert.deepEqual(closestOnWay(a, b, { x: 150, y: 5 }), b);
  assert.deepEqual(closestOnWay(a, b, { x: -20, y: 5 }), a);
  assert.deepEqual(closestOnWay(a, a, { x: 50, y: 5 }), a);
});

test('a minute cut off by closing the app goes on from the same second', () => {
  assert.deepEqual(restoreTurn('{"clock":41.5,"coins":120}'), { clock: 41.5, coins: 120 });
  for (const bad of [null, '', '{', 'null', '{"clock":60,"coins":1}', '{"clock":-1,"coins":1}', '{"clock":5,"coins":-1}', '{"coins":1}']) assert.equal(restoreTurn(bad), null);
});

test('the fireworks folder can be shared: it needs only four files from outside', () => {
  const folder = new URL('../public/fireworks/', import.meta.url);
  const outside = new Set();
  for (const file of readdirSync(folder).filter((f) => f.endsWith('.js'))) {
    const code = readFileSync(new URL(file, folder), 'utf8');
    for (const [, from] of code.matchAll(/(?:from|import)\s*\(?\s*'([^']+)'/g)) if (!from.startsWith('./')) outside.add(from);
    assert.doesNotMatch(code, /['"`](?:\.\.\/)*(?:art|audio)\/[^'"`]*['"`](?!, import\.meta\.url)/, `${file}: pictures and sounds come from its own folder`);
  }
  assert.deepEqual([...outside].sort(), ['../core/feedback.js', '../core/storage.js', '../core/ui.js', '../flags.js']);
});

test('what flies away comes back once for each level of the upgrade', () => {
  assert.equal(comesBack(0, 0, 0), false);
  assert.equal(comesBack(1, 0, 0), true);
  assert.equal(comesBack(1, 1, 0), false);
  assert.equal(comesBack(3, 2, 0), true);
  assert.equal(comesBack(3, 3, 0), false);
  assert.equal(comesBack(5, 0, mostReturned), false, 'never so many that the sky is full');
  assert.equal(upgradePrice('back', 0), 500);
  let sky = { ...newSky(), coins: 1e6 };
  for (let i = 0; i < upgrades.back.top; i++) sky = buyUpgrade(sky, 'back');
  assert.equal(sky.up.back, 5);
  assert.equal(buyUpgrade(sky, 'back'), null);
  assert.equal(restoreSky(JSON.stringify(sky)).up.back, 5);
  const { back, ...older } = newSky().up;
  assert.equal(restoreSky(JSON.stringify({ ...newSky(), up: older })).up.back, back, 'players from before this upgrade');
});
