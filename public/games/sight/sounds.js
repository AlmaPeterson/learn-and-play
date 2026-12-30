// How each sight word is sounded out. Many do not sound like their letters: "said" is s, e, d.
// Letters that make one sound are together, and a silent letter goes with its neighbor.
// ai=e: the letters ai say the sound in sound-e.mp3. Without =, the letters make their usual sound.
// A capital is the long sound, which is the letter's name: y=I in "my". Two sounds: o=w+u in "one".
import { soundFiles } from '../../core/voice.js';

const spellings = `
  I=I | a=u | g o=O | th=dh e=u | i s=z | u p | s ee=E | m y=I | i t | c a n | o n | w e=E | a n d | h e=E | t o=oo
  i n | y ou=oo | l oo=uu k | l i=I ke=k | sh e=E | n o=O | a t | w a=u s=z | s o=O | n o t | are=ar | h i m
  g e t | f or=or | h i s=z | a n | d o=oo | h a d | o=w+u ne=n | b u t | d ay=A | b e=E | tw=t o=oo | i f
  or=or | d i d | h er=r | a=o ll=l | b y=I | s i t | h a s=z | a s=z | t i=I me=m | th=dh ey=A | d ow=ow n | m a=A ke=k
  th=dh i s | w i ll=l | ou=ow t | n ow=ow | th=dh a t | i n t o=oo | h a ve=v | f r o=u m | th=dh e n
  w i th | s ai=e d | w ay=A | wh=w a=u t | l o ng=ng | c o=u me=m | wh=w e n | s o=u me=m | m a=A de=d
  th=dh e m | h ow=ow | w ere=r | y our=or | m ay=A | f ir=r s t | m ore=or | f i=I n d | wh=w i ch=ch
  p ar=ar t | ea=E ch=ch | c a=o ll=l ed=d | th=dh a n | wh=h o=oo | w a=o t er=r | b ee=i n | a=u b ou=ow t | w or=r d s=z
  oi=oy l | m a=e n y=E | o=u th=dh er=r | o=u f=v | th=dh ere=air | wr=r i=I te=t | u=U se=z | th=dh e=E se=z | c oul=uu d
  th=dh eir=air | w oul=uu d | n u m b er=r | p eo=E p le=l`;

// "ar" is the name of the letter R, and "or" is a word that is recorded already.
const special = { ar: 'letter-r', or: 'word-or' };
const fileOf = (sound) => special[sound] || (/^[A-Z]$/.test(sound) ? `letter-${sound.toLowerCase()}` : `sound-${sound}`);
const words = new Map(spellings.trim().split(/[|\n]/).map((line) => {
  const parts = line.trim().split(' ').map((part) => {
    const [letters, sounds] = part.split('=');
    return { letters, files: sounds ? sounds.split('+').map(fileOf) : soundFiles(letters) };
  });
  return [parts.map(({ letters }) => letters).join(''), parts];
}));

// [{ letters: 's', files: ['sound-s'] }, { letters: 'ai', files: ['sound-e'] }, ...]
export const soundsOf = (word) => words.get(word);
