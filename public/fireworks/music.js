// The firework songs, and what each is doing at every moment, so pops can play along. No sound here.
// The first song, the overture, is written out here and must match scripts/make_song.py: the speed, and the chords
// of each bar. The others are recordings. Their beats and chords are in beats.js, from scripts/cut_songs.py.
import { recorded } from './beats.js';

export const BEAT = 60 / 98; // seconds
const PULSE = BEAT / 4; // chains pop on these

// Notes as steps above C. Each bar has 4 beats, shared by its chords.
const EB = [3, 7, 10], FM = [5, 8, 0], AB = [8, 0, 3], BB = [10, 2, 5], CM = [0, 3, 7], OPEN = [5, 0];
const theme = [[EB], [EB], [FM], [EB]];
const finale = [[EB], [EB], [FM, BB], [EB, CM], [AB, BB], [EB]];
const higher = (bars) => bars.map((bar) => bar.map((chord) => chord.map((n) => (n + 2) % 12)));
const bars = [[BB], ...theme, ...theme, ...finale, [OPEN], ...higher([...theme, ...finale])];

function overtureChord(beat) {
  const bar = bars[Math.floor(beat / 4)];
  if (!bar) return bars.at(-1)[0]; // the last chord rings on
  return bar[Math.floor((beat % 4) / (4 / bar.length))];
}

// When the recording's cannons fire.
const shots = [0, 2, 4, 6, 8, 11, 12, 14, 16, 18, 20, 21, 22];
export const cannons = new Set([...shots.map((b) => 36 + b), 60, ...shots.map((b) => 80 + b)]);

// ---- the songs to pick from ----
// timeOf(beat) and beatOf(place) go between beats and seconds. parts: chains pop on this many moments in each beat.
// gold: is it a big beat? cheer: what a pop on a gold beat says. Only the overture has cannons, a tune to show as stars,
// and the ball and drum, with more coins for a pop on the beat (the owner's choice, decision 045).
const overture = {
  id: 'overture', name: 'Cannon Song', mark: '🎆', file: 'finale', parts: BEAT / PULSE, cheer: 'Cannon!', tuned: true, drum: true,
  timeOf: (beat) => beat * BEAT, beatOf: (place) => place / BEAT, chordOf: overtureChord, gold: (beat) => cannons.has(beat),
};
function recording(id, name, mark, parts) {
  const { beats, chords, gold } = recorded[id];
  const last = beats.length - 1;
  // Before the first beat and after the last one, the beat goes on at the same speed.
  const from = (i) => Math.max(0, Math.min(last - 1, i));
  const timeOf = (beat) => { const i = from(Math.floor(beat)); return beats[i] + (beat - i) * (beats[i + 1] - beats[i]); };
  const beatOf = (place) => { const i = from(beats.findLastIndex((at) => at <= place)); return i + (place - beats[i]) / (beats[i + 1] - beats[i]); };
  return { id, name, mark, file: id, parts, cheer: 'Big beat!', timeOf, beatOf, chordOf: (beat) => chords[Math.min(last, Math.floor(beat))], gold: (beat) => beat >= 0 && beat % gold === 0 };
}
export const songs = [overture,
  recording('all-that-i-am', 'All That I Am', '💛', 6), recording('integrity', 'Integrity in Me', '🧭', 4),
  recording('little-light', 'This Little Light of Mine', '🕯️', 8), recording('battle', 'The Battle Is the Lord’s', '🛡️', 4),
  recording('keep-me-worthy', 'Keep Me Worthy of Forever', '🌹', 6), recording('steady', 'Steady in the Storm', '⛈️', 4),
  recording('nebuchadnezzar', 'Nebuchadnezzar Falls', '👑', 4), recording('i-give-my-all', 'I Give My All', '🎁', 4)];

let now = overture; // the song that everything below is about
export const songNow = () => now;
export function useSong(id) { now = songs.find((s) => s.id === id) ?? overture; }

export const chordAt = (place) => now.chordOf(Math.max(0, now.beatOf(place)));

// A note that fits the song now. Higher steps climb the chord, then come back down.
export function noteFor(place, step) {
  const chord = chordAt(place);
  const keys = [];
  for (let key = 70; key <= 94; key++) if (chord.includes(key % 12)) keys.push(key);
  const turn = 2 * (keys.length - 1);
  const at = step % turn;
  return keys[Math.min(at, turn - at)];
}

// Seconds to wait, at least this long, so that something happens in time with the song.
export const waitForPulse = (place, atLeast) => now.timeOf(Math.ceil(now.beatOf(place + atLeast) * now.parts - 1e-6) / now.parts) - place;

