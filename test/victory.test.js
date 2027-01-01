import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { pages } from '../public/games/victory/pages.js';
import { findPage, levels, newGame, next, pick, restore, setAt, wordAt } from '../public/games/victory/rules.js';
import { render, target } from '../scripts/make-victory-pages.js';

globalThis.window = { addEventListener() {} }; // just enough of a browser to load the voice
const { sentenceFile, wordFile } = await import('../public/core/voice.js');
const { blank } = await import('../public/games/victory/game.js');
const there = (path) => existsSync(new URL(`../public/${path}`, import.meta.url));

test('the pages are up to date (if not: npm run build)', () => {
  assert.equal(readFileSync(target, 'utf8'), render());
  assert.equal(pages.length, 52);
  assert.equal(new Set(pages.map((p) => p.id)).size, pages.length);
  assert.deepEqual(levels.map((l) => l.level), [1, 2, 3, 4, 5, 6, 7, 8]);
});

test('every word has recordings, and a picture or a sentence with one blank', () => {
  const missing = [], files = new Map();
  for (const { title, words } of pages) {
    assert.equal(new Set(words.map((w) => w.word)).size, words.length, `${title} has a word twice`);
    for (const item of words) {
      const { word, art, sentence } = item;
      assert.match(word, /^[A-Za-z]{2,15}$/);
      if (!there(`voice/${wordFile(word)}.mp3`)) missing.push(word);
      if (art) { assert.ok(there(`art/${art}.svg`), art); continue; }
      const [before, after] = blank(item);
      assert.equal(`${before}${word}${after}`.toLowerCase(), sentence.toLowerCase());
      assert.doesNotMatch(`${before}|${after}`, new RegExp(`\\b${word}\\b`, 'i'), sentence); // the rest does not give it away
      if (!there(`voice/${sentenceFile(sentence)}.mp3`)) missing.push(sentence);
      const file = sentenceFile(sentence);
      assert.ok(!files.has(file) || files.get(file) === sentence, `two sentences share a recording: ${sentence}`);
      files.set(file, sentence);
    }
  }
  assert.deepEqual(missing, [], `${missing.length} recordings are missing`);
});

test('every page is spelled five words at a time, and no set is tiny', () => {
  for (const { id, words } of pages) {
    let state = pick(newGame(), id), size = 0;
    const sizes = [], seen = [];
    for (;;) {
      seen.push(wordAt(state));
      size += 1;
      const result = next(state);
      if (result.event !== 'word') { sizes.push(size); size = 0; }
      ({ state } = result);
      if (result.event === 'page') break;
    }
    assert.deepEqual(seen, words);
    assert.ok(sizes.every((n) => n >= 3 && n <= 7), `${id}: ${sizes}`);
    assert.deepEqual([state.page, state.done, state.at], [null, [id], {}]);
  }
  assert.deepEqual(setAt(0, 12), { from: 0, to: 5 });
  assert.deepEqual(setAt(11, 12), { from: 5, to: 12 });
});

test('finishing every page wins, once for each time through', () => {
  let state = newGame();
  const last = (id) => { state = pick({ ...state, at: { ...state.at, [id]: findPage(id).words.length - 1 } }, id); const r = next(state); ({ state } = r); return r.event; };
  for (const { id } of pages.slice(0, -1)) assert.equal(last(id), 'page');
  assert.equal(last(pages[0].id), 'page'); // again counts once
  assert.equal(last(pages.at(-1).id), 'finished');
  assert.deepEqual(state, newGame(1));
});

test('the place on every page is kept, and damaged saves do no harm', () => {
  const state = { page: '41', at: { 41: 7, 1: 3 }, done: ['2'], laps: 2 };
  assert.deepEqual(restore(JSON.stringify(state)), state);
  for (const bad of [null, '', '{', '5', '[]', '{}', '{"page":"41"}']) assert.equal(restore(bad), null);
  assert.deepEqual(restore('{"page":"999","at":{"1":9999,"2":-1,"x":1},"done":["x","2"],"laps":"a"}'), { page: null, at: {}, done: ['2'], laps: 0 });
});
