/**
 * After the last checked level the generated ones come round again, turned so that they look new. A turned case is the
 * same puzzle: every square moves together, and the stored solution with it. Players have saved positions on these
 * cases too, so never change what this returns.
 */
import { at } from '../../lib/util.ts';
import type { Laid } from './generate.ts';
import { cellsAt, shape, type Cell } from './rules.ts';
import { UPRIGHT } from './things.ts';

type Move = (x: number, y: number) => Cell;

/** The thing that is this one seen in a mirror, if the game has it. No other rule may differ between the two. */
const PAIRS: Readonly<Record<string, string>> = { bootr: 'bootl', bootl: 'bootr', scarf: 'shawl', shawl: 'scarf' };

function inMirror(id: string): string | null {
  const pair = PAIRS[id];
  if (pair !== undefined) return pair;
  const flat = shape(id, 0);
  const seen = flat.cells.map(([x, y]) => String([flat.w - 1 - x, y])).sort();
  const turns = UPRIGHT.includes(id) ? 1 : 4;
  for (let r = 0; r < turns; r++) if (shape(id, r).key === seen.join(';')) return id;
  return null;
}

/**
 * How this round moves the squares. An arrow has to keep pointing up, so a case with an arrow can only be seen in a
 * mirror, when every thing in it has a mirror image, or have the two sides of its hinge swapped. Null leaves the case
 * as it is.
 */
function moveFor({ rows, hinge, things }: Laid, round: number): { move: Move; mirror: boolean } | null {
  const w = at(rows, 0).length;
  const h = rows.length;
  const arrow = things.some((t) => UPRIGHT.includes(t.id));
  const mirrors = things.every((t) => inMirror(t.id) !== null);
  const flip = { move: (x: number, y: number): Cell => [w - 1 - x, y], mirror: true };
  const half = { move: (x: number, y: number): Cell => [w - 1 - x, h - 1 - y], mirror: false };
  const list: { move: Move; mirror: boolean }[] = [];
  if (!arrow) {
    if (w === h && !hinge) {
      list.push({ move: (x, y) => [h - 1 - y, x], mirror: false }, half);
      list.push({ move: (x, y) => [y, w - 1 - x], mirror: false });
    } else list.push(half);
    if (mirrors) list.push(flip, { move: (x, y) => [x, h - 1 - y], mirror: true });
  } else if (mirrors) list.push(flip);
  else if (hinge) list.push({ move: (x, y) => [(x + hinge) % w, y], mirror: false });
  // one more in the cycle for the case as it was, when there is only one other way to show it
  const step = list.length === 1 ? (round % 2) - 1 : (round - 1) % list.length;
  return list[step] ?? null;
}

export function turned(level: Laid, round: number): Laid {
  if (!round) return level;
  const way = moveFor(level, round);
  const w = at(level.rows, 0).length;
  const squares = level.rows.flatMap((row, y) => Array.from(row, (c, x) => ({ c, to: way?.move(x, y) ?? [x, y] })));
  const rows = level.rows.map((_, y) =>
    Array.from({ length: w }, (__, x) => squares.find((s) => s.to[0] === x && s.to[1] === y)?.c ?? '.').join(''),
  );
  const things = level.things.map((t) => {
    const id = way?.mirror ? (inMirror(t.id) ?? t.id) : t.id;
    const cells = cellsAt(t.id, t.r, t.x, t.y).map(([a, b]) => way?.move(a, b) ?? [a, b]);
    const x = Math.min(...cells.map((c) => c[0]));
    const y = Math.min(...cells.map((c) => c[1]));
    const want = cells
      .map(([a, b]) => String([a - x, b - y]))
      .sort()
      .join(';');
    const r = [0, 1, 2, 3].find((k) => shape(id, k).key === want);
    if (r === undefined) throw new Error(`The ${t.id} cannot be turned`);
    return { id, r0: UPRIGHT.includes(id) ? 0 : (t.r0 + round) % 4, r, x, y };
  });
  // the loose things lie in another order too
  const first = round % things.length;
  return { rows, hinge: level.hinge, things: [...things.slice(first), ...things.slice(0, first)] };
}
