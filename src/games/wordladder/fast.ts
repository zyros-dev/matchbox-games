import { common, familiar, isWord, matching, neighbors } from './rules.ts';

export type Steps = ReadonlyMap<string, number>;

export class Words {
  private readonly has: (word: string) => boolean;
  private readonly found = new Map<string, readonly string[]>();

  constructor(has: (word: string) => boolean) {
    this.has = has;
  }

  next(word: string): readonly string[] {
    let next = this.found.get(word);
    if (!next) {
      next = neighbors(word).filter(this.has);
      this.found.set(word, next);
    }
    return next;
  }

  steps(target: string, nests: readonly string[] = [], until?: string): Steps {
    const steps = new Map([[target, 0]]);
    const queue = [target];
    for (const word of queue) {
      if (until !== undefined && steps.has(until)) break;
      const next = (steps.get(word) ?? 0) + 1;
      for (const other of this.next(word))
        if (!steps.has(other) && !nests.includes(other)) {
          steps.set(other, next);
          queue.push(other);
        }
    }
    return steps;
  }
}

export const FAMILIAR = new Words((word) => familiar.has(word));
const TRIED = new Words((word) => common.has(word) || familiar.has(word));
export const KNOWN = new Words(isWord);

const DRAWN = 6;
const FREE = 1.2;
const PER_BIT = 0.6;

export function rater(target: string, nests: readonly string[] = []): (start: string) => number {
  const steps = TRIED.steps(target, nests);
  const chances = new Map([[target, 1]]);
  const chance = (word: string): number => {
    const known = chances.get(word);
    if (known !== undefined) return known;
    const away = steps.get(word) ?? 0;
    const fits = matching(word, target);
    let all = 0;
    let good = 0;
    for (const other of TRIED.next(word)) {
      if (nests.includes(other)) continue;
      const weight = DRAWN ** Math.sign(matching(other, target) - fits);
      all += weight;
      if (steps.get(other) === away - 1) good += weight * chance(other);
    }
    const found = good / all;
    chances.set(word, found);
    return found;
  };
  return (start) => Math.round(PER_BIT * (-Math.log2(chance(start)) - FREE) * 1000) / 1000;
}
