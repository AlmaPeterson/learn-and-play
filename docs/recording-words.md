# Recording words: what we learned

Add to this whenever a recording teaches us something. The voice is Kokoro "Michael" (`am_michael`); the owner has the last word, by ear.

## Which script
- `scripts/make_drill_voice.py` records every word and sentence that has no file yet.
- `scripts/fix_endings.py` records single words again, in many ways, and keeps the best. Use it for a word that sounds wrong.
- `scripts/make_tap_voice.py` records "Tap every A" to Z, and the name of a letter again.
- `scripts/ending.py` measures whether the end of a word can be heard. Both scripts use it.
- The two model files are big and not in the project. On the owner's computer they are in `~/.cache/kokoro`.

## What goes wrong
- **The last sound disappears.** In pat, the t is a short silence and then a small burst of air. The voice sometimes leaves the burst out, and pat sounds like pa. On 2027-01-01, 12 of the 347 recordings that end in a t sound had this.
- **The speech recognizer does not notice.** It guesses the missing sound and still writes "Pat". So measure the burst too: after the quiet moment, the sound must come back up by at least 5 decibels.
- **A burst of more than about 30 decibels** may sound like a second word ("pat-t"). Take a softer one if there is one.
- **The first or last sound turns into another.** Ham was heard as "Damn", and sat as "sad". Listen to short words that rhyme with many others.
- **A soft g, d or b at the end is often normal.** People do it too. Of 33 short words with g, 26 have no burst. Do not record them all again; ask the owner about the ones that sound wrong.
- **Kay sounded like key.** The "eh" at the start of "ay" was too short, and the recognizer still wrote "K". `make_tap_voice.py` measures how long the mouth is open (the lowest resonance is above 400 Hz), and keeps a take where it lasts.
- **R sounded like the o of cop.** The r at the end was missing, and the recognizer still wrote "R". In a real r the third resonance falls below 1950 Hz: in car it does, in cop never. `make_tap_voice.py` measures that. Writing the r twice (`ˈɑɹɹ`) and a small pause before it help.
- **Test a new measurement first** on words that are surely right and surely wrong, such as car and cop. The first one for r gave zero for both.
- **A silent e counts:** spite ends in a t sound.

## What helps
- **Say it at the end of a phrase, then cut it out:** "The next word is... pat!" gave the best take for most words. The three dots make a pause to cut at.
- **Cut only at a pause longer than 0.16 seconds.** The quiet moment before a final t is shorter, and cutting there loses the t.
- **Slower is clearer:** speed 0.7 to 0.8 won most often. Much longer than 0.9 seconds sounds odd.
- **"!" and "." give different takes.** Try both, and "?" for longer words.
- **Writing the sounds with a double t** (`ˈɛɡzɪtt.`) makes the t stronger. Good for exit; too strong for pat.
- **For a stubborn word, use a sentence where only that word fits:** "Today I sit. Yesterday I... sat."
- **Listen to the whole phrase with the recognizer as well.** It is bad at very short words alone, so a good take can look wrong.
- **Make about 30 takes and pick,** instead of stopping at the first that is heard right. Often only 1 to 5 of them are.

## Before saving
- Trim the silence and use the same loudness as the other words (-18.6 dB). The scripts do this.
- Keep the old files until the owner has listened to the new ones.
- Then `npm run build` and `npm test`.

## Still to check by ear
- **sat** (2027-01-01): the t is clear now, but alone the recognizer hears "sad".
- **The letters K and R** (2027-01-01): recorded again, alone and in "Tap every". Also "Tap every H" and "Tap every S", which the recognizer heard right only 2 times.
