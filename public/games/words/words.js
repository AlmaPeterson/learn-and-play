// All game content. To add a word, put a picture in art/ and add it to a level.
// Each item: word (names the picture), art or color, and optionally
// label (what the left tile shows, if not the word) and yes (what to say when it is right).
// always: true means the item is in every game, not just some of them.
// A level's card shows its first picture, or cover if given.
// A level can have a hint if "Tap or drag a word to its picture" does not fit.
// Every level needs at least 10 items (2 rounds of 5).
import { flags } from '../../flags.js';

const pics = (list) =>
  list.split(' ').map((id) => ({ word: id.replace('-', ' '), art: id }));
// named: like pics, for words whose picture has another name: { word: 'art' }
const named = (o) => Object.entries(o).map(([word, art]) => ({ word, art }));
const always = (items) => items.map((item) => ({ ...item, always: true }));
const colors = (o) => Object.entries(o).map(([word, color]) => ({ word, color }));
const drawn = (kind, list) => list.split(' ').map((word) => ({ word, art: `${kind}-${word}` }));
// rhymes: 'left word': 'picture word'
const rhymes = (o) => Object.entries(o).map(([label, word]) => ({
  word, label, art: word === 'mouse' ? 'animal-mouse' : word, yes: `${label} rhymes with ${word}!`,
}));
// opposites: [picture word, its opposite, art if named differently]
const opposites = (list) => list.map(([word, label, art = word]) => ({
  word, label, art, yes: `${label} and ${word} are opposites!`,
}));
const letters = (list) => list.map(([word, art = word]) => ({
  word, art, label: word[0].toUpperCase(), yes: `${word[0].toUpperCase()} is for ${word}!`,
}));
const heroes = (list) => list.map((word) => ({
  word, art: `hero-${word.toLowerCase().replace('the ', '').replace(' ', '-')}`,
}));
// stories: [word, a few words about the story, art if named differently]
const stories = (list) => list.map(([word, about, art = word]) => ({ word, art, yes: `Yes, ${word}! ${about}` }));
const sounds = (o) => Object.entries(o).map(([art, sound]) => ({ word: art, sound, label: sound, art }));
const SOUND_HINT = 'Tap or drag a sound to its picture';

