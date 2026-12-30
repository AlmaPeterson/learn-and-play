// Plays Level Reading in a real browser (needs chromium). Four parts run at the same time, each with its own browser.
// Run: npm run check. Add a folder to save pictures of the screens: npm run check -- FOLDER
import assert from 'node:assert/strict';
import { openBrowser, sleep } from './browser.js';
import { serve } from './serve.js';

const folder = process.argv[2];
const shown = (id) => `!document.getElementById('${id}').hidden`;
const text = (part) => `document.body.innerText.includes(${JSON.stringify(part)})`;
const saved = (key) => `JSON.parse(localStorage.getItem('learn-and-play-${key}'))`;
const wordsLeft = `[...document.querySelectorAll('#left .tile:not(.done)')].map((t) => t.textContent)`;
const pictureOf = (word) => `#right .tile[aria-label="Picture: ${word}"]`;

const openGame = async (b) => { await b.press('.game-card:last-child'); await b.until(text('Who is playing?'), 'the game asks who is playing'); };
const head = (b, label) => b.run(`[...document.querySelectorAll('#play header button')].find((el) => el.textContent === '${label}').click()`);
const pick = (b, label) => b.run(`[...document.querySelectorAll('.page')].find((el) => el.textContent.startsWith('${label}')).click()`);
async function newChild(b, name) {
  await b.press('.child-card.add');
  await b.run(`document.getElementById('new-name').value = ${JSON.stringify(name)}`);
  await b.press('.new-player .big');
  await b.until(text('Pick what to read'), `${name} can pick a page`);
}
const match = (b, word, pic = word) => b.run(`(() => { [...document.querySelectorAll('#left .tile')].find((t) => t.textContent === '${word}').click(); document.querySelector('${pictureOf(pic)}').click(); })()`);

