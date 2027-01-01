import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  answer, clash, dealLevel, findLevel, finishCategory, markMatched, medalFor, newGame, nextRound, packPlace, pick, restore, restoreBest, restoreLeft, restoreMatched, rules, unpackPlace,
} from '../public/games/words/rules.js';
import { levels, lookalikes } from '../public/games/words/words.js';

test('all five right in a round adds a heart and restarts the count', () => {
  let s = newGame();
  const events = [];
  for (let i = 0; i < 5; i++) { const r = answer(s, true); s = r.state; events.push(r.event); }
  assert.deepEqual(events, ['right', 'right', 'right', 'right', 'heart']);
  assert.deepEqual(s, { category: null, done: [], lap: 0, health: rules.startHealth + 1, streak: 0, missed: false, peak: rules.startHealth + 1 });
});

test('a wrong answer costs a heart and breaks the streak', () => {
  const r = answer({ level: 2, health: 4, streak: 2, peak: 7 }, false);
  assert.deepEqual(r, { state: { level: 2, health: 3, streak: 0, missed: true, peak: 7 }, event: 'wrong' });
});

test('a perfect game earns a heart every round', () => {
  let s = newGame();
  for (let i = 0; i < levels.length * rules.roundsPerLevel * rules.pairsPerRound; i++) s = answer(s, true).state;
  assert.equal(s.health, rules.startHealth + levels.length * rules.roundsPerLevel);
  assert.equal(s.peak, s.health);
});

test('winning back lost hearts does not raise the peak', () => {
  const r = answer({ level: 0, health: 6, streak: 4, peak: 9 }, true);
  assert.equal(r.state.health, 7);
  assert.equal(r.state.peak, 9);
});

test('a place in a level survives saving, and bad ones are ignored', () => {
  const { items } = levels[0];
  const rounds = dealLevel(items, lookalikes);
  const done = [rounds[1][0].word];
  assert.deepEqual(unpackPlace(packPlace(rounds, 1, done), items), { rounds, round: 1, done });
  assert.equal(unpackPlace(packPlace(rounds, 0, done), items), null);
  assert.equal(unpackPlace(packPlace(rounds, 0, []), levels[1].items), null);
  for (const bad of [null, '', '{}', '{"rounds":[[],[]],"round":0,"done":[]}']) assert.equal(unpackPlace(bad, items), null);
});

test('a missing or damaged record falls back to the starting hearts', () => {
  for (const bad of [null, '', 'x', '0', '4.5', '99999']) assert.equal(restoreBest(bad), rules.startHealth);
  assert.equal(restoreBest('17'), 17);
});

test('one mistake in a round means no heart, even across rounds', () => {
  // The mistake can come at any point, including before the first match.
  let s;
  for (let before = 0; before < 5; before++) {
    s = { ...newGame(), health: 3 };
    for (let i = 0; i < 5; i++) {
      if (i === before) s = answer(s, false).state;
      const r = answer(s, true);
      assert.equal(r.event, 'right');
      s = r.state;
    }
  }
  s = nextRound(s);
  assert.equal(answer(s, true).event, 'right');
  assert.equal(rules.streakForHeart, rules.pairsPerRound);
});

test('losing the last heart starts the category again and keeps the finished ones', () => {
  const r = answer({ category: 'Food', done: ['Colors'], lap: 1, health: 1, streak: 0, peak: 12 }, false);
  assert.deepEqual(r, { state: { ...newGame(), category: 'Food', done: ['Colors'], lap: 1 }, event: 'gameover' });
});

test('sounds found in both words clash', () => {
  assert.ok(clash({ word: 'duck', sound: 'ck' }, { word: 'clock', sound: 'cl' }));
  assert.ok(!clash({ word: 'duck', sound: 'ck' }, { word: 'ship', sound: 'sh' }));
});

for (const level of levels) {
  test(`level "${level.name}" always deals fair, full rounds`, () => {
    for (let i = 0; i < 300; i++) {
      const rounds = dealLevel(level.items, lookalikes);
      assert.equal(new Set(rounds.flat()).size, rules.pairsPerRound * rules.roundsPerLevel);
      for (const r of rounds) {
        r.forEach((a, x) => r.slice(x + 1).forEach((b) => assert.ok(!clash(a, b, lookalikes))));
      }
    }
  });
  test(`level "${level.name}" has every picture`, () => {
    for (const item of level.items) {
      assert.ok(item.color || existsSync(new URL(`../public/art/${item.art}.svg`, import.meta.url)), item.word);
    }
  });
}

