// The 8 levels. Every level is open: a grown-up says which one to play. A page with no words yet shows as coming later.
import { order, pages } from './words.js';

const names = ['Short vowels', 'Long vowels', 'ar, or, er', 'Two-part words', 'Special sounds', 'Longer words', 'Silent letters', 'Biggest words'];
export const levels = names.map((name, i) => ({ name, pages: order[i].map((page) => ({ name: page, label: page, sets: pages[page]?.length ? pages[page] : null })) }));
// With two pages or more, a level can also be played all mixed: cat and cot, hat and hot.
levels.forEach(({ pages: list }, i) => {
  const ready = list.filter((page) => page.sets);
  if (ready.length > 1) list.push({ name: `Level ${i + 1} mixed`, label: 'All mixed', sets: ready.flatMap((page) => page.sets) });
});
export const findPage = (name) => levels.flatMap((l) => l.pages).find((page) => page.name === name && page.sets) || null;
