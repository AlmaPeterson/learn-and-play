import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { allPlaced, fill, newGame, next, place, restore, starsFor, wordToSpell } from '../public/games/sight/rules.js';
import { sets } from '../public/games/sight/sentences.js';

const FIRST_100 = `the of and a to in is you that it he was for on are as with his they I at be this have from or one had by words
  but not what all were we when your can said there use an each which she do how their if will up other about out many then them
  these so some her would make like him into time has look two more write go see number no way could people my than first water
  been called who oil sit now find long down day did get come made may part`.trim().split(/\s+/);

test('all of the first 100 sight words are taught, three at a time', () => {
  assert.equal(new Set(FIRST_100).size, 100);
  for (const set of sets) assert.equal(new Set(set.map((i) => i.word)).size, 3);
  assert.deepEqual([...new Set(sets.flat().map((i) => i.word))].sort(), [...FIRST_100].sort());
});

test('each sentence has one gap, not at the start, and a picture', () => {
  for (const { word, sentence, art } of sets.flat()) {
    assert.equal(sentence.split('___').length, 2, sentence);
    assert.ok(!/^\W*___/.test(sentence), sentence); // a capital letter would give it away
    assert.ok(existsSync(new URL(`../public/${art}`, import.meta.url)), art);
    assert.ok(fill({ word, sentence }).includes(word));
  }
  assert.equal(new Set(sets.flat().map(fill)).size, sets.flat().length);
});

test('a word only goes into its own sentence, once', () => {
  const [first, second] = sets[0];
  assert.equal(place(newGame(), first.word, second).right, false);
  const { right, state } = place(newGame(), first.word, first);
  assert.ok(right);
  assert.deepEqual(state.placed, [first.word]);
  assert.deepEqual(place(state, first.word, first), { right: false, state });
});

test('a set starts with one star, and all three sentences earn the next', () => {
  let s = newGame();
  const stars = [starsFor(s)];
  for (const item of sets[0]) { s = place(s, item.word, item).state; stars.push(starsFor(s)); }
  assert.deepEqual(stars, [1, 1, 1, 2]);
});

test('a whole game places and spells every set, then starts over', () => {
  let s = newGame();
  const events = {};
  const spelled = [];
  for (let i = 0; i < sets.length * 3; i++) {
    if (!s.spelled) for (const item of sets[s.set]) s = place(s, item.word, item).state;
    assert.ok(allPlaced(s));
    spelled.push(wordToSpell(s));
    const r = next(s);
    s = r.state;
    events[r.event] = (events[r.event] || 0) + 1;
  }
  assert.deepEqual(events, { word: 68, set: 33, finished: 1 });
  assert.equal(new Set(spelled).size, 100);
  assert.deepEqual(s, newGame());
});

test('the exact place is saved, and damaged saves are ignored', () => {
  const words = sets[2].map((i) => i.word);
  for (const good of [{ set: 2, placed: [], spelled: 0 }, { set: 2, placed: [words[1]], spelled: 0 }, { set: 2, placed: words, spelled: 2 }]) {
    assert.deepEqual(restore(JSON.stringify(good)), good);
  }
  const bad = [{ set: 34, placed: [], spelled: 0 }, { set: 2, placed: ['zebra'], spelled: 0 }, { set: 2, placed: [words[0], words[0]], spelled: 0 },
    { set: 2, placed: [words[0]], spelled: 1 }, { set: 2, placed: words, spelled: 3 }, { set: 2, spelled: 0 }, newGame()];
  for (const text of [null, '', '{', ...bad.map((b) => JSON.stringify(b))]) assert.equal(restore(text), null, text);
});

test('every word can be sounded out, letter for letter, with recordings that exist', async () => {
  globalThis.window ||= { addEventListener() {} };
  const { soundsOf } = await import('../public/games/sight/sounds.js');
  for (const word of FIRST_100) {
    const parts = soundsOf(word);
    assert.ok(parts, word);
    assert.equal(parts.map((p) => p.letters).join(''), word);
    for (const file of parts.flatMap((p) => p.files)) assert.ok(existsSync(new URL(`../public/voice/${file}.mp3`, import.meta.url)), `${word}: ${file}`);
  }
  assert.deepEqual(soundsOf('said').map((p) => p.files), [['sound-s'], ['sound-e'], ['sound-d']]);
  assert.deepEqual(soundsOf('one').map((p) => p.files), [['sound-w', 'sound-u'], ['sound-n']]);
});
