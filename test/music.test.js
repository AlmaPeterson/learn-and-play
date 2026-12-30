import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BEAT, bonusBeats, bonusNow, bumpAt, cannons, chordAt, lines, nextBonus, noteFor, notesAt, onBeat, tune, waitForPulse, windowLight } from '../public/fireworks/music.js';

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

test('the tune is the same as in the recording', () => {
  const song = readFileSync(new URL('../scripts/make_song.py', import.meta.url), 'utf8');
  const run = (...keys) => keys.map((k) => [k, 0.25]);
  const gallop = (k) => [[0, 0.25], [k, 0.125], [k, 0.125]];
  for (const [name, line] of Object.entries(lines)) {
    const python = song.match(new RegExp(`^${name} = (.*)$`, 'm'))[1];
    const js = python.replace(/(?<![a-z])\((\d+), ([\d.]+)\)/g, '[$1, $2]').replaceAll('*', '...');
    assert.deepEqual(line, new Function('run', 'gallop', `return ${js}`)(run, gallop), name);
    assert.equal(line.reduce((sum, [, beats]) => sum + beats, 0), 4, name);
  }
  assert.ok(tune.every((n, i) => !i || n.at > tune[i - 1].at));
  assert.ok(tune.every((n) => n.key >= 58 && n.key <= 89));
});

test('bonus beats are main notes and cannons, never too close together', () => {
  for (let i = 1; i < bonusBeats.length; i++) {
    const gap = bonusBeats[i] - bonusBeats[i - 1];
    assert.ok(gap >= 2 && gap <= 3, `${bonusBeats[i - 1]} to ${bonusBeats[i]}`);
  }
  for (const beat of [7, 11, 15, 19, 47, 58, 91, 102]) assert.ok(bonusBeats.includes(beat), `beat ${beat}`);
  assert.equal(nextBonus(0), bonusBeats[0]);
  assert.equal(nextBonus(bonusBeats[3] * BEAT), bonusBeats[4]);
  assert.equal(nextBonus(103 * BEAT), null);
});

test('notes show one beat early, and light up when they sound', () => {
  const main = (place) => notesAt(place).find((n) => n.at === 7);
  assert.equal(main(5.9 * BEAT), undefined);
  assert.ok(main(6.1 * BEAT).age < 0);
  assert.ok(main(7.01 * BEAT).age > 0 && main(7.01 * BEAT).left > 0.9);
  assert.equal(main(8.8 * BEAT), undefined);
  for (let beat = 0; beat < 108; beat += 0.1) assert.ok(notesAt(beat * BEAT).length <= 14);
});

test('some windows light on each beat, but never all', () => {
  for (let beat = 0; beat < 100; beat++) {
    const lit = Array.from({ length: 144 }, (_, i) => windowLight(at(beat), Math.floor(i / 9), i % 9)).filter((light) => light > 0).length;
    assert.ok(lit > 20 && lit < 120, `${lit} at ${beat}`);
  }
});

test('a tap a little early or late is on the beat', () => {
  assert.deepEqual([-0.4, -0.2, 0, 0.2, 0.4].map((off) => onBeat(10, 10 * BEAT + off)), [false, true, true, true, false]);
});

test('the sky is biggest on each bonus beat, and still in between', () => {
  for (const beat of bonusBeats) {
    const size = (off) => bumpAt(beat * BEAT + off).size;
    assert.ok(size(0) > 0.99 && size(-0.01) > 0.9, `beat ${beat}`);
    assert.ok(size(-0.3) < size(-0.1) && size(0.1) < size(0));
    assert.equal(size(-0.7), 0);
    assert.equal(size(0.3), 0);
    assert.equal(bumpAt(beat * BEAT - 0.1).gold, cannons.has(beat));
    assert.equal(bumpAt(beat * BEAT + 0.1).gold, cannons.has(beat));
    assert.equal(bonusNow(beat * BEAT - 0.1), beat);
    assert.equal(bonusNow(beat * BEAT + 0.4), null);
  }
  assert.equal(bumpAt(0).size, 0);
});

test('gold bumps match the cannons in the recording', () => {
  const song = readFileSync(new URL('../scripts/make_song.py', import.meta.url), 'utf8');
  const bars = [...song.match(/^FINALE = \[([\s\S]*?)^\]/m)[1].matchAll(/\(([\d, ]+)\)\),$/gm)].map((m) => m[1].split(',').map(Number));
  assert.equal(bars.length, 6);
  const shots = bars.flatMap((bar, i) => bar.map((beat) => i * 4 + beat));
  assert.deepEqual([...cannons], [...shots.map((b) => 36 + b), 60, ...shots.map((b) => 80 + b)]);
});
