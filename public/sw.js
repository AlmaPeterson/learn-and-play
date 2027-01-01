// Saves the whole game on the iPad. The file list in precache.js, with a fingerprint of each file, is made by `npm run build`.
importScripts('precache.js');
const PREFIX = 'learn-and-play-';
const CACHE = PREFIX + self.PRECACHE.version;
const FILES = Object.keys(self.PRECACHE.files);

self.addEventListener('install', (event) => {
  // All or nothing: if one file fails, the old version stays in use.
  event.waitUntil(saveAll().catch(async (error) => {
    await caches.delete(CACHE);
    throw error;
  }));
});

// Copies the files that did not change from the version before, and downloads only the rest.
// Tells the open pages how far it is, for the progress bar.
async function saveAll() {
  const cache = await caches.open(CACHE);
  const pages = await self.clients.matchAll({ includeUncontrolled: true });
  let saved = 0;
  let told = -1;
  const oneMore = () => {
    saved += 1;
    const percent = Math.floor(saved / FILES.length * 100);
    if (percent === told) return;
    told = percent;
    for (const page of pages) page.postMessage({ updated: percent });
  };
  const changed = await copyUnchanged(cache, oneMore);
  // A dozen at a time, and a few tries for each: there are thousands of recordings, and one lost file would lose them all.
  const next = async () => {
    for (let f = changed.pop(); f; f = changed.pop()) {
      await download(cache, f);
      oneMore();
    }
  };
  await Promise.all(Array.from({ length: 12 }, next));
}

async function download(cache, file, tries = 3) {
  try {
    await cache.add(new Request(file, { cache: 'reload' }));
  } catch (error) {
    if (tries === 1) throw error;
    await new Promise((r) => { setTimeout(r, 1000); });
    await download(cache, file, tries - 1);
  }
}

// Gives the files that still have to be downloaded.
async function copyUnchanged(cache, copied) {
  const names = (await caches.keys()).filter((k) => k.startsWith(PREFIX) && k !== CACHE);
  const before = await Promise.all(names.map((k) => caches.open(k)));
  const left = [...FILES];
  const changed = [];
  const next = async () => {
    for (let f = left.pop(); f; f = left.pop()) {
      if (await copy(f, before, cache).catch(() => false)) copied();
      else changed.push(f);
    }
  };
  await Promise.all(Array.from({ length: 20 }, next)); // twenty at a time
  return changed;
}

// Looks at what is really saved, so an old or damaged copy is never kept.
async function copy(file, before, cache) {
  for (const old of before) {
    const hit = await old.match(file);
    if (!hit || await fingerprint(await hit.clone().arrayBuffer()) !== self.PRECACHE.files[file]) continue;
    await cache.put(file, hit);
    return true;
  }
  return false;
}

// The same as fingerprint() in scripts/make-precache.js.
async function fingerprint(body) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', body));
  return [...bytes.slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Sent when someone taps the update button.
self.addEventListener('message', (event) => {
  if (event.data === 'use-new-version') self.skipWaiting();
  if (event.data === 'check-files') event.waitUntil(checkFiles(event.ports[0]));
});

// A browser can delete saved files. Answers how many are missing, gets them again, then answers how many still are.
async function checkFiles(port) {
  const missing = await missingFiles();
  port.postMessage({ missing: missing.length, done: !missing.length });
  if (!missing.length) return;
  repairing ||= repair(missing).catch(() => {}).finally(() => { repairing = null; });
  await repairing;
  port.postMessage({ missing: (await missingFiles()).length, done: true });
}
let repairing = null;

async function missingFiles() {
  const saved = new Set((await (await caches.open(CACHE)).keys()).map((request) => request.url));
  return FILES.filter((f) => !saved.has(new URL(f, self.location).href));
}

async function repair(missing) {
  // Never mix two versions. If the website has a newer one, the update brings every file.
  const list = await (await fetch('precache.js', { cache: 'no-store' })).text();
  if (!list.includes(`"version": "${self.PRECACHE.version}"`)) return;
  const cache = await caches.open(CACHE);
  const next = async () => {
    for (let f = missing.pop(); f; f = missing.pop()) await cache.add(new Request(f, { cache: 'reload' })).catch(() => {});
  };
  await Promise.all(Array.from({ length: 6 }, next)); // six at a time
}

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(
      keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // Without ?test and the like. ignoreSearch would do the same, but it looks through all the thousands of files each time.
  const file = new URL(event.request.url);
  file.search = '';
  event.respondWith(caches.open(CACHE)
    .then((cache) => cache.match(file.href))
    .then((hit) => hit || fetch(event.request)));
});