// Things a child could fairly mix up. No two from one line appear in the same round.
export const lookalikes = [
  ['hat', 'cap'],
  ['mouth', 'tooth', 'tongue'], ['mouth', 'chin'],
  ['arm', 'elbow', 'muscle'], ['arm', 'hand'], ['hand', 'finger'],
  ['leg', 'knee', 'foot'], ['leg', 'foot', 'toe'],
  ['chin', 'hair', 'neck'],
  ['lion', 'tiger', 'cat'], ['sheep', 'goat'], ['hen', 'duck'], ['fox', 'dog', 'cat'],
  ['rice', 'soup', 'cereal'],
  ['mop', 'broom'], ['bed', 'pillow', 'blanket'], ['rug', 'blanket'], ['sink', 'bathtub'],
  ['purple', 'pink'],
  ['red', 'orange'],
  ['square', 'rectangle', 'diamond'],
  ['circle', 'oval'],
  ['pentagon', 'hexagon', 'octagon'],
  ['cold', 'hot'], ['sad', 'happy'], ['up', 'down'], ['old', 'young'],
  ['fast', 'slow'], ['open', 'closed'], ['full', 'empty'],
  ['hot', 'day'], ['night', 'day'], ['night', 'asleep'],
  ['rocket', 'sun'], ['web', 'sun'], ['nest', 'elephant'], ['cat', 'kangaroo'], ['van', 'cat'],
  ['hamburger', 'sandwich', 'bread'],
  ['car', 'taxi', 'police car', 'van'], ['truck', 'fire truck', 'ambulance', 'garbage truck'], ['van', 'ambulance'], ['ship', 'sailboat'],
  ['bicycle', 'motorcycle', 'scooter'], ['scooter', 'skateboard'],
  ['guitar', 'banjo', 'violin'],
  ['orange', 'peach', 'mango'], ['mango', 'lemon', 'pear'], ['lemon', 'lime'], ['strawberry', 'raspberry'], ['apple', 'pomegranate'],
  ['plum', 'peach', 'fig'], ['wave', 'sailboat'], ['rain', 'umbrella'], ['leaf', 'rake'], ['onion', 'garlic', 'radish'],
  ['lettuce', 'cabbage'], ['broccoli', 'cauliflower', 'cabbage'], ['potato', 'sweet potato'], ['carrot', 'sweet potato'],
  ['celery', 'asparagus', 'green beans'], ['peas', 'green beans'],
  ['cup', 'mug', 'glass'], ['jug', 'glass', 'jar'], ['pot', 'pan', 'lid'],
  ['teapot', 'kettle', 'jug'], ['spoon', 'ladle', 'spatula'], ['plate', 'tray'],
  ['shoe', 'boot'], ['pants', 'shorts', 'pajamas'], ['coat', 'dress'], ['coat', 'shirt', 'vest', 'sweater', 'raincoat', 'pajamas'],
  ['mittens', 'gloves'], ['skirt', 'dress', 'shorts'], ['scarf', 'tie'],
  ['pencil', 'crayon', 'paintbrush', 'marker'], ['book', 'paper'], ['lunch box', 'backpack'], ['computer', 'calculator'],
  ['couch', 'lamp'], // there is a lamp behind the couch
  // A season and the things that belong to it
  ['winter', 'snowman'], ['winter', 'snowflake'], ['winter', 'mittens'],
  ['winter', 'ice skates'], ['fall', 'leaf'], ['fall', 'pumpkin'], ['fall', 'acorn'], ['fall', 'scarecrow'], ['fall', 'rake'],
  ['summer', 'beach'], ['summer', 'sun'], ['spring', 'flower'], ['spring', 'rain'], ['spring', 'nest'],
];

