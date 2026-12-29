// One animal for each letter. The same animal is always used, so it can be learned.
// Pictures are in art/letters/, with a dash for each space.
export const animals = {
  A: 'ant', B: 'bear', C: 'cat', D: 'dog', E: 'elephant', F: 'fish', G: 'goat', H: 'horse',
  I: 'iguana', J: 'jellyfish', K: 'kangaroo', L: 'lion', M: 'monkey', N: 'narwhal', O: 'octopus',
  P: 'pig', Q: 'quail', R: 'rabbit', S: 'snake', T: 'tiger', U: 'umbrella bird', V: 'vulture',
  W: 'whale', X: 'x-ray fish', Y: 'yak', Z: 'zebra',
};
export const alphabet = Object.keys(animals);
export const artFor = (letter) => `art/letters/${animals[letter].replace(' ', '-')}.svg`;
