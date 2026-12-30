// The rules only: no screen code here, so everything can be tested.
import { findPage } from './levels.js';
import { notTogether } from './words.js';

export const rules = {
  pairs: 5, // words in a round
  wordsPerStar: 10,
  stars: 5, // for a minute of fireworks
  longest: 15, // seconds. A match never counts as slower than this, so a break does not spoil a child's speed
  comeBack: 2, // a missed word comes back more often until it was right this many times
  lastTimes: 3, // a word's speed is the average of its last few times
};

export const wordsForMinute = rules.wordsPerStar * rules.stars;
// How full each star is, from 0 to 1.
export const starsOf = ({ count }) => Array.from({ length: rules.stars }, (_, i) => Math.min(1, Math.max(0, count / rules.wordsPerStar - i)));
// Did the last word finish a star?
export const newStar = ({ count }) => count > 0 && count % rules.wordsPerStar === 0;

export const newProgress = () => ({
  page: '', // what the child is playing
  round: null, // { words, done } of that page, to come back to
  count: 0, // words matched toward the next minute of fireworks
  words: {}, // word: { right, missed, again, times } times in seconds
  pages: {}, // page name: { rounds, best, days: [{ day, right, missed, timed, seconds }] }
});

const wordOf = (progress, word) => progress.words[word] || { right: 0, missed: 0, again: 0, times: [] };
const pageOf = (progress, page) => progress.pages[page] || { rounds: 0, best: 0, days: [] };
const average = (list) => list.reduce((a, b) => a + b, 0) / list.length;
export const clash = (a, b) => a === b || notTogether.some((pair) => pair.includes(a) && pair.includes(b));
// cat and cap, or cat and hat: only one letter is different.
export const lookAlike = (a, b) => a.length === b.length && [...a].filter((letter, i) => letter !== b[i]).length === 1;

// ---- dealing ----
// New words come first, in order, one set at a time. After that, all of the page is mixed:
// missed and slow words more often, and together with look-alikes, so the first letter does not give it away.
export function dealRound(progress, page, random = Math.random) {
  const { sets } = findPage(page);
  const all = sets.flat();
  const seen = (word) => wordOf(progress, word).right > 0;
  const before = progress.round?.words || [];
  const round = [];
  const fits = (word) => !round.some((other) => clash(word, other));
  const usual = average(all.filter((w) => wordOf(progress, w).times.length).map((w) => average(wordOf(progress, w).times)).concat(0.001));

  const weight = (word) => {
    const { again, times } = wordOf(progress, word);
    const slow = times.length ? Math.min(3, Math.max(1, average(times) / usual)) : 1;
    return (1 + 3 * again) * slow * (before.includes(word) && !again ? 0.2 : 1)
      * (round.some((other) => lookAlike(word, other)) ? 7 : 1);
  };
  const pick = (words) => {
    const weights = words.map(weight);
    let at = random() * weights.reduce((a, b) => a + b, 0);
    return words.find((_, i) => (at -= weights[i]) < 0) || words.at(-1);
  };

  const next = sets.find((set) => set.some((word) => !seen(word)));
  if (next) for (const word of [...next.filter((w) => !seen(w)), ...next.filter(seen)]) if (fits(word) && round.length < rules.pairs) round.push(word);
  while (round.length < rules.pairs) {
    const left = all.filter((word) => fits(word) && (!next || seen(word)));
    if (!left.length) break;
    round.push(pick(left));
  }
  return shuffle(round, random);
}

