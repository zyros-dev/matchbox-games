import { CYCLE, FRAGILE, GAP, HIDER, SPIKE } from './floor.ts';
import { grade, rows, shape, type Pattern, type Span } from './shapes.ts';

const ENTRY = 2;

const length = (random: { int: (n: number) => number }, hard: number): number => (hard ? 6 + random.int(3) : 5);

export const staircase: Pattern = {
  name: 'staircase',
  run: true,
  weight: 4,
  build: (random, hard) => {
    const wide = grade([5, 4, 4, 3], hard);
    const step = grade([1, 2, 2, 2], hard);
    return rows(length(random, hard), (k) => shape(ENTRY + k * step, wide));
  },
};

export const spikeStairs: Pattern = {
  name: 'spike stairs',
  run: true,
  weight: 2,
  build: (random, hard) => {
    const wide = grade([5, 4, 4, 4], hard);
    const step = grade([1, 1, 2, 2], hard);
    const band = grade([3, 4, 5, 6], hard);
    return rows(length(random, hard), (k) => {
      const at = ENTRY + k * step;
      return shape(at, wide, [[at + wide, band, SPIKE]]);
    });
  },
};

export const windows: Pattern = {
  name: 'windows',
  run: false,
  weight: 1,
  build: (random, hard) => {
    const places = [2, 7, 12];
    const step = grade([1, 1, 1, 2], hard);
    return rows(5 + random.int(2), (k) => {
      const spans: Span[] = places.map((place) => [place + k * step, 2, GAP]);
      return shape(ENTRY + k * step, 2, spans);
    });
  },
};

export const carousel: Pattern = {
  name: 'carousel',
  run: false,
  weight: 1,
  build: (_, hard) => {
    const speed = grade([0.5, 0.65, 0.8, 0.9], hard);
    const wide = grade([5, 4, 4, 4], hard);
    return rows(5, (k) => shape(ENTRY + k * 2, wide, [], { turn: hard > 1 && k % 2 ? -speed : speed }));
  },
};

export const blinkers: Pattern = {
  name: 'blinkers',
  run: false,
  weight: 1,
  build: (_, hard) => {
    const band = grade([4, 5, 6, 7], hard);
    return rows(5, (k) => {
      const at = ENTRY + k;
      return shape(at, 4, [[at + 4, band, HIDER]], { phase: (CYCLE * 2 - k * 0.45) % CYCLE });
    });
  },
};

export const glassStack: Pattern = {
  name: 'glass stack',
  run: false,
  weight: 1,
  build: (_, hard) => {
    const spikes: Span[] = hard ? [[10, grade([0, 2, 3, 4], hard), SPIKE]] : [];
    return rows(grade([4, 4, 5, 5], hard), () => ({ ...shape(2, 0, [[2, 5, FRAGILE], ...spikes]), wide: 5 }));
  },
};
