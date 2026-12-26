/** Finds a way to fill the case, for hints and tests. */
import { at } from '../../lib/util.ts';
import { blocked, cellsAt, empty, fill, fixed, load, shape, type Case, type Pos } from './rules.ts';

export interface Placement {
  readonly i: number;
  readonly r: number;
  readonly x: number;
  readonly y: number;
}

/** Fill the first empty square with each unused thing in turn. The case is left as it was. */
export function search(c: Case, ids: readonly string[], packed: readonly boolean[]): Placement[] | null {
  const used = [...packed];
  const sol: Placement[] = [];
  let found: Placement[] | null = null;
  const step = (): boolean => {
    const free = c.grid.indexOf(-1);
    if (free < 0) {
      found = [...sol];
      return true;
    }
    const ax = free % c.w;
    const ay = Math.floor(free / c.w);
    for (const [i, id] of ids.entries()) {
      if (used[i]) continue;
      const seen = new Set<string>();
      for (let r = 0; r < (fixed(c, id) ? 1 : 4); r++) {
        const t = shape(id, r);
        if (seen.has(t.key)) continue;
        seen.add(t.key);
        const top = Math.min(...t.cells.filter((p) => p[1] === 0).map((p) => p[0]));
        const x = ax - top;
        if (blocked(c, ids, i, r, x, ay)) continue;
        used[i] = true;
        fill(c, id, r, x, ay, i);
        sol.push({ i, r, x, y: ay });
        const stop = step();
        sol.pop();
        fill(c, id, r, x, ay, -1);
        used[i] = false;
        if (stop) return true;
      }
    }
    return false;
  };
  step();
  return found;
}

export type Hint = ({ readonly kind: 'put' } & Placement) | { readonly kind: 'remove'; readonly i: number };

/**
 * The next good step from a position: put the biggest missing thing in its place, or take out the thing that stops the
 * case from being filled. `known` is one solution of the level.
 */
export function hint(c: Case, ids: readonly string[], now: readonly Pos[], known: readonly Pos[]): Hint | null {
  load(c, ids, now);
  const packed = now.map((p) => p[1] >= 0);
  const size = (q: Placement): number => shape(at(ids, q.i), 0).cells.length;
  const [big] = (search(c, ids, packed) ?? []).sort((a, b) => size(b) - size(a));
  if (big) return { kind: 'put', ...big };
  const inCase = now.flatMap((p, i) => (p[1] >= 0 ? [i] : [])).reverse();
  for (const i of inCase) {
    const without = now.map((p, k): Pos => (k === i ? [p[0], -1, -1] : p));
    load(c, ids, without);
    const ok = search(
      c,
      ids,
      without.map((p) => p[1] >= 0),
    );
    load(c, ids, now);
    if (ok) return { kind: 'remove', i };
  }
  const key = (i: number, [r, x, y]: Pos): string => String(cellsAt(at(ids, i), r, x, y).map(String).sort());
  const wrong = inCase.find((i) => key(i, at(now, i)) !== key(i, at(known, i)));
  if (wrong !== undefined) return { kind: 'remove', i: wrong };
  if (!inCase.length) empty(c);
  return null;
}
