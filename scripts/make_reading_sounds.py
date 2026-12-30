"""Makes the sounds of sh, ch and th for Level Reading: the start of a slow syllable by Kokoro's "Michael", cut before the vowel.
wh is said with the w recording. Two choices of each go to FOLDER. The owner picked sh 1, ch 2 and th 1 by ear.
Run: uv run --python 3.12 --with kokoro-onnx scripts/make_reading_sounds.py MODELS FOLDER"""
import subprocess
import sys
from pathlib import Path

import numpy as np
from kokoro_onnx import Kokoro

RATE = 24000
models, out = map(Path, sys.argv[1:3])
kokoro = Kokoro(str(models / 'kokoro-v1.0.onnx'), str(models / 'voices-v1.0.bin'))

def onset(phonemes, speed, voice):
    """The hissing part before the voice starts, which is when the low sound passes this part of its loudest."""
    x = np.asarray(kokoro.create(phonemes, voice='am_michael', speed=speed, lang='en-us', is_phonemes=True)[0]).squeeze()
    step = RATE // 200  # 5 ms
    low, full = [], []
    for i in range(0, len(x) - 4 * step, step):
        part = np.abs(np.fft.rfft(x[i:i + 4 * step] * np.hanning(4 * step))) ** 2
        hz = np.fft.rfftfreq(4 * step, 1 / RATE)
        low.append(part[(hz > 70) & (hz < 700)].sum()); full.append(part.sum())
    low, full = np.array(low), np.array(full)
    voiced = np.flatnonzero(low > low.max() * voice)[0]
    start = np.flatnonzero(full[:voiced] > full[:voiced].max() * 0.02)[0]
    return x[start * step:max(start + 1, voiced - 2) * step]

def hiss(x, lowest):
    """Takes out rumble and any trace of the vowel. These sounds have nothing that low."""
    f = np.fft.rfft(x, len(x) + RATE // 10); hz = np.fft.rfftfreq(len(x) + RATE // 10, 1 / RATE)
    return np.fft.irfft(f * np.clip((hz - lowest * .7) / (lowest * .3), 0, 1))[:len(x)]

def longer(x, seconds):
    """Hissing can be held: overlap random pieces of its steady middle."""
    middle, piece, rng = x[len(x) // 4:len(x) * 3 // 4], RATE // 25, np.random.default_rng(4)
    if len(middle) <= piece: middle = x
    total = np.zeros(int(seconds * RATE) + piece); window = np.hanning(piece)
    for at in range(0, len(total) - piece, piece // 2):
        i = rng.integers(0, max(1, len(middle) - piece)); part = middle[i:i + piece]
        total[at:at + len(part)] += part * window[:len(part)]
    return total

def save(name, x, level, fade, sharp=False):
    n = min(int(fade * RATE), len(x) // 2); x = x.copy()
    start = RATE // 500 if sharp else n // 2
    x[:start] *= np.linspace(0, 1, start); x[-n:] *= np.linspace(1, 0, n) ** 1.5
    x *= 10 ** (level / 20) / np.sqrt(np.mean(x ** 2)); x = np.tanh(x / .85) * .85
    x = np.pad(x, (480, 1200))
    hz = np.fft.rfftfreq(len(x), 1 / RATE); power = np.abs(np.fft.rfft(x)) ** 2
    print(f'{name}: {len(x) / RATE:.2f}s, {100 * power[hz < 500].sum() / power.sum():.1f}% below 500 Hz, centre {(hz * power).sum() / power.sum():.0f} Hz', flush=True)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '64k', str(out / f'{name}.mp3')], input=x.astype(np.float32).tobytes(), check=True)

out.mkdir(parents=True, exist_ok=True)
for name, symbol, level, voice in (('sh', 'ʃ', -22, .004), ('th', 'θ', -25, .02)):
    cuts = sorted((hiss(onset(f'{symbol}ˈ{vowel}', speed, voice), 1300) for vowel in ('ʌ', 'ɪ', 'ɑ') for speed in (0.6, 0.8)), key=len)
    save(f'{name}-1', longer(cuts[-1], 0.45), level, 0.12)
    save(f'{name}-2', cuts[-1], level, 0.03)
# ch is a sharp start and then a short sh. 1: made that way from the sh. 2: cut from a syllable with ch.
steady = longer(hiss(onset('ʃˈʌ', 0.6, .004), 1300), 0.2)[RATE // 50:]
save('ch-1', steady * np.minimum(1, np.exp(-(np.arange(len(steady)) / RATE - 0.05) / 0.045)), -20, 0.04, sharp=True)
save('ch-2', max((hiss(onset(f'ʧˈ{vowel}', speed, .06), 1300) for vowel in ('ʌ', 'ɪ', 'ɑ') for speed in (0.6, 0.8)), key=len), -20, 0.03, sharp=True)
