// Takes the end of a long song out of its file, so that a tablet only has to hold the minutes it plays: five minutes of
// music take over 100 MB of memory once they are decoded. No screen or sound here.

const FRAME = 1152 / 44100; // seconds of sound in each piece ("frame") of our MP3 files: always 44100 Hz and 128 kbit/s
const DELAY = 1105 / 44100; // MP3 sound comes this much late. Players know that for a whole file, but not for a part
const WARM_UP = 3; // pieces that may sound wrong after a cut, because they lean on the ones before. The fade hides them

// data: the whole file, an ArrayBuffer. Gives { data, from }: the last seconds of it, and how far into the song they begin.
export function lastPart(data, seconds) {
  const bytes = new Uint8Array(data);
  let at = bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33 // "ID3": the name of the song and so on
    ? 10 + (bytes[6] << 21 | bytes[7] << 14 | bytes[8] << 7 | bytes[9]) : 0;
  const starts = [];
  while (at + 4 <= bytes.length) {
    if (bytes[at] !== 0xff || bytes[at + 1] !== 0xfb || bytes[at + 2] >> 2 !== 0x90 >> 2) break; // not one of our pieces
    starts.push(at);
    at += 417 + (bytes[at + 2] >> 1 & 1);
  }
  const first = starts.length - Math.ceil(seconds / FRAME) - WARM_UP;
  if (first <= 0) return { data, from: 0 };
  return { data: data.slice(starts[first]), from: (first - 1) * FRAME - DELAY }; // the first piece is silent: it describes the file
}
