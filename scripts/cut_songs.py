"""Cuts the recorded songs, so that they end with a turn, and finds their beats and chords, so the fireworks can follow them.

Writes public/fireworks/audio/ID.mp3 and public/fireworks/beats.js. The songs were made with AI for this app; the
full recordings are not kept here.
Needs: pip install numpy librosa, and ffmpeg.
Run: python scripts/cut_songs.py FOLDER, with the full recordings of the songs to make, named ID.something. Songs that
are not in the folder stay as they are.
"""
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import librosa
import numpy as np

from beats_file import PUBLIC, add_songs

RATE, HOP = 22050, 128
LENGTH = 66.87  # seconds, the same as finale.mp3, so that the last note lands with the finale
LOUD = -11.2  # LUFS, the same as finale.mp3

# start: where to cut, just before a strong beat. speed: slow, swaying beats a minute. parts: quick notes in each beat.
# fade: seconds at the end. gold: every so many beats, a big one.
# pause: (from, until, beats): in a long pause nothing can be measured, so the beats are spread evenly.
# even: this song never speeds up or slows down, so one speed is fitted to all its drums together.
# slower: (from, speed): an even song that ends a little slower.
# full: the whole song is kept, up to the same end. A turn of a minute still plays only what comes after start.
SONGS = {
    'all-that-i-am': dict(start=294.09, speed=54.8, parts=3, fade=1.3, gold=4, full=True),
    'integrity': dict(start=190.815, speed=69.8, parts=2, fade=0.3, gold=4, pause=(242.405, 248.145, 7), full=True),
    'battle': dict(start=254.61, speed=58.91, parts=2, fade=0.5, gold=4, even=True, slower=(301.47, 57.33), full=True),
    'keep-me-worthy': dict(start=230.97, speed=50.18, parts=3, fade=0.5, gold=4, even=True, full=True),
    'steady': dict(start=199.09, speed=69.89, parts=2, fade=1.3, gold=4, even=True, full=True),
    'nebuchadnezzar': dict(start=167.84, speed=66.0, parts=2, fade=0.5, gold=4, even=True, full=True),
    'i-give-my-all': dict(start=165.84, speed=58.99, parts=2, fade=1.3, gold=4, even=True, full=True),
    'little-light': dict(start=136.11, speed=51.5, parts=2, fade=0.5, gold=4, even=True, full=True),
}


def sound(file, start, length):
    done = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(start), '-i', str(file), '-t', str(length), '-ac', '1',
                           '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(done.stdout, np.float32)


def steady(y, begin, first, until, speed, parts):
    """Beats from first until until. The beat is measured in a sliding window, so it may drift a little."""
    level = librosa.power_to_db(librosa.feature.melspectrogram(y=y, sr=RATE, hop_length=HOP, n_fft=1024, n_mels=80, fmax=8000))
    hits = np.pad(np.maximum(0, level[:, 4:] - level[:, :-4]), ((0, 0), (2, 2))).mean(0)
    hits, t = hits - hits.mean(), np.arange(len(hits)) * HOP / RATE + begin
    turn = 2 * np.pi * parts * speed / 60
    places = np.arange(begin, t[-1], .25)
    phase = [np.angle((hits * np.exp(-.5 * ((t - c) / 3.5) ** 2 - 1j * turn * t)).sum()) for c in places]
    count = (turn * places + np.unwrap(phase)) / (2 * np.pi)
    at = np.interp(np.arange(np.ceil(count[0]), count[-1]), count, places)
    near = int(np.argmin(abs(at - first)))
    return [b for b in at[near::parts] if b < until]


def before(y, beats, speed, parts):
    """The beats from the beginning of the song up to the ones already found. They may drift a little, so they are followed
    backwards, a few seconds at a time. Where nothing can be heard, the speed stays the same."""
    drums = librosa.effects.percussive(y, margin=2.0)
    level = librosa.power_to_db(librosa.feature.melspectrogram(y=drums, sr=RATE, hop_length=HOP, n_fft=1024, n_mels=60, fmax=8000), top_db=60)
    hits = np.pad(np.maximum(0, level[:, 4:] - level[:, :-4]), ((0, 0), (2, 2))).mean(0)
    t, gap = np.arange(len(hits)) * HOP / RATE, 60 / speed
    late, step = np.arange(-1.2, 1.201, 0.01), 4  # seconds off the even beat, and between places that are measured
    places = np.arange(beats[0], 0, -step)
    near = lambda c: beats[0] + np.arange(np.ceil((c - 8 - beats[0]) / gap * parts), (c + 8 - beats[0]) / gap * parts) * gap / parts
    fits = np.array([np.interp(near(c)[:, None] + late, t, hits, left=0, right=0).mean(0) for c in places]) / hits.mean()
    best, came = np.where(abs(late) < 0.011, 0.0, -1e9), []
    for fit in fits:
        moves = np.stack([np.roll(best, m) - 0.25 * abs(m) for m in range(-3, 4)])
        for m in range(-3, 4):  # nothing comes around from the other side
            if m: moves[m + 3, slice(0, m) if m > 0 else slice(m, None)] = -1e9
        came.append(moves.argmax(0) - 3)
        best = moves.max(0) + fit
    at, offs = int(best.argmax()), []
    for back in reversed(came):
        offs.append(late[at])
        at -= back[at]
    even = beats[0] - gap * np.arange(int(beats[0] / gap), 0, -1)
    found = even + np.interp(even, places[::-1], offs)
    return [float(b) for b in found if 0 <= b < beats[0] - gap / 2]


