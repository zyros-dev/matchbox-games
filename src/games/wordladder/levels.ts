/**
 * Levels: start word, target word, then any words blocked by wasp nests. Ordered by a measured score: shortest ladder
 * plus log2 of the steps a simulated player needs. The first 3, 4 and 5 letter levels and the first nest sit a little
 * below the curve because each brings something new.
 */
const DATA = `
rat cat
pig pen
hat cap
bus van
run jog
dark dawn
farm barn
hand ring
nice rude
cave home
rock sand
jam pot
camp fire
golf hole hold
shark shore
stone sword
floor broom
dirt worm
game ball gale
water river
cold heat
king jack
soup bowl
grass plant
tall tiny
milk cake make
flour bread
spark stove stare store
crane truck crank
hope wish
coast beach
lock door
hand foot
cold warm ward worm
boat sail
bird nest best
jump rope
noon dusk
fish hook
wood nail fail wool
seed tree
swim pool
road path
ship dock sock
rain snow
grain bread breed
black white
write story shore stone
pine tree
train truck tract
beach shell
small giant`;

export interface Level {
  readonly first: string;
  readonly target: string;
  readonly nests: readonly string[];
}

export const LEVELS: readonly Level[] = DATA.trim()
  .split('\n')
  .map((line) => {
    const [first = '', target = '', ...nests] = line.split(' ');
    return { first, target, nests };
  });
