import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { check, scramble, stuck } from '../public/core/letters.js';
import { newGame, next, restore, wordAt } from '../public/games/spelling/rules.js';
import { artFor, sounds } from '../public/games/spelling/sounds.js';

test('18 sounds, each with five words that start with it and have a picture', () => {
  assert.equal(sounds.length, 18);
  const all = sounds.flatMap((s) => s.words);
  assert.equal(new Set(all).size, 90);
  for (const { sound, words } of sounds) {
    assert.equal(words.length, 5, sound);
    for (const word of words) {
      assert.ok(word.startsWith(sound) && /^[a-z]+$/.test(word), word);
      assert.ok(existsSync(new URL(`../public/${artFor(word)}`, import.meta.url)), word);
    }
  }
});

test('scrambled letters are the same letters, never already in order', () => {
  for (const word of sounds.flatMap((s) => s.words)) for (let i = 0; i < 50; i++) {
    const mixed = scramble(word);
    assert.notEqual(mixed.join(''), word);
    assert.deepEqual([...mixed].sort(), [...word].sort());
  }
});

test('a word with only one order does not get stuck', () => {
  assert.deepEqual(scramble('a'), ['a']);
  assert.deepEqual(scramble('I'), ['I']);
});

test('each place is checked by letter', () => {
  assert.deepEqual(check('sleep', [...'sleep']), [true, true, true, true, true]);
  assert.deepEqual(check('ski', [...'sik']), [true, false, false]);
});

test('a whole game is 90 words in 18 levels, then starts over', () => {
  let s = newGame();
  const events = {};
  const seen = new Set();
  for (let i = 0; i < 90; i++) { seen.add(wordAt(s)); const r = next(s); s = r.state; events[r.event] = (events[r.event] || 0) + 1; }
  assert.deepEqual(events, { word: 72, level: 17, finished: 1 });
  assert.equal(seen.size, 90);
  assert.deepEqual(s, newGame());
});

test('the exact word is saved, and damaged saves are ignored', () => {
  assert.deepEqual(restore('{"level":3,"word":2}'), { level: 3, word: 2 });
  for (const bad of [null, '', '{', '{"level":18,"word":0}', '{"level":0,"word":5}', '{"level":-1,"word":0}', '{"level":0,"word":0}']) assert.equal(restore(bad), null);
});

test('the same mistake is never made twice, and a word can always be finished', () => {
  for (const word of ['cat', 'sleep', 'letter', 'banana', 'strawberry']) {
    for (let game = 0; game < 200; game++) {
      const tried = [...word].map(() => new Set());
      let fixed = [...word].map(() => undefined), misses = 0;
      while (fixed.includes(undefined)) {
        const letters = [...fixed], tray = [...word];
        for (const l of fixed) if (l) tray.splice(tray.indexOf(l), 1);
        // A child who puts any letter that may go there in the first open place.
        while (letters.includes(undefined) && !stuck(letters, tray, tried)) {
          const open = letters.indexOf(undefined), may = tray.filter((l) => !tried[open].has(l));
          const l = may[Math.floor(Math.random() * may.length)];
          letters[open] = l;
          tray.splice(tray.indexOf(l), 1);
        }
        const right = check(word, letters);
        if (right.every(Boolean)) break;
        const wrong = letters.flatMap((l, i) => (l && !right[i] ? [i] : []));
        assert.ok(wrong.length, 'stuck only after a mistake');
        for (const i of wrong) { assert.ok(!tried[i].has(letters[i])); tried[i].add(letters[i]); }
        fixed = letters.map((l, i) => (right[i] ? l : undefined));
        assert.ok(++misses < 100);
      }
    }
  }
});
