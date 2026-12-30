// Turn a feature off here if it causes trouble.
export const flags = {
  // Whole games
  wordsGame: true,
  lettersGame: true,
  spellingGame: true,
  sightGame: true,
  readingGame: true,
  // Shared by every game
  playtime: true, // coins, the firework game and saved minutes
  beatBonus: true, // a ball bounces on a drum in the firework game, and a pop on the beat is worth more
  beatSound: true, // a drum sound as the ball lands (needs beatBonus)
  fastWarnings: true, // a picture at the edge before something fast flies in
  zoomingRocket: true, // a rare, very fast rocket worth many coins
  skySong: true, // stars for the tune and windows for the drums, behind the fireworks
  stayInGame: true, // full screen on Android, and the Back button does not leave at once
  dragToConnect: true,
  sounds: true,
  voice: true,
  confetti: true,
  // Word Match
  colorsLevel: true,
  shapesLevel: true,
  shapeColors: true,
  animalLevels: true,
  countingLevel: true,
  lettersLevel: false,
  foodLevel: true,
  rhymesLevel: false,
  oppositesLevel: false,
  bibleLevel: true,
  vehiclesLevel: true,
  seasonsLevel: true,
  instrumentsLevel: true,
  // Characters owned by Marvel and DC. Turn off before selling or widely promoting the app.
  superheroLevel: true,
  specialSounds: false,
  heartRecord: true,
  medals: true,
};
