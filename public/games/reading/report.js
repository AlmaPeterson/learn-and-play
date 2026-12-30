// For the grown-up: how fast each child is, their mistakes, and the words to work on. It never says a child is ready.
import { readOf } from '../../core/storage.js';
import { make } from '../../core/ui.js';
import { findPage } from './levels.js';
import { report, restore } from './rules.js';

const dayText = (day) => new Date(`${day}T12:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const speed = ({ seconds }) => (seconds === null ? '–' : `${seconds.toFixed(1)} seconds a word`);
const mistakes = ({ missedInTen }) => (missedInTen < 0.05 ? 'no mistakes' : `${missedInTen.toFixed(1)} mistakes in 10`);

// id: the player.
export function drawReport(id) {
  const progress = restore(readOf(id, 'reading'));
  const pages = Object.keys(progress.pages).filter(findPage).map((page) => [page, report(progress, page)]).filter(([, r]) => r);
  if (!pages.length) return [make('p', '', 'Has not played Level Reading yet.')];
  return pages.flatMap(([page, r]) => pageReport(page, r));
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
  return [make('h3', '', `Level Reading: ${page}`), table, ...words];
}