export function shuffle(list, random = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export const startPage = (progress, page, random) => {
  const next = { ...progress, page, round: progress.page === page ? progress.round : null };
  return { ...next, round: { words: dealRound(next, page, random), done: [], missed: [], seconds: 0 } };
};
export const roundDone = ({ round }) => round.done.length === round.words.length;

// ---- answering ----
// word: the word the child read. seconds: since the last right answer. day: such as '2026-12-30'.
// The last pair of a round is the only one left, so it says nothing about speed.
export function answer(progress, word, right, seconds, day) {
  const { page, round } = progress;
  const old = wordOf(progress, word);
  const counted = Math.min(rules.longest, Math.max(0, seconds));
  const timed = right && round.done.length < round.words.length - 1;
  const known = right
    ? { ...old, right: old.right + 1, again: round.missed.includes(word) ? old.again : Math.max(0, old.again - 1), times: timed ? [...old.times, counted].slice(-rules.lastTimes) : old.times }
    : { ...old, missed: old.missed + 1, again: rules.comeBack };
  const saved = pageOf(progress, page);
  const today = saved.days.at(-1)?.day === day ? saved.days.at(-1) : { day, right: 0, missed: 0, timed: 0, seconds: 0 };
  const earlier = saved.days.filter((d) => d !== today);
  const now = { ...today, right: today.right + (right ? 1 : 0), missed: today.missed + (right ? 0 : 1), timed: today.timed + (timed ? 1 : 0), seconds: today.seconds + (timed ? counted : 0) };
  const days = [...earlier, now];
  return {
    ...progress,
    count: progress.count + (right ? 1 : 0),
    round: right ? { ...round, done: [...round.done, word], seconds: round.seconds + (timed ? counted : 0) } : { ...round, missed: [...new Set([...round.missed, word])] },
    words: { ...progress.words, [word]: known },
    pages: { ...progress.pages, [page]: { ...saved, days: days.length > 60 ? [days[0], ...days.slice(-59)] : days } }, // the first day is kept, to compare with
  };
}

// The round is over. fastest: it beat the child's own best, with no mistakes, after a few rounds to warm up.
export function finishRound(progress) {
  const { page, round } = progress;
  const saved = pageOf(progress, page);
  const clean = !round.missed.length;
  const seconds = round.seconds / (round.words.length - 1);
  const better = clean && (!saved.best || seconds < saved.best);
  const fastest = better && saved.best > 0 && saved.rounds >= 3;
  const full = progress.count >= wordsForMinute;
  return {
    fastest,
    earned: full ? 1 : 0,
    progress: {
      ...progress,
      count: full ? progress.count - wordsForMinute : progress.count,
      pages: { ...progress.pages, [page]: { ...saved, rounds: saved.rounds + 1, best: better ? seconds : saved.best } },
    },
  };
}

// ---- for the grown-up ----
export function report(progress, page) {
  const { days } = pageOf(progress, page);
  if (!days.length) return null;
  const sum = (d) => ({ day: d.day, right: d.right, seconds: d.timed ? d.seconds / d.timed : null, missedInTen: d.right + d.missed ? (d.missed / (d.right + d.missed)) * 10 : 0 });
  const all = findPage(page).sets.flat();
  const timesOf = (word) => wordOf(progress, word).times;
  const timed = all.filter((word) => timesOf(word).length);
  const usual = timed.length ? average(timed.map((word) => average(timesOf(word)))) : 0;
  const missed = all.filter((word) => wordOf(progress, word).again > 0);
  const slow = timed.filter((word) => !missed.includes(word) && average(timesOf(word)) > usual * 1.5)
    .sort((a, b) => average(timesOf(b)) - average(timesOf(a))).slice(0, 8);
  return { first: sum(days[0]), last: sum(days.at(-1)), days: days.length, missed, slow, notYet: all.filter((word) => !wordOf(progress, word).right) };
}

// ---- saving ----
// Saved data may be missing, damaged, or from an older version. Keep whatever is good.
export function restore(text) {
  const progress = newProgress();
  let s;
  try { s = JSON.parse(text); } catch { return progress; }
  if (!s || typeof s !== 'object') return progress;
  const count = (n) => Number.isInteger(n) && n >= 0;
  const amount = (n) => Number.isFinite(n) && n >= 0;
  if (count(s.count)) progress.count = Math.min(s.count, wordsForMinute * 2);
  else if (amount(s.learned)) progress.count = Math.floor(Math.min(1, s.learned / 180) * wordsForMinute); // before stars, 180 seconds earned a minute
  for (const [word, w] of Object.entries(s.words || {})) {
    if (w && count(w.right) && count(w.missed) && count(w.again) && Array.isArray(w.times) && w.times.every(amount)) progress.words[word] = { right: w.right, missed: w.missed, again: Math.min(w.again, rules.comeBack), times: w.times.slice(-rules.lastTimes) };
  }
  for (const [page, p] of Object.entries(s.pages || {})) {
    if (p && count(p.rounds) && amount(p.best) && Array.isArray(p.days)) {
      progress.pages[page] = { rounds: p.rounds, best: p.best, days: p.days.filter((d) => d && typeof d.day === 'string' && count(d.right) && count(d.missed) && count(d.timed) && amount(d.seconds)) };
    }
  }
  if (findPage(s.page)) {
    progress.page = s.page;
    const all = findPage(s.page).sets.flat();
    const r = s.round;
    const inPage = (list) => Array.isArray(list) && new Set(list).size === list.length && list.every((word) => all.includes(word));
    if (r && inPage(r.words) && r.words.length > 1 && inPage(r.done) && r.done.every((w) => r.words.includes(w)) && r.done.length < r.words.length && inPage(r.missed) && amount(r.seconds)) {
      progress.round = { words: r.words, done: r.done, missed: r.missed, seconds: r.seconds };
    }
  }
  return progress;
}

export const MAX_NAME = 14;
export const cleanName = (name) => String(name).replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
export function restoreChildren(text) {
  try {
    return JSON.parse(text).filter((c) => c && /^c\d+$/.test(c.id) && cleanName(c.name) && /^[a-z]+$/.test(c.animal)).map(({ id, name, animal }) => ({ id, name: cleanName(name), animal }));
  } catch { return []; }
}
// Ids are never used twice, so a new child cannot get an old child's progress.
export const nextId = (children, last) => `c${Math.max(0, Number(last) || 0, ...children.map((c) => Number(c.id.slice(1)))) + 1}`;
