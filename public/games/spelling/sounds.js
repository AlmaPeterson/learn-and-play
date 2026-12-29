// The special sounds, in order, each with five common words. Shorter words come first.
// Chosen from word-frequency lists, skipping names, words that do not suit children or cannot be
// pictured, and words that do not make the sound ("two" and "sword" have a silent w).
// To add a word: a picture in art/spelling/, a recording in voice/word-NAME.mp3, and a line here.
const list = (text) => text.split(' ');
export const sounds = [
  { sound: 'br', words: list('brown break brain bring brother') },
  { sound: 'dr', words: list('drop draw drive dream drink') },
  { sound: 'pr', words: list('price press pretty present problem') },
  { sound: 'gr', words: list('grow great green group ground') },
  { sound: 'sm', words: list('small smart smile smell smoke') },
  { sound: 'sc', words: list('scan scale score scary scout') },
  { sound: 'sk', words: list('ski sky skin skip skill') },
  { sound: 'sp', words: list('spend speak speed space special') },
  { sound: 'cr', words: list('cry crazy cross crowd create') },
  { sound: 'tw', words: list('twin twist twice twelve twenty') },
  { sound: 'spl', words: list('split splash splatter splinter splendid') },
  { sound: 'spr', words: list('spring spread spray sprint sprinkle') },
  { sound: 'scr', words: list('screw screen script scream scratch') },
  { sound: 'squ', words: list('squad square squash squeeze squirrel') },
  { sound: 'sn', words: list('snow snap snake sneak snack') },
  { sound: 'sl', words: list('slip slow slide sleep slice') },
  { sound: 'str', words: list('street strong strike strange straight') },
  { sound: 'sw', words: list('swim swing sweet sweep switch') },
];
export const artFor = (word) => `art/spelling/${word}.svg`;
