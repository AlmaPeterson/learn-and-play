// Plays Letter Pop in a real browser with real touches (needs chromium). Add a folder to save pictures of every game there.
import assert from 'node:assert/strict';
import { newPlayer, openBrowser, sleep } from './browser.js';
import { serve } from './serve.js';

const folder = process.argv[2];
const screens = { 'phone-tall': [390, 780], 'phone-wide': [800, 370], 'ipad-tall': [768, 1024], 'ipad-wide': [1024, 768] };
const all = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const server = await serve(8601);

async function check(name, [width, height], port) {
  const b = await openBrowser(name, 'http://127.0.0.1:8601/', port);
  const shot = (what) => folder && b.picture(`${folder}/${name}-${what}.png`);
  const saved = (code) => b.run(`(() => { const key = Object.keys(localStorage).find((k) => k.endsWith('-pop-game')); const s = JSON.parse(localStorage.getItem(key)); ${code}; localStorage.setItem(key, JSON.stringify(s)); return s; })()`);
  const open = async () => { await b.open(); await b.until(`!document.getElementById('overlay').hidden`, 'the closed app offers the same spot'); await b.press('#overlay-first'); };
  // Taps with a finger where a thing really is, if nothing covers it. Says which letter it was.
  const tapOne = async (right) => {
    for (let i = 0; i < 150; i++) {
      const spot = await b.run(`(() => { const goal = document.querySelector('.pop-target').textContent, stage = document.querySelector('.pop-stage').getBoundingClientRect();
        for (const el of document.querySelectorAll('.pop-thing:not(.found):not(:disabled)')) { const r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
          if ((el.querySelector('b').textContent === goal) === ${right} && x > stage.left + 25 && x < stage.right - 25 && y > stage.top + 25 && y < stage.bottom - 25 && document.elementFromPoint(x, y) === el) return { x, y }; } return null; })()`);
      if (spot) {
        await b.touch('touchStart', [{ ...spot, id: 1 }]);
        await b.touch('touchEnd');
        return;
      }
      await sleep(60);
    }
    throw new Error('a letter cannot be reached');
  };
  const left = () => b.run(`Number(document.querySelector('.pop-left b').textContent)`);
  try {
    await b.size(width, height);
    await b.open();
    await newPlayer(b, 'Test');
    await shot('home');
    await b.run(`[...document.querySelectorAll('.game-card')].find((c) => c.textContent.includes('Letter Pop')).click()`);
    await b.until(`document.querySelectorAll('.pop-set').length === 2`, 'it asks for capital or small letters');
    await shot('sets');
    await b.press(name.endsWith('tall') ? '.pop-set' : '.pop-set:last-child');
    for (const game of ['balloons', 'corn', 'fish', 'stars', 'eggs']) {
      await b.until(`!!document.querySelector('.pop-stage.${game}:not(.over)')`, `${game}`);
      assert.ok(await b.run(`document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('header button, header .pop-goal')].every((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0; })`), `${game}: the top fits`);
      await tapOne(false);
      assert.equal(await left(), 7, 'a wrong letter costs nothing');
      assert.equal(await b.run(`document.querySelectorAll('.pop-thing.missed').length`), 1, 'the wrong letter goes dim');
      if (game === 'balloons') {
        assert.ok(await b.run(`!!document.querySelector('.pop-stage.resting')`), 'a wrong letter starts a short rest');
        await tapOne(true);
        assert.equal(await left(), 7, 'nothing can be tapped during the rest');
      }
      await b.until(`!document.querySelector('.pop-stage.resting')`, 'the rest ends');
      await b.run(`document.querySelector('.pop-thing.missed').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))`);
      assert.ok(await b.run(`!document.querySelector('.pop-stage.resting')`), 'nothing happens when it is tapped again');
      for (let n = 1; n <= 7; n++) {
        await tapOne(true);
        await b.until(`document.querySelector('.pop-left b').textContent === '${7 - n}'`, `${game}: ${7 - n} left`, 20);
        if (n === 4) await shot(game);
        if (n === 3 && game === 'fish') { // closing the app in the middle loses nothing
          await open();
          await b.until(`!!document.querySelector('.pop-stage.fish')`, 'and goes back to the fish');
          assert.equal(await left(), 4);
          assert.equal(await b.run(`document.querySelectorAll('.pop-thing.missed').length`), 1, 'the wrong letter is still dim');
        }
      }
      // A disabled button can still feel a finger. Those taps must not count in the next game, which is ready already.
      await b.run(`document.querySelectorAll('.pop-thing').forEach((el) => el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })))`);
      const ready = await saved('');
      assert.deepEqual(ready[ready.set].place.tapped, [], `${game}: taps after the end do not count in the next game`);
      await sleep(350);
      await shot(`${game}-end`);
    }
    await b.until(`!document.getElementById('overlay').hidden`, 'a finished letter is celebrated');
    await shot('done');
    const first = await saved('');
    assert.equal(first[first.set].done.length, 1);
    await b.press('#overlay-first');
    await b.until(`document.querySelector('.pop-target').textContent.toUpperCase() === 'B'`, 'and the next letter begins');
    await b.press('.pop-to-letters');
    await b.until(`document.querySelectorAll('.pop-letter').length === 26 && document.querySelectorAll('.pop-letter.done').length === 1`, 'all letters can be picked, and the finished one is marked');
    await shot('letters');
    // The last tap of the last letter.
    await b.press('#quit');
    await saved(`const t = s[s.set], goal = s.set === 'upper' ? 'Z' : 'z'; t.done = ${JSON.stringify(all)}.map((l) => (s.set === 'upper' ? l : l.toLowerCase())).slice(0, 25); t.letter = goal; t.game = 4;
      t.place = { items: Array.from({ length: 11 }, (_, i) => (i < 7 ? goal : s.set === 'upper' ? 'ABDG'[i - 7] : 'abdg'[i - 7])), tapped: [0, 1, 2, 3, 4, 5] }`);
    await b.run(`[...document.querySelectorAll('.game-card')].find((c) => c.textContent.includes('Letter Pop')).click()`);
    await b.press('#keep-going');
    await tapOne(true);
    await b.until(`!!document.querySelector('.pop-party')`, 'the letters have a party');
    await b.until(`document.querySelectorAll('.pop-dancer.in').length > 12`, 'they fly in one by one', 250);
    await shot('party');
    await b.until(`document.querySelector('.pop-hooray').style.visibility === ''`, 'all 26 are there', 300);
    await sleep(900);
    assert.equal(await b.run(`document.querySelectorAll('.pop-dancer.in').length`), 26);
    await b.press('.pop-dancer');
    await shot('party-end');
    await b.press('.pop-hooray');
    await b.until(`document.getElementById('overlay-title').textContent === 'You found them all!' && !document.getElementById('overlay').hidden`, 'finishing everything is celebrated');
    const end = await saved('');
    assert.equal(end.upper.laps + end.lower.laps, 1);
    assert.deepEqual(b.errors, [], 'errors on the page');
  } finally { await b.close(); }
}

// Every screen plays at the same time.
const results = await Promise.allSettled(Object.entries(screens).map(([name, size], i) => check(name, size, 9441 + i)));
for (const { reason } of results) if (reason) { console.error(`✗ ${reason.stack}`); process.exitCode = 1; }
server.closeAllConnections();
server.close();
