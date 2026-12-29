import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BEAT, cannons, chordAt, nextRing, noteFor, onBeat, waitForPulse } from '../public/fireworks/music.js';

const at = (beat) => (beat + 0.01) * BEAT;

test('the beat is as fast as the recording', () => {
  const [, speed] = readFileSync(new URL('../scripts/make_song.py', import.meta.url), 'utf8').match(/^BEAT = 60 \/ (\d+)/m);
  assert.equal(BEAT, 60 / speed);
});

test('chords follow the song', () => {
  const same = (beat, chord) => assert.deepEqual([...chordAt(at(beat))].sort(), [...chord].sort(), `beat ${beat}`);
  same(0, [10, 2, 5]); // introduction
  same(4, [3, 7, 10]); // first tune
  same(12, [5, 8, 0]);
  same(44, [5, 8, 0]); // one bar with two chords
  same(46, [10, 2, 5]);
  same(64, [5, 9, 0]); // a step higher
  same(100, [5, 9, 0]); // last bar
  same(108, [5, 9, 0]); // and after it
});

test('every note fits the chord, and a chain climbs', () => {
  for (let beat = 0; beat < 110; beat++) for (let step = 0; step < 40; step++) {
    const key = noteFor(at(beat), step);
    assert.ok(key >= 70 && key <= 94 && chordAt(at(beat)).includes(key % 12));
  }
  const climb = [0, 1, 2, 3, 4].map((step) => noteFor(at(4), step));
  assert.deepEqual(climb, [...climb].sort((a, b) => a - b));
  assert.equal(new Set(climb).size, 5);
});

test('chains wait for the beat, but never long', () => {
  for (let place = 0; place < 60; place += 0.037) {
    const wait = waitForPulse(place, 0.08);
    const pulses = (place + wait) / (BEAT / 4);
    assert.ok(Math.abs(pulses - Math.round(pulses)) < 1e-6);
    assert.ok(wait >= 0.0799 && wait < 0.08 + BEAT / 4 + 1e-6);
  }
});

test('rings close every second beat, and stop before the song does', () => {
  assert.deepEqual([0, 3, 4, 5.5, 6, 101, 102, 108].map((beat) => nextRing(beat * BEAT)), [4, 4, 6, 6, 8, 102, null, null]);
});

test('a tap a little early or late is on the beat', () => {
  assert.deepEqual([-0.4, -0.2, 0, 0.2, 0.4].map((off) => onBeat(10, 10 * BEAT + off)), [false, true, true, true, false]);
});

test('gold rings match the cannons in the recording', () => {
  const song = readFileSync(new URL('../scripts/make_song.py', import.meta.url), 'utf8');
  const bars = [...song.match(/^FINALE = \[([\s\S]*?)^\]/m)[1].matchAll(/\(([\d, ]+)\)\),$/gm)].map((m) => m[1].split(',').map(Number));
  assert.equal(bars.length, 6);
  const shots = bars.flatMap((bar, i) => bar.map((beat) => i * 4 + beat));
  assert.deepEqual([...cannons], [...shots.map((b) => 36 + b), 60, ...shots.map((b) => 80 + b)]);
});
