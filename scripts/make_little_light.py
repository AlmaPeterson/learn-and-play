"""Performs "This Little Light of Mine" with sampled instruments and writes public/fireworks/audio/little-light.mp3 and its beats.

Our own arrangement of the traditional tune, as sung for John and Ruby Lomax in Texas in 1934 and 1939 (Library of Congress
AFS 199B and AFS 2648). The last line is our own. Nothing is taken from later arrangements or recordings.
Needs the same as make_song.py: pip install numpy tinysoundfont, ffmpeg, and MuseScore_General.sf3 (MIT license).
Run: python scripts/make_little_light.py path/to/MuseScore_General.sf3
"""
import re
import subprocess
import sys

import numpy as np
import tinysoundfont

from beats_file import PUBLIC, add_songs

RATE = 44100
BEAT = 60 / 96
LENGTH, LOUD = 66.87, -11.2  # seconds and LUFS, the same as finale.mp3
OUT = PUBLIC / 'audio/little-light.mp3'
rng = np.random.default_rng(1934)

C, F, G, AM = (0, 4, 7), (5, 9, 0), (7, 11, 2), (9, 0, 4)
ROOT = {C: 36, F: 41, G: 43, AM: 45}
# Each verse: 16 bars of 2 beats, as (chord, tune), with the tune as (note, beats).
VERSE = [
    (C, [(67, .5), (67, .25), (67, .25), (67, .5), (67, .5)]), (C, [(67, .5), (60, 1.5)]),
    (C, [(67, .5), (67, .25), (67, .25), (65, .25), (64, .75)]), (C, [(60, 2)]),
    (F, [(69, .5), (69, .25), (69, .25), (69, .5), (69, .5)]), (F, [(69, .5), (65, 1.5)]),
    (F, [(72, .5), (72, .25), (72, .25), (70, .5), (69, .5)]), (C, [(69, .5), (67, 1.5)]),
    (C, [(67, .5), (67, .25), (67, .25), (67, .5), (67, .5)]), (C, [(67, .5), (60, 1.5)]),
    (C, [(67, .5), (67, .25), (67, .25), (65, .25), (64, .75)]), (AM, [(60, 2)]),
    (C, [(64, .5), (65, .5), (67, 1)]), (G, [(64, .5), (65, .5), (62, 1)]), (C, [(64, .5), (62, .5), (60, 1)]), (C, [(0, 2)]),
]
# When each verse starts, and how many steps higher it is. The last chord comes right after the last one.
VERSES, END = [(4, 0), (36, 0), (68, 2)], 100

# name: (bank, preset, pan -1..1, loudness, reverb)
PARTS = {
    'piano': (0, 0, -.2, .8, .2), 'organ': (0, 18, .35, .45, .25), 'bass': (0, 33, 0, .95, .05), 'kit': (128, 0, 0, .9, .15), 'claps': (128, 0, .15, .55, .3),
    'glock': (0, 9, -.3, .55, .4), 'clarinet': (0, 71, .1, .9, .3), 'trumpet': (0, 56, -.2, .95, .3), 'brass': (0, 61, .3, .75, .3),
    'choir': (0, 52, 0, .7, .5), 'strings': (0, 48, -.1, .55, .45),
}
notes = {name: [] for name in PARTS}


def play(part, key, beat, beats, loud=100):
    if key:
        notes[part].append((beat * BEAT + rng.uniform(0, .005), beats * BEAT, key, int(np.clip(loud + rng.integers(-5, 6), 1, 127))))


def tune(part, line, at, shift, loud, chord=None):
    for key, beats in line:
        if key:
            if chord:  # the nearest chord note under the tune
                key -= 3
                while key % 12 not in chord: key -= 1
            play(part, key + shift, at, beats * .92, loud + (10 if at % 1 == 0 else 0))
        at += beats


def band(at, chord, shift, level, fill):
    root = ROOT[chord] + shift
    for b in (0, 1):
        play('kit', 36, at + b, .3, 108)
        play('claps', 39, at + b + .5, .2, 110)  # claps between the steps, like the old singers
        play('claps', 54, at + b + .5, .2, 80)
        for p in chord:
            play('piano', 60 + p + shift, at + b + .5, .3, 84)
        play('piano', root + 12, at + b, .4, 92)
        play('bass', root + (0 if b == 0 else -5 if root > 40 else 7), at + b, .6, 108)
        if level:
            play('kit', 40, at + b + .5, .3, 104)
            for h in (0, .25, .5, .75): play('kit', 42, at + b + h, .1, 76 if h in (0, .5) else 54)
            play('bass', root + 12, at + b + .75, .2, 88)
    if level:
        for p in chord: play('organ', 60 + p + shift, at, 1.95, 84)
    if level > 1:
        for p in chord: play('strings', 72 + p + shift, at, 1.95, 84); play('choir', 60 + p + shift, at, 1.95, 90)
    if fill:
        for i, k in enumerate((50, 50, 48, 48, 45, 45, 41, 41)): play('kit', k, at + 1 + i / 8, .2, 88 + i * 4)


