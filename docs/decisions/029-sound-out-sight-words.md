# 029: Sound out each sight word after spelling it (2026-12-30)

- **Owner's request:** when a sight word is spelled right, each sound is said while its letters light up. Then the whole word is said and lights up from the first letter to the last, as in Level Reading (028).
- **The real sounds are said, not the usual sound of each letter.** "said" is s, e, d, and "one" is w, u, n. Otherwise the sounds would not add up to the word. Letters that make one sound light up together, and a silent letter lights up with its neighbor. `games/sight/sounds.js` lists all 100 words.
- **Seven new sounds** (to, look, now, oil, there, long, and the soft th in "the") use the same voice, made by `scripts/make_sight_sounds.py`. They were measured, but the owner has not picked them by ear yet.
- **The next word waits until it has been said,** at most ten seconds if a recording does not load. The answer is saved and paid at once.
- **Bigger letters** (owner's request) in this game's spelling. Its longest words have 6 letters, so there is room. Special Sounds Spelling has words of 8 letters and stays as it was.