test('damaged or out-of-range saves are ignored', () => {
  for (const bad of [null, '', '{', '[]', '{"level":-1,"health":3,"streak":0}', '{"done":[],"health":0,"streak":0}', '{"done":"x","health":3,"streak":0}']) {
    assert.equal(restore(bad, levels), null);
  }
  const good = { category: 'Food', done: ['Colors', 'Fruits'], lap: 2, health: 3, streak: 2, missed: true, peak: 10 };
  assert.deepEqual(restore(JSON.stringify(good), levels), good);
  const gone = restore(JSON.stringify({ ...good, category: 'Gone', done: ['Gone', 'Fruits', 'Fruits'] }), levels);
  assert.deepEqual(gone, { ...good, category: null, done: ['Fruits'] });
});

test('categories can be done in any order, and a repeat counts once', () => {
  let s = { ...newGame(), health: 4, peak: 6 };
  for (const name of ['School', 'Colors', 'School']) s = finishCategory(pick(s, name), levels.length).state;
  assert.deepEqual(s, { ...newGame(), done: ['School', 'Colors'], health: 4, peak: 6 });
});

test('medals come only from newly finished categories', () => {
  const done = levels.slice(0, 9).map((l) => l.name);
  const tenth = finishCategory({ ...newGame(), done, category: levels[15].name }, levels.length);
  assert.equal(tenth.medal, 'bronze');
  assert.equal(finishCategory(pick(tenth.state, levels[0].name), levels.length).medal, null);
});

test('finishing the last category starts a new game with nothing marked and counts the win', () => {
  const [last, ...others] = levels.map((l) => l.name);
  const r = finishCategory({ ...newGame(), done: others, category: last, health: 14, peak: 16 }, levels.length);
  assert.equal(r.won, true);
  assert.equal(r.medal, 'gold');
  assert.deepEqual(r.state, { ...newGame(), lap: 1 });
});

test('a game saved as a level number keeps its place, and the levels before it are done', () => {
  const food = levels.findIndex((l) => l.name === 'Food');
  const place = packPlace(dealLevel(levels[food].items, lookalikes), 0, []);
  const s = restore('{"level":3,"lap":1,"health":8,"streak":2}', levels, place);
  assert.deepEqual(s, { category: 'Food', done: levels.slice(0, food).map((l) => l.name), lap: 1, health: 8, streak: 2, missed: false, peak: 8 });
});

test('a saved game finds its level again after levels are added', () => {
  const body = levels.findIndex((l) => l.name === 'My body');
  const place = packPlace(dealLevel(levels[body].items, lookalikes), 0, []);
  assert.equal(findLevel(place, levels, 4), body);
  assert.equal(findLevel(place, levels, body), body);
  assert.equal(findLevel('damaged', levels, 4), 4);
});

test('no two items in a level look the same on either side', () => {
  for (const { name, items } of levels) {
    assert.equal(new Set(items.map((i) => i.word)).size, items.length, name);
    assert.equal(new Set(items.map((i) => i.art || i.color)).size, items.length, name);
  }
});

test('all four seasons are in every Seasons game', () => {
  const { items } = levels.find((l) => l.name === 'Seasons');
  for (let i = 0; i < 300; i++) {
    const words = dealLevel(items, lookalikes).flat().map((x) => x.word);
    for (const season of ['spring', 'summer', 'fall', 'winter']) assert.ok(words.includes(season));
  }
});

test('medals come after 10, 21 and 31 categories', () => {
  assert.equal(levels.length, 31);
  const won = Array.from({ length: 31 }, (_, i) => [i + 1, medalFor(i + 1, 31)]).filter(([, m]) => m);
  assert.deepEqual(won, [[10, 'bronze'], [21, 'silver'], [31, 'gold']]);
  for (const medal of ['bronze', 'silver', 'gold']) {
    assert.ok(existsSync(new URL(`../public/art/medal-${medal}.svg`, import.meta.url)));
    assert.equal(levels.filter((_, i) => medalFor(i + 1, levels.length) === medal).length, 1);
  }
});

