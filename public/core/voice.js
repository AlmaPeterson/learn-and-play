// Says letter sounds and words, from recordings in voice/. The files are saved for offline play.
import { getAudio } from './feedback.js';

const GAP = 0.18; // seconds between clips
const clips = new Map(); // file name -> promise of decoded audio
let playing = [];
let turn = 0;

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

const soundFile = (letter) => `sound-${letter.toLowerCase()}`;
// 'Ice cream' is in word-ice-cream.mp3
export const wordFile = (word) => `word-${word.toLowerCase().replace(/ /g, '-')}`;

async function play(names, delay = 0) {
  hush();
  const mine = turn;
  const audio = getAudio('voice');
  if (!audio) return;
  const buffers = await Promise.all(names.map((name) => clip(audio, name)));
  if (mine !== turn) return; // something else was tapped while loading
  let when = audio.currentTime + delay;
  for (const buffer of buffers.filter(Boolean)) {
    const source = audio.createBufferSource();
    source.buffer = buffer;
    source.connect(audio.destination);
    source.start(when);
    playing.push(source);
    when += buffer.duration + GAP;
  }
}

export const saySound = (letter) => play([soundFile(letter)]);
export const sayWord = (word, delay = 0) => play([wordFile(word)], delay);
// "b ... bear" for each [letter, word]
export const saySoundAndWord = (...pairs) => play(pairs.flatMap(([l, w]) => [soundFile(l), wordFile(w)]));

// iPads mute web sounds in silent mode. Hearing the words is the point of these games, so play them anyway.
export function voiceOn(on) {
  if (navigator.audioSession) navigator.audioSession.type = on ? 'playback' : 'auto';
}

export function hush() {
  turn += 1;
  for (const source of playing) { try { source.stop(); } catch { /* already finished */ } }
  playing = [];
}
