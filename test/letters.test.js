import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { answer, deal, levels, newGame, restore, rules } from '../public/games/letters/rules.js';
import { alphabet, animals, artFor } from '../public/games/letters/letters.js';

test('every letter has an animal that starts with it, and a picture', () => {
  assert.equal(alphabet.join(''), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  for (const letter of alphabet) {
    assert.equal(animals[letter][0].toUpperCase(), letter);
    assert.ok(existsSync(new URL(`../public/${artFor(letter)}`, import.meta.url)), letter);
  }
});

test('every letter has a recorded name and sound', () => {
  for (const letter of alphabet) {
    for (const kind of ['letter', 'sound']) assert.ok(existsSync(new URL(`../public/voice/${kind}-${letter.toLowerCase()}.mp3`, import.meta.url)), `${kind} ${letter}`);
  }
});

test('levels are ABC, DEF ... VWX, YZ', () => {
  assert.equal(levels.map((l) => l.join('')).join(' '), 'ABC DEF GHI JKL MNO PQR STU VWX YZ');
});

test('a perfect game tests every letter exactly twice, then finishes', () => {
  let s = newGame();
  const asked = {};
  const events = [];
  for (let i = 0; i < 52; i++) {
    const letter = levels[s.level].find((l) => !s.matched.includes(l));
    asked[letter] = (asked[letter] || 0) + 1;
    const r = answer(s, letter, letter);
    s = r.state;
    events.push(r.event);
  }
  assert.deepEqual(asked, Object.fromEntries(alphabet.map((l) => [l, 2])));
  assert.equal(events.at(-1), 'finished');
  assert.equal(events.filter((e) => e === 'finished').length, 1);
  assert.equal(events.filter((e) => e === 'level').length, levels.length - 1);
});

test('one mistake anywhere goes back to ABC', () => {
  assert.deepEqual(answer({ level: 8, round: 1, matched: ['Y'] }, 'Z', 'Y'), { state: newGame(), event: 'restart' });
});

test('the answers are never all straight across', () => {
  for (const letters of levels) for (let i = 0; i < 300; i++) {
    const { left, right } = deal(letters);
    assert.deepEqual([...left].sort(), letters);
    assert.deepEqual([...right].sort(), letters);
    if (letters.length > 2) assert.ok(left.some((l, x) => l !== right[x]));
  }
  const straight = Array.from({ length: 300 }, () => deal(['Y', 'Z'])).filter((d) => d.left[0] === d.right[0]).length;
  assert.ok(straight > 75 && straight < 225, 'Y Z is not predictable');
  assert.equal(rules.roundsPerLevel, 2);
});

test('damaged saves are ignored', () => {
  for (const bad of [null, '', 'x', '0', '9', '-1', '1.5']) assert.equal(restore(bad), null);
  assert.deepEqual(restore('4'), { level: 4, round: 0, matched: [] });
});

test('coming back goes on from the same matches', () => {
  const middle = { level: 0, round: 1, matched: ['B'] };
  assert.deepEqual(restore('0', JSON.stringify(middle)), middle);
  assert.equal(restore('0', JSON.stringify(newGame())), null);
  // Matches from another level, or damaged ones, are ignored. The level is kept.
  for (const bad of ['', '{', 'null', JSON.stringify(middle), '{"level":4,"round":2,"matched":[]}', '{"level":4,"round":0,"matched":["A"]}', '{"level":4,"round":0,"matched":["M","N","O"]}']) {
    assert.deepEqual(restore('4', bad), { level: 4, round: 0, matched: [] });
  }
});