test('a game saved on a removed level moves to the last level and keeps its hearts', () => {
  const s = restore('{"level":60,"lap":1,"health":12,"streak":0,"peak":15}', levels);
  assert.equal(s.category, levels.at(-1).name);
  assert.equal(s.health, 12);
});

test('children see whole words, not letters or shortened words', () => {
  for (const { name, items } of levels) {
    for (const item of items) {
      assert.ok(!item.label, `${name}: ${item.word}`);
      assert.ok(name === 'Counting' || item.word.length > 1, name);
      assert.ok(!['burger', 'plane'].includes(item.word), item.word);
    }
  }
});

test('every level is a category, not a mix of words', () => {
  for (const { name } of levels) assert.doesNotMatch(name, /words/i);
});

test('after a level is removed, a saved game is found by its words', () => {
  const food = levels.findIndex((l) => l.name === 'Food');
  const place = packPlace(dealLevel(levels[food].items, lookalikes), 0, []);
  assert.equal(findLevel(place, levels, food + 1), food);
});

test('new words come first, so every word is seen within a few games', () => {
  for (const { name, items } of levels) {
    for (let i = 0; i < 50; i++) {
      let matched = {};
      const seen = new Set();
      let games = 0;
      while (seen.size < items.length) {
        assert.ok(++games <= Math.ceil(items.length / 10) + 2, `${name}: still missing ${items.map((x) => x.word).filter((w) => !seen.has(w))}`);
        const words = dealLevel(items, lookalikes, Math.random, matched[name]).flat().map((x) => x.word);
        for (const word of words) { seen.add(word); matched = markMatched(matched, name, word, items); }
      }
    }
  }
});

test('matched words are kept for each category, and start over when all are matched', () => {
  const items = [{ word: 'egg' }, { word: 'taco' }];
  const one = markMatched({ Fruits: ['kiwi'] }, 'Food', 'egg', items);
  assert.deepEqual(one, { Fruits: ['kiwi'], Food: ['egg'] });
  assert.deepEqual(markMatched(one, 'Food', 'egg', items), one);
  assert.deepEqual(markMatched(one, 'Food', 'taco', items), { Fruits: ['kiwi'], Food: [] });
  for (const bad of [null, '', '{', '5', 'null']) assert.deepEqual(restoreMatched(bad), {});
  assert.deepEqual(restoreMatched('{"Food":["egg"],"Fruits":3}'), { Food: ['egg'] });
});

test('Fruits, Vegetables and States each have 50 words', () => {
  for (const name of ['Fruits', 'Vegetables', 'States']) assert.equal(levels.find((l) => l.name === name).items.length, 50, name);
});

test('every word that cannot be together with another is spelled as it is in a category', () => {
  const words = new Set(levels.flatMap((l) => l.items.map((i) => i.word)));
  const off = ['cold', 'asleep', 'slow', 'web', 'nut']; // from levels that are turned off
  for (const word of lookalikes.slice(lookalikes.findIndex((g) => g.includes('blackberry'))).flat()) assert.ok(words.has(word) || off.includes(word), word);
});

test('a category left in the middle keeps its place, and its mistake', () => {
  const state = { ...newGame(), category: 'Food', health: 4, streak: 3, missed: false };
  const other = pick(state, 'Colors');
  assert.deepEqual([other.category, other.streak, other.missed, other.health], ['Colors', 0, false, 4]);
  const back = pick(other, 'Food', { place: '{}', streak: 3, missed: true });
  assert.deepEqual([back.category, back.streak, back.missed, back.health], ['Food', 3, true, 4]);
  const left = { Food: { place: '{}', streak: 2, missed: true } };
  assert.deepEqual(restoreLeft(JSON.stringify(left)), left);
  assert.deepEqual(restoreLeft(JSON.stringify({ ...left, Colors: { place: 5, streak: 0, missed: false }, Toys: null, Fruits: { place: '', streak: 99, missed: false } })), left);
  for (const bad of [null, '', '{', 'null', '5']) assert.deepEqual(restoreLeft(bad), {});
});
