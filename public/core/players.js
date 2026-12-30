// Who plays on this iPad. Names stay on the iPad. No screen code here: that is in players.js of the app.
import { allSaved, readShared, removeAllOf, removeShared, setPlayer, writeOf, writeShared } from './storage.js';

export const animals = ['lion', 'frog', 'elephant', 'penguin', 'rabbit', 'turtle', 'dolphin', 'giraffe', 'squirrel', 'duck'];
export const animalArt = (animal) => (animal === 'penguin' ? 'art/penguin.svg' : `art/animal-${animals.includes(animal) ? animal : animals[0]}.svg`);

export const MAX_NAME = 14;
export const cleanName = (name) => String(name).replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
export function restorePlayers(text) {
  try {
    return JSON.parse(text).filter((p) => p && /^c\d+$/.test(p.id) && cleanName(p.name) && /^[a-z]+$/.test(p.animal)).map(({ id, name, animal }) => ({ id, name: cleanName(name), animal }));
  } catch { return []; }
}
// Ids are never used twice, so a new player cannot get an old player's progress.
export const nextId = (list, last) => `c${Math.max(0, Number(last) || 0, ...list.map((p) => Number(p.id.slice(1)))) + 1}`;

const LIST = 'players', LAST_ID = 'last-player-id', NOW = 'player-now';
export const players = () => restorePlayers(readShared(LIST));
const save = (list) => writeShared(LIST, JSON.stringify(list));

export function addPlayer(name, animal) {
  const list = players();
  const player = { id: nextId(list, readShared(LAST_ID)), name: cleanName(name), animal };
  copyOld(player.id);
  writeShared(LAST_ID, player.id.slice(1));
  save([...list, player]);
  forgetOld();
  return player;
}
export function removePlayer(id) {
  save(players().filter((p) => p.id !== id));
  removeAllOf(id);
}

// From now on, everything read and saved is this player's. Null: nobody is chosen.
export function choosePlayer(player) {
  setPlayer(player?.id || null);
  writeShared(NOW, player?.id || '');
}
// Who was playing when the app closed.
export const lastPlayer = () => players().find((p) => p.id === readShared(NOW)) || null;

// ---- from before every game had players ----
// Coins and progress were shared, and only Level Reading knew who was playing. Its players each get a copy
// of what was shared, so nobody loses anything. If there were none, the first new player gets it.
const SHARED = ['sky', 'turn', 'words-game', 'words-place', 'words-best', 'letters-level', 'letters-place', 'spelling-place', 'sight-place'];
function copyOld(id) {
  for (const key of SHARED) {
    const text = readShared(key);
    if (text !== null) writeOf(id, key, text);
  }
}
function forgetOld() {
  if (allSaved()) [...SHARED, 'open'].forEach(removeShared);
}
// Call once, before anything is read. If the app closes halfway, it starts again the next time.
export function moveOldPlayers() {
  const old = restorePlayers(readShared('reading-children'));
  if (readShared(LIST) !== null || !old.length) return;
  for (const { id } of old) {
    copyOld(id);
    const text = readShared(`reading-${id}`);
    if (text) writeOf(id, 'reading', text);
  }
  writeShared(LAST_ID, nextId(old, readShared('reading-last-id')).slice(1) - 1);
  save(old);
  if (!allSaved()) return;
  forgetOld();
  for (const key of ['reading-children', 'reading-last-id', 'reading-now', ...old.map((p) => `reading-${p.id}`)]) removeShared(key);
}
