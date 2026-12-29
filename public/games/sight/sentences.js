// The first 100 sight words (Fry's list), three at a time, easy ones first.
// Each line: the word | its sentence, with ___ where the word goes | a picture from art/.
// Only one of the three words may make sense in each sentence. Try all three before changing one.
// A sentence never starts with the gap, because a capital letter would give the answer away.
// 100 words do not divide by three, so the last set has two tricky words again.
// To add a set: three lines here, then recordings (scripts/make_sight_voice.py).
const set = (text) => text.trim().split('\n').map((line) => {
  const [word, sentence, art] = line.split('|').map((part) => part.trim());
  return { word, sentence, art: `art/${art}.svg` };
});

export const sets = [
  set(`I | The dog and ___ can run. | animal-dog
       a | This is ___ cat. | animal-cat
       go | The car can ___ fast. | car`),
  set(`the | Look at ___ moon. | shape-moon
       is | The sun ___ hot. | sun
       up | The rocket goes ___. | rocket`),
  set(`see | I ___ a big fish. | animal-fish
       my | This is ___ hat. | hat
       it | This apple is good. I like ___. | apple`),
  set(`can | A frog ___ jump. | animal-frog
       on | The cat is ___ the bed. | bed
       we | Today ___ went to the beach. | beach`),
  set(`and | I see a dog ___ a cat. | dog
       he | My dad is big and ___ is strong. | muscle
       to | I like ___ swim. | spelling/swim`),
  set(`in | The whale is ___ the water. | whale
       you | I love ___, Mom! | shape-heart
       look | Come and ___ at the rainbow. | rainbow`),
  set(`like | I ___ pizza. | pizza
       she | The queen said ___ is happy. | queen
       no | The cup is empty. It has ___ milk. | cup`),
  set(`at | The dog barks ___ the cat. | animal-dog
       was | The bear ___ asleep. | animal-bear
       so | The snow is ___ cold. | snowflake`),
  set(`not | A turtle is ___ fast. | animal-turtle
       are | The stars ___ in the sky. | star
       him | My brother is sad, so I hug ___. | sad`),
  set(`get | I will ___ my coat. | coat
       for | This gift is ___ you. | spelling/present
       his | The boy brushed ___ teeth. | tooth`),
  set(`an | I ate ___ egg. | egg
       do | Can you ___ a little hop? | spelling/skip
       had | The king ___ a gold crown. | crown`),
  set(`one | I have ___ nose. | nose
       but | I like corn, ___ I do not like carrots. | carrot
       day | We play at the beach all ___. | beach`),
  set(`be | I want to ___ a farmer. | tractor
       two | A bird has ___ wings. | sky-bird
       if | Take an umbrella ___ it rains. | umbrella`),
  set(`or | Do you want an apple ___ a pear? | pear
       did | Where ___ the rabbit go? | animal-rabbit
       her | The girl rides ___ bicycle. | bicycle`),
  set(`all | The pig ate ___ of the corn. | corn
       by | The hen stands ___ her nest. | hen
       sit | The cat will ___ on the log. | log`),
  set(`has | The zebra ___ black stripes. | animal-zebra
       as | The mouse is as small ___ a nut. | animal-mouse
       time | It is ___ for bed. | night`),
  set(`they | The frogs are green, and ___ can jump. | frog
       down | The leaf falls ___ from the tree. | leaf
       make | We can ___ a snowman. | snowman`),
  set(`this | Is ___ your sock? | sock
       will | The train ___ stop soon. | train
       out | The mouse ran ___ of the box. | box`),
  set(`now | It was day, but ___ it is night. | night
       that | I want to ride in ___ truck. | truck
       into | The dolphin dives ___ the sea. | animal-dolphin`),
  set(`have | I ___ two feet. | foot
       from | Milk comes ___ a cow. | animal-cow
       then | First I eat, ___ I sleep. | sleep`),
  set(`with | I draw ___ a pencil. | pencil
       said | “Quack,” ___ the duck. | duck
       way | The map shows the ___ home. | map`),
  set(`what | I know ___ a lion eats. | lion
       long | The giraffe has a ___ neck. | animal-giraffe
       come | Please ___ to my party. | cake`),
  set(`when | We wear mittens ___ it snows. | mittens
       some | I ate ___ popcorn. | popcorn
       made | The bird ___ a nest in the tree. | nest`),
  set(`them | I love cookies! I ate ___ all. | cookie
       how | Show me ___ to play the piano. | piano
       were | The penguins ___ on the ice. | penguin`),
  set(`your | You can wash ___ hands. | hand
       may | It ___ rain today. | cloud
       first | I lost my ___ tooth. | tooth`),
  set(`more | I want ___ grapes, please. | grapes
       find | Help me ___ my kite. | kite
       which | Tell me ___ hen laid the egg. | hen`),
  set(`part | A wheel is ___ of a bus. | bus
       each | I gave ___ dog a bone. | bone
       called | A baby sheep is ___ a lamb. | sheep`),
  set(`than | A whale is bigger ___ a crab. | crab
       who | Guess ___ ate the cheese! | cheese
       water | Flowers need ___ to grow. | flower`),
  set(`been | I have never ___ on a train. | train
       about | The song is ___ a star. | star
       words | I can spell three ___. | pencil`),
  set(`oil | The tractor needs gas and ___. | tractor
       many | How ___ bananas did you eat? | banana
       other | Here is one sock. Where is the ___ sock? | sock`),
  set(`of | I drank a cup ___ milk. | milk
       there | In the sky ___ is an airplane. | plane
       write | I can ___ my name. | pen`),
  set(`use | I ___ a fan when it is hot. | fan
       these | I picked ___ flowers for Mom. | flower
       could | If I had wings, I ___ fly. | animal-butterfly`),
  set(`their | The dogs wag ___ tails. | dog
       would | I ___ like a taco, please. | taco
       number | The ___ after six is seven. | count-7`),
  set(`people | Many ___ live in the city. | spelling/crowd
       said | “Look at me!” ___ the monkey. | letters/monkey
       were | The pigs ___ in the mud. | pig`),
];
