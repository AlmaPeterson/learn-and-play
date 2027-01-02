import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { abcTune, games, sets, tooAlike } from '../public/games/pop/letters.js';
import { chooseSet, deal, finishLetter, lanes, newGame, nextLetter, pickLetter, restore, rules, spread, tap } from '../public/games/pop/rules.js';
import { layout, panRoom, scenes, still } from '../public/games/pop/scenes.js';

const count = rules.find + rules.others;
const targets = (state) => { const s = state[state.set]; return s.place.items.flatMap((l, i) => (l === s.letter && !s.place.tapped.includes(i) ? [i] : [])); };
const playLetter = (state) => {
  const events = []; let coins = 0;
  for (;;) {
    const result = tap(state, targets(state)[0]);
    state = result.state;
    events.push(result.event);
    if (result.pays) coins += 1;
    if (['letter', 'set'].includes(result.event)) return { state, events, coins };
  }
};

test('most things are the letter, and the others can never be mistaken for it', () => {
  for (const set of ['upper', 'lower']) for (const letter of sets[set]) for (let n = 0; n < 30; n++) {
    const { items } = deal(set, letter);
    assert.equal(items.length, count);
    const share = items.filter((l) => l === letter).length / items.length;
    assert.ok(share >= 0.6 && share <= 0.7);
    const others = items.filter((l) => l !== letter);
    assert.equal(new Set(others).size, rules.others);
    for (const other of others) { assert.ok(sets[set].includes(other)); assert.ok(!tooAlike(set, letter).includes(other), `${letter} and ${other}`); }
  }
  assert.ok(tooAlike('upper', 'O').includes('Q'));
  for (const l of 'dpq') assert.ok(tooAlike('lower', 'b').includes(l));
  assert.ok(tooAlike('lower', 'l').includes('i'));
});

test('a letter is five games, pays like the ten answers of another level, and then comes the next letter', () => {
  const start = chooseSet(newGame(), 'upper');
  assert.equal(start.upper.letter, 'A');
  const { state, events, coins } = playLetter(start);
  assert.equal(events.length, rules.find * games.length);
  assert.equal(events.filter((e) => e === 'game').length, games.length - 1);
  assert.equal(coins, 10);
  assert.equal(state.upper.letter, 'B');
  assert.deepEqual(state.upper.done, ['A']);
});

test('a wrong letter costs nothing and cannot be tapped twice, and tapping a right one twice gains nothing', () => {
  const state = chooseSet(newGame(), 'lower');
  const { items } = state.lower.place;
  const bad = items.findIndex((l) => l !== 'a');
  const wrong = tap(state, bad);
  assert.equal(wrong.event, 'wrong');
  assert.deepEqual(wrong.state.lower.place, { items, tapped: [], missed: [bad] });
  assert.deepEqual(tap(wrong.state, bad), { state: wrong.state, event: 'again' });
  assert.deepEqual(restore(JSON.stringify(wrong.state)), wrong.state, 'it is still known after closing the app');
  const older = structuredClone(wrong.state);
  delete older.lower.place.missed;
  assert.deepEqual(restore(JSON.stringify(older)).lower.place, { items, tapped: [], missed: [] });
  const once = tap(state, items.indexOf('a'));
  assert.equal(tap(once.state, items.indexOf('a')).event, 'again');
});

test('all 26 letters finish a set. Capital and small letters are kept apart', () => {
  let state = playLetter(chooseSet(newGame(), 'lower')).state;
  state = chooseSet(state, 'upper');
  let last;
  for (let i = 0; i < 26; i++) { last = finishLetter(state); state = last.state; if (i < 25) assert.equal(last.event, 'letter'); }
  assert.equal(last.event, 'set');
  assert.equal(state.set, null);
  assert.deepEqual([state.upper.laps, state.upper.done.length], [1, 0]);
  assert.deepEqual(state.lower.done, ['a']);
  assert.equal(chooseSet(state, 'lower').lower.letter, 'b');
  assert.equal(newGame(state).upper.laps, 1); // starting over keeps the trophy
});

