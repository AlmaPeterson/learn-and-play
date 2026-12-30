// Before playing: the levels.
import { $, button, make, say } from '../../core/ui.js';
import { levels } from './levels.js';

// play(page) is called when a page is picked.
export function showLevels({ pages, page: last }, play) {
  const list = make('div', 'level-list');
  list.append(...levels.map(({ name, pages: all }, i) => {
    const ready = all.some((page) => page.sets);
    const box = make('section', ready ? 'level' : 'level later');
    box.append(make('h2', '', `${i + 1}. ${name}`));
    if (!ready) {
      box.append(make('p', '', 'Coming later'));
      return box;
    }
    const row = make('div', 'pages');
    row.append(...all.map((page) => {
      const el = button('page', page.label, () => play(page.name));
      el.disabled = !page.sets;
      if (page.name === last) el.classList.add('last');
      if (pages[page.name]?.rounds) el.append(' ✓');
      return el;
    }));
    box.append(row);
    return box;
  }));
  $('board').hidden = true;
  $('reading').hidden = false;
  $('title').textContent = 'Level Reading';
  $('status').replaceChildren();
  say('Pick what to read');
  $('reading').replaceChildren(list);
  $('reading').scrollTop = 0;
}
