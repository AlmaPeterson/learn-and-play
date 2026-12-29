import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { render, target } from '../scripts/make-precache.js';

test('the offline file list is up to date (if not: npm run build)', () => {
  assert.equal(readFileSync(target, 'utf8'), render());
});

test('every game has what the app needs', async () => {
  // Just enough of a browser to load the games. They are played in a real one by hand.
  globalThis.window = { addEventListener() {} };
  const { games } = await import('../public/games/index.js');
  assert.deepEqual(games.map((g) => g.id), ['letters', 'words']);
  for (const game of games) {
    for (const part of ['progress', 'record', 'start', 'leave', 'skipLevel']) assert.equal(typeof game[part], 'function', `${game.id}.${part}`);
    assert.ok(game.name && game.color);
    assert.ok(existsSync(new URL(`../public/${game.image}`, import.meta.url)), game.image);
    assert.equal(game.progress(), ''); // nothing saved yet
  }
});
