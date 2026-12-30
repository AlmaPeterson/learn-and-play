// Presses buttons the way children do, with fingers in a real browser (needs chromium).
import assert from 'node:assert/strict';
import { newPlayer, openBrowser, sleep } from './browser.js';
import { serve } from './serve.js';

const server = await serve(8591);
const b = await openBrowser('press', 'http://127.0.0.1:8591/?test', 8592);
const at = (what) => b.run(`(() => { const r = document.querySelector(${JSON.stringify(what)}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, right: r.right, bottom: r.bottom }; })()`);
const count = async (what) => b.run(`window.clicks = 0; window.counted?.removeEventListener('click', window.counter); window.counter = () => { clicks += 1; }; window.counted = document.querySelector(${JSON.stringify(what)}); counted.addEventListener('click', counter); 0`);
async function finger(what, { hold = 50, slide = [0, 0] } = {}) {
  const { x, y } = await at(what);
  await b.touch('touchStart', [{ x, y, id: 1 }]);
  await sleep(hold);
  const steps = slide[0] || slide[1] ? 5 : 0;
  for (let i = 1; i <= steps; i++) await b.touch('touchMove', [{ x: x + slide[0] * i / steps, y: y + slide[1] * i / steps, id: 1 }]);
  await b.touch('touchEnd');
  await sleep(700); // long enough for a second click to show up
}
async function presses(what, how, times, text) {
  await count(what);
  await finger(what, how);
  assert.equal(await b.run('clicks'), times, text);
  console.log(`✓ ${text}`);
}
const fresh = async () => { await b.open(); await newPlayer(b, 'Test'); await b.until(`document.querySelector('.game-card')`, 'the home screen is open'); };
const card = '.game-card:nth-child(2)'; // Word Match

try {
  await b.size(1024, 768);
  await fresh();
  await presses(card, {}, 1, 'a tap on a game counts once');
  await b.until(`!document.getElementById('play').hidden`, 'and opens it');
  await presses('.category', {}, 1, 'a tap on a category counts once');
  await b.until(`!document.getElementById('board').hidden`, 'and starts it');
  await presses('#left .tile', {}, 1, 'a tap on a tile counts once');
  assert.ok(await b.run(`!!document.querySelector('#left .tile.selected')`));
  await presses('#left .tile', { hold: 1500 }, 1, 'a long press on a tile counts once');
  assert.ok(await b.run(`!document.querySelector('#left .tile.selected')`), 'and lets go of it again');
  await presses('#left .tile', { hold: 900, slide: [12, 5] }, 1, 'a long press that wobbles counts once');
  assert.ok(await b.run(`!!document.querySelector('#left .tile.selected')`));
  await presses('#left .tile', { slide: [200, 0] }, 0, 'dragging a tile is not a press');
  await presses('#quit', { slide: [150, 200] }, 0, 'sliding far away from Home does nothing');
  const quit = await at('#quit');
  await presses('#quit', { hold: 800, slide: [0, quit.bottom - quit.y + 12] }, 1, 'sliding just off Home still counts');
  await b.until(`!document.getElementById('home').hidden`, 'and goes home');
  await fresh();
  await presses(card, { hold: 2000 }, 1, 'a long press on a game counts once');
  await b.until(`!document.getElementById('play').hidden`, 'and opens it');
  await count('#quit');
  const { x, y } = await at('#quit');
  await b.touch('touchStart', [{ x: 500, y: 760, id: 1 }]);
  await b.touch('touchStart', [{ x: 500, y: 760, id: 1 }, { x, y, id: 2 }]);
  await sleep(100);
  await b.touch('touchEnd'); // lifts both: the test tool cannot lift only one
  await sleep(700);
  assert.equal(await b.run('clicks'), 1, 'a press counts with another finger on the screen');
  console.log('✓ a press counts with another finger on the screen');
  await b.size(390, 500);
  await fresh();
  await presses(card, { slide: [0, -150] }, 0, 'scrolling the home screen does not open a game');
  assert.deepEqual(b.errors.filter((e) => !/Failed to load|ERR_/.test(e)), [], 'errors on the page');
} catch (error) {
  console.error(`✗ ${error.message}`);
  process.exitCode = 1;
} finally {
  server.closeAllConnections();
  server.close();
  await b.close();
}
