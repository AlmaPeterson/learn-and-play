// Plays the firework song that was picked (see music.js), and the firework sounds, made in code.
import { getAudio } from '../core/feedback.js';
import { nextBeat, noteFor, songNow, waitForPulse } from './music.js';
import { lastPart } from './part.js';

const SONG_VOLUME = 0.18; // about half as loud to the ear as the 0.55 it was at first
const TURN = 66.87; // seconds of music in a turn of one minute, with the finale
const MOST = 3; // minutes of a song to hold at once. Each takes about 24 MB of memory. Longer turns repeat them
let recording = null; // promise of { buffer, from }: the decoded song, or its end, and how far into the song that begins
let recorded = null; // which song and how many minutes. Only one is kept
let song = null; // { out, source, audio, from, skipped, length, starts } once playing. starts: where in the song the recording begins
let wanted = 0; // changes when the song is stopped, so a late download does not start it
let noise = null;

function hiss(audio) {
  if (noise?.sampleRate === audio.sampleRate) return noise;
  noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return noise;
}

function note(audio, out, key, from, length, wave, volume) {
  if (!key) return;
  const tone = audio.createOscillator();
  const gain = audio.createGain();
  tone.type = wave;
  tone.frequency.value = 440 * 2 ** ((key - 69) / 12);
  gain.gain.setValueAtTime(0, from);
  gain.gain.linearRampToValueAtTime(volume, from + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, from + length);
  tone.connect(gain).connect(out);
  tone.start(from);
  tone.stop(from + length + 0.02);
}

// minutes: how long the turn will be.
export function loadSong(minutes = 1) {
  const audio = getAudio();
  if (!audio) return Promise.resolve(null);
  const { file } = songNow();
  const most = Math.min(MOST, Math.max(1, minutes));
  const wants = `${file} ${most}`;
  if (recorded === wants && recording) return recording;
  recorded = wants;
  recording = fetch(new URL(`audio/${file}.mp3`, import.meta.url))
    .then((response) => { if (!response.ok) throw new Error('no song'); return response.arrayBuffer(); })
    // Older iPads only support the callback form of decodeAudioData.
    .then((whole) => lastPart(whole, TURN + (most - 1) * 60))
    .then(({ data, from }) => new Promise((resolve, reject) => { audio.decodeAudioData(data, (buffer) => resolve({ buffer, from }), reject); }))
    .catch(() => { if (recorded === wants) recording = null; return null; }); // play on without it, and try again next time
  return recording;
}

// The last chord lands with the finale: the music starts partway into the song, so that it ends on time. A song that is
// shorter than the turn repeats. loop: it goes on until it is stopped. played: seconds of the turn that are already over.
export async function startSong({ delay = 0, loop = false, minutes = 1, played = 0 } = {}) {
  stopSong();
  const mine = wanted;
  const audio = getAudio();
  const asked = audio?.currentTime;
  const loaded = await loadSong(minutes);
  if (!loaded || mine !== wanted) return;
  const { buffer, from: starts } = loaded;
  const source = audio.createBufferSource();
  const out = audio.createGain();
  source.buffer = buffer;
  const length = TURN + (minutes - 1) * 60 - played;
  source.loop = loop || length > buffer.duration;
  source.connect(out).connect(audio.destination);
  const from = Math.max(audio.currentTime, asked + delay);
  const skipped = loop ? 0 : (buffer.duration - (length % buffer.duration)) % buffer.duration; // also right when partly played
  // Starting in the middle of a song is softer.
  out.gain.setValueAtTime(starts || skipped > 0.1 ? 0 : SONG_VOLUME, from);
  out.gain.linearRampToValueAtTime(SONG_VOLUME, from + 0.5);
  source.start(from, skipped);
  if (!loop) source.stop(from + length);
  song = { out, source, audio, from, skipped, length: buffer.duration, starts };
}

// How many seconds into the recording we are, or null if it is not playing.
function songPlace() {
  if (!song || song.audio.currentTime < song.from) return null;
  return song.starts + ((song.skipped + song.audio.currentTime - song.from) % song.length);
}

// Seconds until an explosion should happen, to be in time with the song. Without the song, just the usual wait.
export function inTime(usual, atLeast = usual) {
  const place = songPlace();
  return place === null ? usual : waitForPulse(place, atLeast);
}

const NOTE_VOLUME = 0.11; // for the notes that pops play
// Where the song is as we hear it. Speakers are a little behind, wireless ones more, if the iPad can tell us.
export function heardPlace() {
  const place = songPlace();
  return place === null ? null : place - (song.audio.outputLatency || song.audio.baseLatency || 0);
}

