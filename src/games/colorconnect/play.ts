import { open, lay, grab, step, type Level, type Paths } from './rules.ts';

const REACH = 3;

export interface Stroke {
  readonly color: number;
  readonly before: Paths;
  readonly base: Paths;
  path: readonly number[];
}

export function begin(L: Level, paths: Paths, cell: number): Stroke | null {
  const held = grab(L, paths, cell);
  if (!held) return null;
  return { color: held.color, before: paths, base: held.paths, path: held.paths[held.color] ?? [] };
}

export const shown = (L: Level, stroke: Stroke): Paths => lay(L, stroke.base, stroke.color, stroke.path);

function towards(L: Level, stroke: Stroke, path: readonly number[], target: number): number[] | null {
  const head = path.at(-1) ?? target;
  const { size } = L;
  const dx = (target % size) - (head % size);
  const dy = Math.floor(target / size) - Math.floor(head / size);
  const across = dx ? head + Math.sign(dx) : -1;
  const down = dy ? head + Math.sign(dy) * size : -1;
  const taken = new Set(shown(L, { ...stroke, path }).flatMap((p, c) => (c === stroke.color ? [] : p)));
  for (const next of Math.abs(dx) >= Math.abs(dy) ? [across, down] : [down, across]) {
    if (next < 0 || !open(L, head, next) || (next !== target && taken.has(next))) continue;
    const longer = step(L, stroke.color, path, next);
    if (longer && longer.length > path.length) return longer;
  }
  return null;
}

export function reach(L: Level, stroke: Stroke, cell: number): boolean {
  if (stroke.path.at(-1) === cell) return false;
  const near = step(L, stroke.color, stroke.path, cell);
  if (near) {
    stroke.path = near;
    return true;
  }
  let path = stroke.path;
  for (let k = 0; k < REACH; k++) {
    const next = towards(L, stroke, path, cell);
    if (!next) return false;
    path = next;
    if (path.at(-1) === cell) {
      stroke.path = path;
      return true;
    }
  }
  return false;
}
