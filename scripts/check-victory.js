// Plays Victory Spelling, and the end of Word Match, in a real browser (needs chromium). Four screens run at the same time.
// Add a folder to save pictures of the screens there: node scripts/check-victory.js FOLDER
import assert from 'node:assert/strict';
import { newPlayer, openBrowser, sleep } from './browser.js';
import { serve } from './serve.js';

const folder = process.argv[2];
const screens = { 'phone-tall': [390, 780], 'phone-wide': [800, 370], 'ipad-tall': [768, 1024], 'ipad-wide': [1024, 768] };
const PORT = 8603, home = `http://127.0.0.1:${PORT}/`;
const shown = (id) => `!document.getElementById('${id}').hidden`;
const server = await serve(PORT);

async function check(name, [width, height], port) {
  const b = await openBrowser(name, home, port);
  const shot = (what) => folder && b.picture(`${folder}/${name}-${what}.png`);
  const change = (key, code) => b.run(`(() => { const key = Object.keys(localStorage).find((k) => k.endsWith('-${key}')); const s = JSON.parse(localStorage.getItem(key)); ${code}; localStorage.setItem(key, JSON.stringify(s)); })()`);
  const comeBack = async () => { await b.open(); await b.until(shown('overlay'), 'the closed app offers the same spot'); await b.press('#overlay-first'); };
  const card = (text) => b.run(`[...document.querySelectorAll('.game-card')].find((c) => c.textContent.includes('${text}')).click()`);
  const inside = (what) => b.run(`(() => { const out = [...document.querySelectorAll('${what}')].map((e) => [e.className, e.getBoundingClientRect()]).filter(([, r]) => r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1).map(([c, r]) => [c, Math.round(r.left), Math.round(r.right), Math.round(r.top), Math.round(r.bottom)].join(' ')); return out.join('; '); })()`);
  const word = () => b.run(`document.getElementById('whole-word').textContent`);
  const spellIt = async () => {
    const text = await word();
    await b.press('#spell-button');
    for (const letter of text) await b.run(`[...document.querySelectorAll('#tray .letter')].find((l) => l.textContent === '${letter}').click()`);
  };
  try {
    await b.size(width, height);
    await b.open();
    await newPlayer(b, 'Test');
    assert.equal(await inside('.game-card, .game-card *'), '', 'every game is on the screen');
    assert.equal(await b.run(`[...document.querySelectorAll('.game-card b')].filter((t) => t.scrollWidth > t.parentElement.clientWidth).map((t) => t.textContent).join()`), '', 'the names fit their cards');
    await shot('home');
    await card('Victory Spelling');
    await b.until(`document.querySelectorAll('.victory-page').length === 52`, 'every page of the book can be picked');
    await shot('pages');
    await b.press('.victory-page');
    for (let n = 1; n <= 5; n++) {
      await b.until(`!!document.getElementById('whole-word') && document.getElementById('word-dots').textContent.startsWith('${'⭐'.repeat(n - 1)}☆')`, `word ${n}`);
      if (n === 3) { await comeBack(); await b.until(`document.getElementById('word-dots')?.textContent.startsWith('⭐⭐☆')`, 'closing the app keeps the place'); }
      await spellIt();
    }
    await b.until(shown('overlay'), 'five words are celebrated');
    await shot('five');
    // The hardest screens to fit: the longest words, and the longest sentences.
    const found = await b.run(`import('./games/victory/pages.js').then(({ pages }) => { const all = pages.flatMap(({ id, words }) => words.map((w, at) => ({ id, at, ...w })));
      const most = (list, by) => [...list].sort((x, y) => by(y) - by(x))[0];
      return [most(all, (w) => w.word.length), most(all.filter((w) => w.art), (w) => w.word.length), most(all.filter((w) => w.sentence), (w) => w.sentence.length), all.find((w) => w.word.length === 8 && w.sentence)]; })`);
    for (const { id, at, word: text } of found) {
      await change('victory-place', `s.page = '${id}'; s.at['${id}'] = ${at}`);
      await comeBack();
      await b.until(`document.getElementById('whole-word')?.textContent === '${text}'`, `${text} is shown`);
      await sleep(200);
      assert.equal(await inside('#whole-word, #spell-picture, #spell-button'), '', `${text} fits`);
      await shot(`look-${text}`);
      await b.press('#spell-button');
      assert.equal(await inside('.slot, .letter, #spell-picture, #spell-button'), '', `the letters of ${text} fit`);
      const small = await b.run(`Math.min(...[...document.querySelectorAll('#tray .letter')].map((l) => l.offsetWidth))`);
      assert.ok(small >= 36, `letters of ${text} are ${small} wide`);
      assert.ok(await b.run(`document.querySelector('.slot').offsetWidth`) >= 30, `the places for ${text} can be seen`);
      await shot(`spell-${text}`);
    }
    await b.press('#quit');

    // Word Match, with every category but one finished.
    await card('Word Match');
    await b.until(`document.querySelectorAll('.category').length === 31`, 'there are 31 categories');
    assert.equal(await b.run(`[...document.querySelectorAll('.category')].filter((c) => c.scrollWidth > c.clientWidth + 1).map((c) => c.textContent).join()`), '', 'names fit their cards');
    await b.until(`[...document.querySelectorAll('.category img')].every((i) => i.naturalWidth)`, 'every category has a picture');
    await shot('categories');
    for (const text of ['States', 'Christmas', 'Vegetables']) {
      await b.run(`[...document.querySelectorAll('.category')].find((c) => c.textContent.startsWith('${text}')).click()`);
      await b.until(`document.querySelectorAll('#right img').length === 5 && [...document.querySelectorAll('#right img')].every((i) => i.naturalWidth)`, `${text} has pictures`);
      assert.equal(await b.run(`[...document.querySelectorAll('#left .tile')].filter((t) => t.scrollWidth > t.clientWidth + 1).map((t) => t.textContent).join()`), '', 'words fit');
      await shot(text);
      await b.press('#to-categories');
    }
    await b.run(`import('./games/words/words.js').then(({ levels }) => { const key = Object.keys(localStorage).find((k) => k.endsWith('-words-game')); const s = JSON.parse(localStorage.getItem(key)); s.done = levels.slice(1).map((l) => l.name); s.category = null; localStorage.setItem(key, JSON.stringify(s)); })`);
    await comeBack();
    await b.press('.category:not(.done)');
    for (let n = 0; n < 2; n++) {
      await b.until(`document.querySelectorAll('#left .tile:not(.done)').length === 5`, `round ${n + 1}`);
      await b.run(`(() => { for (const t of document.querySelectorAll('#left .tile')) { t.click(); [...document.querySelectorAll('#right .tile')].find((p) => p.getAttribute('aria-label') === 'Picture: ' + t.textContent).click(); } })()`);
    }
    await b.until(`document.querySelectorAll('.show-friend').length >= 30`, 'the last category starts the trip to space');
    await sleep(2600);
    await shot('space-aboard');
    await b.until(`document.querySelector('.show-number').textContent === '3'`, 'it counts down', 220);
    await sleep(300);
    await shot('space-3');
    await b.until(`!!document.querySelector('.flying')`, 'blast off');
    await sleep(3200);
    await shot('space-fly');
    await b.until(`document.querySelector('.show-end').style.visibility === ''`, 'everyone floats in space', 120);
    await sleep(1500);
    assert.equal(await inside('.show-friend img, .show-end'), '', 'everyone is on the screen');
    await b.press('.show-friend');
    await shot('space');
    await b.press('.show-end');
    await b.until(`${shown('overlay')} && !document.getElementById('words-show')`, 'then the win is celebrated');
    await shot('won');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
}

const results = await Promise.allSettled(Object.entries(screens).map(([name, size], i) => check(name, size, 9431 + i)));
server.stop?.();
const failed = results.filter((r) => r.status === 'rejected');
for (const { reason } of failed) console.error(reason);
console.log(failed.length ? `${failed.length} of ${results.length} screens failed` : 'Everything works.');
process.exit(failed.length ? 1 : 0);
