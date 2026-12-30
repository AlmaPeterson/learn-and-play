// Loses saved files in a real browser (needs chromium) and checks that they come back. Each part has its own browser.
import assert from 'node:assert/strict';
import { openBrowser, sleep } from './browser.js';
import { serve } from './serve.js';

const status = (part) => `document.getElementById('offline').textContent.includes(${JSON.stringify(part)})`;
const READY = 'Ready to play without internet', NOT_READY = 'Some files are not saved yet';
const saved = `caches.keys().then((all) => Promise.all(all.map((k) => caches.open(k).then((c) => c.keys())))).then((lists) => lists.flat().length)`;
const listed = `fetch('precache.js', { cache: 'no-store' }).then((r) => r.text()).then((t) => new Function('self', t + ';return self.PRECACHE.files.length')({}))`;
const lose = `caches.keys().then(async (all) => { const c = await caches.open(all[0]); for (const r of await c.keys()) if (r.url.includes('/art/letters/')) await c.delete(r); })`;
const loseAll = `caches.keys().then((all) => Promise.all(all.map((k) => caches.delete(k))))`;
const picturesWork = `Promise.all(['ant', 'lion', 'zebra'].map((a) => fetch('art/letters/' + a + '.svg').then((r) => r.ok))).then((all) => all.every(Boolean)).catch(() => false)`;

async function comesBack(b, site, how) {
  const all = await b.run(listed);
  await b.run(how);
  assert.ok(await b.run(saved) < all, 'files are lost');
  await b.open();
  await b.until(`${saved}.then((n) => n === ${all})`, 'the lost files are saved again', 200);
  await b.until(status(READY), 'then it says ready');
  site.stop();
  await sleep(200);
  await b.open();
  await b.until(status(READY), 'still ready with the website gone');
  assert.ok(await b.run(picturesWork), 'pictures without internet');
}

const parts = {
  some: (b, site) => comesBack(b, site, lose),
  everything: (b, site) => comesBack(b, site, loseAll),
  async noInternet(b, site) {
    await b.run(lose);
    site.away = true;
    await b.open();
    await b.until(status(NOT_READY), 'without internet it does not say ready');
    site.away = false;
    await b.run(`window.dispatchEvent(new Event('online'))`);
    await b.until(status(READY), 'when the internet is back, it gets the files without opening again', 200);
    assert.ok(await b.run(picturesWork));
  },
  async newVersion(b, site) {
    const before = await b.run(saved);
    await b.run(lose);
    site.version = 2;
    await b.open();
    await b.until(status(NOT_READY), 'files of a newer version are not mixed in');
    await b.until(`document.getElementById('update').textContent.includes('Update ready')`, 'the update is offered', 200);
    await b.press('#update');
    await b.until(`${saved}.then((n) => n === ${before})`, 'the update brings every file', 200);
    await b.until(status(READY), 'then it says ready');
  },
};

const done = await Promise.all(Object.entries(parts).map(async ([name, part], i) => {
  const [port, debug] = [8551 + i, 8571 + i];
  const site = { version: 1, away: false };
  const server = await serve(port, {
    folder: '/learn-and-play',
    before: (request) => { if (site.away) request.socket.destroy(); return site.away; },
    change: (path, body) => (site.version === 2 && path === '/precache.js' ? String(body).replace(/"version": "/, '"version": "new') : body),
  });
  site.stop = () => { server.closeAllConnections(); server.close(); };
  const b = await openBrowser(name, `http://127.0.0.1:${port}/learn-and-play/`, debug);
  let timer;
  try {
    await Promise.race([(async () => {
      await b.open();
      await b.until(status(READY), 'it is saved for offline', 200);
      await part(b, site);
    })(), new Promise((_, no) => { timer = setTimeout(() => no(new Error('took too long')), 50000); })]);
    assert.deepEqual(b.errors.filter((e) => !/Failed to load|ERR_/.test(e)), [], 'errors on the page');
    return true;
  } catch (error) { console.error(`✗ ${name}: ${error.message}`); return false; } finally {
    clearTimeout(timer);
    site.stop();
    await b.close();
  }
}));
process.exit(done.every(Boolean) ? 0 : 1);
