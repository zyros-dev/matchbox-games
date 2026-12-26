import { Procedural, type Ask, type Rated, type Recipe } from '../../levels/generator.ts';
import { rng, type Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { Bed } from './crossword.ts';
import { bases, KNOWN, spellable, type Entry } from './dictionary.ts';
import { LEVELS, type Level } from './levels.ts';
import { rate } from './rating.ts';
import { puzzle } from './rules.ts';

export const GROUPS = 25;
const BEDS: Readonly<Record<number, readonly [number, number]>> = { 5: [5, 8], 6: [6, 9], 7: [7, 11] };

function order(words: readonly Entry[], rare: number, random: Rng): string[] {
  return words
    .map((e) => ({ word: e.word, turn: random() + (e.known === KNOWN.everyday ? rare : 1 - rare) }))
    .sort((a, b) => a.turn - b.turn)
    .map((e) => e.word);
}

class LetterGardenRecipe implements Recipe<Level> {
  readonly first = LEVELS.length;
  readonly tries = 60;
  readonly triesIfFar = 200;

  attempt({ level, goal, seed, within }: Ask): Rated<Level> | null {
    const random = rng(seed);
    const base = at(bases, (level % GROUPS) + GROUPS * random.int(Math.floor(bases.length / GROUPS)));
    const words = spellable(base);
    const bed = this.grow(base, words, random);
    if (!bed) return null;
    const inBed = new Set(bed.words.map((w) => w.word));
    const more = words.flatMap((e) => (inBed.has(e.word) ? [] : [e.word]));
    const made: Level = { letters: base, words: bed.text(), extra: more.sort().join(' ') };
    const rating = rate(puzzle(made, level), words);
    return Math.abs(rating - goal) < within ? { level: made, rating } : null;
  }

  private grow(base: string, words: readonly Entry[], random: Rng): Bed | null {
    const [fewest, most] = BEDS[base.length] ?? [0, 0];
    const wanted = fewest + random.int(most - fewest + 1);
    const bed = new Bed(base);
    const good = words.filter((e) => e.known !== KNOWN.rare && e.word !== base);
    for (const word of order(good, random(), random)) {
      if (bed.words.length >= wanted) break;
      bed.add(word, random);
    }
    return bed.words.length >= fewest ? bed : null;
  }
}

export const generator = new Procedural(new LetterGardenRecipe());
