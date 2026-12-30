// For the grown-up: how fast each child is, their mistakes, and the words to work on. It never says a child is ready.
import { button, children, face, make, progressOf, removeChild } from './children.js';
import { findPage } from './levels.js';
import { report } from './rules.js';

const dayText = (day) => new Date(`${day}T12:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const speed = ({ seconds }) => (seconds === null ? '–' : `${seconds.toFixed(1)} seconds a word`);
const mistakes = ({ missedInTen }) => (missedInTen < 0.05 ? 'no mistakes' : `${missedInTen.toFixed(1)} mistakes in 10`);

export function drawReport() {
  const list = make('div', 'report');
  list.append(...children().map((child) => {
    const card = make('section', 'report-card');
    const top = make('h2');
    top.append(face(child), child.name);
    card.append(top);
    const progress = progressOf(child.id);
    const pages = Object.keys(progress.pages).filter(findPage).map((page) => [page, report(progress, page)]).filter(([, r]) => r);
    if (!pages.length) card.append(make('p', '', 'Has not played yet.'));
    for (const [page, r] of pages) card.append(...pageReport(page, r));
    card.append(removeButton(child, card));
    return card;
  }));
  return list;
}

function pageReport(page, { first, last, days, missed, slow, notYet }) {
  const table = make('table');
  const row = (label, d) => {
    const tr = make('tr');
    tr.append(make('th', '', `${label}, ${dayText(d.day)}`), make('td', '', speed(d)), make('td', '', mistakes(d)), make('td', '', `${d.right} words`));
    table.append(tr);
  };
  row('First day', first);
  if (days > 1) row('Latest day', last);
  const words = [['Missed lately', missed], ['Slow', slow], ['Not tried yet', notYet]].filter(([, list]) => list.length).map(([label, list]) => {
    const line = make('p');
    line.append(make('b', '', `${label}: `), list.join(', '));
    return line;
  });
  return [make('h3', '', page), table, ...words];
}

// The first tap only asks, because the child's progress cannot be brought back.
function removeButton(child, card) {
  const text = `Remove ${child.name}`;
  let sure = false;
  const el = button('remove', text, () => {
    if (sure) {
      removeChild(child.id);
      return card.remove();
    }
    sure = true;
    el.textContent = `Really erase everything for ${child.name}?`;
    setTimeout(() => { sure = false; el.textContent = text; }, 4000);
  });
  return el;
}
