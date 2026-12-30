// Everything saved on this iPad. Every key starts with learn-and-play-, because other
// games share the same web address. If saving is not possible, it is kept until the app closes.
// Each player has their own copy of everything: read() and write() are for whoever is playing now.
const PREFIX = 'learn-and-play-';
const memory = new Map();
// ?test in the address: nothing is read or saved, so real progress is safe.
export const testing = typeof location !== 'undefined' && new URLSearchParams(location.search).has('test');

// ---- for everyone together: only the list of players needs this ----
export function readShared(key) {
  if (memory.has(key)) return memory.get(key);
  if (testing) return null;
  try { return localStorage.getItem(PREFIX + key); } catch { return null; }
}
export function writeShared(key, value) {
  const text = String(value);
  if (!testing) try { localStorage.setItem(PREFIX + key, text); memory.delete(key); return; } catch { /* keep it in memory */ }
  memory.set(key, text);
}
export function removeShared(key) {
  memory.delete(key);
  if (!testing) try { localStorage.removeItem(PREFIX + key); } catch { /* nothing was saved */ }
}
// Is everything really saved, and not only kept until the app closes?
export const allSaved = () => memory.size === 0;

// ---- for one player ----
let player = null; // an id such as c1, or null while nobody is chosen
export const setPlayer = (id) => { player = id; };
export const readOf = (id, key) => readShared(`${id}-${key}`);
export const writeOf = (id, key, value) => writeShared(`${id}-${key}`, value);
export const read = (key) => (player ? readOf(player, key) : null);
export const write = (key, value) => { if (player) writeOf(player, key, value); };
export function removeAllOf(id) {
  const mine = (key) => key.startsWith(`${id}-`);
  let keys = [...memory.keys()];
  if (!testing) try {
    keys = keys.concat(Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i))
      .filter((key) => key.startsWith(PREFIX)).map((key) => key.slice(PREFIX.length)));
  } catch { /* nothing was saved */ }
  keys.filter(mine).forEach(removeShared);
}