chords = [C] * 4
for b in range(4):
    play('kit', 36, b, .3, 104); play('claps', 39, b + .5, .2, 110); play('claps', 54, b + .5, .2, 84)
    for p in (0, 4, 7): play('piano', 60 + p, b + .5, .3, 86)
    play('piano', 48, b, .4, 92); play('bass', 36 if b % 2 == 0 else 43, b, .6, 104)
for level, (at, shift) in enumerate(VERSES):
    if level: play('kit', 49, at, 3, 110)
    for i, (chord, line) in enumerate(VERSE):
        bar = at + i * 2
        band(bar, chord, shift, level, fill=i == 15 or (level and i == 7))
        chords += [tuple((n + shift) % 12 for n in chord)] * 2
        if level == 0: tune('glock', line, bar, 12, 100); tune('clarinet', line, bar, 12, 84); tune('piano', line, bar, 12, 92)
        if level == 1: tune('trumpet', line, bar, 0, 100); tune('clarinet', line, bar, 12, 96); tune('organ', line, bar, 12, 92)
        if level == 2:
            tune('trumpet', line, bar, shift + 12, 102); tune('brass', line, bar, shift + 12, 94, chord); tune('choir', line, bar, shift + 12, 108)
            tune('glock', line, bar, shift + 24, 92)
            if i % 4 == 0 and i: play('kit', 49, bar, 3, 104)
# A short walk up to the last chord, which rings until the end.
for i, k in enumerate((62, 64, 66, 67, 69, 71, 73)):
    for part in ('trumpet', 'brass', 'piano'): play(part, k, END - 1.75 + i / 4, .22, 88 + i * 4)
for p in (38, 50, 62, 66, 69, 74, 78, 81): play('piano', p, END, 5, 112); play('brass', max(p, 50), END, 3.5, 100); play('strings', p + 12, END, 4.5, 106)
for p in (62, 66, 69, 74): play('choir', p, END, 4.5, 112); play('organ', p, END, 4, 100)
for p in (74, 81, 86): play('trumpet' if p < 86 else 'glock', p, END, 3.5, 110)
play('bass', 38, END, 4, 116); play('kit', 36, END, 1, 120); play('kit', 49, END, 4, 120); play('kit', 57, END, 4, 110)
chords += [(2, 6, 9)] * 8

size = int(LENGTH * RATE)


def render(part):
    bank, preset, *_ = PARTS[part]
    synth = tinysoundfont.Synth(samplerate=RATE, gain=-6)
    synth.program_select(0, synth.sfload(sys.argv[1]), bank, preset)
    events = sorted([(int(t * RATE), 1, k, v) for t, _, k, v in notes[part]] + [(int((t + d) * RATE), 0, k, 0) for t, d, k, _ in notes[part]])
    out, at = np.zeros((size, 2), 'f4'), 0
    for when, on, key, loud in [*events, (size, 0, 0, 0)]:
        when = min(when, size)
        if when > at:
            out[at:when] = np.frombuffer(bytes(synth.generate(when - at)), 'f4').reshape(-1, 2)
            at = when
        synth.noteon(0, key, loud) if on else synth.noteoff(0, key)
    return out.astype(float)


t = np.arange(int(1.8 * RATE)) / RATE
hall = rng.standard_normal((len(t), 2)) * np.exp(-t * 3.6)[:, None]
hall[:int(.015 * RATE)] = 0
hall /= np.sqrt((hall ** 2).sum(0))
dry, wet = np.zeros((size, 2)), np.zeros((size, 2))
for part, (_, _, pan, level, room) in PARTS.items():
    x = render(part)
    x *= level * .1 / np.sqrt((x[np.abs(x).max(1) > .003] ** 2).mean()) * np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * 1.414
    dry += x
    wet += x * room
n = size + len(hall)
mix = dry + np.fft.irfft(np.fft.rfft(wet, n, axis=0) * np.fft.rfft(hall, n, axis=0), n, axis=0)[:size] * .6
mix *= np.interp(np.arange(size) / RATE / BEAT, (0, 35, 36, 67, 68, 110), (.72, .78, .88, .9, 1, 1))[:, None]
mix[-RATE:] *= np.linspace(1, 0, RATE)[:, None] ** 2
mix *= .9 / np.abs(mix).max()


def encode(change, *to):
    return subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '2', '-i', '-', '-af',
                           f'acompressor=threshold=-12dB:ratio=2.5:attack=10:release=160,{change}', *to], input=mix.astype('<f4').tobytes(), capture_output=True, check=True).stderr.decode()


# The limiter takes a little away, so the volume is measured again after it.
gain = 0
for _ in range(4):
    limited = f'volume={gain}dB,alimiter=limit=0.9:attack=4:release=90:level=false'
    gain += LOUD - float(re.findall(r'I:\s+(-[\d.]+) LUFS', encode(f'{limited},ebur128', '-f', 'null', '-'))[-1])
encode(f'volume={gain}dB,alimiter=limit=0.9:attack=4:release=90:level=false', '-b:a', '128k', str(OUT))
count = int(LENGTH / BEAT) + 1
add_songs({'little-light': dict(beats=[round(b * BEAT, 3) for b in range(count)], chords=chords[:count], gold=4)})
print(f'{LENGTH} seconds, last chord at {END * BEAT}s, {OUT.stat().st_size // 1024} KB')
