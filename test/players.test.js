import test from 'node:test';
import assert from 'node:assert/strict';

// Just enough of the browser's storage. Another game on the same address has saved something too.
const saved = new Map();
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
  getItem: (key) => saved.get(key) ?? null,
  setItem: (key, value) => { saved.set(key, String(value)); },
  removeItem: (key) => { saved.delete(key); },
  key: (i) => [...saved.keys()][i] ?? null,
  get length() { return saved.size; },
} });
const { addPlayer, choosePlayer, cleanName, lastPlayer, moveOldPlayers, nextId, players, removePlayer, restorePlayers } = await import('../public/core/players.js');
const { read, write } = await import('../public/core/storage.js');
const begin = (old = {}) => {
  saved.clear();
  choosePlayer(null);
  saved.set('other-game', 'x');
  for (const [key, value] of Object.entries(old)) saved.set(`learn-and-play-${key}`, value);
  moveOldPlayers();
};
const as = (player, key) => { choosePlayer(player); return read(key); };

test('names are tidy, and damaged players are left out', () => {
  assert.equal(cleanName('  Mary   Ann  '), 'Mary Ann');
  const list = [{ id: 'c1', name: 'Sam', animal: 'frog' }];
  assert.deepEqual(restorePlayers(JSON.stringify([...list, { id: 'x', name: 'Bad', animal: 'frog' }, null])), list);
  assert.deepEqual(restorePlayers('nonsense'), []);
  assert.equal(nextId(list, '4'), 'c5'); // 2, 3 and 4 were removed
  assert.equal(nextId([], null), 'c1');
});

test('each player has their own progress and coins', () => {
  begin();
  const sam = addPlayer('Sam', 'frog'), ann = addPlayer('Ann', 'lion');
  choosePlayer(sam); write('sky', 'coins of Sam');
  assert.equal(as(ann, 'sky'), null);
  write('sky', 'coins of Ann');
  assert.equal(as(sam, 'sky'), 'coins of Sam');
  assert.deepEqual(lastPlayer(), sam);
  choosePlayer(null);
  assert.equal(lastPlayer(), null);
  assert.equal(read('sky'), null);
  write('sky', 'nobody'); // goes nowhere
  assert.equal(as(sam, 'sky'), 'coins of Sam');
});

test('removing a player erases only that player, and the id is not used again', () => {
  begin();
  const list = Array.from({ length: 11 }, (_, i) => addPlayer(`P${i + 1}`, 'frog'));
  for (const p of list) { choosePlayer(p); write('sky', p.name); }
  removePlayer('c1');
  assert.equal(as(list[0], 'sky'), null);
  assert.equal(as(list[10], 'sky'), 'P11'); // c11 also begins with c1
  assert.equal(saved.get('other-game'), 'x');
  removePlayer('c11');
  assert.equal(addPlayer('New', 'frog').id, 'c12');
});

test('players of Level Reading keep everything, and each gets what was shared', () => {
  const old = [{ id: 'c2', name: 'Sam', animal: 'frog' }, { id: 'c3', name: 'Ann', animal: 'lion' }];
  begin({ 'reading-children': JSON.stringify(old), 'reading-last-id': '4', 'reading-c2': 'reads', 'reading-now': '{"child":"c2"}', sky: 'coins', 'words-best': '9', 'letters-level': '3', open: 'x' });
  assert.deepEqual(players(), old);
  assert.equal(as(old[0], 'reading'), 'reads');
  assert.equal(as(old[1], 'reading'), null);
  for (const p of old) assert.deepEqual([as(p, 'sky'), read('words-best'), read('letters-level')], ['coins', '9', '3']);
  assert.ok(![...saved.keys()].some((key) => /^learn-and-play-(reading|sky|words|letters|open)/.test(key)), 'the old copies are gone');
  choosePlayer(old[0]); write('sky', 'more');
  moveOldPlayers(); // the next time the app opens
  assert.equal(as(old[0], 'sky'), 'more');
  const next = addPlayer('Lee', 'duck');
  assert.equal(next.id, 'c5');
  assert.equal(as(next, 'sky'), null);
});

test('without players before, the first new one gets what was shared', () => {
  begin({ sky: 'coins', 'sight-place': 'set 2' });
  const first = addPlayer('Sam', 'frog'), second = addPlayer('Ann', 'lion');
  assert.deepEqual([as(first, 'sky'), read('sight-place')], ['coins', 'set 2']);
  assert.deepEqual([as(second, 'sky'), read('sight-place')], [null, null]);
});
