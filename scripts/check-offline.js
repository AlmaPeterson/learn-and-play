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
  async progress(b, site) {
    site.version = 2;
    site.slow = true;
    await b.run(`window.seen = []; new MutationObserver(() => { const el = document.getElementById('update'); seen.push(parseInt(el.textContent.replace(/\\D/g, '') || -1)); sessionStorage.seen = JSON.stringify(seen); }).observe(document.getElementById('update'), { childList: true })`);
    await b.press('#update');
    await b.until(`document.querySelector('#update.updating:disabled')?.textContent.startsWith('Updating…')`, 'the button becomes a progress bar');
    await b.until(`parseInt(document.querySelector('#update.updating').style.getPropertyValue('--done')) > 20`, 'the bar fills');
    if (process.env.PICTURE) await b.picture(process.env.PICTURE);
    await b.until(`!window.seen && ${status(READY)}`, 'the new version opens', 300);
    const seen = JSON.parse(await b.run('sessionStorage.seen')).filter((n) => n >= 0);
    assert.ok(seen.length > 20 && seen.every((n, i) => !i || n >= seen[i - 1]) && seen.at(-1) === 100, `goes up to 100: ${seen}`);
    assert.equal(await b.run(`document.getElementById('update').textContent`), 'Check for updates');
  },
  async failedUpdate(b, site) {
    site.version = 2;
    site.broken = true;
    await b.press('#update');
    await b.until(status('did not finish'), 'a failed update says so', 200);
    assert.equal(await b.run(`document.getElementById('update').textContent`), 'Check for updates');
    assert.equal(await b.run(`document.getElementById('update').disabled`), false);
    await b.open();
    await b.until(status(READY), 'and the old version still works');
  },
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
  const site = { version: 1, away: false, slow: false, broken: false };
  const server = await serve(port, {
    folder: '/learn-and-play',
    before: (request, response) => {
      if (site.away) request.socket.destroy();
      if (site.broken && request.url.endsWith('zebra.svg')) { response.writeHead(500).end(); return true; }
      return site.away;
    },
    wait: () => (site.slow ? 20 : 0),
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
