// The 8 levels. Every level is open: a grown-up says which one to play. A page with no words yet shows as coming later.
import { pages } from './words.js';

const level = (name, ...names) => ({ name, pages: names.map((page) => ({ name: page, label: page, sets: pages[page] || null })) });

export const levels = [
  level('Short vowels', 'Short a', 'Short o', 'Short i', 'Short u', 'Short e', 'ck, qu', 'sh, th, ch, wh', 'Blends with l and s', 'Blends with r'),
  level('Long vowels'),
  level('ar, or, er'),
  level('Two-part words'),
  level('Special sounds'),
  level('Longer words'),
  level('Silent letters'),
  level('Biggest words'),
];
// With two pages or more, a level can also be played all mixed: cat and cot, hat and hot.
levels.forEach(({ pages: list }, i) => {
  const ready = list.filter((page) => page.sets);
  if (ready.length > 1) list.push({ name: `Level ${i + 1} mixed`, label: 'All mixed', sets: ready.flatMap((page) => page.sets) });
});
export const findPage = (name) => levels.flatMap((l) => l.pages).find((page) => page.name === name && page.sets) || null;
