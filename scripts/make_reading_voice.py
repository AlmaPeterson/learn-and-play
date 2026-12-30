"""Records words with Kokoro's "Michael" for Level Reading, the same way as make_sight_voice.py.
Each word is tried a few ways until a speech recognizer hears it right. Files that exist are kept, so to record one
again, delete it first. Needs ffmpeg, and kokoro-v1.0.onnx and voices-v1.0.bin in one folder, from
https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
Run: uv run --python 3.12 --with kokoro-onnx --with faster-whisper scripts/make_reading_voice.py FOLDER [0/3]"""
# doll, fell, shell, quill, spill, drill and grill were made louder toward the end by hand, because the l faded away. Keep those files.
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
SAME = {'plum': {'plumb'}, 'grill': {'grille'}, 'chick': {'chic'}, 'shed': {'shedd'}, 'chop': {'chopp'}, 'path': {'pathe'}, 'sack': {'sac'}, 'dock': {'doc'}, 'pack': {'pac'}, 'tack': {'tac'}, 'lock': {'loch', 'locke'}, 'wed': {'wedd'}, 'red': {'read'}, 'ten': {'10'}, 'jet': {'jett'}, 'gem': {'jem'}, 'sun': {'son'}, 'bun': {'bunn'}, 'bud': {'budd'}, 'buzz': {'buz'}, 'six': {'6'}, 'fin': {'finn'}, 'mitt': {'mit'}, 'cot': {'caught'}, 'ax': {'axe', 'acts'}, 'mat': {'matt'}, 'tap': {'tapp'}, 'ram': {'rahm'}, 'wag': {'wagg'}, 'lap': {'lapp'}}
# A few words only come out clearly when the sounds are spelled out for the voice. Short vowels only, so far.
SOUNDS = {'a': 'ˈæ', 'e': 'ˈɛ', 'i': 'ˈɪ', 'o': 'ˈɑ', 'u': 'ˈʌ', 'c': 'k', 'j': 'ʤ', 'r': 'ɹ', 'x': 'ks', 'g': 'ɡ', 'y': 'j'}
sounds = lambda word: ''.join(SOUNDS.get(letter, letter) for letter in re.sub(r'(.)\1', r'\1', word.replace('ck', 'k').replace('qu', 'kw').replace('sh', 'ʃ').replace('ch', 'ʧ').replace('th', 'θ').replace('wh', 'w')))
words = re.findall(r'^([a-z]+) \|', (ROOT / 'words' / 'our-words.txt').read_text(), re.M)

folder = Path(sys.argv[1])
options = onnxruntime.SessionOptions()
options.intra_op_num_threads = 4  # leaves room for the other runs
options.add_session_config_entry('session.intra_op.allow_spinning', '0')
kokoro = Kokoro.from_session(onnxruntime.InferenceSession(str(folder / 'kokoro-v1.0.onnx'), options, providers=['CPUExecutionProvider']), str(folder / 'voices-v1.0.bin'))
ears = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=4)

def tidy(sound):
    """Trims the silence and evens out the volume."""
    loud = np.flatnonzero(np.abs(sound) > 0.01)
    sound = sound[max(0, loud[0] - 600):loud[-1] + 1200]
    sound = sound * LOUDNESS / np.sqrt(np.mean(sound ** 2))
    return np.tanh(sound / 0.85) * 0.85 if np.abs(sound).max() > 0.85 else sound

def last_word(sound):
    """The part after the last long pause. Short words are clearer at the end of a phrase than alone."""
    loud = np.flatnonzero(np.abs(sound) > 0.01)
    pauses = np.flatnonzero(np.diff(loud) > RATE * 0.12)  # longer than the quiet before a final p or t
    return sound[loud[pauses[-1] + 1] - 600:] if len(pauses) else sound

def heard(sound):
    padded = np.pad(sound, RATE // 2)
    audio = np.interp(np.arange(0, len(padded), 1.5), np.arange(len(padded)), padded).astype(np.float32)
    return re.sub(r'[^a-z0-9 ]', '', ' '.join(s.text for s in ears.transcribe(audio, language='en', beam_size=5, temperature=0)[0]).lower()).strip()

part, parts = map(int, (sys.argv[2] if len(sys.argv) > 2 else '0/1').split('/'))
for word in [w for w in words if not (OUT / f'word-{w}.mp3').exists()][part::parts]:
    takes = []
    tries = [(said, False, speed) for speed in (0.9, 0.8) for said in (f'{word}.', f'The next word is: {word}.', f'{word}!')]
    tries += [(said, True, speed) for speed in (0.9, 0.75) for said in (f'{sounds(word)}!', f'wˈʌn, tˈu, θɹˈi...   {sounds(word)}.')]
    for said, spelled, speed in tries:
        sound = np.asarray(kokoro.create(said, voice='am_michael', speed=speed, lang='en-us', is_phonemes=spelled)[0]).squeeze()
        sound = tidy(last_word(sound) if ' ' in said else sound)
        takes.append((heard(sound), said, sound))
        if (takes[-1][0] == word or takes[-1][0] in SAME.get(word, ())) and 0.42 < len(sound) / RATE < 1: break
    else:
        takes.append(takes[0])
        print(f'CHECK BY EAR {word}: heard {[t[0] for t in takes[:-1]]}', flush=True)
    text, said, sound = takes[-1]
    print(f'{word}: "{text}" from "{said}" {len(sound) / RATE:.2f}s', flush=True)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '64k', str(OUT / f'word-{word}.mp3')], input=sound.astype(np.float32).tobytes(), check=True)
