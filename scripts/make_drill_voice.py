"""Records the words and sentences of Victory Spelling, and every word of Word Match that has no recording yet, with
Kokoro's "Michael", the voice of every game. Each is tried a few ways until a speech recognizer hears it right. Files
that exist are kept, so to record one again, delete it first. Needs ffmpeg, node, and kokoro-v1.0.onnx and
voices-v1.0.bin in one folder, from https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
Run: uv run --python 3.12 --with kokoro-onnx --with faster-whisper scripts/make_drill_voice.py FOLDER 0/4
(and 1/4, 2/4, 3/4 at the same time; then npm run build). With an NVIDIA card add --gpu and run it once, as 0/1, in an
environment with onnxruntime-gpu[cuda,cudnn] instead of onnxruntime: it is many times faster."""
import ctypes
import difflib
import json
import re
import site
import subprocess
import sys
from pathlib import Path

import numpy as np
import onnxruntime
from faster_whisper import WhisperModel
from kokoro_onnx import Kokoro

from ending import CLEAR, burst

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'voice'
RATE = 24000
LOUDNESS = 10 ** (-18.6 / 20)  # the same as the other words
# Words that are said in two ways: the one that is meant.
SAID = {'gnu': 'nˈu', 'comb': 'kˈoʊm', 'bull': 'bˈʊl', 'pull': 'pˈʊl', 'colt': 'kˈoʊlt', 'dote': 'dˈoʊt', 'straw': 'stɹˈɔ', 'squat': 'skwˈɑt', 'meddle': 'mˈɛdəl', 'nutty': 'nˈʌti', 'putting': 'pˈʊtɪŋ', 'shutting': 'ʃˈʌtɪŋ', 'live': 'lˈaɪv', 'tear': 'tˈɪɹ', 'close': 'klˈoʊz', 'a': 'ʌ', 'the': 'ðʌ'}

jobs = json.loads(subprocess.run(['node', '--input-type=module', '-e', '''
import { readFileSync } from "node:fs";
import { levels } from "./public/games/words/words.js";
globalThis.window = { addEventListener() {} };
const { wordFile, sentenceFile } = await import("./public/core/voice.js");
const rows = readFileSync("words/drill-pages.txt", "utf8").split("\\n").filter((l) => !l.startsWith("#") && / \\| (pic|say|extra) \\| /.test(l)).map((l) => l.split(" | "));
const jobs = new Map();
for (const item of levels.flatMap((l) => l.items)) jobs.set(wordFile(item.word), item.word);
for (const [word, kind, text] of rows) {
  jobs.set(wordFile(word), word);
  if (kind === "say") jobs.set(sentenceFile(text), text);
}
console.log(JSON.stringify([...jobs]));'''], cwd=ROOT, capture_output=True, text=True, check=True).stdout)

folder = Path(sys.argv[1])
GPU = '--gpu' in sys.argv
if GPU:  # both programs must find the card's libraries
    onnxruntime.preload_dlls()
    for lib in sorted(f for s in site.getsitepackages() for f in Path(s).glob('nvidia/*/lib/libcu*.so*')):
        try: ctypes.CDLL(str(lib), mode=ctypes.RTLD_GLOBAL)
        except OSError: pass
options = onnxruntime.SessionOptions()
options.intra_op_num_threads = 3  # leaves room for the other runs
options.add_session_config_entry('session.intra_op.allow_spinning', '0')
kokoro = Kokoro.from_session(onnxruntime.InferenceSession(str(folder / 'kokoro-v1.0.onnx'), options, providers=['CUDAExecutionProvider', 'CPUExecutionProvider'] if GPU else ['CPUExecutionProvider']), str(folder / 'voices-v1.0.bin'))
ears = WhisperModel('small.en', device='cuda', compute_type='int8_float16') if GPU else WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=3)
plain = lambda text: re.sub(r'[^a-z0-9]', '', text.lower())
spoken = lambda text: re.sub(r'[^a-zæɑɔəɚɛɜɡɪɹʃʊʌʒʤʧθðŋɾ]', '', kokoro.tokenizer.phonemize(text, 'en-us'))

def tidy(sound):
    """Trims the silence and evens out the volume."""
    loud = np.flatnonzero(np.abs(sound) > 0.01)
    sound = sound[max(0, loud[0] - 600):loud[-1] + 1200]
    sound = sound * LOUDNESS / np.sqrt(np.mean(sound ** 2))
    return np.tanh(sound / 0.85) * 0.85 if np.abs(sound).max() > 0.85 else sound

def last_word(sound):
    """The part after the last long pause, or None if it is not clear where that is."""
    loud = np.flatnonzero(np.abs(sound) > 0.01)
    pauses = np.flatnonzero(np.diff(loud) > RATE * 0.16)  # longer than the quiet before a final p or t
    if not len(pauses): return None
    sound = sound[max(0, loud[pauses[-1] + 1] - 600):]
    return sound if RATE * 0.2 < len(sound) < RATE * 1.9 else None

def heard(sound):
    padded = np.pad(sound, RATE // 2)
    audio = np.interp(np.arange(0, len(padded), 1.5), np.arange(len(padded)), padded).astype(np.float32)
    return ' '.join(s.text for s in ears.transcribe(audio, language='en', beam_size=3, temperature=0)[0]).strip()

LEAD = 'The next word is'
def tries(name, text):
    """What to say, whether it is written in sounds, and how fast."""
    if name.startswith('sentence-'):
        for speed in (0.9, 0.82, 1.0): yield text.replace('gnu', 'new'), False, speed  # the voice says the silent g
    elif text.lower() in SAID:
        for speed in (0.85, 0.75): yield SAID[text.lower()] + '.', True, speed
    else:
        # Alone first. A short word is hard to recognize alone, so then it is checked at the end of a phrase and cut out.
        for speed in (0.9, 0.8):
            for said in (f'{text}.', f'{LEAD}... {text}.', f'{LEAD}: "{text}."', f'{text}!'): yield said, False, speed

same = lambda got, text: plain(got) == plain(text) or spoken(got) == spoken(text)  # sail and sale sound the same
part, parts = map(int, sys.argv[2].split('/'))
for name, text in [job for job in jobs if not (OUT / f'{job[0]}.mp3').exists()][part::parts]:
    takes = []
    for said, sounds, speed in tries(name, text):
        sound = np.asarray(kokoro.create(said, voice='am_michael', speed=speed, lang='en-us', is_phonemes=sounds)[0]).squeeze()
        if said.startswith(LEAD):
            word = last_word(sound)
            if word is None: continue
            got = re.sub(r'^.*?next words? (is|are)\W*', '', heard(sound), flags=re.I)
            sound = word
        else:
            got = heard(tidy(sound))
        takes.append((got, tidy(sound)))
        # The recognizer guesses a t that is not there, so that is checked too. fix_endings.py tries harder.
        unclear = not name.startswith('sentence-') and re.search(r'(t|[aeiou]te)$', text) and burst(takes[-1][1]) < CLEAR
        if same(got, text) and not unclear: break
    else:
        takes.append(max(takes, key=lambda take: difflib.SequenceMatcher(None, spoken(take[0]), spoken(text)).ratio()))
        print(f'CHECK {name} | {text} | {[t[0] for t in takes[:-1]]}', flush=True)
    rate = '32k' if name.startswith('sentence-') else '48k'
    done = OUT / f'{name}.mp3'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', rate, '-f', 'mp3', str(done) + '.part'], input=takes[-1][1].astype(np.float32).tobytes(), check=True)
    Path(str(done) + '.part').rename(done)
