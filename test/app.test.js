import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { render, target } from '../scripts/make-precache.js';

test('the offline file list is up to date (if not: npm run build)', () => {
  assert.equal(readFileSync(target, 'utf8'), render());
});

test('every game has what the app needs, and every word has a recording', async () => {
  // Just enough of a browser to load the games. They are played in a real one by hand.
  globalThis.window = { addEventListener() {} };
  const { blendFile, sentenceFile, wordFile } = await import('../public/core/voice.js');
  const { levels } = await import('../public/games/words/words.js');
  const { sounds } = await import('../public/games/spelling/sounds.js');
  const { sets } = await import('../public/games/sight/sentences.js');
  const { fill } = await import('../public/games/sight/rules.js');
  const { animals } = await import('../public/games/letters/letters.js');
  const words = [...Array.from({ length: 10 }, (_, i) => String(i + 1)), ...levels.flatMap((l) => l.items.map((i) => i.word)), ...sounds.flatMap((s) => s.words), ...Object.values(animals), ...sets.flat().map((i) => i.word)];
  for (const word of words) assert.ok(existsSync(new URL(`../public/voice/${wordFile(word)}.mp3`, import.meta.url)), `recording of ${word}`);
  for (const { sound } of sounds) assert.ok(existsSync(new URL(`../public/voice/${blendFile(sound)}.mp3`, import.meta.url)), `recording of ${sound}`);
  for (const item of sets.flat()) assert.ok(existsSync(new URL(`../public/voice/${sentenceFile(fill(item))}.mp3`, import.meta.url)), `recording of ${fill(item)}`);
  const { games } = await import('../public/games/index.js');
  assert.deepEqual(games.map((g) => g.id), ['pop', 'letters', 'words', 'reading', 'spelling', 'sight', 'victory']);
  assert.ok(!games.find((g) => g.id === 'sight').minuteEachLevel); // 3 sets, 9 words, for a minute
  for (const game of games) {
    for (const part of ['progress', 'record', 'start', 'leave', 'skipLevel']) assert.equal(typeof game[part], 'function', `${game.id}.${part}`);
    assert.ok(game.name && game.color);
    assert.ok(existsSync(new URL(`../public/${game.image}`, import.meta.url)), game.image);
    assert.equal(game.progress(), ''); // nothing saved yet
  }
});

test('every sound goes through the mute button', () => {
  const files = readdirSync(new URL('../public/', import.meta.url), { recursive: true }).filter((f) => f.endsWith('.js'));
  const straight = files.filter((f) => f !== 'core/feedback.js' && readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8').includes('.destination'));
  assert.deepEqual(straight, []);
});
