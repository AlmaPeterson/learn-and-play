// Says letter names, letter sounds and words, from recordings in voice/. The files are saved for offline play.
import { getAudio, output } from './feedback.js';

const GAP = 0.18; // seconds between clips
const clips = new Map(); // file name -> promise of decoded audio
let playing = [];
let cues = []; // timers that tell the screen what is being said
let turn = 0;
let onTalk = () => {};
// listener(seconds) is called when something is said, with how long it takes, and with 0 when it is cut off.
export const whenTalking = (listener) => { onTalk = listener; };

// Older iPads only support the callback form of decodeAudioData.
const decode = (audio, data) => new Promise((resolve, reject) => { audio.decodeAudioData(data, resolve, reject); });

function clip(audio, name) {
  if (!clips.has(name)) {
    clips.set(name, fetch(`voice/${name}.mp3`)
      .then((response) => { if (!response.ok) throw new Error(name); return response.arrayBuffer(); })
      .then((data) => decode(audio, data))
      .catch(() => { clips.delete(name); return null; })); // stay quiet, and try again next time
  }
  return clips.get(name);
}

const nameFile = (letter) => `letter-${letter.toLowerCase()}`;
const soundFile = (letter) => `sound-${letter.toLowerCase()}`;
// 'br' is in blend-br.mp3: "B, R, says br, in"
export const blendFile = (sound) => `blend-${sound}`;
// 'Ice cream' is in word-ice-cream.mp3
export const wordFile = (word) => `word-${word.toLowerCase().replace(/'/g, '').replace(/ /g, '-')}`;
// 'This is a cat.' is in sentence-this-is-a-cat.mp3
export const sentenceFile = (text) => `sentence-${text.toLowerCase().replace(/[^a-z ]/g, '').replace(/ +/g, '-')}`;

// Gives the seconds until it has all been said, or null if something else was said instead.
// started(i, seconds) is called when names[i] begins, with its length, unless something else is said first.
async function play(names, delay = 0, started = null) {
  hush();
  const mine = turn;
  const audio = getAudio('voice');
  if (!audio) return 0;
  const buffers = await Promise.all(names.map((name) => clip(audio, name)));
  if (mine !== turn) return null; // something else was tapped while loading
  let when = audio.currentTime + delay;
  for (const [i, buffer] of buffers.entries()) {
    if (!buffer) continue;
    if (started) cues.push(setTimeout(() => started(i, buffer.duration), (when - audio.currentTime) * 1000));
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.connect(output());
    source.start(when);
    playing.push(source);
    when += buffer.duration + GAP;
  }
  onTalk(when - audio.currentTime);
  return when - audio.currentTime;
}

// "bee ... b"
export const sayLetter = (letter) => play([nameFile(letter), soundFile(letter)]);
// "Tap every A", and with its sound: "Tap every A ... a"
export const tapEvery = (letter) => `Tap every ${letter}`;
export const sayTapEvery = (letter, { sound = false, delay = 0 } = {}) => play([sentenceFile(tapEvery(letter)), ...(sound ? [soundFile(letter)] : [])], delay);
export const sayWord = (word, delay = 0) => play([wordFile(word)], delay);
// The recordings for sounding out a word. sh, ck and the two letters at the end of doll each make one sound.
const PAIRS = { ck: 'k', qu: 'q', wh: 'w', sh: 'sh', ch: 'ch', th: 'th' };
// The letters of a word, grouped by sound: sh, i, p
export const soundParts = (word) => word.match(/ck|qu|wh|sh|ch|th|(.)\1|./g);
export const soundFiles = (word) => soundParts(word).map((part) => soundFile(PAIRS[part] || part[0]));
// "c ... a ... t ... cat". started(i, false) is called as each part of soundParts begins.
// While the whole word is said, started(i, true) goes through the parts again, evenly spread over the word.
// sounds: for words that do not sound like their letters, the recordings of each part, such as [['sound-w', 'sound-u'], ['sound-n']] for one.
export function soundOut(word, delay = 0, started = null, sounds = soundFiles(word).map((file) => [file])) {
  const files = sounds.flat();
  const partOf = sounds.flatMap((list, part) => list.map(() => part));
  return play([...files, wordFile(word)], delay, started && ((i, seconds) => {
    if (i < files.length) { started(partOf[i], false); return; }
    started(0, true);
    for (let n = 1; n < sounds.length; n++) cues.push(setTimeout(() => started(n, true), (seconds * 1000 * n) / sounds.length));
  }));
}
// "B, R, says br, in ... brown"
export const sayBlendAndWord = (sound, word) => play([blendFile(sound), wordFile(word)]);
// "coat ... I will get my coat ... coat"
export const sayWordInSentence = (word, text) => play([wordFile(word), sentenceFile(text), wordFile(word)]);
export const saySentence = (text, delay = 0) => play([sentenceFile(text)], delay);
// "bee ... b ... bear" for each [letter, word]
export const sayLetterAndWord = (pairs, delay = 0) => play(pairs.flatMap(([l, w]) => [nameFile(l), soundFile(l), wordFile(w)]), delay);

// iPads mute web sounds in silent mode. Hearing the words is the point of these games, so play them anyway.
export function voiceOn(on) {
  if (navigator.audioSession) navigator.audioSession.type = on ? 'playback' : 'auto';
}

export function hush() {
  turn += 1;
  for (const source of playing) { try { source.stop(); } catch { /* already finished */ } }
  playing = [];
  cues.forEach(clearTimeout);
  cues = [];
  onTalk(0);
}
