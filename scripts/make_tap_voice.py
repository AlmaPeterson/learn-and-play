"""Records "Tap every A" up to Z for Letter Pop, with Kokoro's "Michael", the voice of every game, and the name of a
letter again if it is asked for. "Tap every A" and not "Tap all the A's", so the name of the letter is heard as it is.
Each is said in many ways. Of the takes that a speech recognizer hears right, the one with the clearest letter is kept:
in A, H, J and K the "eh" of "ay" must last, or kay sounds like key. Files that exist are kept, so to record one again,
delete it first. Needs ffmpeg and the two Kokoro files (see make_drill_voice.py) in one folder.
Run: uv run --python 3.12 --with kokoro-onnx --with faster-whisper scripts/make_tap_voice.py FOLDER [letter-k ...]
(then npm run build)."""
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
SAME = dict(a='ay', b='be bee', c='see sea', e='', g='gee', i='eye', j='jay', k='kay', l='el elle ell', m='em', n='en',
            o='oh', p='pee', q='queue cue', r='are', s='es ess', t='tea tee', u='you', v='vee', w='', x='ex', y='why',
            z='zee', h='', f='eff', d='dee')

folder, again = Path(sys.argv[1]), sys.argv[2:]
options = onnxruntime.SessionOptions()
options.intra_op_num_threads = 4
options.add_session_config_entry('session.intra_op.allow_spinning', '0')
kokoro = Kokoro.from_session(onnxruntime.InferenceSession(str(folder / 'kokoro-v1.0.onnx'), options, providers=['CPUExecutionProvider']),
                             str(folder / 'voices-v1.0.bin'))
ears = WhisperModel('small.en', device='cpu', compute_type='int8', cpu_threads=4)

def tidy(sound):
    loud = np.flatnonzero(np.abs(sound) > 0.01)
    sound = sound[max(0, loud[0] - 600):loud[-1] + 1200]
    sound = sound * LOUDNESS / np.sqrt(np.mean(sound ** 2))
    return np.tanh(sound / 0.85) * 0.85 if np.abs(sound).max() > 0.85 else sound

def slower(sound):  # to 16000 a second
    return np.interp(np.arange(0, len(sound), 1.5), np.arange(len(sound)), sound).astype(np.float32)

def heard(sound):
    parts = list(ears.transcribe(slower(np.pad(sound, RATE // 2)), language='en', beam_size=5, temperature=0)[0])
    return re.sub(r'[^a-z ]', '', ' '.join(p.text for p in parts).lower()).strip(), min((p.avg_logprob for p in parts), default=-9)

def open_time(sound):
    """Seconds in the last 0.6 in which the mouth is open as in "eh" (lowest resonance above 400 Hz), not as in "ee"."""
    x, count = slower(sound)[-9600:], 0
    for i in range(0, len(x) - 480, 160):
        part = x[i:i + 480]
        if np.sqrt(np.mean(part ** 2)) < 0.04: continue
        part = np.append(part[0], part[1:] - 0.95 * part[:-1]) * np.hamming(480)
        r = np.correlate(part, part, 'full')[479:496]
        table = np.array([[r[abs(a - b)] for b in range(16)] for a in range(16)]) + np.eye(16) * r[0] * 1e-6
        roots = np.roots(np.append(1, -np.linalg.solve(table, r[1:])))
        roots = roots[roots.imag > 0]
        pitch, width = np.angle(roots) * 16000 / (2 * np.pi), -np.log(np.abs(roots)) * 16000 / np.pi
        found = sorted(pitch[(width < 500) & (pitch > 180)])
        count += bool(found) and 400 < found[0] < 800
    return count * 0.01

def record(name, letter, before):
    sounds, takes = NAMES[letter], []
    ways = [sounds] + ([sounds.replace('eɪ', 'eːɪ'), sounds.replace('eɪ', 'ɛɪ')] if 'eɪ' in sounds else [])
    for way in ways:
        for lead in before:
            for end in '.!':
                for speed in (0.95, 0.85, 0.75):
                    sound = np.asarray(kokoro.create(lead + way + end, voice='am_michael', speed=speed, lang='en-us', is_phonemes=True)[0]).squeeze()
                    if lead.startswith('lˈɪsən'):  # only the letter is kept
                        loud = np.flatnonzero(np.abs(sound) > 0.01)
                        gaps = np.diff(loud)
                        if gaps.max() < RATE * 0.05: continue
                        sound = sound[max(0, loud[gaps.argmax() + 1] - 600):]
                    sound = tidy(sound)
                    text, sure = heard(sound)
                    start = 'tap every ' if name.startswith('sentence') else ''
                    right = text in [start + said for said in [letter, *SAME[letter].split()]]
                    takes.append((right, min(open_time(sound), 0.25) * 4 * ('eɪ' in sounds) + sure, text, f'{way}{end} {speed}', open_time(sound), sound))
    right, _, text, how, opened, sound = max(takes, key=lambda t: t[:2])
    print(f'{"ok   " if right else "CHECK"} {name}: "{text}" from {how}, open {opened:.2f}s, {len(sound) / RATE:.2f}s, {sum(t[0] for t in takes)} of {len(takes)} right {"" if right else sorted({t[2] for t in takes})}', flush=True)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '64k',
                    str(OUT / f'{name}.mp3')], input=sound.astype(np.float32).tobytes(), check=True)

for name in again:
    if not (OUT / f'{name}.mp3').exists(): record(name, name[-1], ['', 'lˈɪsən. '])
for letter in NAMES:
    if not (OUT / f'sentence-tap-every-{letter}.mp3').exists(): record(f'sentence-tap-every-{letter}', letter, ['tˈæp ˈɛvɹi '])