export const levels = [
  flags.shortWordsLevels && { name: 'Short words: a', items: pics('cat hat bag pan bat map cap van ant fan') },
  flags.shortWordsLevels && { name: 'Short words: e and i', items: pics('net leg pen bed hen web gem pig pin lips') },
  flags.shortWordsLevels && { name: 'Short words: o and u', items: pics('fox box dog log sun bus cup bug hut nut') },
  flags.colorsLevel && {
    name: 'Colors',
    items: colors({
      red: '#e02424', blue: '#2563eb', yellow: '#facc15', green: '#22a447',
      purple: '#7e3fbf', orange: '#f97316', pink: '#f9a8d4', brown: '#7b4a21',
      black: '#111111', white: '#ffffff', gray: '#8b8f97',
    }),
  },
  flags.shapesLevel && {
    name: 'Shapes',
    mixColors: flags.shapeColors,
    items: drawn('shape', 'circle oval square rectangle diamond triangle star heart cross arrow moon pentagon hexagon octagon'),
  },
  flags.animalLevels && {
    name: 'Easy animals',
    items: [
      ...drawn('animal', 'cat dog pig cow duck fish horse bear frog lion mouse rabbit sheep penguin'),
      ...pics('hen fox'),
      ...named({ goat: 'letters/goat', monkey: 'letters/monkey', tiger: 'letters/tiger', snake: 'letters/snake' }),
    ],
  },
  flags.countingLevel && {
    name: 'Counting',
    cover: 'count-3',
    hint: 'Match the number to the apples',
    items: Array.from({ length: 10 }, (_, i) => ({ word: String(i + 1), art: `count-${i + 1}` })),
  },
  flags.fruitsLevel && {
    name: 'Fruits',
    items: [
      ...pics('apple banana orange strawberry grapes blueberry watermelon pineapple cherries peach mango kiwi coconut lemon pear raspberry lime pomegranate'),
      ...named({ plum: 'reading/plum', fig: 'reading/fig' }),
    ],
  },
  flags.superheroLevel && {
    name: 'Superheroes',
    items: heroes([
      'Iron Man', 'Spider-Man', 'Batman', 'Superman', 'Hulk', 'Captain America',
      'Thor', 'Wonder Woman', 'The Flash', 'Black Panther', 'Robin', 'Green Lantern',
    ]),
  },
  flags.vehiclesLevel && {
    name: 'Vehicles',
    items: [
      ...pics('car truck bus train ship bicycle motorcycle helicopter tractor ambulance fire-truck police-car taxi sailboat scooter van rocket garbage-truck skateboard'),
      ...named({ airplane: 'plane', submarine: 'reading/sub', sled: 'reading/sled' }),
    ],
  },
  flags.lettersLevel && {
    name: 'First letters',
    hint: 'What does it start with? Match the letter',
    items: letters([
      ['apple'], ['banana'], ['cat'], ['dog'], ['elephant', 'animal-elephant'], ['fish', 'animal-fish'],
      ['grapes'], ['hat'], ['ice cream', 'ice-cream'], ['kangaroo', 'animal-kangaroo'], ['lion'],
      ['moon', 'shape-moon'], ['nest'], ['octopus', 'animal-octopus'], ['pig'], ['rocket'], ['sun'],
      ['turtle', 'animal-turtle'], ['umbrella'], ['van'], ['web'], ['yo-yo'], ['zebra', 'animal-zebra'],
    ]),
  },
  flags.vegetablesLevel && {
    name: 'Vegetables',
    items: pics('carrot corn broccoli potato tomato pepper cucumber peas onion garlic lettuce eggplant pumpkin green-beans celery cabbage radish sweet-potato cauliflower asparagus'),
  },
  flags.foodLevel && {
    name: 'Food',
    items: [
      ...pics('pizza bread cheese egg cookie corn cake milk lemon sandwich taco pear popcorn ice-cream rice soup pasta pancakes cereal'),
      ...named({ hamburger: 'burger', ham: 'reading/ham', jam: 'reading/jam' }),
    ],
  },
  flags.clothesLevel && {
    name: 'Clothes',
    items: [
      ...pics('shirt pants shoe sock hat mittens scarf boot shorts cap gloves belt pajamas skirt sweater raincoat tie'),
      ...named({ dress: 'reading/dress', vest: 'reading/vest', coat: 'brown-coat' }),
    ],
  },
  flags.seasonsLevel && {
    name: 'Seasons',
    items: [
      ...always(pics('spring summer fall winter')),
      ...pics('snowman snowflake mittens leaf pumpkin beach flower umbrella kite sun rain acorn scarecrow ice-skates nest rake'),
    ],
  },
  flags.beachLevel && {
    name: 'Beach',
    items: [
      ...pics('crab wave palm-tree bucket shovel sandcastle starfish beach-ball sunglasses shorts towel seagull surfboard sunscreen lighthouse sailboat'),
      ...named({ shell: 'reading/shell', umbrella: 'beach-umbrella', 'flip-flops': 'flip-flops', jellyfish: 'letters/jellyfish' }),
    ],
  },
  {
    name: 'My body',
    items: [
      ...pics('hand ear foot muscle eye nose tooth bone brain mouth arm elbow finger knee toe neck hair tongue'),
      ...named({ leg: 'reading/leg', chin: 'reading/chin' }),
    ],
  },
  flags.biggerWordsLevel && {
    name: 'Bigger words',
    items: pics('apple ice-cream rocket penguin tree queen lion koala nest banana strawberry pencil carrot'),
  },
  flags.homeLevel && {
    name: 'At home',
    items: [
      ...pics('bed chair couch table lamp door window mirror bathtub toilet broom television key trash-can pillow blanket stairs sink'),
      ...named({ clock: 'reading/clock', rug: 'reading/rug', mop: 'reading/mop', fan: 'reading/fan' }),
    ],
  },
  flags.bibleLevel && {
    name: 'Bible stories',
    items: stories([
      ['ark', 'Noah built it.'], ['rainbow', 'God keeps promises.'], ['whale', 'Think of Jonah.'],
      ['lion', 'Daniel was safe.', 'animal-lion'], ['star', 'It led the Wise Men.'],
      ['lamb', 'Jesus cares for us.', 'sheep'], ['manger', 'Jesus slept here.'],
      ['crown', 'David was a king.'], ['coat', 'It was Joseph’s.'], ['dove', 'It helped Noah.'],
      ['basket', 'Moses was hidden in one.'], ['bread', 'Jesus fed everyone.'],
      ['angel', 'Angels told about Jesus.'],
    ]),
  },
  flags.dishesLevel && {
    name: 'Dishes',
    items: [
      ...pics('bowl fork spoon knife pan teapot jar tray kettle ladle spatula chopsticks'),
      ...named({ plate: 'reading/dish', cup: 'reading/cup', mug: 'reading/mug', glass: 'reading/glass', pot: 'reading/pot', jug: 'reading/jug', lid: 'reading/lid', whisk: 'reading/whisk' }),
    ],
  },
  flags.schoolLevel && {
    name: 'School',
    items: [
      ...pics('book pencil crayon backpack scissors ruler paintbrush globe paper computer glue eraser marker bus lunch-box teacher calculator'),
      ...named({ desk: 'reading/desk', clock: 'reading/clock', flag: 'reading/flag' }),
    ],
  },
  flags.instrumentsLevel && {
    name: 'Instruments',
    items: pics('guitar piano drum trumpet violin saxophone accordion banjo flute maracas bell harp xylophone tambourine'),
  },
  flags.specialSounds && {
    name: 'Special sounds',
    hint: SOUND_HINT,
    items: sounds({
      ship: 'sh', sheep: 'sh', duck: 'ck', sock: 'ck', stop: 'st', star: 'st',
      frog: 'fr', plane: 'pl', train: 'tr', cloud: 'cl', pray: 'ay',
    }),
  },
  flags.rhymesLevel && {
    name: 'Rhymes',
    hint: 'Tap a word, then a picture that rhymes',
    items: rhymes({
      bat: 'hat', can: 'van', ten: 'pen', wet: 'net', big: 'pig', frog: 'dog', box: 'fox', hug: 'bug',
      run: 'sun', cake: 'snake', car: 'star', bee: 'tree', house: 'mouse', clock: 'sock', red: 'bed',
    }),
  },
  flags.specialSounds && {
    name: 'More special sounds',
    hint: SOUND_HINT,
    items: sounds({
      drum: 'dr', flower: 'fl', blueberry: 'bl', snake: 'sn', sleep: 'sl',
      crab: 'cr', brick: 'br', grapes: 'gr', spider: 'sp', swan: 'sw',
    }),
  },
  flags.oppositesLevel && {
    name: 'Opposites',
    hint: 'Tap a word, then its opposite',
    items: opposites([
      ['cold', 'hot', 'snowman'], ['hot', 'cold', 'fire'], ['sad', 'happy'], ['happy', 'sad'],
      ['night', 'day'], ['day', 'night'], ['up', 'down'], ['down', 'up'], ['old', 'young'], ['young', 'old'],
      ['fast', 'slow'], ['slow', 'fast', 'animal-turtle'], ['open', 'closed'], ['closed', 'open'],
      ['full', 'empty'], ['empty', 'full'], ['asleep', 'awake', 'sleep'],
    ]),
  },
  flags.animalLevels && {
    name: 'Hard animals',
    items: drawn('animal', 'elephant giraffe kangaroo crocodile octopus dolphin hedgehog squirrel gorilla zebra flamingo rhinoceros butterfly turtle'),
  },
].filter(Boolean);
