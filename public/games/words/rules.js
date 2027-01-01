// Game rules only: no screen code here, so everything can be tested.
export const rules = {
  startHealth: 1,
  // Same as pairsPerRound, so a heart means a whole round with no mistakes.
  streakForHeart: 5,
  pairsPerRound: 5,
  roundsPerLevel: 2,
};

// streak: right answers in a row. missed: a mistake was made this round.
// peak: the most hearts reached so far in this game. lap: times all categories were finished.
// category: the name of the one being played, or null while picking. done: names of the finished ones.
export const newGame = () => ({
  category: null, done: [], lap: 0, health: rules.startHealth, streak: 0, missed: false, peak: rules.startHealth,
});

// Saved numbers above this are treated as damaged.
const SANE_MAX = 9999;

// left: what was kept when this category was left in the middle.
export const pick = (state, category, left = null) => ({ ...state, category, streak: left?.streak ?? 0, missed: left?.missed ?? false });

// The categories left in the middle: { Food: { place, streak, missed } }. Leaving one cannot wipe out a mistake.
export function restoreLeft(text) {
  try {
    return Object.fromEntries(Object.entries(JSON.parse(text)).filter(([, left]) => typeof left?.place === 'string' && typeof left.missed === 'boolean'
      && Number.isInteger(left.streak) && left.streak >= 0 && left.streak <= rules.streakForHeart));
  } catch { return {}; }
}

// Marks the category as done. Playing one again counts it once, so medals come only from new ones.
// After the last category a new game begins, with nothing marked. Only lap (times finished) carries over.
export function finishCategory(state, count) {
  const isNew = !state.done.includes(state.category);
  const done = isNew ? [...state.done, state.category] : state.done;
  const won = done.length >= count;
  return {
    state: won ? { ...newGame(), lap: state.lap + 1 } : { ...nextRound(state), category: null, done },
    finished: done.length,
    medal: isNew ? medalFor(done.length, count) : null,
    won,
  };
}
// A medal for each third of the categories. finished counts the ones done in this lap.
export function medalFor(finished, levelCount) {
  if (finished === levelCount) return 'gold';
  if (finished === Math.round(levelCount / 3)) return 'bronze';
  if (finished === Math.round((levelCount * 2) / 3)) return 'silver';
  return null;
}

// The count toward a heart starts fresh each round.
export const nextRound = (state) => ({ ...state, streak: 0, missed: false });

// Returns the next state and what happened, so the screen can give feedback.
export function answer(state, correct) {
  if (!correct) {
    const health = state.health - 1;
    // Only the hearts start over: the same category begins again, and finished ones stay finished.
    if (health <= 0) return { state: { ...newGame(), category: state.category, done: state.done, lap: state.lap }, event: 'gameover' };
    return { state: { ...state, health, streak: 0, missed: true }, event: 'wrong' };
  }
  const streak = state.streak + 1;
  if (state.missed || streak < rules.streakForHeart) return { state: { ...state, streak }, event: 'right' };
  const health = state.health + 1;
  return {
    state: { ...state, health, streak: 0, peak: Math.max(state.peak, health) },
    event: 'heart',
  };
}

// True if two items in one round could have more than one fair answer.
export function clash(a, b, lookalikes = []) {
  if (a.word === b.word) return true;
  if (a.sound && b.sound && (a.word.includes(b.sound) || b.word.includes(a.sound))) return true;
  return lookalikes.some((g) => g.includes(a.word) && g.includes(b.word));
}

export function shuffle(list, random = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// matched: words this player already matched here. The others come first, so nobody keeps missing some.
export function dealLevel(items, lookalikes = [], random = Math.random, matched = []) {
  const turn = (item) => (item.always ? 0 : matched.includes(item.word) ? 2 : 1);
  for (let attempt = 0; attempt < 500; attempt++) {
    const rounds = Array.from({ length: rules.roundsPerLevel }, () => []);
    const mixed = shuffle(items, random);
    // Items that must appear are placed first, then new ones.
    for (const item of mixed.sort((a, b) => turn(a) - turn(b))) {
      const open = rounds.find(
        (r) => r.length < rules.pairsPerRound && !r.some((x) => clash(x, item, lookalikes)),
      );
      if (open) open.push(item);
    }
    if (rounds.every((r) => r.length === rules.pairsPerRound)) return rounds;
  }
  throw new Error('This level does not have enough different items');
}

// The words matched so far, for each category: { Food: ['egg', 'taco'] }. When all have been matched, it starts over.
export function markMatched(matched, category, word, items) {
  const words = [...new Set([...(matched[category] || []), word])];
  return { ...matched, [category]: items.every((item) => words.includes(item.word)) ? [] : words };
}

export function restoreMatched(text) {
  try {
    const saved = JSON.parse(text);
    if (saved && typeof saved === 'object') return Object.fromEntries(Object.entries(saved).filter(([, words]) => Array.isArray(words)));
  } catch { /* fall through */ }
  return {};
}

// Saved data may be missing, damaged, or from an older version.
// Until 2026-12-30 the levels came in a fixed order and only a number was saved: the ones before it are done.
export function restore(text, levels, placeText = null) {
  try {
    const s = JSON.parse(text);
    const whole = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
    if (
      s && (Array.isArray(s.done) || whole(s.level, 0, SANE_MAX)) && whole(s.health, 1, SANE_MAX) &&
      whole(s.streak, 0, rules.streakForHeart)
    ) {
      const peak = whole(s.peak, s.health, SANE_MAX) ? s.peak : Math.max(s.health, rules.startHealth);
      const lap = whole(s.lap, 0, SANE_MAX) ? s.lap : 0;
      const names = levels.map((l) => l.name);
      let { category, done } = s;
      if (!Array.isArray(done)) {
        const level = findLevel(placeText, levels, Math.min(s.level, levels.length - 1));
        category = names[level];
        done = names.slice(0, level);
      }
      // Categories may have been removed since this was saved.
      return { category: names.includes(category) ? category : null, done: names.filter((n) => done.includes(n)), lap, health: s.health, streak: s.streak, missed: s.missed === true, peak };
    }
  } catch { /* fall through */ }
  return null;
}

// The exact place in a level, so leaving and coming back cannot earn hearts twice.
// done holds the words already matched in the current round.
export const packPlace = (rounds, round, done) => JSON.stringify({
  rounds: rounds.map((r) => r.map((item) => item.word)), round, done,
});

export function unpackPlace(text, items) {
  try {
    const { rounds, round, done } = JSON.parse(text);
    const found = rounds.map((r) => r.map((word) => items.find((item) => item.word === word)));
    const words = rounds.flat();
    if (
      found.length === rules.roundsPerLevel && found.every((r) => r.length === rules.pairsPerRound) &&
      found.flat().every(Boolean) && new Set(words).size === words.length &&
      Number.isInteger(round) && round >= 0 && round < found.length &&
      Array.isArray(done) && done.every((word) => rounds[round].includes(word))
    ) return { rounds: found, round, done: [...new Set(done)] };
  } catch { /* fall through */ }
  return null;
}

// For games saved as a level number. Finds the level the saved words belong to.
export function findLevel(placeText, levels, level) {
  const fits = (l) => unpackPlace(placeText, l.items) !== null;
  if (fits(levels[level])) return level;
  const found = levels.findIndex(fits);
  return found === -1 ? level : found;
}

export function restoreBest(text) {
  const n = Number(text);
  return Number.isInteger(n) && n >= rules.startHealth && n <= SANE_MAX ? n : rules.startHealth;
}
