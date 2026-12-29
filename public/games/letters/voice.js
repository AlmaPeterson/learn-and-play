// Plays letter sounds and animal names from voice/. The files are saved for offline play.
import { getAudio } from '../../core/feedback.js';
import { animals } from './letters.js';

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

const fileFor = {
  sound: (letter) => `sound-${letter.toLowerCase()}`,
  name: (letter) => `name-${animals[letter].replace(' ', '-')}`,
};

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

export const saySound = (letter) => play([fileFor.sound(letter)]);
// "b ... bear" for each letter
export const sayWithAnimal = (...letters) => play(letters.flatMap((l) => [fileFor.sound(l), fileFor.name(l)]));

export function hush() {
  turn += 1;
  for (const source of playing) { try { source.stop(); } catch { /* already finished */ } }
  playing = [];
}
