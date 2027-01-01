// The firework shop: spend coins on upgrades and new fireworks.
import { paintPreview } from './show.js';
import { answerCoins, buyFirework, buyUpgrade, fireworkAt, shopSize, short, upgradePrice, upgrades, zoneAt } from './sky.js';
import { sprite } from './sprites.js';

const $ = (id) => document.getElementById(id);
// The picture shows what each upgrade does: children do not read explanations.
const about = {
  strength: { mark: '👆', name: 'Stronger poke', got: () => 'Your poke is stronger now!' },
  height: { mark: '🚀', name: 'Go higher', got: (n) => `You can reach a new place: ${zoneAt(n + 1).name}!` },
  answers: { name: 'More coins', got: (n) => `Now you get ${answerCoins(n + 1)} coins for each right answer!` },
  back: { mark: '🔄', name: 'They come back', got: (n) => `What flies away comes back ${n ? `${n + 1} times` : 'once'} now!` },
  size: { mark: '💥', name: 'Bigger explosions', got: () => 'Your explosions are bigger and stronger now!' },
};
const coinMark = '<span class="coin" aria-hidden="true"></span>';

function make(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

// change(sky, message) saves the new state. It is called after every purchase or choice.
export function drawShop(sky, change) {
  $('shop-coins').innerHTML = `${coinMark}${short(sky.coins)}`;
  $('shop-coins').setAttribute('aria-label', `${sky.coins} coins`);
  const act = (next, id, message) => {
    if (!next) return;
    change(next, message);
    drawShop(next, change);
    document.getElementById(id)?.focus({ preventScroll: true });
  };
  const button = (id, text, price, enough, run) => {
    const b = make('button', 'buy');
    b.id = id;
    const need = price - sky.coins;
    b.innerHTML = price === null ? text : enough ? `${text} ${coinMark}${short(price)}` : `Need ${short(Math.max(1, need))} more ${coinMark}`;
    if (price !== null) b.setAttribute('aria-label', enough ? `${text} for ${price} coins` : `Costs ${price} coins. You need ${need} more.`);
    b.disabled = !enough;
    b.addEventListener('click', run);
    return b;
  };

  // Point out the cheapest upgrade they can buy, for anyone unsure where to start.
  const priceOf = (key) => upgradePrice(key, sky.up[key]);
  const [pick] = Object.keys(upgrades)
    .filter((key) => priceOf(key) <= sky.coins && sky.up[key] < (upgrades[key].top ?? Infinity))
    .sort((a, b) => priceOf(a) - priceOf(b));
  $('upgrades').replaceChildren(...Object.entries(upgrades).map(([key, { top }]) => {
    const level = sky.up[key];
    const price = upgradePrice(key, level);
    const card = make('div', 'card');
    const full = level >= (top ?? Infinity);
    const { mark, name, got } = about[key];
    const picture = make('div', 'mark', mark);
    picture.setAttribute('aria-hidden', 'true');
    if (key === 'answers') picture.innerHTML = `+${short(answerCoins(level + 1))}&nbsp;${coinMark}`;
    if (key === 'height') picture.replaceChildren(...[...new Set(zoneAt(level + 1).has)].slice(0, 3).map((kind) => thingPicture(kind, level + 1)));
    card.append(picture, make('h3', '', name), make('p', 'level', `Level ${level + 1}`));
    if (key === pick) { card.classList.add('pick'); card.append(make('span', 'tag', 'Good pick!')); }
    card.append(full ? make('p', 'have', key === 'size' ? 'Biggest!' : 'You have it all!') : button(`up-${key}`, 'Buy', price, sky.coins >= price, () => act(buyUpgrade(sky, key), `up-${key}`, got(level))));
    return card;
  }));

  const cards = [];
  for (let i = shopSize(sky) - 1; i >= 0; i--) cards.unshift(card(i));
  if (sky.owned.length > 1) cards.unshift(card('mix'));
  $('fireworks').replaceChildren(...cards);

  function card(i) {
    const mix = i === 'mix';
    const firework = mix ? { name: 'Mix them all', shape: 'rainbow', hue: 0 } : fireworkAt(i);
    const box = make('div', 'card');
    const picture = make('canvas');
    picture.setAttribute('aria-hidden', 'true');
    paintPreview(picture, firework);
    box.append(picture, make('h3', '', firework.name));
    if (!mix) box.append(make('p', 'level', `Power ${firework.power + 1}`));
    const id = `fw-${i}`;
    if (sky.using === i) { box.classList.add('using'); box.append(make('p', 'have', '✓ Using')); }
    else if (mix || sky.owned.includes(i)) box.append(button(id, 'Use', null, true, () => act({ ...sky, using: i }, id)));
    else box.append(button(id, 'Buy', firework.price, sky.coins >= firework.price, () => act(buyFirework(sky, i), id, `You got the ${firework.name} firework!`)));
    return box;
  }
}

// A small copy of something from the sky. Pictures that are still loading are filled in when ready.
function thingPicture(kind, zone, tries = 0, canvas = make('canvas')) {
  canvas.width = canvas.height = 100;
  const image = sprite(kind, kind === 'planet' ? 2 : kind === 'galaxy' ? zone : 0);
  if (image) canvas.getContext('2d').drawImage(image, 0, 0, 100, 100);
  else if (tries < 20) setTimeout(() => thingPicture(kind, zone, tries + 1, canvas), 150);
  return canvas;
}
