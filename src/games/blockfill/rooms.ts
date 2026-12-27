import type { Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { Plot, type Spot } from './plot.ts';
import { ACROSS, DOWN, flip, type Shape } from './shape.ts';

const APART = 4;

type Template = (plot: Plot, goal: number, random: Rng) => void;

const between = (least: number, most: number, random: Rng): number => least + random.int(most - least + 1);

const roomy = (goal: number): number => (goal < 2.5 ? 0 : 1);

const stack =
  (count: number): Template =>
  (plot, goal, random) => {
    const tallest = count === 2 ? 3 + roomy(goal) : 2 + roomy(goal) * random.int(2);
    let y = 0;
    let before = { x: 0, w: ACROSS };
    for (let k = 0; k < count; k++) {
      const h = Math.min(between(2, tallest, random), DOWN - y - (count - 1 - k) * 3);
      const w = between(3, 4 + roomy(goal) * 2, random);
      const x = k % 2 ? ACROSS - w - random.int(2) : random.int(2);
      plot.fill(x, y, w, h);
      if (k) {
        const from = Math.max(x, before.x);
        const to = Math.min(x + w, before.x + before.w) - 1;
        plot.put(between(from, Math.max(from, to), random), y - 1);
      }
      before = { x, w };
      y += h + 1;
    }
  };

const quarters: Template = (plot, goal, random) => {
  const left = random.pick([2, 3, 4]);
  const right = ACROSS - 1 - left;
  const upper = between(2, 3 + roomy(goal), random);
  const lower = between(2, Math.min(4, DOWN - 1 - upper), random);
  plot.fill(0, 0, left, upper);
  plot.fill(left + 1, 0, right, upper);
  plot.fill(0, upper + 1, left, lower);
  plot.fill(left + 1, upper + 1, right, lower);
  const doors: readonly (() => Spot)[] = [
    () => [left, random.int(upper)],
    () => [left, upper + 1 + random.int(lower)],
    () => [random.int(left), upper],
    () => [left + 1 + random.int(right), upper],
  ];
  for (const door of random.shuffle(doors).slice(0, between(3, 4, random))) plot.put(...door());
};

const hall: Template = (plot, goal, random) => {
  const top = between(2, 3 + roomy(goal), random);
  const low = between(2, Math.min(3 + roomy(goal), DOWN - 1 - top), random);
  plot.fill(between(0, 1, random), 0, between(5, 6, random), top);
  plot.fill(0, top + 1, 3, low);
  plot.fill(4, top + 1, 3, between(2, low, random));
  plot.put(1 + random.int(2), top);
  plot.put(4 + random.int(2), top);
  if (random() < 0.5) plot.put(3, top + 1 + random.int(2));
};

const twins: Template = (plot, goal, random) => {
  const tall = between(4, 5 + roomy(goal) * 3, random);
  const drop = random.int(Math.min(3, DOWN - tall + 1));
  plot.fill(0, 0, 3, tall);
  plot.fill(4, drop, 3, tall);
  const first = drop + random.int(2);
  plot.put(3, first);
  plot.put(3, between(first + 2, tall - 1, random));
};

const galleries: Template = (plot, goal, random) => {
  const top = between(3, 3 + roomy(goal), random);
  const low = between(3, Math.min(4, DOWN - 1 - top), random);
  const inset = random.int(2);
  plot.fill(0, 0, ACROSS - inset, top);
  plot.fill(inset, top + 1, ACROSS - inset, low);
  const first = inset + random.int(2);
  plot.put(first, top);
  plot.put(between(first + 2, ACROSS - 1 - inset, random), top);
};

const wings: Template = (plot, goal, random) => {
  const tall = between(5, 7 + roomy(goal), random);
  const low = DOWN - 1 - Math.max(tall, 6);
  const short = tall - random.int(3);
  plot.fill(0, 0, 3, tall);
  plot.fill(4, 0, 3, short);
  plot.put(3, between(0, 2, random));
  plot.put(3, between(4, Math.max(4, short - 1), random));
  if (low < 2 || short < tall || random() < 0.4) return;
  plot.fill(1, tall + 1, 5, Math.min(low, 3));
  plot.put(random.pick([1, 2]), tall);
  if (random() < 0.5) plot.put(random.pick([4, 5]), tall);
};

const GENTLE: readonly Template[] = [stack(2), stack(3), hall, quarters, twins];
const MIDDLING: readonly Template[] = [quarters, hall, twins, stack(2), wings];
const HARD: readonly Template[] = [galleries, wings, twins];

export function rooms(nth: number, goal: number, random: Rng): Shape | null {
  const plot = new Plot();
  const list = goal < 2.8 ? GENTLE : goal < 4.8 ? MIDDLING : HARD;
  at(list, nth % list.length)(plot, goal, random);
  const fine = plot.balance(random) && plot.whole() && plot.size % APART === nth % APART;
  return fine ? flip(plot.shape(), nth % 2 === 1, false) : null;
}
