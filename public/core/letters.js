// The rules of putting a word's letters in order. No screen code here, so it can be tested.

// The letters in a mixed order that never already spells the word, unless there is only one order.
export function scramble(word, random = Math.random) {
  const out = [...word];
  if (new Set(out).size < 2) return out;
  do {
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
  } while (out.join('') === word);
  return out;
}

// Which places are right. Letters are compared, not tiles, so either e in "sleep" may go first.
export const check = (word, letters) => [...word].map((letter, i) => letters[i] === letter);
