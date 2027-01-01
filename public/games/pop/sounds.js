// The sound of each game, made in code. They climb a little with every letter found.
import { getAudio } from '../../core/feedback.js';

const steps = [0, 2, 4, 7, 9, 12, 14];
const pitch = (key) => 440 * 2 ** ((key - 69) / 12);

// A tone that slides from one pitch to another.
function tone(audio, { from, to = from, at = 0, length = 0.15, volume = 0.3, wave = 'sine' }) {
  const start = audio.currentTime + at, sound = audio.createOscillator(), gain = audio.createGain();
  sound.type = wave;
  sound.frequency.setValueAtTime(from, start);
  sound.frequency.exponentialRampToValueAtTime(to, start + length * 0.7);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.001, start + length);
  sound.connect(gain).connect(audio.destination);
  sound.start(start);
  sound.stop(start + length + 0.02);
}
// A short burst of air.
function puff(audio, { high = 1800, length = 0.07, volume = 0.5 }) {
  const size = Math.ceil(audio.sampleRate * length), buffer = audio.createBuffer(1, size, audio.sampleRate), data = buffer.getChannelData(0);
  for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / size) ** 2;
  const source = audio.createBufferSource(), filter = audio.createBiquadFilter(), gain = audio.createGain();
  source.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.value = high;
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start();
}

const kinds = {
  balloons(audio, key) { puff(audio, { high: 1200, length: 0.09, volume: 0.7 }); tone(audio, { from: pitch(key), to: pitch(key - 12), length: 0.12, wave: 'triangle' }); },
  corn(audio, key) { puff(audio, { high: 2600, length: 0.05, volume: 0.8 }); tone(audio, { from: pitch(key - 12), to: pitch(key + 5), length: 0.1, wave: 'triangle' }); },
  fish(audio, key) { [0, 0.07, 0.14].forEach((at, i) => tone(audio, { from: pitch(key - 5 + i * 4), to: pitch(key + 5 + i * 4), at, length: 0.1, volume: 0.25 })); },
  stars(audio, key) { [0, 4, 7].forEach((n, i) => tone(audio, { from: pitch(key + 12 + n), at: i * 0.06, length: 0.55, volume: 0.14 })); },
  eggs(audio, key) { puff(audio, { high: 3200, length: 0.04, volume: 0.4 }); [0.12, 0.24].forEach((at) => tone(audio, { from: pitch(key + 22), to: pitch(key + 27), at, length: 0.1, volume: 0.13 })); },
};
// count: how many were found in this game so far
export function popSound(game, count) {
  const audio = getAudio();
  if (audio) kinds[game](audio, 64 + steps[(count - 1) % steps.length]);
}
// One note of the ABC song, like a music box.
export function songNote(step) {
  const audio = getAudio();
  if (!audio) return;
  tone(audio, { from: pitch(72 + step), length: 0.6, volume: 0.16, wave: 'triangle' });
  tone(audio, { from: pitch(60 + step), length: 0.5, volume: 0.1 });
}
