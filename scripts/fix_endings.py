"""Records single words again, in the same voice, until they are heard right and end clearly (see ending.py). Each word
is said in many ways, and the one that a speech recognizer is most sure of is kept. Needs ffmpeg, and kokoro-v1.0.onnx
and voices-v1.0.bin in one folder (see make_drill_voice.py).
Run: uv run --python 3.12 --with kokoro-onnx --with faster-whisper scripts/fix_endings.py FOLDER OUT pat sat sag
OUT is a folder for the new recordings. Listen to them, then copy them to public/voice and run npm run build."""
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
import onnxruntime
from faster_whisper import WhisperModel
from kokoro_onnx import Kokoro

from ending import CLEAR, burst

RATE = 24000
LOUDNESS = 10 ** (-18.6 / 20)  # the same as the other words
folder, out, words = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3:]
options = onnxruntime.SessionOptions()
options.intra_op_num_threads = 3  # leaves room for other runs
options.add_session_config_entry('session.intra_op.allow_spinning', '0')
kokoro = Kokoro.from_session(onnxruntime.InferenceSession(str(folder / 'kokoro-v1.0.onnx'), options, providers=['CPUExecutionProvider']), str(folder / 'voices-v1.0.bin'))
ears = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=3)

def tidy(sound):
    loud = np.flatnonzero(np.abs(sound) > 0.01)
    sound = sound[max(0, loud[0] - 600):loud[-1] + 1200]
    sound = sound * LOUDNESS / np.sqrt(np.mean(sound ** 2))
    return np.tanh(sound / 0.85) * 0.85 if np.abs(sound).max() > 0.85 else sound

def last_word(sound):
    loud = np.flatnonzero(np.abs(sound) > 0.01)
    pauses = np.flatnonzero(np.diff(loud) > RATE * 0.16)  # longer than the quiet before a final t
    return sound[max(0, loud[pauses[-1] + 1] - 600):] if len(pauses) else None

def heard(sound):
    """What the recognizer hears, and how sure it is."""
    padded = np.pad(sound, RATE // 2)
    audio = np.interp(np.arange(0, len(padded), 1.5), np.arange(len(padded)), padded).astype(np.float32)
    parts = list(ears.transcribe(audio, language='en', beam_size=5, temperature=0)[0])
    return re.sub(r'[^a-z]', '', ''.join(p.text for p in parts).lower()), (min(p.avg_logprob for p in parts) if parts else -9)

for word in words:
    sounds = kokoro.tokenizer.phonemize(word, 'en-us').strip()
    ways = [(f'{word}.', False), (f'{word}!', False), (f'{word}?', False), (f'The next word is... {word}.', False), (f'The next word is... {word}!', False), (f'This word is... {word}.', False), (f'This is... {word}!', False), (f'{sounds}!', True), (f'{sounds}t.' if word[-1] == 't' else f'{sounds}.', True)]
    good, rest = [], []
    for said, spelled in ways:
        for speed in (1.0, 0.9, 0.8, 0.7):
            sound = np.asarray(kokoro.create(said, voice='am_michael', speed=speed, lang='en-us', is_phonemes=spelled)[0]).squeeze()
            phrase = sound if ' is' in said else None
            if phrase is not None: sound = last_word(sound)
            if sound is None or not RATE * 0.25 < len(sound): continue
            sound = tidy(sound)
            if len(sound) > RATE * 1.0: continue
            end = burst(sound)
            (good if end >= CLEAR or not re.search(r'([tg]|[aeiou]te)$', word) else rest).append((said, speed, end, sound, phrase))
    takes = []
    for said, speed, end, sound, phrase in good or rest:
        text, sure = heard(sound)
        # A short word is hard to recognize alone, so a word that was cut out of a phrase may also be heard right in there.
        if text != word and phrase is not None and re.search(rf'is{word}$', heard(phrase)[0]): text, sure = word, sure - 1
        takes.append((text, sure, said, speed, end, sound))
    takes.sort(key=lambda t: (t[0] == word, t[4] < 30, t[1]), reverse=True)  # a t that is too loud sounds like a second word
    text, sure, said, speed, end, sound = takes[0]
    print(f'{"ok   " if text == word and good else "CHECK"} {word}: heard "{text}" ({sure:.2f}), end {end:.0f} dB, {len(sound) / RATE:.2f}s, from "{said}" at {speed}; {len(good)} clear, {sum(t[0] == word for t in takes)} heard right', flush=True)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '48k', str(out / f'word-{word}.mp3')], input=sound.astype(np.float32).tobytes(), check=True)