const DRUM_VOLUME = 0.2; // for the drum that the ball lands on
const DRUM_AHEAD = 0.2; // seconds. Set up early, so a slow screen does not make the drum late.
// Called for every frame while the ball bounces. Uses the song's own clock, so they stay together.
export function keepBeat() {
  const place = songPlace();
  if (place === null) return;
  const { audio, out } = song;
  const { beat, wait } = nextBeat(place, song.length);
  const at = audio.currentTime + wait;
  if (wait > DRUM_AHEAD || at < (song.drummed ?? 0) + 0.05) return; // too soon, or already set up
  song.drummed = at;
  const big = songNow().gold(beat);
  // Through the song's own volume, so the drum fades out with it.
  drum(audio, out, at, big ? 260 : 340, big ? 0.4 : 0.16, DRUM_VOLUME * (big ? 1.1 : 1) / SONG_VOLUME);
}

// A tone that falls quickly in pitch sounds like a drum. Not too low, or small speakers lose it.
function drum(audio, out, from, pitch, length, volume) {
  const tone = audio.createOscillator();
  const gain = audio.createGain();
  tone.type = 'triangle';
  tone.frequency.setValueAtTime(pitch, from);
  tone.frequency.exponentialRampToValueAtTime(pitch / 2, from + length * 0.7);
  gain.gain.setValueAtTime(0, from);
  gain.gain.linearRampToValueAtTime(volume, from + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.001, from + length);
  tone.connect(gain).connect(out);
  tone.start(from);
  tone.stop(from + length + 0.02);
}

let lastNote = 0, together = 0;
// Something popped: play a note that fits the song. Each one in a chain climbs higher.
// strong: tapped on the beat.
export function popNote(step, chained, strong = false) {
  const place = songPlace();
  if (place === null) return coin(chained);
  const { audio } = song;
  const now = audio.currentTime;
  together = now - lastNote < 0.05 ? together + 1 : 0;
  if (together > 2) return; // three notes at once are enough
  lastNote = now;
  const key = noteFor(place, step);
  note(audio, audio.destination, key, now, 0.5, 'triangle', NOTE_VOLUME);
  note(audio, audio.destination, key + 12, now, 0.3, 'sine', NOTE_VOLUME * 0.3);
  if (strong) for (const higher of [4, 7]) note(audio, audio.destination, noteFor(place, step + higher), now + 0.02 * higher, 0.6, 'triangle', NOTE_VOLUME * 0.7);
}

export function stopSong() {
  wanted += 1;
  if (!song) return;
  const { out, source, audio } = song;
  song = null;
  out.gain.setTargetAtTime(0, audio.currentTime, 0.12);
  try { source.stop(audio.currentTime + 0.7); } catch { /* already finished */ }
}

// The show waits while the game is off screen, so the song waits too.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (song) (document.hidden ? song.audio.suspend() : song.audio.resume())?.catch(() => {});
  });
}

let lastBoom = 0;
export function boom(size = 1) {
  const audio = getAudio();
  if (!audio || audio.currentTime - lastBoom < 0.09) return; // many at once would only be a roar
  lastBoom = audio.currentTime;
  const now = audio.currentTime;
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  source.buffer = hiss(audio);
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1400, now);
  filter.frequency.exponentialRampToValueAtTime(120, now + 0.5);
  gain.gain.setValueAtTime(0.24 * size, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start(now, Math.random() * 0.2, 0.75);
}

let lastCoin = 0;
export function coin(big = false) {
  const audio = getAudio();
  if (!audio || audio.currentTime - lastCoin < 0.06) return;
  lastCoin = audio.currentTime;
  note(audio, audio.destination, big ? 88 : 83, lastCoin, 0.1, 'triangle', 0.16);
  note(audio, audio.destination, big ? 95 : 88, lastCoin + 0.07, 0.25, 'triangle', 0.16);
}

let lastWhoosh = 0;
// Rushing air that rises as something fast comes near. The usual fast things share one every few seconds,
// because constant whooshing would not be noticed. big: the zooming rocket, which always has one.
export function whoosh(big = false) {
  const audio = getAudio();
  if (!audio || (!big && audio.currentTime - lastWhoosh < 5)) return;
  const now = lastWhoosh = audio.currentTime;
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  source.buffer = hiss(audio);
  source.loop = true;
  filter.type = 'bandpass';
  filter.Q.value = 2;
  filter.frequency.setValueAtTime(300, now);
  filter.frequency.exponentialRampToValueAtTime(2200, now + 1);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(big ? 0.16 : 0.07, now + 0.9);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start(now);
  source.stop(now + 1.45);
}
