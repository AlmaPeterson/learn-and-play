import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { BEAT, beatAt, beatNow, beatRules, cannons, chordAt, lines, nextBeat, noteFor, notesAt, songNow, songs, tune, useSong, waitForPulse, windowLight } from '../public/fireworks/music.js';
import { lastPart } from '../public/fireworks/part.js';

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

test('the ball lands on every beat, and is highest halfway', () => {
  for (let beat = 1; beat < 104; beat++) {
    const see = (off) => beatAt(beat * BEAT + off);
    assert.ok(see(1e-6).high < 0.01 && see(-1e-6).high < 0.01 && see(BEAT / 2).high > 0.99, `beat ${beat}`);
    assert.ok(see(1e-6).size > 0.99 && see(-1e-6).size > 0.99 && see(BEAT / 2).size === 0);
    for (const off of [-0.1, 0.1]) assert.equal(see(off).gold, cannons.has(beat));
  }
});

test('the drum sounds on every beat, and on the first one when the song starts again', () => {
  const length = 104 * BEAT + 3.2, heard = [];
  for (let time = 0, last = -1; time < length * 2; time += 0.016) {
    const { beat, wait } = nextBeat(time % length, length);
    if (wait > 0.2 || time + wait < last + 0.05) continue;
    last = time + wait;
    heard.push(beat);
    const off = (last % length) - beat * BEAT;
    assert.ok(Math.abs(off) < 1e-6 || Math.abs(off - length) < 1e-6, `beat ${beat}`);
  }
  const once = Array.from({ length: Math.ceil(length / BEAT) }, (_, i) => i);
  assert.deepEqual(heard, [...once, ...once, 0]);
});

test('a pop a little early or late is on the beat, but most moments are not', () => {
  assert.deepEqual([-0.2, -0.1, 0, 0.1, 0.2].map((off) => beatNow(10 * BEAT + off)), [null, 10, 10, 10, null]);
  assert.ok((beatRules.early + beatRules.late) / BEAT < 0.5);
});

test('gold beats match the cannons in the recording', () => {
  const song = readFileSync(new URL('../scripts/make_song.py', import.meta.url), 'utf8');
  const bars = [...song.match(/^FINALE = \[([\s\S]*?)^\]/m)[1].matchAll(/\(([\d, ]+)\)\),$/gm)].map((m) => m[1].split(',').map(Number));
  assert.equal(bars.length, 6);
  const shots = bars.flatMap((bar, i) => bar.map((beat) => i * 4 + beat));
  assert.deepEqual([...cannons], [...shots.map((b) => 36 + b), 60, ...shots.map((b) => 80 + b)]);
});

const TURN = 66.87; // seconds of music in a turn of one minute
for (const song of songs.slice(1)) test(`everything follows the beat of ${song.name}`, (t) => {
  t.after(() => useSong(null));
  useSong(song.id);
  const LENGTH = statSync(new URL(`../public/fireworks/audio/${song.file}.mp3`, import.meta.url)).size / 16000; // seconds
  assert.ok(LENGTH > TURN - 0.1);
  const count = Math.floor(song.beatOf(LENGTH)) + 1;
  assert.ok(song.timeOf(0) >= 0 && song.timeOf(0) < 1.25);
  let gold = 0;
  for (let beat = 0; beat < count; beat++) {
    const at = song.timeOf(beat), gap = song.timeOf(beat + 1) - at;
    assert.ok(gap > 0.6 && gap < 1.25, `beat ${beat} lasts ${gap}`);
    assert.ok((beatRules.early + beatRules.late) / gap < 0.5);
    assert.ok(Math.abs(song.beatOf(at + gap / 2) - beat - 0.5) < 1e-6);
    assert.deepEqual([-0.2, -0.1, 0, 0.1, 0.2].map((off) => beatNow(at + off)), [null, beat, beat, beat, null]);
    assert.ok(beatAt(at + 1e-6).high < 0.01 && beatAt(at + 1e-6).size > 0.99 && beatAt(at + gap / 2).high > 0.99);
    gold += beatAt(at + 0.01).gold;
    for (let step = 0; step < 20; step++) {
      const key = noteFor(at + 0.01, step);
      assert.ok(key >= 70 && key <= 94 && chordAt(at + 0.01).includes(key % 12));
    }
  }
  assert.ok(gold > count / 5 && gold < count / 3);
  for (let place = -0.3; place < LENGTH; place += 0.037) { // below 0: heard a little late through speakers
    const wait = waitForPulse(place, 0.08);
    assert.ok(wait >= 0.0799 && wait < 0.35, `${wait} at ${place}`);
    assert.ok(beatAt(place).high >= 0 && windowLight(place, 1, 1) <= 1);
    assert.deepEqual(notesAt(place), []);
  }
  // The drum plays every beat once, also when the song starts again.
  const heard = [];
  for (let time = 0, last = -1; time < LENGTH * 2; time += 0.016) {
    const { beat, wait } = nextBeat(time % LENGTH, LENGTH);
    if (wait > 0.2 || time + wait < last + 0.05) continue;
    last = time + wait;
    heard.push(beat);
  }
  const once = Array.from({ length: count }, (_, i) => i);
  assert.deepEqual(heard.slice(0, count * 2), [...once, ...once]);
});

test('only the end of a long song is taken out of its file', () => {
  const file = (name) => { const b = readFileSync(new URL(`../public/fireworks/audio/${name}.mp3`, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
  for (const { file: name } of songs) {
    const whole = file(name), all = whole.byteLength / 16000;
    for (const minutes of [1, 2, 3]) {
      const seconds = TURN + (minutes - 1) * 60, { data, from } = lastPart(whole, seconds), got = data.byteLength / 16000;
      if (all < seconds + 1) { assert.equal(data, whole); assert.equal(from, 0); continue; }
      assert.ok(got >= seconds && got < seconds + 0.2, `${name}: ${got}`); // never more memory than the turn needs
      assert.ok(Math.abs(from + got - all) < 0.06, `${name}: ends at ${from + got} of ${all}`);
      assert.deepEqual([...new Uint8Array(data, 0, 2)], [0xff, 0xfb]);
    }
  }
  const other = new ArrayBuffer(100); // not music: left as it is
  assert.deepEqual(lastPart(other, 60), { data: other, from: 0 });
});

test('only the Cannon Song has the ball and drum', () => {
  assert.deepEqual(songs.filter((song) => song.drum).map((song) => song.id), ['overture']);
});

test('an unknown song is the first one', () => {
  for (const id of [null, 'gone']) { useSong(id); assert.equal(songNow(), songs[0]); }
  assert.equal(new Set(songs.map((s) => s.id)).size, songs.length);
});
