// Makes mistakes on purpose in a real browser (needs chromium): none can be made twice, and nobody gets stuck.
import assert from 'node:assert/strict';
import { newPlayer, openBrowser, sleep } from './browser.js';
import { serve } from './serve.js';

const folder = process.argv[2];
const server = await serve(8603);
const open = async (b, name) => {
  await b.size(1024, 768);
  await b.open();
  await newPlayer(b, 'Test');
  await b.run(`[...document.querySelectorAll('.game-card')].find((c) => c.textContent.includes('${name}')).click()`);
};

async function matching(b) {
  await open(b, 'Level Reading');
  await b.until(`!!document.querySelector('.page:not(:disabled)')`, 'a page can be picked');
  await b.press('.page:not(:disabled)');
  await b.until(`document.querySelectorAll('#left .tile').length > 1`, 'the round begins');
  const word = await b.run(`document.querySelector('#left .tile').textContent`);
  const left = `document.querySelector('#left .tile')`;
  const wrong = `[...document.querySelectorAll('#right .tile')].find((t) => t.getAttribute('aria-label') !== 'Picture: ${word}')`;
  const right = `[...document.querySelectorAll('#right .tile')].find((t) => t.getAttribute('aria-label') === 'Picture: ${word}')`;
  await b.run(`${left}.click(); ${wrong}.click()`);
  assert.ok(await b.run(`${wrong}.classList.contains('wrong')`), 'the first time it is a mistake');
  await b.until(`!document.getElementById('play').classList.contains('listening') && !document.querySelector('.wrong')`, 'the word was sounded out', 150);
  await b.run(`${left}.click()`);
  assert.equal(await b.run(`document.querySelectorAll('.tile.tried').length`), 1, 'the wrong picture is dim');
  if (folder) { await sleep(300); await b.picture(`${folder}/mistakes-matching.png`); }
  await b.run(`${wrong}.click()`);
  assert.ok(await b.run(`!document.querySelector('.wrong, .listening') && ${left}.classList.contains('selected')`), 'the second time nothing happens');
  // Dragging it there does nothing either.
  const [from, to] = await b.run(`[${left}, ${wrong}].map((t) => { const r = t.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, id: 1 }; })`);
  await b.touch('touchStart', [from]);
  await b.touch('touchMove', [{ ...from, x: from.x + 40 }]);
  await b.touch('touchMove', [to]);
  await b.touch('touchEnd');
  assert.ok(await b.run(`!document.querySelector('.wrong, .listening, .tile.tried')`), 'also when it is dragged');
  await sleep(150);
  await b.run(`if (!${left}.classList.contains('selected')) ${left}.click(); ${right}.click()`);
  assert.ok(await b.run(`${left}.classList.contains('done')`), 'the right one still works');
}

async function sentences(b) {
  await open(b, 'Sight Words');
  await b.until(`document.querySelectorAll('.sentence-row').length === 3`, 'the sentences are shown');
  await b.run(`document.querySelector('.sight-word').click()`);
  for (let i = 0; i < 3 && !await b.run(`!!document.querySelector('.sentence-row.wrong')`); i++) { // one of the first two is wrong
    await b.run(`document.querySelectorAll('.sentence-row')[${i}].click()`);
    if (await b.run(`!!document.querySelector('.sentence-row.done')`)) return console.log('✓ the first try was right, so there is no mistake to repeat');
  }
  await sleep(800);
  await b.run(`document.querySelector('.sight-word').click()`);
  assert.equal(await b.run(`document.querySelectorAll('.sentence-row.tried').length`), 1, 'the wrong sentence is dim');
  await b.run(`document.querySelector('.sentence-row.tried').click()`);
  assert.ok(await b.run(`!document.querySelector('.sentence-row.wrong') && !!document.querySelector('.sight-word.selected')`), 'nothing happens');
}

async function spelling(b) {
  await open(b, 'Special Sounds Spelling');
  await b.press('#spell-button');
  const made = new Set();
  for (let turn = 0; turn < 300; turn++) {
    // Always a wrong letter for the first open place, if one is left.
    const did = await b.run(`(() => { const slots = [...document.querySelectorAll('.slot')], open = slots.findIndex((s) => !s.querySelector('.letter'));
      if (document.querySelector('.letter.wrong')) return 'wait';
      if (open < 0) return 'done';
      const may = [...document.querySelectorAll('#tray .letter:not(.tried)')];
      if (!may.length) return 'stuck';
      (may.find((l) => l.textContent !== slots[open].dataset.letter) || may[0]).click();
      return slots.flatMap((s, i) => { const l = s.querySelector('.letter.wrong'); return l ? [i + l.textContent] : []; }); })()`);
    assert.notEqual(did, 'stuck');
    if (did === 'done') { assert.ok(made.size > 1); return console.log(`✓ spelling: ${made.size} different mistakes, none twice, and then the word`); }
    if (did === 'wait') { await sleep(100); continue; }
    for (const mistake of did) { assert.ok(!made.has(mistake), `${mistake} twice`); made.add(mistake); }
    if (did.length && folder && made.size < 9) { await sleep(1000); await b.picture(`${folder}/mistakes-spelling.png`); }
  }
  throw new Error('the word was never finished');
}

const results = await Promise.allSettled([matching, sentences, spelling].map(async (play, i) => {
  const b = await openBrowser(play.name, 'http://127.0.0.1:8603/', 9471 + i);
  try { await play(b); assert.deepEqual(b.errors, [], 'errors on the page'); } finally { await b.close(); }
}));
for (const { reason } of results) if (reason) { console.error(`✗ ${reason.stack}`); process.exitCode = 1; }
server.closeAllConnections();
server.close();
