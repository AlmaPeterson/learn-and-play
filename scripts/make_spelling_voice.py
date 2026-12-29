"""Makes "B, R, says br, in" for each special sound, with Kokoro's "Michael". The game plays the word after it.
Said as one sentence, "says sk" runs together, so each part is said by itself and joined with short pauses.
Uses the letter names from make_letter_voice.py. Files that exist are kept, so to make one again, delete it first.
Needs ffmpeg, node and the two Kokoro files described in make_sight_voice.py, in one folder.
Run: uv run --python 3.12 --with kokoro-onnx --with faster-whisper scripts/make_spelling_voice.py FOLDER
(then npm run build). Add 0/4, 1/4, 2/4 and 3/4 to share the work between four runs at once."""
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
import onnxruntime
from faster_whisper import WhisperModel
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'voice'
RATE = 24000
STEP = 120  # 5 ms
LOUDNESS = 10 ** (-18.6 / 20)  # the same as the words
# A short "uh" at the end, as teachers say them: these sounds cannot be said with no vowel at all.
SOUNDS = dict(br='bɹ', dr='dɹ', pr='pɹ', gr='ɡɹ', sm='sm', sc='sk', sk='sk', sp='sp', cr='kɹ', tw='tw', spl='spl',
              spr='spɹ', scr='skɹ', squ='skw', sn='sn', sl='sl', str='stɹ', sw='sw')

sounds = json.loads(subprocess.run(['node', '--input-type=module', '-e',
    'import { sounds } from "./public/games/spelling/sounds.js"; console.log(JSON.stringify(sounds));'],
    cwd=ROOT, capture_output=True, text=True, check=True).stdout)

folder = Path(sys.argv[1])
options = onnxruntime.SessionOptions()
options.intra_op_num_threads = 4  # leaves room for the other runs
options.add_session_config_entry('session.intra_op.allow_spinning', '0')
kokoro = Kokoro.from_session(onnxruntime.InferenceSession(str(folder / 'kokoro-v1.0.onnx'), options, providers=['CPUExecutionProvider']),
                             str(folder / 'voices-v1.0.bin'))
ears = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=4)

def levels(sound, low, high):
    """How loud a range of pitches is, every 5 ms."""
    parts, pitches = np.fft.rfft(sound), np.fft.rfftfreq(len(sound), 1 / RATE)
    parts[(pitches < low) | (pitches > high)] = 0
    sound = np.fft.irfft(parts, len(sound))
    return np.array([np.sqrt(np.mean(sound[i:i + 2 * STEP] ** 2)) for i in range(0, len(sound) - 2 * STEP, STEP)])

def first_run(marks, length):
    """Where the first unbroken run of that length starts and ends."""
    start = None
    for i, mark in enumerate([*marks, False]):
        if mark and start is None:
            start = i
        elif not mark and start is not None:
            if i - start >= length:
                return start, i
            start = None
    return None

def trim(sound):
    loud = np.flatnonzero(np.abs(sound) > 0.02)
    sound = sound[max(0, loud[0] - 200):loud[-1] + 600].copy()
    sound[:96] *= np.linspace(0, 1, 96)
    sound[-480:] *= np.linspace(1, 0, 480)
    return sound

def after_pause(sound):
    """The part after the longest silence, which follows "Listen."."""
    loud = np.flatnonzero(np.abs(sound) > 0.02 * np.abs(sound).max())
    return sound[loud[np.diff(loud).argmax() + 1] - 240:loud[-1] + 240]

def say(phonemes, speed):
    sound, _ = kokoro.create(f'lˈɪsən. {phonemes}', voice='am_michael', speed=speed, lang='en-us', is_phonemes=True)
    sound = after_pause(np.asarray(sound).squeeze())
    return sound * LOUDNESS / np.sqrt(np.mean(sound ** 2))

def clean_start(sound, hiss, strict=0.35):
    """The voice adds a murmur in front ("a-br"). Cuts to the hiss of an S, or to the silence before other letters.
    A higher "strict" waits for a purer hiss."""
    if hiss:
        high, low = levels(sound, 4000, 12000), levels(sound, 100, 2500)
        run = first_run((high > 0.25 * high.max()) & (high > strict * low), 8)
        return trim(sound[max(0, run[0] - 2) * STEP:]) if run else None
    middle = levels(sound, 800, 6000)
    run = first_run(middle < 0.06 * middle.max(), 5)
    return trim(sound[max(0, run[1] - 3) * STEP:]) if run and run[1] < 60 else None

def load(name):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(OUT / f'{name}.mp3'), '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)

def heard(sound):
    padded = np.pad(sound, RATE // 2)
    audio = np.interp(np.arange(0, len(padded), 1.5), np.arange(len(padded)), padded).astype(np.float32)
    return ' '.join(s.text for s in ears.transcribe(audio, language='en', beam_size=5, temperature=0, max_new_tokens=40)[0]).strip()

def right(text, sound, word):
    """The letters and "says" come first, then something that starts like the sound, then "in" and the word."""
    text = re.sub('[^a-z]', '', text.lower())
    start = {'sc': 's[ck]', 'sk': 's[ck]', 'squ': 's[qk]', 'cr': '[ck]r', 'scr': 's[ck]r'}.get(sound, sound)
    return re.fullmatch(f'{sound}says{start}.*in{word}', text)

quiet = lambda seconds: np.zeros(int(RATE * seconds), np.float32)

def small_word(word, phonemes, hiss):
    for speed in (0.85, 0.8, 0.9, 0.95, 0.75, 1.0):
        take = say(phonemes, speed)
        take = clean_start(take, True) if hiss else trim(take)
        if take is not None and len(take) > RATE * 0.25 and re.sub('[^a-z]', '', heard(take).lower()) == word:
            return take
    sys.exit(f'No clear take of "{word}"')

says = small_word('says', 'sˈɛz.', True)
in_ = small_word('in', 'ˈɪn.', False)

def record(sound, word):
    path = OUT / f'blend-{sound}.mp3'
    takes = []
    for speed, strict in ((0.85, 0.35), (0.85, 1), (0.75, 1), (0.95, 1), (0.8, 1.5), (0.9, 1.5), (0.7, 1)):
        blend = clean_start(say(f'ˈ{SOUNDS[sound]}ʌ.', speed), sound[0] == 's', strict)
        if blend is None:
            continue
        letters = [part for letter in sound for part in (trim(load(f'letter-{letter}')), quiet(0.1))]
        take = np.concatenate([*letters, quiet(0.05), says, quiet(0.15), blend, quiet(0.2), in_])
        takes.append((take, heard(np.concatenate([take, quiet(0.18), load(f'word-{word}')])), len(blend) / RATE))
        if right(takes[-1][1], sound, word):
            break
    else:
        print(f'CHECK BY EAR {path.stem}: heard {[text for _, text, _ in takes]}', flush=True)
        takes.append(takes[0])
    print(f'{path.stem}: {takes[-1][1]} ({takes[-1][2]:.2f}s)', flush=True)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '64k', str(path)],
                   input=takes[-1][0].astype(np.float32).tobytes(), check=True)

part, parts = map(int, (sys.argv[2] if len(sys.argv) > 2 else '0/1').split('/'))
for item in [s for s in sounds if not (OUT / f"blend-{s['sound']}.mp3").exists()][part::parts]:
    record(item['sound'], item['words'][0])
