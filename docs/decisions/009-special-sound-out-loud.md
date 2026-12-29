# 009: The special sound is said before the word (2026-12-29)

- **Asked for by the owner:** when Special Sounds Spelling shows a word, it says "B, R, says br, in brown". Tapping the picture then says it again.
- **While spelling, only the word is said,** and "I'm ready" stops the voice, so it does not spell the start of the word for the child.
- One recording for each of the 18 sounds, followed by the word's own recording. Whole sentences were tried, but "says sk" ran together and "S, P" came out wrong.
- `scripts/make_spelling_voice.py` makes them, in the same voice as the words.

**Update, same day:** the first recordings ended in a short "uh" ("bruh", "druh"), and the owner did not want it. Now R, M, N, L and W are held ("brrr", "smmm") and "sp" and "sk" end in a whispered P or K. The script measures each one to check that no vowel is left.
