"""Does a recorded word end clearly? After the vowel, the t of pat is a short quiet moment and then a small burst of
air. The voice sometimes leaves that burst out, and then pat sounds like pa. A speech recognizer does not notice,
because it guesses the missing sound. Used by make_drill_voice.py and fix_endings.py."""
import numpy as np

CLEAR = 5  # decibels the sound has to come back up after the quiet moment

def burst(sound, rate=24000):
    """How many decibels the sound comes back up at the end of the word. Near 0: it only fades away."""
    n = int(rate * 0.015)
    level = np.array([20 * np.log10(1e-5 + np.sqrt(np.mean(sound[i:i + n] ** 2))) for i in range(0, len(sound) - n, n)])
    top = int(level.argmax())
    low, best = level[top], 0
    for now in level[top:]:
        low = min(low, now)
        if low < level[top] - 13: best = max(best, now - low)
    return best
