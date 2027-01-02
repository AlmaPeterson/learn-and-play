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

// tried: the letters that were wrong in each place, such as [Set { 'b' }, Set {}]. They cannot go there again.
// True if an open place has no letter left that may go there, so a letter that was put down must be wrong.
// letters: what is in each place, undefined when open. tray: the letters that are left.
export const stuck = (letters, tray, tried) => letters.some((there, i) => there === undefined && tray.every((l) => tried[i].has(l)));

// Which places are right. Letters are compared, not tiles, so either e in "sleep" may go first.
export const check = (word, letters) => [...word].map((letter, i) => letters[i] === letter);
