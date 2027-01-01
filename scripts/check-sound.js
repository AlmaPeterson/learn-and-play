// Checks going back into a game, starting over, the sound buttons, the music and what comes back in the fireworks, in a real
// browser (needs chromium). Add a folder to save pictures of the screens there: node scripts/check-sound.js FOLDER
import assert from 'node:assert/strict';
import { newPlayer, openBrowser, sleep } from './browser.js';
import { serve } from './serve.js';

const folder = process.argv[2];
const screens = { 'phone-tall': [390, 780], 'phone-wide': [800, 370], 'ipad-tall': [768, 1024], 'ipad-wide': [1024, 768] };
const PORT = 8621, home = `http://127.0.0.1:${PORT}/`;
const shown = (id) => `!document.getElementById('${id}').hidden`;
const server = await serve(PORT);
// Remembers the player and the volume of everything, to listen in.
const spy = `(() => { window.players = []; const Old = window.Audio; window.Audio = function () { const a = new Old(); window.players.push(a); return a; };
  window.gains = []; const make = AudioContext.prototype.createGain; AudioContext.prototype.createGain = function () { const g = make.call(this); window.gains.push(g); return g; }; })()`;

async function check(name, [width, height], port) {
  const b = await openBrowser(name, home, port);
  const shot = (what) => folder && b.picture(`${folder}/${name}-${what}.png`);
  const card = (text) => b.run(`[...document.querySelectorAll('.game-card')].find((c) => c.textContent.includes('${text}')).click()`);
  const pick = (what, text) => b.run(`[...document.querySelectorAll('${what}')].find((c) => c.textContent.includes('${text}')).click()`);
  // Everything in the top row is on the screen, and nothing covers anything else.
  const tidy = async (where, what) => assert.equal(await b.run(`(() => { const all = [...document.querySelectorAll('${where}')].filter((e) => e.offsetWidth).map((e) => [e.id || e.className || e.textContent, e.getBoundingClientRect()]), bad = [];
    for (const [n, r] of all) if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1) bad.push(n + ' is off the screen');
    all.forEach(([n, r], i) => all.slice(i + 1).forEach(([m, q]) => { if (r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1) bad.push(n + ' covers ' + m); })); return bad.join(); })()`), '', `${name}: ${what}`);
  const top = '#quit, #to-categories, #play .head-button, #health, #count, #title, #coins, #music, #mute, .pop-target, .pop-left, .pop-marks span, #word-dots, #progress, #reading-bar';
  const match = () => b.run(`(() => { const t = document.querySelector('#left .tile:not(.done)'); t.click(); const p = [...document.querySelectorAll('#right .tile')].find((p) => p.getAttribute('aria-label') === 'Picture: ' + t.textContent); p.click(); })()`);
  try {
    await b.size(width, height);
    await b.open();
    await b.run(spy);
    await shot('who');
    await newPlayer(b, 'Test');
    await tidy('#home h1, #player, #music, #mute, .game-card', 'home');

    // ---- going back in ----
    await card('Word Match');
    await b.until(`document.querySelectorAll('.category').length === 31 && ${shown('picker-top')} === false`, 'a new game has nothing to keep or start over');
    await pick('.category', 'Food');
    await match(); await match();
    await b.until(`document.querySelectorAll('#left .tile.done').length === 2`, 'two matched');
    await tidy(top, 'Word Match');
    await shot('word-match');
    await b.press('#quit');
    await card('Word Match');
    await b.until(`document.getElementById('overlay').hidden && document.getElementById('keep-going')?.textContent === 'Keep going: Food'`, 'going back in shows the categories, without a question');
    await shot('categories');
    await pick('.category', 'Colors');
    await match();
    await b.press('#to-categories');
    await b.until(`[...document.querySelectorAll('.category small')].map((s) => s.textContent).sort().join() === '1 of 10,2 of 10'`, 'both are kept');
    await pick('.category', 'Food');
    await b.until(`document.querySelectorAll('#left .tile.done').length === 2`, 'and go on where they were');
    await b.press('#quit');
    await card('Word Match');
    await b.press('#keep-going');
    await b.until(`document.getElementById('title').textContent.includes('Food') && document.querySelectorAll('#left .tile.done').length === 2`, 'so does the button');
    await b.press('#to-categories');
    await b.press('#start-over');
    await shot('start-over');
    await b.press('#overlay-first');
    await b.until(`!!document.getElementById('keep-going')`, 'starting over asks first');
    await b.press('#start-over'); await b.press('#overlay-second');
    await b.until(`!document.querySelector('.category small') && !${shown('picker-top')}`, 'then everything is new');
    await b.press('#quit');

    await card('Letter Pop');
    await b.press('.pop-set');
    await b.until(`!!document.querySelector('.pop-stage')`, 'Letter Pop begins');
    await tidy(top, 'Letter Pop');
    await shot('pop');
    await b.press('#quit');
    await card('Letter Pop');
    await b.until(`document.querySelectorAll('.pop-letter').length === 26 && document.getElementById('keep-going').textContent === 'Keep going: Letter A'`, 'the letters are shown');
    await shot('pop-letters');
    await b.press('#keep-going');
    await b.until(`!!document.querySelector('.pop-stage') && !${shown('picker-top')}`, 'and it goes on');
    await b.press('#quit');

    await card('Victory Spelling');
    await b.press('.victory-page');
    await b.until(shown('spell'), 'a page begins');
    await tidy(top, 'Victory Spelling');
    await shot('victory');
    await b.press('#quit');
    await card('Victory Spelling');
    await b.until(`${shown('reading')} && !!document.getElementById('keep-going')`, 'the pages are shown');
    await shot('victory-pages');
    await b.press('#start-over'); await b.press('#overlay-second');
    await b.until(`!${shown('picker-top')} && ${shown('reading')}`, 'the book starts over');
    await b.press('#quit');

    await card('Level Reading');
    await b.press('.page:not(:disabled)');
    await match();
    await tidy(top, 'Level Reading');
    await b.press('#quit');
    await card('Level Reading');
    await b.until(`!!document.getElementById('keep-going')`, 'the levels are shown');
    await shot('reading-levels');
    await b.press('#keep-going');
    await b.until(`document.querySelectorAll('#left .tile.done').length === 1`, 'and the round goes on');

    // ---- music and mute ----
    await b.press('#music');
    await b.until(`document.querySelectorAll('#music-songs .song').length === 10`, 'nine songs, or none');
    await shot('music');
    assert.equal(await b.run(`(() => { const r = document.getElementById('music-done').getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; })()`), true, 'Done is on the screen');
    await pick('#music-songs .song', 'Little Light');
    await b.press('#music-done');
    await b.until(`players[0] && !players[0].paused && players[0].currentTime > 0.5 && players[0].loop`, 'the song plays');
    await b.run(`window.soft = gains.find((g) => Math.abs(g.gain.value - 0.06) < 0.001)`);
    assert.ok(await b.run(`!!soft`), 'quietly');
    await match();
    await b.until(`soft.gain.value < 0.03`, 'softer while a word is said');
    await b.until(`soft.gain.value > 0.055`, 'and then back');
    await b.press('#mute');
    await b.until(`document.getElementById('mute').textContent === '🔇' && gains.some((g) => g.gain.value === 0 && g.numberOfInputs)`, 'mute turns everything off');
    await shot('muted');
    await b.press('#quit');
    await b.until(`!players[0].paused && document.getElementById('mute').textContent === '🔇' && !!document.querySelector('#home #mute')`, 'also on the home screen');
    await shot('home');
    await b.press('#player');
    await b.until(`players[0].paused`, 'music stops when the player changes');
    await shot('who-again');
    await b.press('.child-card:not(.add)');
    await b.until(`!players[0].paused`, 'and comes back with them');

    // ---- fireworks ----
    await b.run(`(() => { const key = Object.keys(localStorage).find((k) => k.endsWith('-sky')); const s = JSON.parse(localStorage.getItem(key)); s.coins = 600; s.minutes = 1; localStorage.setItem(key, JSON.stringify(s)); })()`);
    await b.open();
    await b.run(spy);
    await b.until(`document.getElementById('mute').textContent === '🔇'`, 'mute is remembered');
    await b.press('.child-card:not(.add)');
    await b.press('#to-show');
    await b.until(shown('shop'), 'the shop');
    await tidy('#shop h1, #shop-coins, #mute', 'the shop');
    await b.run(`document.getElementById('upgrades').scrollIntoView()`);
    await shot('shop');
    await b.press('#up-back');
    await b.until(`document.getElementById('shop-result').textContent.includes('comes back once')`, 'they come back can be bought');
    assert.ok(await b.run(`!players.length || players[0].paused`), 'no background music here');
    await b.press('#shop-play');
    await b.until(shown('show'), 'the fireworks');
    await sleep(600);
    await tidy('#sky-time, #sky-zone, #mute, #stop', 'the bar above the fireworks');
    await shot('show');
    assert.deepEqual(b.errors, []);
  } finally { await b.close(); }
}

const results = await Promise.allSettled(Object.entries(screens).map(([name, size], i) => check(name, size, 9461 + i)));
const failed = results.filter((r) => r.status === 'rejected');
for (const { reason } of failed) console.error(reason);
console.log(failed.length ? `${failed.length} of ${results.length} screens failed` : 'Everything works.');
process.exit(failed.length ? 1 : 0);
