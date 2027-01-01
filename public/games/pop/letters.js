// What Letter Pop teaches: the letters, which ones are too alike to be fair, and the five games for each letter.
export const alphabet = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
export const sets = { upper: alphabet, lower: alphabet.map((l) => l.toLowerCase()) };

// Letters a child could fairly mix up. While learning one, the others in its group are never on the screen.
const alike = {
  upper: ['OQ', 'OC', 'OD', 'CG', 'EF', 'MW', 'MN', 'UV', 'VY', 'VW', 'PR', 'IL', 'IJ', 'IT', 'XK'],
  lower: ['bdpq', 'gqy', 'ilj', 'lt', 'ft', 'nmhur', 'uvy', 'vw', 'ao', 'ceo', 'sz', 'kx'],
};
export const tooAlike = (set, letter) => [...new Set(alike[set].filter((g) => g.includes(letter)).join(''))].filter((l) => l !== letter);

// The games, in the order they are played. The art and movement of each is in scenes.js.
export const games = ['balloons', 'corn', 'fish', 'stars', 'eggs'];

// The ABC song (an old tune that belongs to everyone), as steps above C, one note for each letter.
export const abcTune = [0, 0, 7, 7, 9, 9, 7, 5, 5, 4, 4, 2, 2, 2, 2, 0, 7, 7, 5, 4, 4, 2, 7, 5, 4, 0];
