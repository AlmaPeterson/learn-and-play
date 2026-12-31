"""Makes "B, R, says br, in" for each special sound, with Kokoro's "Michael". The game plays the word after it.
"B, R, says" is said in one go. The special sound and "in" are said by themselves, because "says sk" runs together. Files that exist are kept, so to make one again, delete it first.
Needs ffmpeg, node and the two Kokoro files described in make_sight_voice.py, in one folder.
Run: uv run --python 3.12 --with kokoro-onnx --with faster-whisper --with praat-parselmouth scripts/make_spelling_voice.py FOLDER
(then npm run build). Add 0/4, 1/4, 2/4 and 3/4 to share the work between four runs at once."""
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
import onnxruntime
import parselmouth
from faster_whisper import WhisperModel
from kokoro_onnx import Kokoro
from parselmouth.praat import call

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'voice'
RATE = 24000
STEP = 120  # 5 ms
LOUDNESS = 10 ** (-18.6 / 20)  # the same as the words
# Said with no "uh" at the end ("brrr", not "bruh"), as the owner asked.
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
    """The part after the first silence, which follows "Listen."."""
    loud = np.flatnonzero(np.abs(sound) > 0.02 * np.abs(sound).max())
    gaps = np.diff(loud)
    long = np.flatnonzero(gaps > RATE * 0.05)
    return sound[loud[(long[0] if len(long) else gaps.argmax()) + 1] - 240:loud[-1] + 240]

def say(phonemes, speed):
    sound, _ = kokoro.create(f'lˈɪsən. {phonemes}', voice='am_michael', speed=speed, lang='en-us', is_phonemes=True)
    sound = after_pause(np.asarray(sound).squeeze())
    return sound * LOUDNESS / np.sqrt(np.mean(sound ** 2))

def clean_start(sound, hiss):
    """The voice adds a murmur in front ("a-br"). Cuts to the hiss of an S, or to the silence before other letters."""
    if hiss:
        high, low = levels(sound, 4000, 12000), levels(sound, 100, 2500)
        run = first_run((high > 0.25 * high.max()) & (high > 0.35 * low), 8)
        return trim(sound[max(0, run[0] - 2) * STEP:]) if run else None
    middle = levels(sound, 800, 6000)
    run = first_run(middle < 0.06 * middle.max(), 5)
    return trim(sound[max(0, run[1] - 3) * STEP:]) if run and run[1] < 60 else None

def decibels(sound, low, high):
    loud = levels(sound, low, high)
    return 20 * np.log10(loud / loud.max() + 1e-5)

def fade(sound, end):
    sound = sound.copy()
    sound[:96] *= np.linspace(0, 1, 96)
    sound[-int(RATE * end):] *= np.linspace(1, 0, int(RATE * end)) ** 1.5
    return sound

def vowel_start(sound):
    run = first_run((decibels(sound, 800, 3500) > -14) & (decibels(sound, 80, 500) > -12), 5)
    return run[0] if run else None

def from_hiss(sound):
    high, low = levels(sound, 4000, 12000), levels(sound, 100, 2500)
    run = first_run((high > 0.25 * high.max()) & (high > 0.7 * low), 8)
    return (sound[max(0, run[0] - 2) * STEP:], sound[max(0, run[0] - 2) * STEP:(run[1] + 1) * STEP]) if run else (None, None)

def puff(letter):
    """The whispered start of P, T or K, with no voice."""
    for speed in (0.8, 0.7, 0.9, 0.6, 1.0):
        sound = say(f'{letter}ˈʌ.', speed)
        voice = first_run(decibels(sound, 80, 400) > -14, 6)
        air = sound[:voice[0] * STEP] if voice else sound[:0]
        if RATE * 0.035 < len(air) < RATE * 0.15 and levels(air, 1500, 11000).max() > 0.01:
            return fade(air * 0.35 / np.abs(air).max(), 0.02)
    return None