def one_speed(y, begin, first, until, speed, parts, slower=None):
    """Beats from first until until, at one speed: the one that lands best on the drums. The start and the speed given must be close."""
    drums = librosa.effects.percussive(y, margin=2.0)
    level = librosa.power_to_db(librosa.feature.melspectrogram(y=drums, sr=RATE, hop_length=HOP, n_fft=1024, n_mels=80, fmax=8000), top_db=60)
    hits = np.pad(np.maximum(0, level[:, 4:] - level[:, :-4]), ((0, 0), (2, 2))).mean(0)
    t = np.arange(len(hits)) * HOP / RATE + begin
    last = slower[0] if slower else until
    fits = lambda speed, at: np.interp(np.arange(at, last, 60 / speed / parts), t, hits).mean()
    speed, at = max(((s, first + o) for s in speed * np.arange(0.997, 1.003, 0.0001) for o in np.arange(-0.1, 0.1, 0.005)), key=lambda fit: fits(*fit))
    beats = list(np.arange(at, last + 0.1, 60 / speed))
    if slower:
        beats += list(np.arange(beats[-1], until, 60 / slower[1]))[1:]
    return [b for b in beats if b < until]


def chords(y, begin, beats, end):
    """For each beat, the major or minor chord that is heard most, as steps above C."""
    tones = librosa.feature.chroma_cqt(y=y, sr=RATE, hop_length=512)
    t = np.arange(tones.shape[1]) * 512 / RATE + begin
    shapes = [tuple((root + n) % 12 for n in shape) for root in range(12) for shape in ((0, 4, 7), (0, 3, 7))]
    found = []
    for a, b in zip(beats, [*beats[1:], end]):
        around = tones[:, (t >= a - 7) & (t < b + 7)].mean(1)
        # Only chords of the key around it, so a note that is hard to hear does not turn into a wrong one.
        key = max(({(root + n) % 12 for n in (0, 2, 4, 5, 7, 9, 11)} for root in range(12)), key=lambda notes: sum(around[n] for n in notes))
        heard = tones[:, (t >= a) & (t < b)].mean(1)
        found.append(max((s for s in shapes if key.issuperset(s)), key=lambda shape: sum(heard[n] for n in shape)))
    return found


def cut(file, name, start, fade, full):
    trim = ['-ss', str(start), '-t', str(LENGTH), '-i', str(file)]  # how loud it is, is measured here
    heard = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *trim, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True, check=True).stderr
    louder = LOUD - float(re.findall(r'I:\s+(-[\d.]+) LUFS', heard)[-1])
    length = start + LENGTH if full else LENGTH
    if full: trim = ['-t', str(length), '-i', str(file)]
    change = f'volume={louder}dB,alimiter=limit=0.95:level=false,afade=t=in:d=0.02,afade=t=out:st={length - fade}:d={fade}'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *trim, '-vn', '-map_metadata', '-1', '-af', change, '-ac', '2', '-ar', '44100', '-b:a', '128k',
                    str(PUBLIC / f'audio/{name}.mp3')], check=True)


def prepare(folder, name, start, speed, parts, fade, gold, pause=None, even=False, slower=None, full=False):
    file = next(f for f in sorted(folder.iterdir()) if f.stem == name)
    begin, end = start - 8, start + LENGTH
    y = sound(file, begin, LENGTH + 12)
    first = start + 0.03
    if even:
        beats = one_speed(y, begin, first, end, speed, parts, slower)
        start = beats[0] - 0.03
        end = start + LENGTH
    else:
        beats = steady(y, begin, first, pause[0] - 0.3 if pause else end, speed, parts)
    if pause:
        a, b, n = pause
        beats += list(np.linspace(a, b, n + 1))[:-1] + steady(y, begin, b, end, speed, parts)
    cut(file, name, start, fade, full)
    if full:
        y, begin = sound(file, 0, end + 4), 0
        beats = before(y, beats, speed, parts) + list(beats)
        start = 0
    return name, dict(beats=[round(float(b - start), 3) for b in beats], chords=chords(y, begin, beats, end), gold=gold)


if __name__ == '__main__':
    folder = Path(sys.argv[1])
    here = {f.stem for f in folder.iterdir()}
    with ThreadPoolExecutor() as pool:
        add_songs(dict(pool.map(lambda song: prepare(folder, song[0], **song[1]), [song for song in SONGS.items() if song[0] in here])))
