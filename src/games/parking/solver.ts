/** Breadth first over whole positions, so the answer is always the shortest one. */
import { at } from '../../lib/util.ts';
import { GONE, SIZE, type Level, type Move } from './rules.ts';

/** The moves from here to every taxi out, each as [vehicle, new position]. Null if there is no way. */
export function shortest(L: Level, pos: readonly number[]): Move[] | null {
  const { cars } = L;
  const n = cars.length;
  const power = cars.map((_, i) => (GONE + 1) ** i);
  const step = cars.map((c) => (c.hor ? 1 : SIZE));
  const base = cars.map((c) => (c.hor ? c.line * SIZE : c.line));
  const occupied = new Uint8Array(SIZE * SIZE);
  const places = new Uint8Array(n);
  const start = pos.reduce((s, p, i) => s + p * at(power, i), 0);
  const from = new Map<number, [key: number, car: number, to: number] | null>([[start, null]]);
  const won = (k: number): boolean =>
    cars.every((c, i) => !c.taxi || Math.floor(k / at(power, i)) % (GONE + 1) === GONE);
  let queue = [start];
  let goal: number | null = won(start) ? start : null;
  while (queue.length && goal === null) {
    const next: number[] = [];
    for (const k of queue) {
      occupied.fill(0);
      for (const w of L.walls) occupied[w] = 1;
      let rest = k;
      for (let i = 0; i < n; i++) {
        const p = rest % (GONE + 1);
        rest = (rest - p) / (GONE + 1);
        places[i] = p;
        if (p !== GONE) for (let j = 0; j < at(cars, i).len; j++) occupied[at(base, i) + (p + j) * at(step, i)] = 1;
      }
      const visit = (i: number, q: number): void => {
        const m = k + (q - (places[i] ?? 0)) * at(power, i);
        if (from.has(m)) return;
        from.set(m, [k, i, q]);
        next.push(m);
        if (q === GONE && won(m)) goal ??= m;
      };
      for (let i = 0; i < n; i++) {
        const c = at(cars, i);
        const p = places[i] ?? 0;
        if (p === GONE) continue;
        const b = at(base, i);
        const s = at(step, i);
        for (let q = p - 1; q >= 0 && occupied[b + q * s] === 0; q--) visit(i, q === 0 && c.gate?.low ? GONE : q);
        for (let q = p + 1; q <= c.end && occupied[b + (q + c.len - 1) * s] === 0; q++)
          visit(i, q === c.end && c.gate && !c.gate.low ? GONE : q);
      }
    }
    queue = next;
  }
  if (goal === null) return null;
  const path: Move[] = [];
  let k: number = goal;
  for (let f = from.get(k); f; f = from.get(k)) {
    path.unshift([f[1], f[2]]);
    k = f[0];
  }
  return path;
}