def with_r(phonemes, speed):
    """br, str: ends in a held R."""
    sound = say(f'{phonemes}ˈɜɹ.', speed)
    if phonemes[0] in 'pk':  # nothing to cut: these start with a puff of air
        start = sound if levels(sound[:RATE // 10], 2000, 11000).max() > 0.01 else None
    else:
        start = clean_start(sound, phonemes[0] == 's')
    run = first_run(decibels(start, 80, 4000) > -8, 5) if start is not None else None
    return fade(start[:run[0] * STEP + int(0.26 * RATE)], 0.12) if run else None

def with_hum(phonemes, speed):
    """sm, squ: said slowly, cut just before the vowel, and the M, N, L or W held a little longer."""
    sound = from_hiss(say(f'{phonemes}ˈʌ.', speed))[0]
    if sound is None:
        return None
    end = vowel_start(sound)
    if end is None:
        return None
    voice = decibels(sound, 80, 500)
    start = end
    while start > 0 and voice[start - 1] > -20:
        start -= 1
    start, end = (start + 2) * STEP, (end - 3) * STEP
    if end - start < RATE * 0.045:
        return None
    hum = sound[start:end].astype(float)
    wanted = 0.12 if phonemes[-1] == 'w' else 0.2
    hum = call(parselmouth.Sound(hum, RATE), 'Lengthen (overlap-add)', 75, 300, min(3, max(1.01, wanted * RATE / len(hum)))).values[0]
    mix = np.linspace(0, 1, 60)
    head = sound[:start + 60].copy()
    head[-60:] = head[-60:] * (1 - mix) + hum[:60] * mix
    return fade(np.concatenate([head, hum[60:]]), 0.07)

def with_oo(phonemes):
    """sw, tw: "swoo" and "twoo" with the short oo of "foot", as the owner asked. Said in one go, so the lips are
    already round for the W. Without that "sw" sounds like "sl". The T is not trimmed: clean_start() would cut it off."""
    sound = say(f'{phonemes}ˈʊ.', 0.7)
    if phonemes == 'sw':
        sound, hiss = from_hiss(sound)
        return fade(sound[:len(hiss) + int(0.3 * RATE)], 0.05)
    voice = first_run(decibels(sound, 80, 400) > -14, 6)[0] * STEP
    return fade(sound[:voice + int(0.3 * RATE)], 0.05)

def with_l():
    """spl: an S, a P right after it, and a short L from the same breath. It ends in the L, with no vowel, as the owner asked."""
    sound, hiss = from_hiss(say('splˈʌ.', 0.6))
    air = puff('p')
    if sound is None or air is None:
        return None
    start = len(hiss) + first_run(decibels(sound[len(hiss):], 80, 500) > -14, 6)[0] * STEP
    loud = levels(sound[start:], 80, 3000)
    end = start + np.flatnonzero(loud > 0.6 * loud[:60].max())[0] * STEP  # where the vowel begins
    held = sound[start:end].astype(float)
    held = call(parselmouth.Sound(held, RATE), 'Lengthen (overlap-add)', 75, 300, min(3, max(1.01, 0.16 * RATE / len(held)))).values[0]
    even = lambda part, level: part * 10 ** (level / 20) / np.sqrt(np.mean(part ** 2))
    held = even(held, -17)
    held[:int(0.015 * RATE)] *= np.linspace(0, 1, int(0.015 * RATE))
    return np.concatenate([fade(even(hiss, -22), 0.02), quiet(0.03), air[:int(0.05 * RATE)] * 0.8, fade(held, 0.05)])

def with_puff(phonemes, speed):
    """sp, sk: an S, then a whispered P or K."""
    hiss, air = from_hiss(say(f'{phonemes}ˈʌ.', speed))[1], puff(phonemes[1])
    return None if hiss is None or air is None else np.concatenate([fade(hiss, 0.02), quiet(0.06), air, quiet(0.03)])

def no_uh(blend, phonemes):
    """Checks the last part: an R has a low third resonance, a hum a low first one, and a puff no voice."""
    voice, end = parselmouth.Sound(np.pad(blend.astype(float), 2400), RATE), len(blend) / RATE + 0.1
    if phonemes in ('sp', 'sk'):
        tail = blend[-int(0.09 * RATE):]
        return levels(tail, 80, 400).max() < levels(tail, 400, 11000).max()
    formants = voice.to_formant_burg(maximum_formant=5000)
    middle = lambda n: np.nanmedian([formants.get_value_at_time(n, t) for t in np.arange(end - 0.17, end - 0.06, 0.01)])
    return middle(3) < 2000 if phonemes[-1] == 'ɹ' else middle(1) < 480

def make_blend(phonemes, speed):
    if phonemes in ('sw', 'tw'):
        return with_oo(phonemes)
    if phonemes == 'spl':
        return with_l()
    how = with_r if phonemes[-1] == 'ɹ' else with_puff if phonemes in ('sp', 'sk') else with_hum
    blend = how(phonemes, speed)
    if blend is None or not no_uh(blend, phonemes):
        return None
    start = blend[:RATE // 10]  # an S must still be there
    return blend if phonemes[0] != 's' or levels(start, 4000, 12000).mean() > 0.7 * levels(start, 100, 2500).mean() else None

def load(name):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(OUT / f'{name}.mp3'), '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)

def heard(sound):
    padded = np.pad(sound, RATE // 2)
    audio = np.interp(np.arange(0, len(padded), 1.5), np.arange(len(padded)), padded).astype(np.float32)
    return ' '.join(s.text for s in ears.transcribe(audio, language='en', beam_size=5, temperature=0, max_new_tokens=40)[0]).strip()

def right(text, sound, word):
    """The letters and "says" come first, and "in" and the word last. The sound itself is checked by no_uh()."""
    return re.fullmatch(f'{sound}says.*in{word}', re.sub('[^a-z]', '', text.lower()))

quiet = lambda seconds: np.zeros(int(RATE * seconds), np.float32)

NAMES = dict(b='bˈiː', c='sˈiː', d='dˈiː', g='dʒˈiː', k='kˈeɪ', l='ˈɛl', m='ˈɛm', n='ˈɛn', p='pˈiː', q='kjˈuː', r='ˈɑːɹ',
             s='ˈɛs', t='tˈiː', u='jˈuː', w='dˈʌbəljˌuː')

# The recognizer writes some right takes this way. Used only if no take is heard exactly.
SAME = dict(sl=('asellesays', 'aslsays'), sm=('asmsays',), sn=('asnsays',), sc=('ascsays',), squ=('askyouyousays', 'askqusays'))

def same_loudness(sound):
    """Only the loudness is changed. Changing the pitch or the speed of a recording made it sound like a computer."""
    loud = np.array([np.sqrt(np.mean(sound[i:i + 480] ** 2)) for i in range(0, len(sound) - 480, 240)])
    sound = sound * LOUDNESS / np.sqrt(np.mean(loud[loud > 0.1 * loud.max()] ** 2))
    return (sound * min(1, 0.9 / np.abs(sound).max())).astype(np.float32)

def clear_z(sound):
    """Makes the last Z louder: "says tw" sounded like "sa tw"."""
    high, low = levels(sound, 3000, 11000), levels(sound, 80, 3000)
    vowel = np.flatnonzero(low > 0.4 * low.max())[-1]
    hiss = np.flatnonzero(high[vowel:] > low[vowel:])
    if not len(hiss) or (vowel + hiss[0]) * STEP < 480:
        return None
    z, step, louder = (vowel + hiss[0]) * STEP, int(0.02 * RATE), np.ones(len(sound), np.float32)
    louder[z:] = 2.5
    louder[z - step:z] = np.linspace(1, 2.5, step)
    return fade(sound * louder, 0.02)

def spoken(sound, speed):
    """"S, W, says" in one go, cut in two where the S of "says" starts: the letters, and "says"."""
    between = ' — ' if sound == 'squ' else ', '  # with a comma, "S, Q" sounds like "ask you"
    take, _ = kokoro.create(f"{between.join(NAMES[letter] for letter in sound)}, sˈɛz,", voice='am_michael', speed=speed,
                            lang='en-us', is_phonemes=True)
    take = same_loudness(trim(np.asarray(take).squeeze()))
    hiss = levels(take, 3500, 11000) > levels(take, 80, 3000)
    runs, start = [], None
    for i, mark in enumerate([*hiss, False]):
        if mark and start is None:
            start = i
        elif not mark and start is not None:
            if i - start >= 6:
                runs.append(start)
            start = None
    if len(runs) < 2:
        return None
    cut = runs[-2] * STEP  # the last hiss is the Z
    return take[:cut], take[cut:]

def phrase(sound):
    """"S, W, says": the letters from a slow take, as the owner asked, and "says" from a normal one, because a slow
    "says" sounds like "soys"."""
    says = next(filter(None, (spoken(sound, speed) for speed in (0.9, 0.95, 0.85))))[1]
    close = None
    for speed in (0.72, 0.74, 0.7, 0.76, 0.78, 0.8, 0.82, 0.85):
        parts = spoken(sound, speed)
        if parts is None:
            continue
        letters, both = parts[0].copy(), 120  # 5 ms
        mix = np.linspace(0, 1, both, dtype=np.float32)
        take = clear_z(np.concatenate([letters[:-both], letters[-both:] * (1 - mix) + says[:both] * mix, says[both:]]))
        if take is None:
            continue
        text = re.sub('[^a-z]', '', heard(take).lower())
        if text == f'{sound}says':
            print(f'  {sound} {speed}: letters {len(letters) / RATE:.2f}s', flush=True)
            return take
        if close is None and text in SAME.get(sound, ()):
            close = take
        print(f'  {sound} {speed}: heard {text}', flush=True)
    return close

def sentence(start, blend, in_):
    """"S, W, says", the special sound, a little wait, "in"."""
    return np.concatenate([same_loudness(start), quiet(0.12), same_loudness(blend), quiet(0.3), same_loudness(in_)])

in_ = trim(say('ˈɪn.', 0.85))

def record(sound, word):
    path = OUT / f'blend-{sound}.mp3'
    takes, start = [], phrase(sound)
    if start is None:
        print(f'FAILED {path.stem}: no clear letters', flush=True)
        return
    for speed in (0.6, 0.7, 0.65, 0.75, 0.55, 0.8):
        blend = make_blend(SOUNDS[sound], speed)
        if blend is None:
            continue
        take = sentence(start, blend, in_)
        takes.append((take, heard(np.concatenate([take, quiet(0.18), load(f'word-{word}')])), len(blend) / RATE))
        if right(takes[-1][1], sound, word):
            break
    else:
        if not takes:
            print(f'FAILED {path.stem}: no take without a vowel', flush=True)
            return
        print(f'CHECK BY EAR {path.stem}: heard {[text for _, text, _ in takes]}', flush=True)
        takes.append(takes[0])
    print(f'{path.stem}: {takes[-1][1]} ({takes[-1][2]:.2f}s)', flush=True)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-b:a', '64k', str(path)],
                   input=takes[-1][0].astype(np.float32).tobytes(), check=True)

part, parts = map(int, (sys.argv[2] if len(sys.argv) > 2 else '0/1').split('/'))
for item in [s for s in sounds if not (OUT / f"blend-{s['sound']}.mp3").exists()][part::parts]:
    record(item['sound'], item['words'][0])
