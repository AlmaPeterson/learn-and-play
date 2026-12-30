"""Makes the sounds that Sight Words needs and the alphabet does not have, with Kokoro's "Michael":
oo (to), uu (look), ow (now), oy (oil), air (there), ng (long) and dh (the soft th in "the").
Vowels are said after "Listen.", which is cut off. ng is held from the end of "song", and dh from between two vowels.
It prints the main frequencies of each, to compare with the same sound inside a real word.
Run: uv run --python 3.12 --with kokoro-onnx scripts/make_sight_sounds.py MODELS FOLDER (then copy them to public/voice/)"""
import subprocess
import sys
from pathlib import Path

import numpy as np
from kokoro_onnx import Kokoro

RATE = 24000
models, out = map(Path, sys.argv[1:3])
kokoro = Kokoro(str(models / 'kokoro-v1.0.onnx'), str(models / 'voices-v1.0.bin'))
say = lambda phonemes, speed: np.asarray(kokoro.create(phonemes, voice='am_michael', speed=speed, lang='en-us', is_phonemes=True)[0]).squeeze()

def after_listen(phonemes, speed):
    x = say('lˈɪsən. ' + phonemes + '.', speed)
    loud = np.flatnonzero(np.abs(x) > 0.01)
    loud = loud[np.diff(loud).argmax() + 1:]
    return x[max(0, loud[0] - 300):loud[-1] + 600]

def frames(x, step=RATE // 100, size=RATE // 40):
    return [x[i:i + size] for i in range(0, len(x) - size, step)]

def bands(part):
    power = np.abs(np.fft.rfft(part * np.hanning(len(part)), 4096)) ** 2
    hz = np.fft.rfftfreq(4096, 1 / RATE)
    return power, hz

def formants(part):
    """The two lowest resonances, by linear prediction at 10 kHz."""
    x = np.interp(np.arange(0, len(part), RATE / 10000), np.arange(len(part)), part)
    x = np.append(x[0], x[1:] - .95 * x[:-1]) * np.hamming(len(x))
    r = np.correlate(x, x, 'full')[len(x) - 1:][:13]
    a = np.linalg.solve(np.array([[r[abs(i - j)] for j in range(12)] for i in range(12)]) + np.eye(12) * r[0] * 1e-6, r[1:13])
    roots = [z for z in np.roots(np.append(1, -a)) if z.imag > 0.01]
    found = sorted(np.angle(z) * 10000 / 2 / np.pi for z in roots if -np.log(abs(z)) * 10000 / np.pi < 500)
    return [round(f) for f in found if f > 180][:2]

def between(x, from_ms, to_ms, seconds):
    """A held consonant: the frames after the first vowel where the part from 500 to 1100 Hz has gone quiet."""
    level = np.array([p[(hz > 500) & (hz < 1100)].sum() for p, hz in map(bands, frames(x))])
    first = np.flatnonzero(level > level.max() * .1)[0]
    start = first + np.flatnonzero(level[first:] < level.max() * .02)[0]
    part = x[(start * 10 + from_ms) * RATE // 1000:(start * 10 + to_ms) * RATE // 1000]
    size = RATE // 50  # even volume, so that repeating it does not wobble
    loud = np.sqrt(np.convolve(np.pad(part ** 2, size // 2, 'edge'), np.ones(size) / size, 'same')[size // 2:size // 2 + len(part)])
    return longer(part / loud, seconds)

def longer(x, seconds):
    """Repeats whole vocal periods, so a held sound stays smooth."""
    a = x[:RATE // 20]
    lags = range(RATE // 200, RATE // 65)
    ac = [np.dot(a[:-lag], a[lag:]) / np.sqrt(np.dot(a[:-lag], a[:-lag]) * np.dot(a[lag:], a[lag:]) + 1e-9) for lag in lags]
    period = lags[int(np.argmax(ac))]
    n = max(1, len(x) // period - 1) * period
    fade = np.linspace(0, 1, period)
    y = x.copy()
    while len(y) < seconds * RATE:
        join = y[-period:] * (1 - fade) + x[:period] * fade
        y = np.concatenate([y[:-period], join, x[period:n + period]])
    return y[:int(seconds * RATE)]

def save(name, x, level=-18.6):
    x = x.copy(); n = min(RATE // 12, len(x) // 3)
    x[:RATE // 50] *= np.linspace(0, 1, RATE // 50); x[-n:] *= np.linspace(1, 0, n)
    x *= 10 ** (level / 20) / np.sqrt(np.mean(x ** 2)); x = np.tanh(x / .85) * .85
    at = [formants(x[int(len(x) * p):int(len(x) * p) + RATE // 25]) for p in (.2, .45, .7)]
    print(f'{name}: {len(x) / RATE:.2f}s, resonances at the start, middle and end {at}', flush=True)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '64k', str(out / f'{name}.mp3')],
                   input=np.pad(x, (240, 600)).astype(np.float32).tobytes(), check=True)

out.mkdir(parents=True, exist_ok=True)
for name, phonemes in (('oo', 'ˈuː'), ('uu', 'ˈʊ'), ('ow', 'ˈaʊ'), ('oy', 'ˈɔɪ'), ('air', 'ˈɛɹ')):
    save(f'sound-{name}', after_listen(phonemes, .8))
save('sound-ng', between(say('sˈɔŋ.', .6), 20, 110, .45), -21)
save('sound-dh', between(say('ˈɑː ðˈɑː.', .6), 20, 110, .4), -23)
