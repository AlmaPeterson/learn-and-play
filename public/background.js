// The sound buttons, and quiet music while children learn. Each player picks a song, or none, which is how it starts.
// The song is played from its file as it goes: a whole song made ready for playing would take over 100 MB of memory.
import { getAudio, isMuted, output, setMuted } from './core/feedback.js';
import { read, write } from './core/storage.js';
import { $, button } from './core/ui.js';
import { whenTalking } from './core/voice.js';
import { songs } from './fireworks/music.js';
import { flags } from './flags.js';

const SONG = 'background-song';
const VOLUME = 0.06; // the fireworks play the same songs at 0.18
const UNDER_VOICE = 0.02; // while a word is said
let player = null; // the <audio> element
let volume = null;
let loaded = ''; // the song in the player
let wanted = ''; // the song that should be heard now, or nothing

const picked = () => (flags.backgroundMusic ? songs.find(({ id }) => id === read(SONG)) : null);

// ---- playing ----
// A browser may refuse to play until the next touch. Then that touch starts it.
function go() {
  if (wanted && loaded === wanted && player.paused && !document.hidden) player.play().catch(() => {});
}
function connect(audio) {
  player = new Audio();
  player.loop = true;
  volume = audio.createGain();
  volume.gain.value = VOLUME;
  audio.createMediaElementSource(player).connect(volume).connect(output());
}
export async function startMusic() {
  const song = picked(), audio = getAudio();
  wanted = song?.file || '';
  if (!wanted) return pauseMusic();
  if (!audio) return; // no touch yet: the next one tries again
  if (!player) connect(audio);
  if (loaded === wanted) return go();
  player.pause();
  const { file } = song;
  // The whole file first: iPads do not play a song in pieces from the files that are saved for offline.
  const whole = await fetch(`fireworks/audio/${file}.mp3`).then((r) => (r.ok ? r.blob() : null)).catch(() => null);
  if (!whole || wanted !== file || loaded === file) return;
  if (player.src) URL.revokeObjectURL(player.src);
  player.src = URL.createObjectURL(whole);
  loaded = file;
  go();
}
export function pauseMusic() {
  wanted = '';
  player?.pause();
}

// ---- the buttons ----
function drawButtons() {
  const muted = isMuted(), on = !!picked();
  $('mute').textContent = muted ? '🔇' : '🔊';
  $('mute').setAttribute('aria-label', muted ? 'Sound is off. Turn it on' : 'Sound is on. Turn it off');
  $('mute').classList.toggle('off', muted);
  $('music').classList.toggle('on', on);
  $('music').setAttribute('aria-label', on ? `Music: ${picked().name}` : 'Music');
}
// Call when another player is chosen.
export const loadMusic = drawButtons;

function drawSongs() {
  const now = picked()?.id || '';
  $('music-songs').replaceChildren(...[{ id: '', name: 'No music', mark: '🚫' }, ...songs].map(({ id, name, mark }) => {
    const el = button('song', `${mark} ${name}${id === now ? ' ✓' : ''}`, () => {
      write(SONG, id);
      if (id && isMuted()) setMuted(false); // someone who picks a song wants to hear it
      drawButtons();
      drawSongs();
      startMusic();
      $('music-songs').querySelector('[aria-pressed=true]').focus({ preventScroll: true });
    });
    el.setAttribute('aria-pressed', id === now);
    return el;
  }));
}
function closePanel() {
  $('music-panel').hidden = true;
  document.dispatchEvent(new Event('back-to-game')); // picking a song was not learning time
  $('music').focus({ preventScroll: true });
}

export function setUpMusic() {
  $('music').textContent = '🎵';
  $('music').hidden = !flags.backgroundMusic;
  $('mute').addEventListener('click', () => { setMuted(!isMuted()); drawButtons(); });
  $('music').addEventListener('click', () => { drawSongs(); $('music-panel').hidden = false; $('music-done').focus(); });
  $('music-done').addEventListener('click', closePanel);
  window.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !$('music-panel').hidden) closePanel(); });
  for (const type of ['touchend', 'click']) window.addEventListener(type, () => { if (wanted && !player) startMusic(); else go(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) player?.pause(); else go(); });
  // Softer while a word is said, so it is easy to hear.
  let after = null;
  whenTalking((seconds) => {
    if (!volume) return;
    clearTimeout(after);
    const to = (level, speed) => volume.gain.setTargetAtTime(level, volume.context.currentTime, speed);
    if (!seconds) return to(VOLUME, 0.4);
    to(UNDER_VOICE, 0.08);
    after = setTimeout(() => to(VOLUME, 0.4), seconds * 1000);
  });
  drawButtons();
}
