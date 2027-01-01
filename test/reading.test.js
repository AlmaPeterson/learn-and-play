import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { findPage, levels } from '../public/games/reading/levels.js';
import {
  answer, clash, dealRound, finishRound, lookAlike, newProgress, newStar, starsOf, report, restore, roundDone, rules, startOver, startPage,
} from '../public/games/reading/rules.js';
import { art, notTogether, order, pages, sounded } from '../public/games/reading/words.js';
import { readDrill } from '../scripts/drill-pages.js';
import { render, target } from '../scripts/make-reading-words.js';

const A = 'Short a', DAY = '2026-12-30';
const all = pages[A].flat();
// Always the same "random" numbers, so a failure can be repeated.
const dice = (seed = 1) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
// Plays a round without mistakes.
function playRound(progress, seconds = 3, random = dice(7), day = DAY) {
  for (const word of progress.round.words.filter((w) => !progress.round.done.includes(w))) progress = answer(progress, word, true, seconds, day);
  const result = finishRound(progress);
  return { ...result, progress: startPage(result.progress, progress.page, random) };
}

test('the words are up to date, and each has a picture and recordings', async () => {
  globalThis.window = { addEventListener() {} }; // just enough of a browser to load the voice
  const { soundFiles, soundParts, wordFile } = await import('../public/core/voice.js');
  assert.deepEqual(['ship', 'duck', 'doll', 'cat'].map(soundParts), [['sh', 'i', 'p'], ['d', 'u', 'ck'], ['d', 'o', 'll'], ['c', 'a', 't']]); // what lights up
  assert.deepEqual(['ship', 'bath', 'whisk', 'quack', 'doll', 'ax'].map(soundFiles), [['sound-sh', 'sound-i', 'sound-p'], ['sound-b', 'sound-a', 'sound-th'], ['sound-w', 'sound-i', 'sound-s', 'sound-k'], ['sound-q', 'sound-a', 'sound-k'], ['sound-d', 'sound-o', 'sound-l'], ['sound-a', 'sound-x']]);
  assert.equal(readFileSync(target, 'utf8'), render());
  assert.equal(all.length, 28);
  const missing = [];
  assert.equal(new Set(all).size, all.length);
  const there = (path) => assert.ok(existsSync(new URL(`../public/${path}`, import.meta.url)), path);
  for (const word of Object.values(pages).flat(2)) {
    there(`art/${art[word] || `reading/${word}`}.svg`);
    if (!existsSync(new URL(`../public/voice/${wordFile(word)}.mp3`, import.meta.url))) missing.push(word);
    if (sounded.includes(word)) for (const file of soundFiles(word)) there(`voice/${file}.mp3`);
  }
  assert.deepEqual(missing, [], 'recordings');
  for (const set of Object.values(pages).flat()) for (const a of set) for (const b of set) assert.ok(a === b || !clash(a, b), `${a} and ${b} cannot be in one set`);
  for (const group of notTogether) assert.ok(group.length > 1 && group.every((w) => Object.values(pages).flat(2).includes(w)), group.join());
});

test('there are 8 levels, and every page with words is in one', () => {
  assert.equal(levels.length, 8);
  for (const page of Object.keys(pages)) assert.ok(findPage(page), page);
  assert.deepEqual(order.flat().sort(), Object.keys(pages).sort()); // and only in one
  assert.equal(findPage('No such page'), null);
});

test('every page can be learned to the end, with fair rounds', () => {
  for (const page of levels.flatMap((level) => level.pages.map(({ name }) => name))) {
    const words = findPage(page).sets.flat();
    let progress = startPage(newProgress(), page, dice());
    for (let n = 0; n < Math.max(20, words.length / 2); n++) {
      assert.ok(progress.round.words.length >= rules.pairs - 1, `${page} ${progress.round.words}`);
      for (const a of progress.round.words) for (const b of progress.round.words) assert.ok(a === b || !clash(a, b), `${a} ${b}`);
      ({ progress } = playRound(progress, 3, dice(n + 9)));
    }
    assert.deepEqual(words.filter((w) => !progress.words[w]?.right), []);
  }
});

test('every page of the drill book is here, with each of its words that has a picture', () => {
  const { pages: drill } = readDrill();
  assert.equal(drill.length, 52);
  for (const { title, words, extra } of drill) {
    const here = pages[title].flat();
    assert.ok(here.length >= 6, `${title}: ${here}`);
    for (const { word } of [...words.filter((w) => w.art), ...extra]) assert.ok(here.includes(word), `${title}: ${word}`);
  }
  assert.ok(!sounded.includes('cake') && sounded.includes('cat')); // c-a-k-e does not say cake
});

test('the first time through, words come in order and none is left out', () => {
  let progress = startPage(newProgress(), A, dice());
  assert.deepEqual([...progress.round.words].sort(), [...pages[A][0]].sort());
  let rounds = 0;
  while (all.some((w) => !progress.words[w]?.right)) { ({ progress } = playRound(progress, 3, dice(rounds + 2))); assert.ok(++rounds < 12, 'too many rounds'); }
  assert.equal(rounds, 6);
});

test('every round has five words, and only one right answer for each', () => {
  for (let seed = 1; seed <= 30; seed++) {
    let progress = startPage(newProgress(), A, dice(seed));
    for (let n = 0; n < 40; n++) {
      const { words } = progress.round;
      assert.equal(words.length, rules.pairs);
      for (const a of words) for (const b of words) if (a !== b) assert.ok(!clash(a, b), `${a} ${b}`);
      ({ progress } = playRound(progress, 3, dice(seed * 100 + n)));
    }
  }
});

