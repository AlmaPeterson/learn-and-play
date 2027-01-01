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
// things: 'bunk bed, desk=reading/desk': pictures from art/things/, or the one after =
const things = (list, folder = 'things') => list.split(', ').map((entry) => {
  const [word, art] = entry.split('=');
  return { word, art: art || `${folder}/${word.toLowerCase().replace(/'/g, '').replace(/ /g, '-')}` };
});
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
  ['blackberry', 'raspberry', 'mulberry'], ['blueberry', 'grapes', 'cranberries'], ['cranberries', 'cherries', 'red currants'], ['cantaloupe', 'honeydew'], ['papaya', 'mango', 'cantaloupe'], ['apricot', 'peach', 'nectarine'], ['nectarine', 'peach', 'apple', 'plum'], ['orange', 'tangerine', 'grapefruit', 'kumquats', 'persimmon'], ['guava', 'lime', 'kiwi'], ['lychee', 'rambutan'], ['raisins', 'prunes', 'dates'], ['prunes', 'plum', 'fig'], ['plantains', 'banana'], ['jackfruit', 'durian'], ['olive', 'gooseberries', 'avocado'], ['quince', 'pear', 'lemon'], ['pomegranate', 'persimmon'], ['dragon fruit', 'prickly pear'], ['passion fruit', 'fig', 'plum'], ['apricot', 'orange', 'mango'], ['tangerine', 'peach'], ['passion fruit', 'pomegranate'],
  ['spinach', 'kale', 'chard', 'lettuce', 'bok choy'], ['zucchini', 'cucumber'], ['beet', 'turnip', 'radish', 'rutabaga'], ['Brussels sprouts', 'cabbage', 'lettuce'], ['leek', 'green onions', 'celery'], ['green onions', 'shallots', 'onion', 'garlic'], ['chili pepper', 'pepper'], ['okra', 'green beans', 'asparagus'], ['okra', 'chili pepper'], ['parsnip', 'carrot'], ['butternut squash', 'acorn squash', 'pumpkin'], ['yam', 'sweet potato', 'potato', 'rutabaga'], ['snow peas', 'peas', 'edamame', 'green beans'], ['lima beans', 'kidney beans', 'chickpeas'], ['cherry tomatoes', 'tomato'], ['bok choy', 'celery', 'leek', 'fennel'], ['rhubarb', 'chard', 'celery'], ['kohlrabi', 'turnip', 'fennel'], ['bean sprouts', 'fennel'], ['edamame', 'lima beans'], ['cabbage', 'bok choy', 'spinach', 'kale'],
  ['fish', 'salmon', 'shrimp'], ['steak', 'pork chop', 'ham', 'bacon'], ['sausage', 'hot dog'], ['chicken leg', 'roast turkey'], ['lobster', 'crab', 'shrimp'], ['peanut', 'almonds', 'peanut butter'], ['tofu', 'cheese'], ['ham', 'roast turkey'],
  ['cake', 'cupcake', 'cheesecake'], ['ice cream', 'sundae', 'banana split'], ['milkshake', 'sundae', 'pudding'], ['brownie', 'fudge', 'chocolate'], ['candy', 'lollipop'], ['custard', 'pudding', 'gelatin'], ['pie', 'cheesecake'], ['macaron', 'cookie', "s'more"], ['donut', 'cinnamon roll'], ['milkshake', 'ice cream'],
  ['cloud', 'partly cloudy'], ['sun', 'partly cloudy', 'sunset', 'heat wave'], ['thunderstorm', 'lightning', 'rain'], ['snow', 'snowflake', 'blizzard', 'hail'], ['tornado', 'hurricane', 'wind'], ['rain', 'puddle'], ['fog', 'cloud'], ['icicles', 'snowflake'], ['heat wave', 'thermometer'], ['blizzard', 'wind'], ['cloud', 'rain', 'snow', 'hail', 'thunderstorm'],
  ['Christmas tree', 'star', 'ornament', 'Christmas lights'], ['Santa', 'elf'], ['reindeer', 'sleigh'], ['wreath', 'holly'], ['sleigh', 'present'], ['fireplace', 'candle'], ['angel', 'manger'],
  ['swings', 'slide', 'monkey bars', 'seesaw'], ['pond', 'duck'], ['bench', 'picnic table'], ['fountain', 'drinking fountain'], ['blocks', 'baby blocks'], ['doll', 'doll house'], ['toy truck', 'train'], ['dice', 'blocks'], ['crib', 'playpen', 'crib mobile'], ['baby food', 'baby powder'], ['high chair', 'baby swing'], ['bottle', 'sippy cup'],
  ['chair', 'armchair', 'rocking chair', 'high chair'], ['armchair', 'couch'], ['bed', 'bunk bed', 'crib'], ['bench', 'picnic table', 'table'], ['stool', 'footstool'], ['dresser', 'nightstand', 'wardrobe'], ['lamp', 'nightstand'], ['table', 'desk'], ['chair', 'stool'], ['refrigerator', 'freezer'], ['stove', 'microwave'], ['washing machine', 'clothes dryer', 'dishwasher'], ['blender', 'mixer', 'coffee maker'], ['fan', 'air conditioner', 'heater'], ['iron', 'ironing board'], ['kettle', 'coffee maker'], ['toaster', 'waffle maker'],
  ['needle', 'pin', 'safety pin'], ['thread', 'bobbin', 'yarn'], ['needle', 'thread'], ['yarn', 'knitting needles'], ['patch', 'quilt', 'fabric'], ['pin', 'pin cushion'], ['hammer', 'nail'], ['nail', 'screw', 'bolt'], ['screwdriver', 'drill', 'chisel'], ['saw', 'circular saw'], ['wrench', 'pliers', 'bolt'], ['toolbox', 'tool belt', 'workbench'], ['tape measure', 'carpenter square', 'level'], ['goggles', 'hard hat'], ['clamp', 'wrench'],
  ['Colorado', 'Wyoming', 'New Mexico'], ['North Dakota', 'South Dakota'], ['Kansas', 'Nebraska'], ['Vermont', 'New Hampshire'], ['Alabama', 'Mississippi', 'Georgia'], ['North Carolina', 'South Carolina'], ['Virginia', 'West Virginia'], ['Connecticut', 'Massachusetts', 'Rhode Island'], ['Delaware', 'New Jersey', 'Maryland'], ['Washington', 'Oregon'], ['Montana', 'Idaho'], ['Kentucky', 'Tennessee', 'Virginia'], ['Illinois', 'Indiana', 'Ohio'], ['Iowa', 'Missouri', 'Arkansas'], ['Utah', 'Arizona', 'Nevada'], ['Kansas', 'North Dakota', 'South Dakota', 'Colorado'],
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
      ...things('blackberry, cranberries, cantaloupe, honeydew, papaya, apricot, grapefruit, tangerine, avocado, dragon fruit, star fruit, passion fruit, guava, lychee, persimmon, nectarine, dates, raisins, prunes, gooseberries, red currants, mulberry, quince, kumquats, jackfruit, durian, plantains, olive, rambutan, prickly pear'),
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
    items: [
      ...pics('carrot corn broccoli potato tomato pepper cucumber peas onion garlic lettuce eggplant pumpkin green-beans celery cabbage radish sweet-potato cauliflower asparagus'),
      ...things('spinach, zucchini, beet, turnip, kale, mushroom, artichoke, Brussels sprouts, leek, green onions, chili pepper, okra, parsnip, butternut squash, acorn squash, bok choy, chard, kohlrabi, rutabaga, yam, shallots, snow peas, lima beans, fennel, bean sprouts, rhubarb, cherry tomatoes, kidney beans, chickpeas, edamame'),
    ],
  },
  flags.proteinLevel && {
    name: 'Protein foods',
    cover: 'things/steak',
    items: things('egg=egg, chicken leg, fish=animal-fish, steak, bacon, sausage, ham=reading/ham, roast turkey, shrimp, lobster, crab=crab, salmon, peanut, almonds, peanut butter, beans, tofu, cheese=cheese, milk=milk, yogurt, meatballs, pork chop, hamburger=burger, hot dog'),
  },
  flags.foodLevel && {
    name: 'Food',
    items: [
      ...pics('pizza bread cheese egg cookie corn cake milk lemon sandwich taco pear popcorn ice-cream rice soup pasta pancakes cereal'),
      ...named({ hamburger: 'burger', ham: 'reading/ham', jam: 'reading/jam' }),
    ],
  },
  flags.dessertsLevel && {
    name: 'Desserts',
    cover: 'things/cupcake',
    items: things('cake=cake, cookie=cookie, ice cream=ice-cream, pie, donut, cupcake, brownie, candy, chocolate, pudding, gelatin, ice pop, cheesecake, milkshake, lollipop, cinnamon roll, macaron, sundae, marshmallow, banana split, fudge, s\'more, custard'),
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
  flags.weatherLevel && {
    name: 'Weather',
    cover: 'things/partly-cloudy',
    items: things('sun=sun, cloud=cloud, rain=rain, snow, wind, lightning, thunderstorm, tornado, rainbow=rainbow, fog=reading/fog, hail, hurricane, blizzard, puddle, icicles, snowflake=snowflake, thermometer, sunset, heat wave, partly cloudy'),
  },
  flags.christmasLevel && {
    name: 'Christmas',
    cover: 'things/christmas-tree',
    items: things('Christmas tree, star=star, angel=angel, present, stocking, wreath, ornament, candy cane, Santa, reindeer, sleigh, snowman=snowman, bell=bell, candle, gingerbread man, elf, holly, manger=manger, Christmas lights, fireplace, nutcracker'),
  },
  flags.beachLevel && {
    name: 'Beach',
    items: [
      ...pics('crab wave palm-tree bucket shovel sandcastle starfish beach-ball sunglasses shorts towel seagull surfboard sunscreen lighthouse sailboat'),
      ...named({ shell: 'reading/shell', umbrella: 'beach-umbrella', 'flip-flops': 'flip-flops', jellyfish: 'letters/jellyfish' }),
    ],
  },
  flags.parkLevel && {
    name: 'At the park',
    cover: 'things/swings',
    items: things('slide=spelling/slide, swings, seesaw, sandbox, bench, tree=tree, flower=flower, fountain, pond, duck=animal-duck, kite=kite, picnic table, trash can=trash-can, monkey bars, merry-go-round, soccer ball=things/ball, bicycle=bicycle, squirrel, drinking fountain, bridge, picnic basket, jump rope'),
  },
  flags.toysLevel && {
    name: 'Toys',
    cover: 'things/teddy-bear',
    items: things('soccer ball=things/ball, doll=reading/doll, teddy bear, blocks, train=train, yo-yo=yo-yo, kite=kite, puzzle, robot, spinning top=reading/top, jump rope, dinosaur, bubbles, toy truck, jack-in-the-box, rocking horse, stacking rings, pinwheel, marbles, balloon, flying disc, dice, play dough, doll house'),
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
  flags.furnitureLevel && {
    name: 'Furniture',
    cover: 'things/armchair',
    items: things('chair=chair, couch=couch, table=table, bed=bed, desk=reading/desk, lamp=lamp, mirror=mirror, crib=reading/crib, stool, bench, bookshelf, dresser, rocking chair, armchair, nightstand, bunk bed, hammock, high chair, wardrobe, bean bag, footstool, picnic table'),
  },
  flags.appliancesLevel && {
    name: 'Appliances',
    items: things('refrigerator, freezer, stove, microwave, toaster, blender, mixer, dishwasher, washing machine, clothes dryer, vacuum, iron, fan=reading/fan, hair dryer, coffee maker, kettle=kettle, television=television, air conditioner, heater, rice cooker, waffle maker'),
  },
  flags.babyLevel && {
    name: 'Baby items',
    items: things('bottle, pacifier, diaper, bib=reading/bib, crib=reading/crib, stroller, rattle, high chair, blanket=blanket, teddy bear, car seat, onesie, booties, baby food, baby blocks, playpen, crib mobile, sippy cup, baby powder, rubber duck, baby monitor, potty, baby swing'),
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
  flags.sewingLevel && {
    name: 'Sewing',
    cover: 'things/sewing-machine',
    items: things('needle, thread, button, scissors=scissors, pin=pin, pin cushion, safety pin, sewing machine, fabric, measuring tape, thimble, zipper, yarn, knitting needles, ribbon, patch, bobbin, dress form, quilt, iron, ironing board'),
  },
  flags.toolsLevel && {
    name: 'Carpenter tools',
    items: things('hammer, nail, saw, screwdriver, screw=spelling/screw, drill=reading/drill, wrench, pliers, level, tape measure, ladder, toolbox, sandpaper, chisel, workbench, hand plane, clamp, goggles, hard hat, ax, tool belt, circular saw, carpenter square, bolt'),
  },
  flags.instrumentsLevel && {
    name: 'Instruments',
    items: pics('guitar piano drum trumpet violin saxophone accordion banjo flute maracas bell harp xylophone tambourine'),
  },
  flags.statesLevel && {
    name: 'States',
    cover: 'states/texas',
    items: things('Alabama, Alaska, Arizona, Arkansas, California, Colorado, Connecticut, Delaware, Florida, Georgia, Hawaii, Idaho, Illinois, Indiana, Iowa, Kansas, Kentucky, Louisiana, Maine, Maryland, Massachusetts, Michigan, Minnesota, Mississippi, Missouri, Montana, Nebraska, Nevada, New Hampshire, New Jersey, New Mexico, New York, North Carolina, North Dakota, Ohio, Oklahoma, Oregon, Pennsylvania, Rhode Island, South Carolina, South Dakota, Tennessee, Texas, Utah, Vermont, Virginia, Washington, West Virginia, Wisconsin, Wyoming', 'states'),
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
