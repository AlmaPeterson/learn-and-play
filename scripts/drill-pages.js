// Reads words/drill-pages.txt, for Level Reading and Victory Spelling.
import { existsSync, readFileSync } from 'node:fs';

const source = new URL('../words/drill-pages.txt', import.meta.url);
const art = new URL('../public/art/', import.meta.url);
// Where a word's picture may be, best first.
const FOLDERS = ['drill/', 'reading/', 'things/', 'animal-', 'letters/', '', 'spelling/', 'shape-'];

export function pictureOf(word, named) {
  const name = word.toLowerCase().replace(/ /g, '-');
  const found = (named ? [named] : FOLDERS.map((folder) => folder + name)).find((path) => existsSync(new URL(`${path}.svg`, art)));
  if (!found) throw new Error(`No picture for "${word}" (words/drill-pages.txt)`);
  return found;
}

// pages: [{ level, page, title, words: [{ word, art } or { word, sentence }], extra: [{ word, art }] }]
export function readDrill() {
  const pages = [], apart = [];
  for (const line of readFileSync(source, 'utf8').split('\n').map((l) => l.trim())) {
    if (line.startsWith('## ')) {
      const [level, page, title] = line.slice(3).split(' | ');
      pages.push({ level: Number(level), page, title, words: [], extra: [] });
    } else if (line.startsWith('not with:')) {
      apart.push(...line.slice(9).split(',').map((group) => group.trim().split(' ')));
    } else if (line && !line.startsWith('#')) {
      const [word, kind, text, named] = line.split(' | ');
      const { words, extra } = pages.at(-1);
      if (kind === 'say') words.push({ word, sentence: text });
      else (kind === 'extra' ? extra : words).push({ word, art: pictureOf(word, named) });
    }
  }
  return { pages, apart };
}
