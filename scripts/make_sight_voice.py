"""Records the sight words and their sentences, and the words of Word Match, with Kokoro's "Michael", the voice of every game.
Each word is tried a few ways until a speech recognizer hears it right. Files that exist are kept,
so to record one again, delete it first. Needs ffmpeg, node, and two files from
https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0 in one folder:
kokoro-v1.0.onnx and voices-v1.0.bin.
Run: uv run --python 3.12 --with kokoro-onnx --with faster-whisper scripts/make_sight_voice.py FOLDER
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
LOUDNESS = 10 ** (-18.6 / 20)  # the same as the other words
# Said the way they sound in a sentence. The recognizer cannot judge these two alone.
# The "a" and "the" in use were made apart from this: 'lˈɪsən. ˈʌ.' and 'lˈɪsən. ðˈʌ.' at speed 0.6, with "Listen." cut off, for a steadier "uh". Keep those files.
SOUNDS = {'a': 'ʌ', 'the': 'ðʌ'}
# The "skirt" in use was made apart from this too: 'skˈɜːɹt.' at speed 1.1. Slower, it sounds like "skurd". Keep that file.
# The voice leaves off the T of these when they are said alone, so they get the T of "not".
NEEDS_T = ('it', 'at', 'sit')
# These end with such a puff that they sound like "sheepa", so it is cut short.
PUFFS = ('sheep', 'soup', 'sink')
SAME = [set(s.split()) for s in (
    'to two too 2', 'no know', 'see sea c', 'their there', 'by buy bye', 'for four 4', 'write right', 'would wood',
    'some sum', 'i eye', 'one won 1', 'which witch', 'way weigh', 'or ore oar', 'made maid', 'been bin ben',
    'you u', 'are r', 'be bee b', 'we wee', 'in inn', 'so sew', 'all awl', 'your youre', 'him hymn', 'but butt', 'oil oyl', 'an n')]

todo = json.loads(subprocess.run(['node', '--input-type=module', '-e', '''
import { sets } from "./public/games/sight/sentences.js";
import { fill } from "./public/games/sight/rules.js";
import { levels } from "./public/games/words/words.js";
globalThis.window = { addEventListener() {} };
const { wordFile, sentenceFile } = await import("./public/core/voice.js");
const items = sets.flat();
console.log(JSON.stringify({
  words: Object.fromEntries([...items, ...levels.flatMap((l) => l.items)].map((i) => [wordFile(i.word), i.word])),
  sentences: Object.fromEntries(items.map((i) => [sentenceFile(fill(i)), fill(i)])),
}));'''], cwd=ROOT, capture_output=True, text=True, check=True).stdout)

folder = Path(sys.argv[1])
options = onnxruntime.SessionOptions()
options.intra_op_num_threads = 4  # leaves room for the other runs
options.add_session_config_entry('session.intra_op.allow_spinning', '0')
kokoro = Kokoro.from_session(onnxruntime.InferenceSession(str(folder / 'kokoro-v1.0.onnx'), options, providers=['CPUExecutionProvider']),
                             str(folder / 'voices-v1.0.bin'))
ears = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=4)
plain = lambda text: re.sub(r"[^a-z0-9 ]", '', text.lower().replace('-', ' ')).split()

def tidy(sound):
    """Trims the silence and evens out the volume."""
    loud = np.flatnonzero(np.abs(sound) > 0.01)
    sound = sound[max(0, loud[0] - 600):loud[-1] + 1200]
    sound = sound * LOUDNESS / np.sqrt(np.mean(sound ** 2))
    return np.tanh(sound / 0.85) * 0.85 if np.abs(sound).max() > 0.85 else sound

def last_word(sound):
    """The part after the last pause. Short words are clearer at the end of a phrase than alone."""
    loud = np.flatnonzero(np.abs(sound) > 0.01)
    pauses = np.flatnonzero(np.diff(loud) > RATE * 0.05)
    return sound[loud[pauses[-1] + 1] - 600:] if len(pauses) else sound

def soft_end(sound, keep):
    """For words that end in P or K: after the last little silence, keeps only the start of the puff, so sheep is not "sheepa"."""
    loud = np.flatnonzero(np.abs(sound) > 0.01)
    gaps = np.flatnonzero(np.diff(loud) > RATE * 0.02)
    if not len(gaps):
        return sound
    start = loud[gaps[-1] + 1]
    end = start + int(RATE * keep)
    sound = sound[:end].copy()
    fade = min(len(sound), end) - start
    sound[start:] *= np.linspace(1, 0, fade)
    return np.concatenate([sound, np.zeros(1200)])

def add_t(sound):
    """Cuts where the vowel has faded, then adds a short silence and the T from word-not.mp3."""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(OUT / 'word-not.mp3'), '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    level = lambda x: np.sqrt(np.mean(x[:len(x) // 120 * 120].reshape(-1, 120) ** 2, axis=1))  # every 5 ms
    donor = np.frombuffer(raw, np.float32)
    loud = level(donor)
    half = len(loud) // 2
    t = donor[(half + loud[half:-20].argmin()) * 120:].copy()  # the quietest moment comes just before the T
    t[:60] *= np.linspace(0, 1, 60)
    loud = level(sound)
    quiet = np.flatnonzero(loud[loud.argmax():] < 0.02)
    vowel = sound[:(loud.argmax() + quiet[0]) * 120 if len(quiet) else None].copy()
    vowel[-720:] *= np.linspace(1, 0, 720)
    return tidy(np.concatenate([vowel, np.zeros(int(RATE * 0.045)), t * 0.9]))

def heard(sound):
    padded = np.pad(sound, RATE // 2)
    audio = np.interp(np.arange(0, len(padded), 1.5), np.arange(len(padded)), padded).astype(np.float32)
    return plain(' '.join(s.text for s in ears.transcribe(audio, language='en', beam_size=5, temperature=0)[0]))

def matches(got, want):
    return len(got) == len(want) and all(g == w or any(g in s and w in s for s in SAME) for g, w in zip(got, want))

def record(name, text, speeds):
    path = OUT / f'{name}.mp3'
    if path.exists():
        return
    takes = []
    for speed in speeds:
        for said in ([SOUNDS[text]] if text in SOUNDS else [f'{text}.', f'{text}!', f'The next word is: {text}.', f'Listen. {text.capitalize()}.'] if ' ' not in text else [text]):
            sound, _ = kokoro.create(said, voice='am_michael', speed=speed, lang='en-us', is_phonemes=text in SOUNDS)
            sound = np.asarray(sound).squeeze()
            sound = tidy(last_word(sound) if ' ' in said and ' ' not in text else sound)
            if text in PUFFS:
                sound = soft_end(sound, 0.05)
            got = heard(sound)
            takes.append((sound, got))
            if matches(got, plain(text)):
                break
        else:
            continue
        break
    else:
        sound = takes[0][0]
        print(f'CHECK BY EAR {name}: heard {[" ".join(g) for _, g in takes]}', flush=True)
    if text in NEEDS_T:
        sound = add_t(sound)
        print(f'{name} with its T: heard {heard(sound)}', flush=True)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '64k', str(path)],
                   input=sound.astype(np.float32).tobytes(), check=True)

part, parts = map(int, (sys.argv[2] if len(sys.argv) > 2 else '0/1').split('/'))
jobs = [(*item, [0.9, 0.8, 1.0]) for item in todo['words'].items()]
jobs += [(*item, [0.85, 0.8, 0.95]) for item in todo['sentences'].items()]
for job in jobs[part::parts]:
    record(*job)