// The tune, as [note, beats]. 0 is a rest. The same lines are in make_song.py.
const run = (...keys) => keys.map((key) => [key, 0.25]);
const gallop = (key) => [[0, 0.25], [key, 0.125], [key, 0.125]];
const CALL = [...gallop(70), ...run(75, 77, 79, 77, 75, 77), [79, 0.5], [75, 0.5], [75, 1]];
const ANSWER = [...gallop(72), ...run(77, 79, 77, 72, 68, 72, 77, 72, 68, 72), [77, 1]];
const REPLY = [...gallop(70), ...run(75, 77, 75, 70, 67, 70, 75, 70, 67, 70), [75, 1]];
const CLIMB = run(72, 74, 75, 77, 75, 74, 72, 75, 74, 75, 77, 79, 80, 79, 77, 74);
const END = [[75, 1], [75, 0.5], [79, 0.5], [87, 2]];
const RISE = run(58, 60, 62, 63, 65, 67, 68, 70, 72, 74, 75, 77, 79, 80, 82);
export const lines = { CALL, ANSWER, REPLY, CLIMB, END };
const themeLines = [CALL, CALL, ANSWER, REPLY], finaleLines = [CALL, CALL, ANSWER, REPLY, CLIMB, END];

// Every note of the tune: { at, beats, key }, with main for the long note that ends a line.
export const tune = [];
function addLines(start, list, shift = 0) {
  list.forEach((line, i) => {
    let at = start + i * 4;
    const longest = Math.max(...line.map(([, beats]) => beats));
    for (const [key, beats] of line) {
      const main = beats === longest && beats >= 1 && at + beats === start + i * 4 + 4;
      if (key) tune.push({ at, beats, key: key + shift, main });
      at += beats;
    }
  });
}
addLines(0, [RISE]);
addLines(4, themeLines);
addLines(20, themeLines);
addLines(36, finaleLines);
addLines(64, themeLines, 2);
addLines(80, finaleLines, 2);

// The notes to show now: from one beat before they sound until they have faded.
// age is in beats: below 0 it is still coming.
export const SHOW_AHEAD = 1;
export function notesAt(place) {
  if (!now.tuned) return [];
  const beat = place / BEAT;
  return tune.filter((n) => n.at - beat <= SHOW_AHEAD && beat - n.at < n.beats + 0.75)
    .map((n) => ({ ...n, age: beat - n.at, left: 1 - Math.max(0, beat - n.at) / (n.beats + 0.75) }));
}

// How bright a window in the town is, 0 to 1. The drums light different windows on every beat.
export function windowLight(place, building, row) {
  const at = now.beatOf(place), beat = Math.floor(at);
  const mix = Math.sin(beat * 12.9 + building * 78.2 + row * 37.7) * 43758.5;
  if (mix - Math.floor(mix) > (beat % 2 ? 0.6 : 0.4)) return 0; // more on the snare drum
  return 1 - 0.7 * (at - beat);
}

// How close to a beat a pop must be to earn more, in seconds. Beats are 0.6 seconds apart or more,
// so with much more than this, tapping without listening would nearly always count.
export const beatRules = { early: 0.12, late: 0.15 };
// The beat that a pop now is in time with, or null.
export function beatNow(place) {
  const beat = Math.round(now.beatOf(place)) + 0, off = place - now.timeOf(beat); // + 0 turns -0 into 0
  return off >= -beatRules.early && off <= beatRules.late ? beat : null;
}

// The next beat to hear, and the seconds until it. After the last one, the song starts again.
export function nextBeat(place, length) {
  const beat = Math.max(0, Math.ceil(now.beatOf(place) - 1e-6)), at = now.timeOf(beat);
  return at < length ? { beat, wait: Math.max(0, at - place) } : { beat: 0, wait: length - place + now.timeOf(0) };
}

// The steady beat to look at. high: the ball, from 0 on the drum to 1 at the top. It lands on every beat.
// size: how much everything bumps, 1 on the beat. gold: the closest beat is a big one.
// song: "How to play" always shows the overture's beat, because no song is playing yet.
const RISE_TIME = 0.12, SETTLE = 0.2; // seconds
export function beatAt(place, song = now) {
  const beats = song.beatOf(place), before = Math.floor(beats), part = beats - before;
  const since = place - song.timeOf(before), left = song.timeOf(before + 1) - place;
  const size = Math.max(0, 1 - since / SETTLE, left < RISE_TIME ? (1 - left / RISE_TIME) ** 2 : 0);
  return { high: 4 * part * (1 - part), size, gold: song.gold(Math.round(beats)) };
}
