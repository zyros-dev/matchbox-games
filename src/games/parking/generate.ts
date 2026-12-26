import { heat } from '../../levels/difficulty.ts';
import { Procedural, type Ask, type Rated, type Recipe } from '../../levels/generator.ts';
import { rng, type Rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import { ratingOf, Walker, wander, type Graph, type Parked } from './fast.ts';
import { cellsAt, change, lay, write, type Plan } from './layout.ts';
import { LEVELS, type Stored } from './levels.ts';
import { fresh, isWon, parse, slide } from './rules.ts';
import { shortest } from './solver.ts';

const FIRST = LEVELS.length;
const LIMIT = 5000;
const MOST = 30000;
const LOSS = 0.2;
const STEPS = 200;
const PATIENCE = 30;
const CLOSE = 0.35;
const HOPELESS = 0.5;
const LEAST = 5;

function planOf(level: number, random: Rng): Plan {
  const hot = heat(level, FIRST);
  const kind = Math.floor((level - FIRST - 1) / 10) % 4;
  return {
    taxis: kind >= 2 ? (hot > 0.2 && hot < 0.6 && random() < 0.5 ? 3 : 2) : 1,
    trees: kind % 2 ? 1 + random.int(hot > 0.6 ? 1 : 2) : 0,
    vehicles: (hot < 0.2 ? 7 : hot < 0.45 ? 9 : hot < 0.7 ? 12 : 13) + random.int(2),
    long: hot < 0.6 ? 1 + random.int(4) : 2 + random.int(2),
  };
}

interface Start {
  readonly parked: Parked;
  readonly par: number;
  readonly rating: number;
}

function byDistance({ size, far, shut }: Graph): Map<number, number[]> {
  const groups = new Map<number, number[]>();
  for (let h = 0; h < size; h++) {
    const distance = far[h] ?? -1;
    if (distance < LEAST || !shut(h)) continue;
    const group = groups.get(distance);
    if (group) group.push(h);
    else groups.set(distance, [h]);
  }
  return groups;
}

function startNear(graph: Graph, parked: Parked, goal: number, random: Rng): Start | null {
  const groups = byDistance(graph);
  const distances = [...groups.keys()].sort((a, b) => a - b);
  let best: Start | null = null;
  for (let low = 0, high = distances.length - 1; low <= high;) {
    const mid = (low + high) >> 1;
    const par = at(distances, mid);
    const h = random.pick(groups.get(par) ?? []);
    const rating = ratingOf(wander(graph, h, 8, random), par);
    if (!best || Math.abs(rating - goal) < Math.abs(best.rating - goal))
      best = { parked: { lot: parked.lot, places: graph.places(h) }, par, rating };
    if (rating < goal) low = mid + 1;
    else high = mid - 1;
  }
  return best;
}

function proved(layout: Stored): Stored | null {
  const L = parse(layout);
  let now = fresh(L);
  const path = shortest(L, now.pos);
  if (path?.length !== L.par) return null;
  for (const [i, to] of path) {
    const next = slide(L, now, i, to);
    if (!next) return null;
    now = next;
  }
  return isWon(L, now.pos) ? layout : null;
}

class ParkingRecipe implements Recipe<Stored> {
  readonly first = FIRST;
  readonly tries = 6;
  readonly triesIfFar = 14;
  private readonly walker = new Walker();

  attempt({ level, goal, seed, within }: Ask): Rated<Stored> | null {
    const random = rng(seed);
    const plan = planOf(level, random);
    const found = this.search(plan, goal + LOSS, random);
    if (!found || Math.abs(found.rating - goal - LOSS) >= within + HOPELESS) return null;
    return this.finish(found, plan.trees > 0, goal, within, random);
  }

  private search(plan: Plan, goal: number, random: Rng): Start | null {
    let best: Start | null = null;
    let off = Infinity;
    for (let step = 0, idle = 0; step < STEPS && idle < PATIENCE && off > CLOSE; step++, idle++) {
      const parked: Parked = best ? change(best.parked, plan, random) : lay(plan, random);
      if (parked.lot.cars.filter((c) => c.taxi).length < plan.taxis) continue;
      const graph = this.walker.explore(parked, LIMIT);
      const start = graph && startNear(graph, parked, goal, random);
      if (!start || Math.abs(start.rating - goal) > off) continue;
      if (Math.abs(start.rating - goal) < off - 0.05) idle = 0;
      best = start;
      off = Math.abs(start.rating - goal);
    }
    return best;
  }

  private prune(parked: Parked): Parked {
    const solved = this.walker.solve(parked);
    if (!solved) return parked;
    const { lot, places } = parked;
    const without: Parked[] = [
      ...lot.walls.map((w) => ({ lot: { cars: lot.cars, walls: lot.walls.filter((v) => v !== w) }, places })),
      ...lot.cars.flatMap((_, i) => {
        if ((solved.moved >> i) & 1) return [];
        const cars = lot.cars.filter((_car, k) => k !== i);
        return [{ lot: { cars, walls: lot.walls }, places: places.filter((_place, k) => k !== i) }];
      }),
    ];
    const less = without.find((board) => this.walker.solve(board)?.par === solved.par);
    return less ? this.prune(less) : parked;
  }

  private plant(parked: Parked): Parked | null {
    const { lot, places } = parked;
    if (lot.walls.length) return parked;
    const solved = this.walker.solve(parked);
    if (!solved) return null;
    for (const [i, c] of lot.cars.entries()) {
      if ((solved.moved >> i) & 1) continue;
      const without = <T>(list: readonly T[]): T[] => list.filter((_item, k) => k !== i);
      for (const cell of cellsAt(c, at(places, i))) {
        const board = { lot: { cars: without(lot.cars), walls: [cell] }, places: without(places) };
        if (this.walker.solve(board)?.par === solved.par) return board;
      }
    }
    return null;
  }

  private finish(start: Start, trees: boolean, goal: number, within: number, random: Rng): Rated<Stored> | null {
    const pruned = this.prune(start.parked);
    const lean = trees ? this.prune(this.plant(pruned) ?? pruned) : pruned;
    const graph = this.walker.explore(lean, MOST);
    const par = graph?.far[0] ?? -1;
    if (!graph || par < LEAST || (graph.exit[0] ?? -1) >= 0) return null;
    const rating = ratingOf(wander(graph, 0, 40, random), par);
    if (Math.abs(rating - goal) >= within) return null;
    const level = proved(write(lean, par));
    return level === null ? null : { level, rating };
  }
}

export const generator = new Procedural(new ParkingRecipe());
