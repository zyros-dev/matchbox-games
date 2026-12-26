/** Everything the game says: rule cards and the line under the jar. */
import type { Lesson } from '../../components/frame.ts';
import { thing } from './art.ts';
import { LEVELS } from './levels.ts';
import { plantOf, PLANT_CODES, PLANTS, type Reach } from './rules.ts';

/** A small row of drawings for a rule card. */
function cardArt(things: readonly string[]): string {
  const size = 100;
  const body = things
    .map((c, i) => {
      const p = plantOf(c);
      return thing(c, true, p?.light, p?.water).replace(
        '<svg ',
        `<svg x="${i * size}" y="0" width="${size}" height="${size}" `,
      );
    })
    .join('');
  return `<svg viewBox="0 0 ${things.length * size} ${size}">${body}</svg>`;
}

export function lessons(): Lesson[] {
  const first = (c: string): number => LEVELS.findIndex((l) => l.s.includes(c)) + 1;
  const amount = (n: number, what: string): string => (n ? `${n} ${what}` : `no ${what}`);
  return [
    {
      id: 'basics',
      title: 'Fill the jar',
      text: 'Put in everything from the shelf. Each plant needs exactly the sun and drops on its tag.',
      art: cardArt(['f']),
      from: 1,
    },
    {
      id: 'reach',
      title: 'Lamps and dishes',
      text: 'A lamp lights its row and column until something tall is in the way. A dish waters the 4 spaces beside it.',
      art: cardArt(['L', 'W']),
      from: 1,
    },
    { id: 'stone', title: 'Stones', text: 'Stones block the light.', art: cardArt(['#']), from: first('#') },
    ...PLANT_CODES.filter((c) => c !== 'f').map((c) => {
      const p = PLANTS[c];
      return {
        id: `plant-${c}`,
        title: p.name,
        text: `Wants ${amount(p.light, 'sun')} and ${amount(p.water, p.water === 1 ? 'drop' : 'drops')}. ${p.note ?? ''}`,
        art: cardArt([c]),
        from: first(c),
      };
    }),
  ].sort((a, b) => a.from - b.from);
}

/** What something on the shelf (`r` null) or in the jar is, and what it has. */
export function describe(c: string, r: Reach | null): string {
  if (c === '#') return 'Stones block the light.';
  if (c === 'L') return 'A lamp lights its row and column.';
  if (c === 'W') return 'A dish waters the 4 spaces beside it.';
  const p = plantOf(c);
  if (!p) return '';
  if (p.note !== undefined && !r) return p.note;
  const part = (need: number, got: number | undefined, what: string): string => {
    if (!need) return (got ?? 0) > 0 ? `${what} it does not want` : `no ${what}`;
    return got === undefined ? `${need} ${what}` : `${got} of ${need} ${what}`;
  };
  return `${p.name}: ${part(p.light, r?.l, 'sun')}, ${part(p.water, r?.v, 'drops')}`;
}
