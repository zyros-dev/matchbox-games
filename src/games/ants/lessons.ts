/** One rule card for each new idea, with a small drawing of it. */
import type { Lesson } from '../../components/frame.ts';
import { color } from '../../theme.ts';
import { ant, clay, EARTH, FOODS, honey, queen, rival, soldier, stone } from './art.ts';

const put = (x: number, art: string, k = 0.66): string => `<g transform="translate(${x} 45) scale(${k})">${art}</g>`;

/** A short lit tunnel from the first thing to the last. */
function scene(...things: readonly string[]): string {
  const xs = things.map((_, i) => 45 + i * 80);
  const width = 90 + (things.length - 1) * 80;
  const line = `M${xs[0] ?? 45} 45H${xs.at(-1) ?? 45}`;
  return `<svg viewBox="0 0 ${width} 90" aria-hidden="true"><rect width="${width}" height="90" rx="22" fill="${EARTH.clodLow}"/><path d="${line}" stroke="${color.glowEdge}" stroke-width="34" stroke-linecap="round"/><path d="${line}" stroke="${color.glow}" stroke-width="22" stroke-linecap="round"/>${things.map((t, i) => put(xs[i] ?? 45, t)).join('')}</svg>`;
}

const walker = `<g transform="scale(.9)">${ant()}</g>`;

export const lessons: readonly Lesson[] = [
  {
    id: 'basics',
    title: 'Feed the nest',
    text: 'Drag from the nest to all the food. You only have so many digs.',
    art: scene(queen(), walker, FOODS[0]()),
    from: 1,
  },
  {
    id: 'branch',
    title: 'Branches',
    text: 'A tunnel can branch from any square. Tap a tunnel to fill it in and get those digs back.',
    art: scene(FOODS[1](), queen(), FOODS[2]()),
    from: 2,
  },
  {
    id: 'stone',
    title: 'Stone',
    text: "Ants can't dig through stone. They dig around it.",
    art: scene(walker, stone(0), FOODS[3]()),
    from: 3,
  },
  {
    id: 'red',
    title: 'Red ants',
    text: 'Red ants guard the striped squares next to them. Stay out.',
    art: scene(walker, rival(), FOODS[0]()),
    from: 7,
  },
  {
    id: 'clay',
    title: 'Clay',
    text: 'A square of hard clay takes 2 digs.',
    art: scene(walker, clay(), FOODS[1]()),
    from: 12,
  },
  {
    id: 'honey',
    title: 'Honeydew',
    text: 'Reach a drop of honeydew to get 3 more digs.',
    art: scene(walker, honey(), FOODS[2]()),
    from: 18,
  },
  {
    id: 'soldiers',
    title: 'Soldier ants',
    text: 'Reach the soldiers and they chase all the red ants away.',
    art: scene(walker, soldier(), rival()),
    from: 25,
  },
];
