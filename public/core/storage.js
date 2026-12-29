// Everything saved on this iPad. Every key starts with learn-and-play-, because other
// games share the same web address. If saving is not possible, it is kept until the app closes.
const PREFIX = 'learn-and-play-';
const memory = new Map();
// ?test in the address: nothing is read or saved, so real progress is safe.
export const testing = typeof location !== 'undefined' && new URLSearchParams(location.search).has('test');

export function read(key) {
  if (memory.has(key)) return memory.get(key);
  if (testing) return null;
  try { return localStorage.getItem(PREFIX + key); } catch { return null; }
}
export function write(key, value) {
  const text = String(value);
  if (!testing) try { localStorage.setItem(PREFIX + key, text); memory.delete(key); return; } catch { /* keep it in memory */ }
  memory.set(key, text);
}
