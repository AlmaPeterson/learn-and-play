// Saves the whole game on the iPad. The file list in precache.js is made by `npm run build`.
importScripts('precache.js');
const PREFIX = 'learn-and-play-';
const CACHE = PREFIX + self.PRECACHE.version;

self.addEventListener('install', (event) => {
  // All or nothing: if one file fails, the old version stays in use.
  event.waitUntil(saveAll().catch(async (error) => {
    await caches.delete(CACHE);
    throw error;
  }));
});

// Tells the open pages how far it is, for the progress bar.
async function saveAll() {
  const { files } = self.PRECACHE;
  const cache = await caches.open(CACHE);
  const pages = await self.clients.matchAll({ includeUncontrolled: true });
  let saved = 0;
  let told = -1;
  await Promise.all(files.map(async (f) => {
    await cache.add(new Request(f, { cache: 'reload' }));
    saved += 1;
    const percent = Math.floor(saved / files.length * 100);
    if (percent === told) return;
    told = percent;
    for (const page of pages) page.postMessage({ updated: percent });
  }));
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
  return self.PRECACHE.files.filter((f) => !saved.has(new URL(f, self.location).href));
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
  event.respondWith(caches.open(CACHE)
    .then((cache) => cache.match(event.request, { ignoreSearch: true }))
    .then((hit) => hit || fetch(event.request)));
});
