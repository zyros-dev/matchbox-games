import { BOOST, GAP, SPIKE } from './floor.ts';
import { grade, rows, shape, type Pattern, type Span } from './shapes.ts';

export const shaft: Pattern = {
  name: 'shaft',
  run: true,
  weight: 1,
  build: (random, hard) => {
    const wide = grade([4, 4, 3, 3], hard);
    const flank = grade([2, 2, 3, 3], hard);
    const at = 6;
    const spans: Span[] = [
      [at - 1 - flank, flank, SPIKE],
      [at + wide + 1, flank, SPIKE],
    ];
    return rows(4 + random.int(2), () => shape(at, wide, spans));
  },
};

export const zigzag: Pattern = {
  name: 'zigzag',
  run: false,
  weight: 1,
  build: (_, hard) => {
    const wide = grade([5, 4, 4, 4], hard);
    const swing = grade([4, 5, 5, 6], hard);
    const spikes: Span[] = hard ? [[14, grade([0, 2, 2, 3], hard), SPIKE]] : [];
    return rows(6, (k) => shape(3 + (k % 2) * swing, wide, spikes));
  },
};

export const halfMoons: Pattern = {
  name: 'half moons',
  run: false,
  weight: 1,
  build: (random, hard) => {
    const wide = grade([8, 8, 7, 6], hard);
    return rows(5 + random.int(2), (k) => shape(3 + (k % 2) * 8, wide));
  },
};

const FUNNEL = [8, 6, 4, 4, 2] as const;
const FUNNEL_MIDDLE = 6;

export const funnel: Pattern = {
  name: 'funnel',
  run: true,
  weight: 1,
  build: (_, hard) => {
    const flank = grade([2, 2, 3, 3], hard);
    const floors = FUNNEL.map((wide, k) => {
      const above = FUNNEL[k - 1] ?? wide;
      const reach = above / 2 + 1;
      const spans: Span[] = [
        [FUNNEL_MIDDLE - reach - flank, flank, SPIKE],
        [FUNNEL_MIDDLE + reach, flank, SPIKE],
      ];
      return shape(FUNNEL_MIDDLE - wide / 2, wide, spans);
    });
    return [...floors, shape(FUNNEL_MIDDLE + 6, 3, [[FUNNEL_MIDDLE - 2, 4, BOOST]])];
  },
};

export const fork: Pattern = {
  name: 'fork',
  run: true,
  weight: 1,
  build: (_, hard) => {
    const flank = grade([2, 2, 3, 3], hard);
    const line = 4;
    const spikes: Span[] = [
      [line - 1 - flank, flank, SPIKE],
      [line + 4, Math.min(flank, 2), SPIKE],
    ];
    const floors = rows(4, (k) => shape(line, 3, [...spikes, [11 + (k % 2) * 2, 2, GAP]]));
    return [...floors, shape(11, 3, [[line, 3, BOOST]])];
  },
};
