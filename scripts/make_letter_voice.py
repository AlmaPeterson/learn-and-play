"""Records the letter names (A as "ay") and the short E sound with Kokoro's "Michael", the voice of every game.
Files that exist are kept, so to record one again, delete it first. Needs ffmpeg and the two Kokoro files
described in make_sight_voice.py, in one folder.
Run: uv run --python 3.12 --with kokoro-onnx --with faster-whisper scripts/make_letter_voice.py FOLDER
(then npm run build). Add 0/3, 1/3 and 2/3 to share the work between three runs at once."""
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
import onnxruntime
from faster_whisper import WhisperModel
from kokoro_onnx import Kokoro

OUT = Path(__file__).resolve().parent.parent / 'public' / 'voice'
RATE = 24000
LOUDNESS = 10 ** (-18.6 / 20)  # the same as the words
NAMES = dict(a='ˈeɪ', b='bˈiː', c='sˈiː', d='dˈiː', e='ˈiː', f='ˈɛf', g='dʒˈiː', h='ˈeɪtʃ', i='ˈaɪ', j='dʒˈeɪ',
             k='kˈeɪ', l='ˈɛl', m='ˈɛm', n='ˈɛn', o='ˈoʊ', p='pˈiː', q='kjˈuː', r='ˈɑːɹ', s='ˈɛs', t='tˈiː',
             u='jˈuː', v='vˈiː', w='dˈʌbəljˌuː', x='ˈɛks', y='wˈaɪ', z='zˈiː')
SAME = dict(a='ay eh hey', b='be bee', c='see sea', e='he', g='gee', i='eye', j='jay', k='kay okay', l='el elle ell', m='em',
            n='en and in', o='oh owe', p='pee', q='queue cue', r='are our', s='es ess', t='tea tee', u='you', v='vee',
            x='ex', y='why', z='zee', h='age', f='eff', d='dee', w='')

options = onnxruntime.SessionOptions()
options.intra_op_num_threads = 4  # more is slower
options.add_session_config_entry('session.intra_op.allow_spinning', '0')
folder = Path(sys.argv[1])
kokoro = Kokoro.from_session(onnxruntime.InferenceSession(str(folder / 'kokoro-v1.0.onnx'), options, providers=['CPUExecutionProvider']),
                             str(folder / 'voices-v1.0.bin'))
ears = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=4)

def say(phonemes, speed, after='lˈɪsən. '):
    """Said after "Listen.", which is cut off. Said alone, some letters get a murmur in front ("lee" for E)."""
    sound, _ = kokoro.create(after + phonemes, voice='am_michael', speed=speed, lang='en-us', is_phonemes=True)
    sound = np.asarray(sound).squeeze()
    loud = np.flatnonzero(np.abs(sound) > 0.01)
    if after:
        gaps = np.diff(loud)
        if gaps.max() < RATE * 0.05:
            return None  # no pause to cut at, as before C and F
        loud = loud[gaps.argmax() + 1:]
    sound = sound[max(0, loud[0] - 600):loud[-1] + 1200]
    sound = sound * LOUDNESS / np.sqrt(np.mean(sound ** 2))
    return np.tanh(sound / 0.85) * 0.85 if np.abs(sound).max() > 0.85 else sound

def heard(sound):
    padded = np.pad(sound, RATE // 2)
    audio = np.interp(np.arange(0, len(padded), 1.5), np.arange(len(padded)), padded).astype(np.float32)
    text = ' '.join(s.text for s in ears.transcribe(audio, language='en', beam_size=5, temperature=0)[0])
    return re.sub(r'[^a-z ]', '', text.lower()).strip()

def save(name, sound):
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '64k',
                    str(OUT / f'{name}.mp3')], input=sound.astype(np.float32).tobytes(), check=True)

part, parts = map(int, (sys.argv[2] if len(sys.argv) > 2 else '0/1').split('/'))
for letter, phonemes in list(NAMES.items())[part::parts]:
    if (OUT / f'letter-{letter}.mp3').exists():
        continue
    takes = []
    for speed, how in ((0.8, {}), (0.75, {}), (0.9, {}), (0.9, {'after': ''}), (0.8, {'after': ''}), (1.0, {'after': ''})):
        sound = say(phonemes + '.', speed, **how)
        if sound is None:
            continue
        takes.append((sound, heard(sound)))
        if takes[-1][1] in [letter, *SAME[letter].split()]:
            break
    else:
        takes.append(takes[0])
        print(f'CHECK BY EAR letter-{letter}: heard {[t for _, t in takes[:-1]]}', flush=True)
    save(f'letter-{letter}', takes[-1][0])

# A recognizer cannot judge a single vowel. This take was picked by measuring it against "bed" and "bad".
if part == 0 and not (OUT / 'sound-e.mp3').exists():
    save('sound-e', next(s for s in (say('ˈɛ.', speed) for speed in (0.6, 0.65, 0.7, 0.75, 0.8)) if s is not None))