test('letters can be picked in any order, and none is left out', () => {
  assert.equal(nextLetter('upper', ['A', 'C'], 'B'), 'D');
  assert.equal(nextLetter('upper', ['Y', 'Z'], 'Z'), 'A');
  let state = pickLetter(chooseSet(newGame(), 'upper'), 'Z');
  state = finishLetter(state).state;
  assert.equal(state.upper.letter, 'A');
  const middle = tap(state, targets(state)[0]).state;
  assert.equal(pickLetter(middle, 'A'), middle); // the one in the middle goes on
  // Playing a finished letter again does not finish the set early.
  state = finishLetter(pickLetter(state, 'Z')).state;
  assert.deepEqual(state.upper.done, ['Z']);
});

test('coming back is exactly where the child was, and damaged data does no harm', () => {
  let state = chooseSet(newGame(), 'upper');
  for (let i = 0; i < 17; i++) {
    state = tap(state, targets(state)[0]).state;
    assert.deepEqual(restore(JSON.stringify(state)), state);
  }
  for (const text of [null, '', '{', '5', 'null']) assert.equal(restore(text), null);
  const odd = structuredClone(state);
  odd.upper.place.tapped = [0, 0, 99]; odd.upper.game = 77; odd.lower = { done: 'x', laps: -1, letter: '?' };
  const fixed = restore(JSON.stringify(odd));
  assert.equal(fixed.upper.place.tapped.length, 0);
  assert.equal(fixed.upper.game, 0);
  assert.deepEqual(fixed.lower, newGame().lower);
  assert.equal(restore('{"set":"upper"}').set, null);
});

const screens = [[350, 560], [350, 480], [790, 290], [640, 240], [976, 560], [720, 820], [976, 900]];
test('everything fits on every screen, is big enough for a finger, and never covers another', () => {
  for (const [w, h] of screens) {
    for (const name of ['corn', 'stars', 'eggs', 'balloons', 'fish']) {
      const tall = { eggs: 1.2, balloons: 1.3 }[name] || 1, wide = name === 'fish' ? 1.3 : 1;
      const places = (scenes[name].moves ? still : layout)(name, count, w, h);
      assert.equal(places.length, count);
      for (const [i, a] of places.entries()) {
        const where = `${name} ${w}x${h}`;
        assert.ok(a.size >= 44, `${where}: ${a.size}`);
        assert.ok(a.x - a.size * wide / 2 >= -1 && a.x + a.size * wide / 2 <= w + 1 && a.y - a.size * tall / 2 >= -1 && a.y + a.size * tall / 2 <= h + 1, where);
        for (const b of places.slice(0, i)) assert.ok(Math.abs(a.x - b.x) >= a.size * wide * 0.95 || Math.abs(a.y - b.y) >= a.size * tall * 0.95, `${where}: two on top of each other`);
      }
    }
    assert.ok(panRoom(w, h).right < w / 2);
  }
});
test('balloons and fish never touch, and always come back', () => {
  for (const [w, h] of screens) for (const name of ['balloons', 'fish']) {
    const all = layout(name, count, w, h), { thing, speed } = scenes[name];
    for (const [i, a] of all.entries()) {
      assert.ok(a.size >= 60);
      assert.ok(a.middle - a.size / 2 >= 0 && a.middle + a.size / 2 <= (name === 'fish' ? h : w));
      assert.ok((a.size * thing * 2) / speed < 9, 'never away for long');
      for (const b of all.slice(0, i)) {
        if (a.lane !== b.lane) continue;
        const apart = Math.abs(a.at - b.at);
        assert.ok(Math.min(apart, a.loop - apart) >= a.size * thing, `${name} ${w}x${h}: ${apart} for ${a.size}`);
      }
    }
  }
});

test('every letter has a note, its name, its sound and its "Tap every"', async () => {
  globalThis.window = { addEventListener() {} };
  const { sentenceFile, tapEvery } = await import('../public/core/voice.js');
  assert.equal(abcTune.length, 26);
  for (const l of sets.lower) for (const kind of ['letter', 'sound']) assert.ok(existsSync(new URL(`../public/voice/${kind}-${l}.mp3`, import.meta.url)));
  for (const set of Object.values(sets)) for (const l of set) assert.ok(existsSync(new URL(`../public/voice/${sentenceFile(tapEvery(l))}.mp3`, import.meta.url)), tapEvery(l));
  assert.ok(existsSync(new URL('../public/voice/word-great.mp3', import.meta.url)));
  assert.deepEqual(Object.keys(scenes), games);
});
