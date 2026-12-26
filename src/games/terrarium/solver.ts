/** Looks for ways to finish a board, for hints and tests. */
import { at } from '../../lib/util.ts';
import type { Level } from './levels.ts';
import { boardOf, isFlat, kindsOf, plantOf, raysOf, reach, shelfLeft, type From } from './rules.ts';

export interface Found {
  readonly out: readonly string[];
  readonly nodes: number;
  /** False when the search ran out of tries before it could be sure. */
  readonly done: boolean;
}

/** Every way (up to max) to finish a board: `start` holds rooted and placed things, `shelf` what is left. */
export function solveBoard(start: string, w: number, shelf: readonly string[], max = 1, budget = 2e5): Found {
  const n = start.length;
  const rays = raysOf(w, n / w);
  const b = Array.from(start).map((c) => (c === '.' ? '?' : c));
  const free: number[] = [];
  const left = new Map<string, number>();
  const out: string[] = [];
  let nodes = 0;
  for (const c of shelf) left.set(c, (left.get(c) ?? 0) + 1);
  const ok = (i: number): boolean => {
    const p = plantOf(at(b, i));
    if (!p) return true;
    const r = reach(b, rays, i);
    return r.l <= p.light && r.L >= p.light && r.v <= p.water && r.V >= p.water;
  };
  const near = (i: number): boolean => {
    if (!ok(i)) return false;
    for (const ray of at(rays, i))
      for (const j of ray) {
        if (!ok(j)) return false;
        if (b[j] === '?' || !isFlat(at(b, j))) break;
      }
    return true;
  };
  for (let i = 0; i < n; i++) if (b[i] === '?') free.push(i);
  left.set('.', free.length - shelf.length);
  if (free.length < shelf.length) return { out, nodes, done: true };
  for (let i = 0; i < n; i++) if (!ok(i)) return { out, nodes, done: true };
  const kinds = [...left.keys()];
  const step = (k: number): void => {
    if (++nodes > budget || out.length >= max) return;
    if (k === free.length) {
      out.push(b.join(''));
      return;
    }
    const i = at(free, k);
    for (const c of kinds) {
      const have = left.get(c) ?? 0;
      if (!have) continue;
      left.set(c, have - 1);
      b[i] = c;
      if (near(i)) step(k + 1);
      left.set(c, have);
      b[i] = '?';
    }
  };
  step(0);
  return { out, nodes, done: nodes <= budget };
}

export interface Hint {
  readonly from: From;
  readonly to: number;
  /** `works`: a full solution keeps everything placed. `dead`: there is none. `unsure`: the search gave up. */
  readonly kind: 'works' | 'dead' | 'unsure';
}

/** Follow a solution that keeps what is placed. If there is none, fix one thing toward the known solution. */
export function hint(level: Level, put: readonly string[]): Hint | null {
  const left = shelfLeft(level, put);
  const kinds = kindsOf(level);
  const rest = kinds.flatMap((k) => Array.from({ length: left.get(k) ?? 0 }, () => k));
  const r = solveBoard(boardOf(level, put).join(''), level.w, rest, 1, 25000);
  const goal = Array.from(r.out[0] ?? level.s);
  for (const k of kinds) {
    const to = goal.findIndex((c, i) => c === k && level.b[i] === '.' && put[i] !== k);
    if (to < 0) continue;
    const i = put.findIndex((c, j) => c === k && goal[j] !== k);
    return {
      from: { k, i: (left.get(k) ?? 0) > 0 ? null : i },
      to,
      kind: r.out.length ? 'works' : r.done ? 'dead' : 'unsure',
    };
  }
  return null;
}