test('mixed rounds put look-alikes together', () => {
  let progress = startPage(newProgress(), A, dice());
  for (let i = 0; i < 6; i++) ({ progress } = playRound(progress));
  const random = dice(5);
  let together = 0;
  for (let i = 0; i < 200; i++) { const words = dealRound(progress, A, random); if (words.filter((w) => words.some((o) => lookAlike(w, o))).length >= 3) together += 1; }
  assert.ok(together > 170, `${together} of 200`);
});

test('missed and slow words come back more often', () => {
  let progress = startPage(newProgress(), A, dice());
  for (let i = 0; i < 7; i++) ({ progress } = playRound(progress));
  progress = { ...progress, round: null, words: { ...progress.words, gas: { ...progress.words.gas, again: 2 }, ax: { ...progress.words.ax, times: [12, 12, 12] }, jam: { ...progress.words.jam, times: [3, 3, 3] } } };
  const random = dice(3), times = {};
  for (let i = 0; i < 1000; i++) for (const w of dealRound(progress, A, random)) times[w] = (times[w] || 0) + 1;
  assert.ok(times.gas > times.jam * 1.5, `gas ${times.gas}, jam ${times.jam}`);
  assert.ok(times.ax > 100);
  for (const w of all) assert.ok(times[w] > 20, `${w} ${times[w]}`); // nothing disappears
});

test('a missed word needs two clean tries in later rounds', () => {
  let progress = startPage(newProgress(), A, dice());
  progress = answer(progress, 'cat', false, 2, DAY);
  progress = answer(progress, 'cat', true, 2, DAY); // helped, so it does not count
  assert.equal(progress.words.cat.again, 2);
  const again = () => { progress = { ...progress, round: { words: ['cat', 'can', 'cab'], done: [], missed: [], seconds: 0 } }; progress = answer(progress, 'cat', true, 2, DAY); };
  again(); assert.equal(progress.words.cat.again, 1);
  again(); assert.equal(progress.words.cat.again, 0);
});

test('five words earn a star, and five stars a minute of fireworks', () => {
  let progress = startPage(newProgress(), A, dice()), earned = 0, words = 0, stars = 0;
  while (!earned) {
    for (const word of progress.round.words) { progress = answer(progress, word, true, 3, DAY); words += 1; stars += newStar(progress) ? 1 : 0; }
    ({ earned, progress } = finishRound(progress));
    progress = startPage(progress, A, dice(words));
  }
  assert.deepEqual([words, stars, progress.count], [25, 5, 0]);
  assert.deepEqual(starsOf({ count: 13 }), [1, 1, 13 / 5 - 2, 0, 0]);
  progress = answer(progress, progress.round.words[0], false, 3, DAY); // a mistake earns nothing
  assert.equal(progress.count, 0);
  assert.equal(newStar(progress), false);
});

test('learning time saved before there were stars is not lost', () => {
  assert.equal(restore('{"learned":90}').count, 12);
  assert.equal(restore('{"learned":500}').count, 25);
  assert.equal(restore('{"count":7,"learned":90}').count, 7);
  assert.equal(restore('{"count":49}').count, 49); // from when a star took ten words
});

test('the last pair says nothing about speed', () => {
  let progress = startPage(newProgress(), A, dice());
  const [last, ...others] = progress.round.words;
  for (const w of others) progress = answer(progress, w, true, 3, DAY);
  progress = answer(progress, last, true, 1, DAY);
  assert.ok(roundDone(progress));
  assert.deepEqual(progress.words[last].times, []);
  assert.equal(report(progress, A).last.seconds, 3);
});

test('"fastest yet" needs a few rounds first, a better time and no mistakes', () => {
  let progress = startPage(newProgress(), A, dice());
  const result = [5, 4, 3, 3, 2].map((s) => { const r = playRound(progress, s); ({ progress } = r); return r.fastest; });
  assert.deepEqual(result, [false, false, false, false, true]);
  progress = answer(progress, progress.round.words[0], false, 1, DAY);
  assert.equal(playRound(progress, 1).fastest, false);
});

test('the report compares the first day with the latest', () => {
  let progress = startPage(newProgress(), A, dice());
  ({ progress } = playRound(progress, 6, dice(2), '2026-12-28'));
  ({ progress } = playRound(progress, 2, dice(3), '2026-12-30'));
  const r = report(progress, A);
  assert.deepEqual([r.first.day, r.first.seconds, r.last.day, r.last.seconds, r.days], ['2026-12-28', 6, '2026-12-30', 2, 2]);
  assert.equal(r.notYet.length, 18);
  assert.equal(report(newProgress(), A), null);
});

test('progress is saved in the middle of a round, and damaged saves do no harm', () => {
  let progress = answer(startPage(newProgress(), A, dice()), 'cat', true, 3, DAY);
  assert.deepEqual(restore(JSON.stringify(progress)), progress);
  for (const bad of [null, '', '{', '[]', '5', '{"words":{"cat":5},"pages":{"Short a":1},"page":"Short a","round":{"words":["zebra"]}}', '{"page":"constructor","learned":-4}']) {
    const fresh = startPage(restore(bad), A, dice());
    assert.equal(fresh.round.words.length, rules.pairs);
    assert.equal(fresh.count, 0);
  }
});

test('starting over clears the check marks and the place, and keeps what was learned', () => {
  let progress = startPage(newProgress(), A);
  for (const word of progress.round.words) progress = answer(progress, word, true, 2, DAY);
  ({ progress } = finishRound(progress));
  const again = startOver(progress);
  assert.equal(again.page, '');
  assert.equal(again.round, null);
  assert.equal(again.pages[A].rounds, 0);
  assert.deepEqual(again.pages[A].days, progress.pages[A].days);
  assert.deepEqual(again.words, progress.words);
  assert.equal(again.count, progress.count);
});
