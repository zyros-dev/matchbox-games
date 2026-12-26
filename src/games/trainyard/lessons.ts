/** Rule cards, each at the first level that needs it. */
import type { Lesson } from '../../components/frame.ts';
import { carArt, card, rod, stand, stationArt, switchArt } from './art.ts';
import { LEVELS } from './levels.ts';
import { bolted, flips, parse, type Switch, type Yard } from './rules.ts';

/** Rule cards, each at the first level that needs it. */
export function lessons(): Lesson[] {
  const all = LEVELS.map((_, i) => parse(i + 1));
  const first = (has: (y: Yard) => boolean): number => all.findIndex(has) + 1;
  const sample = (kind: Switch['kind'], x: number): string => {
    const s: Switch = { id: 0, kind, row: 0, lane: 0, dirs: [0, 1], mate: null };
    return stand(x, 0, switchArt(s, [-90, -40], 80).replace('class="arm"', 'class="arm" transform="rotate(-40)"'));
  };
  const size = { wide: false, unit: 70, gapCar: 66 };
  const car = (letter: string, x: number): string => stand(x, 0, carArt(letter, size));
  return [
    {
      id: 'basics',
      title: 'Send them home',
      text: 'Set the switches, then press Go. Each carriage must reach the station with its color and shape.',
      art: card(car('g', -58) + stand(52, -4, stationArt('g', 1, 76, 72))),
      from: 1,
    },
    {
      id: 'round',
      title: 'Round switches',
      text: 'A square switch stays as you set it. A round one flips after each carriage that passes.',
      art: card(sample('h', -55) + sample('f', 55)),
      from: first((y) => y.switches.some(flips)),
    },
    {
      id: 'loose',
      title: 'Loose train',
      text: 'These carriages are not coupled. Tap two of them to swap their places.',
      art: card(car('r', -44) + car('b', 44)),
      from: first((y) => y.loose),
    },
    {
      id: 'bolted',
      title: 'Bolted switches',
      text: "A steel switch with bolts can't be set by hand.",
      art: card(sample('H', -55) + sample('F', 55)),
      from: first((y) => y.switches.some(bolted)),
    },
    {
      id: 'joined',
      title: 'Joined switches',
      text: 'Switches joined by a rod always flip together.',
      art: card(rod(-55, 0, 55, 0, 80) + sample('k', -55) + sample('k', 55)),
      from: first((y) => y.switches.some((s) => s.mate !== null)),
    },
  ];
}