const parts = {
  async play(b) {
    await b.size(1024, 768);
    await b.open();
    await openGame(b);
    await newChild(b, 'Test <b>One</b>'); // 14 letters at most, and never read as code
    await pick(b, 'Short a');
    await b.until(`${wordsLeft}.length === 5`, 'a round has five words');
    assert.deepEqual((await b.run(wordsLeft)).sort(), ['bat', 'cat', 'hat', 'mat', 'rat']);
    await match(b, 'cat', 'hat');
    await b.until(`${text('Listen, and try again!')} && ${wordsLeft}.length === 5`, 'a mistake only says try again');
    const lit = `[...document.querySelectorAll('.heard .now')].map((e) => e.textContent).join('')`;
    // Every change is written down, because the letters of the whole word go by quickly.
    await b.run(`(() => { window.seen = []; const look = () => { const now = ${lit}; if (now && now !== window.seen.at(-1)) window.seen.push(now); }; look(); new MutationObserver(look).observe(document.getElementById('left'), { subtree: true, childList: true, attributes: true }); })()`);
    for (const part of ['c', 'a', 't', 'cat']) {
      await b.until(`${lit} === '${part}' && document.getElementById('play').inert`, `"${part}" lights up while the rest waits`);
      if (folder && part !== 't') await b.picture(`${folder}/listen-${part}.png`);
    }
    assert.deepEqual(await b.run('window.seen'), ['c', 'a', 't', 'c', 'ca', 'cat'], 'the whole word lights up from the first letter to the last');
    // A real press on Home does nothing meanwhile.
    const home = await b.run(`(() => { const r = document.getElementById('quit').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()`);
    await b.mouse('mousePressed', ...home); await b.mouse('mouseReleased', ...home);
    assert.ok(await b.run(shown('play')), 'Home must wait');
    await b.until(`!document.getElementById('play').inert && !document.querySelector('.listening, .heard, .sounds') && ${wordsLeft}.includes('cat')`, 'then the child can go on');
    // Dragging works too.
    const [from, to] = await b.run(`[[...document.querySelectorAll('#left .tile')].find((t) => t.textContent === 'cat'), document.querySelector('${pictureOf('cat')}')].map((t) => { const r = t.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })`);
    await b.mouse('mousePressed', ...from);
    for (let i = 1; i <= 8; i++) await b.mouse('mouseMoved', from[0] + ((to[0] - from[0]) * i) / 8, from[1] + ((to[1] - from[1]) * i) / 8);
    await b.mouse('mouseReleased', ...to);
    await b.until(`${wordsLeft}.length === 4 && ${text('Yes, cat!')}`, 'dragging a word to its picture matches it');
    assert.equal(await b.run(`${saved('sky')}.coins`), 1);
    await b.open(); // closed in the middle of a round
    await b.until(`${text('Level Reading')} && ${text('Test <b>One</b: Short a')}`, 'after closing, it says whose game to go back to');
    await b.press('#overlay-first');
    await b.until(`${wordsLeft}.length === 4`, 'the matched word is still matched');
    for (const word of await b.run(wordsLeft)) await match(b, word);
    await b.until(`${wordsLeft}.length === 5 && ${wordsLeft}.includes('can')`, 'the next words follow');
    await head(b, 'Levels');
    await pick(b, 'Short o');
    await b.until(`${wordsLeft}.sort().join() === 'cop,hop,mop,pop,top'`, 'short o can be picked');
    await head(b, 'Levels');
    await pick(b, 'Short i');
    await b.until(`${wordsLeft}.sort().join() === 'big,dig,fig,pig,wig' && [...document.querySelectorAll('#right img')].every((i) => i.naturalWidth > 0)`, 'short i can be picked');
    await head(b, 'Levels');
    await pick(b, 'Short u');
    await b.until(`${wordsLeft}.sort().join() === 'bug,hug,jug,mug,rug' && [...document.querySelectorAll('#right img')].every((i) => i.naturalWidth > 0)`, 'short u can be picked');
    await head(b, 'Levels');
    await pick(b, 'Short e');
    await b.until(`${wordsLeft}.sort().join() === 'bed,hen,men,pen,ten' && [...document.querySelectorAll('#right img')].every((i) => i.naturalWidth > 0)`, 'short e can be picked');
    await head(b, 'Levels');
    await pick(b, 'ck, qu');
    await b.until(`${wordsLeft}.sort().join() === 'back,duck,lock,rock,sock' && [...document.querySelectorAll('#right img')].every((i) => i.naturalWidth > 0)`, 'ck and qu can be picked');
    await head(b, 'Levels');
    await pick(b, 'sh, th, ch, wh');
    await b.until(`${wordsLeft}.sort().join() === 'shed,shell,ship,shop,shut' && [...document.querySelectorAll('#right img')].every((i) => i.naturalWidth > 0)`, 'sh, th, ch and wh can be picked');
    for (const [page, first] of [['Blends with l and s', 'block,clock,flag,plug,plum'], ['Blends with r', 'crab,crib,drum,frog,truck']]) {
      await head(b, 'Levels');
      await pick(b, page);
      await b.until(`${wordsLeft}.sort().join() === '${first}' && [...document.querySelectorAll('#right img')].every((i) => i.naturalWidth > 0)`, `${page} can be picked`);
    }
    await head(b, 'Levels');
    await pick(b, 'All mixed');
    await b.until(`${wordsLeft}.length === 5 && ${text('Level 1 mixed')}`, 'and all mixed');
    await b.press('#quit');
    await openGame(b); // always asks who, so a child does not play as another
    await head(b, 'For grown-ups');
    await b.until(`${text('Short a')} && ${text('Missed lately: cat')}`, 'the grown-up page shows the missed word');
    await b.press('.remove');
    assert.ok(await b.run(saved('reading-c1')), 'one tap must not erase');
    await b.press('.remove');
    assert.equal(await b.run(`localStorage.getItem('learn-and-play-reading-c1')`), '');
    await head(b, 'Back');
    await newChild(b, 'Two');
    assert.equal(await b.run(`${saved('reading-children')}[0].id`), 'c2');
    // The other games are not disturbed by this one's screens.
    for (let i = 1; i <= 4; i++) {
      await b.press('#quit');
      await b.press(`.game-card:nth-child(${i})`);
      await sleep(250);
      assert.equal(await b.run(`document.getElementById('reading').hidden && !document.querySelector('#reading-bar, #status .head-button')`), true, `game ${i}`);
    }
    console.log('✓ play: the other games open as before');
  },

  async reward(b) {
    await b.size(1024, 768);
    await b.open();
    await openGame(b);
    await newChild(b, 'Pat');
    await pick(b, 'Short a');
    await sleep(200);
    // Nearly five stars, with one word left. Two levels of another game are saved too.
    await b.run(`(() => { const p = ${saved('reading-c1')}; p.count = 24; p.round = { words: ['can', 'fan', 'pan', 'van', 'man'], done: ['can', 'fan', 'pan', 'van'], missed: [], seconds: 9 }; localStorage.setItem('learn-and-play-reading-c1', JSON.stringify(p)); })()`);
    await b.open();
    await b.press('#overlay-first');
    await b.until(`${wordsLeft}.length === 1`, 'one word to go');
    assert.equal(await b.run(`document.querySelectorAll('.reading-star.full').length`), 4);
    await sleep(400);
    await match(b, 'man');
    await b.until(`${text('You got a star!')} && document.querySelectorAll('.reading-star.full').length === 5`, 'the fifth word earns the fifth star');
    await b.until(text('You earned 1 minute of fireworks!'), 'five stars earn a minute of fireworks');
    if (folder) await b.picture(`${folder}/reward.png`);
    assert.equal(await b.run(`${saved('sky')}.minutes`), 1);
    assert.equal(await b.run(`${saved('sky')}.steps`), 0); // not counted as a level toward the other games' minute
    await b.press('#overlay-first');
    await b.until(`${shown('shop')} && ${text('Firework shop')}`, 'the shop opens');
    await b.press('#shop-play');
    await b.until(shown('show'), 'the fireworks open');
    for (let i = 0; i < 25; i++) { const [x, y] = [100 + (i * 137) % 820, 150 + (i * 91) % 420]; await b.mouse('mousePressed', x, y); await b.mouse('mouseReleased', x, y); await sleep(50); }
    await b.press('#stop'); await b.press('#stop');
    await b.until(text('Great fireworks!'), 'they can be stopped');
    await sleep(1100);
    await b.press('#overlay-first');
    await b.until(`${shown('play')} && ${wordsLeft}.length === 5 && ${text('Pat: Short a')}`, 'then the same child is back to reading');
    assert.equal(await b.run(`${saved('sky')}.minutes`), 0);
    assert.equal(await b.run(`${saved('reading-c1')}.count`), 0);
    assert.equal(await b.run(`document.querySelectorAll('.reading-star.full').length`), 0);
  },

  async offline(b, site) {
    await b.size(768, 1024);
    await b.open();
    await b.until(text('Ready to play without internet'), 'it is saved for offline', 150);
    await openGame(b);
    await newChild(b, 'Sal');
    await pick(b, 'Short o');
    await sleep(200);
    await match(b, 'mop');
    site.version = 2;
    await b.press('#quit');
    await b.until(shown('update'), 'home again');
    await b.press('#update');
    await b.until(text('New version'), 'the update arrives', 150);
    site.stop();
    await sleep(200);
    await b.open();
    await b.until(`${text('New version')} && !!document.querySelector('.game-card')`, 'with the website gone, it opens');
    await openGame(b);
    await b.press('.child-card'); await pick(b, 'Short o');
    await b.until(`${wordsLeft}.length === 4 && [...document.querySelectorAll('#right img')].every((i) => i.naturalWidth > 0)`, 'the child, the round and its pictures are there');
    assert.ok(await b.run(`Promise.all(['voice/word-mop.mp3', 'voice/sound-o.mp3', 'fireworks/audio/finale.mp3', 'art/reading/doll.svg'].map((f) => fetch(f))).then((all) => all.every((r) => r.ok))`));
    console.log('✓ offline: voice, song and pictures work with the website gone');
    b.errors.length = 0; // the failed update checks above
  },

  async sizes(b) {
    const screens = [['ipad', 1024, 768], ['ipad-up', 768, 1024], ['phone', 390, 844], ['phone-side', 844, 390]];
    const shots = async (name) => { for (const [size, width, height] of screens) { await b.size(width, height); await sleep(250); if (folder) await b.picture(`${folder}/${name}-${size}.png`);
      // Only the list may be longer than the screen. Nothing is cut off at the sides, and every game shows on the home screen.
      const cut = await b.run(`[...document.querySelectorAll('button, img, input, h2')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < 0 || r.right > innerWidth + 1 || (e.matches('.game-card') && r.bottom > innerHeight)); }).map((e) => e.textContent || e.src || e.id)`);
      assert.deepEqual(cut, [], `${name} on ${size}`);
      if (await b.run(`(() => { const r = document.getElementById('reading'); return !r.hidden && r.scrollWidth > r.clientWidth + 1; })()`)) throw new Error(`${name} is too wide on ${size}`); } console.log(`✓ sizes: ${name} fits on every size`); };
    await b.open();
    await shots('home');
    await openGame(b);
    await b.press('.child-card.add'); await shots('new'); await head(b, 'Back');
    await newChild(b, 'Alexandria Joy');
    await shots('levels');
    await pick(b, 'Short o');
    await b.run(`(() => { const p = ${saved('reading-c1')}; p.count = 13; localStorage.setItem('learn-and-play-reading-c1', JSON.stringify(p)); })()`);
    await head(b, 'Levels'); await pick(b, 'Short o');
    for (const [name, width, height] of screens) {
      await b.size(width, height);
      await sleep(400);
      const problems = await b.run(`(() => {
        const bad = [], box = (e) => e.getBoundingClientRect();
        for (const e of document.querySelectorAll('#play button, #play img, #reading-bar, #coins, #title')) { if (e.closest('[hidden]')) continue; const r = box(e); if (r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.width < 20 || r.height < 16) bad.push((e.id || e.textContent || e.src) + ' ' + JSON.stringify(r)); }
        for (const t of document.querySelectorAll('#left .tile')) if (t.scrollWidth > t.clientWidth + 1 || box(t).height < 44) bad.push('tight ' + t.textContent);
        if (document.documentElement.scrollWidth > innerWidth) bad.push('wider than the screen');
        return bad; })()`);
      if (folder) await b.picture(`${folder}/play-${name}.png`);
      assert.deepEqual(problems, [], name);
      console.log(`✓ sizes: everything fits on ${name}`);
    }
    await b.press('#quit'); await openGame(b); await shots('who');
    await head(b, 'For grown-ups'); await shots('report');
  },
};

const done = await Promise.all(Object.entries(parts).map(async ([name, part], i) => {
  const [port, debug] = [8451 + i, 8471 + i];
  const site = { version: 1 };
  const server = await serve(port, {
    folder: '/learn-and-play', // the app is in a folder of the website, not at its top
    change: (path, body) => (site.version === 1 ? body
      : path === '/precache.js' ? String(body).replace(/"version": "/, '"version": "new')
        : path === '/index.html' ? String(body).replace('Some pictures', 'New version. Some pictures') : body),
  });
  site.stop = () => { server.closeAllConnections(); server.close(); };
  const b = await openBrowser(name, `http://127.0.0.1:${port}/learn-and-play/`, debug);
  let timer;
  try {
    await Promise.race([part(b, site), new Promise((_, no) => { timer = setTimeout(() => no(new Error('took too long')), 50000); })]);
    assert.deepEqual(b.errors, [], 'errors on the page');
    return true;
  } catch (error) { console.error(`✗ ${name}: ${error.message}`); return false; } finally {
    clearTimeout(timer);
    site.stop();
    await b.close();
  }
}));
process.exit(done.every(Boolean) ? 0 : 1);
