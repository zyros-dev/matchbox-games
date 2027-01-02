import { Procedural, type Ask, type Recipe } from '../../levels/generator.ts';
import { rng } from '../../lib/rng.ts';
import { at } from '../../lib/util.ts';
import {
  capacityOf,
  cellsOf,
  isFree,
  isHorizontal,
  sizeOf,
  stepOf,
  writeLevel,
  type Dir,
  type Level,
  type Vehicle,
  type VehicleLen,
} from './rules.ts';
import { greedyCanWin, rateDifficulty, replay, solve } from './solver.ts';

export const FIRST_BUSES = 5;
export const FIRST_PLANTERS = 12;

const DIRS: readonly Dir[] = ['N', 'E', 'S', 'W'];
const BAYS = 4;

interface Spec {
  readonly w: number;
  readonly h: number;
  readonly colors: number;
  readonly minFill: number;
  readonly maxCars: number;
  readonly lens: readonly VehicleLen[];
  readonly planters: number;
  readonly minBlocked: number;
  readonly maxFreeShare: number;
  readonly requireBeatGreedy: boolean;
}

function specFor(level: number, rand: () => number): Spec {
  if (level <= 2) {
    return {
      w: 4,
      h: 4,
      colors: 3,
      minFill: 0.68,
      maxCars: 8,
      lens: [1, 2, 2],
      planters: 0,
      minBlocked: 2,
      maxFreeShare: 0.75,
      requireBeatGreedy: false,
    };
  }
  if (level <= 4) {
    return {
      w: 4,
      h: 5,
      colors: 4,
      minFill: 0.7,
      maxCars: 10,
      lens: [1, 2, 2],
      planters: 0,
      minBlocked: 3,
      maxFreeShare: 0.65,
      requireBeatGreedy: level >= 4,
    };
  }
  if (level < FIRST_PLANTERS) {
    return {
      w: 5,
      h: 5,
      colors: 4,
      minFill: 0.72,
      maxCars: 14,
      lens: [1, 2, 2, 3],
      planters: 0,
      minBlocked: 4,
      maxFreeShare: 0.6,
      requireBeatGreedy: true,
    };
  }
  const ten = Math.floor(level / 10);
  const wide = ten % 3 === 0 ? 5 : 6;
  const tall = ten % 2 === 0 ? 5 : 6;
  const area = wide * tall;
  const colors = Math.min(6, 4 + (rand() < 0.65 ? 1 : 0) + (level >= 18 && rand() < 0.45 ? 1 : 0));
  const planters = 1 + Math.floor(rand() * (wide >= 6 ? 2 : 1));
  const maxCars = area >= 36 ? 18 : area >= 30 ? 15 : 13;
  return {
    w: wide,
    h: tall,
    colors,
    minFill: 0.7,
    maxCars,
    lens: [1, 2, 2, 3],
    planters,
    minBlocked: Math.max(4, Math.floor(area / 6)),
    maxFreeShare: 0.55,
    requireBeatGreedy: true,
  };
}

function rayCells(w: number, h: number, v: Pick<Vehicle, 'x' | 'y' | 'len' | 'dir'>): number[] {
  const [dx, dy] = stepOf(v.dir);
  let cx = v.dir === 'E' ? v.x + v.len : v.dir === 'W' ? v.x - 1 : v.x;
  let cy = v.dir === 'S' ? v.y + v.len : v.dir === 'N' ? v.y - 1 : v.y;
  const out: number[] = [];
  while (cx >= 0 && cy >= 0 && cx < w && cy < h) {
    out.push(cy * w + cx);
    cx += dx;
    cy += dy;
  }
  return out;
}

function rayClear(
  w: number,
  h: number,
  blocked: ReadonlySet<number>,
  v: Pick<Vehicle, 'x' | 'y' | 'len' | 'dir'>,
): boolean {
  for (const c of rayCells(w, h, v)) {
    if (blocked.has(c)) return false;
  }
  return true;
}

function placePlanters(w: number, h: number, count: number, rand: () => number): number[] {
  const out: number[] = [];
  const used = new Set<number>();
  for (let tries = 0; tries < 40 && out.length < count; tries++) {
    const x = Math.floor(rand() * w);
    const y = Math.floor(rand() * h);
    const corner = (x === 0 || x === w - 1) && (y === 0 || y === h - 1);
    const cell = y * w + x;
    if (corner || used.has(cell)) continue;
    used.add(cell);
    out.push(cell);
  }
  return out;
}

function packLot(spec: Spec, walls: readonly number[], rand: () => number): Vehicle[] {
  const used = new Set<number>(walls);
  const rayCount = new Map<number, number>();
  const placed: Vehicle[] = [];

  for (let step = 0; step < spec.maxCars; step++) {
    let best: { x: number; y: number; len: VehicleLen; dir: Dir; cells: number[]; score: number } | null = null;
    const samples = step < 3 ? 28 : 48;
    for (let t = 0; t < samples; t++) {
      const len = at(spec.lens, Math.floor(rand() * spec.lens.length));
      const dir = at(DIRS, Math.floor(rand() * DIRS.length));
      const [vw, vh] = sizeOf({ len, dir });
      if (vw > spec.w || vh > spec.h) continue;
      const x = Math.floor(rand() * (spec.w - vw + 1));
      const y = Math.floor(rand() * (spec.h - vh + 1));
      const candidate = { x, y, len, dir };
      const cells = cellsOf(spec, candidate);
      if (cells.some((c) => used.has(c))) continue;
      if (!rayClear(spec.w, spec.h, used, candidate)) continue;
      const exitLen = rayCells(spec.w, spec.h, candidate).length;
      const blockedOthers = cells.reduce((sum, c) => sum + (rayCount.get(c) ?? 0), 0);
      const score = blockedOthers * 3 + exitLen * 0.6 + len * 0.8 + rand() * 1.4;
      if (!best || score > best.score) best = { ...candidate, cells, score };
    }
    if (!best) break;
    const v: Vehicle = { id: placed.length, x: best.x, y: best.y, len: best.len, dir: best.dir, color: 0 };
    placed.push(v);
    for (const c of best.cells) used.add(c);
    for (const c of rayCells(spec.w, spec.h, v)) rayCount.set(c, (rayCount.get(c) ?? 0) + 1);
  }

  return placed;
}

function assignColors(raw: readonly Vehicle[], colorCount: number, rand: () => number): Vehicle[] {
  const palette = Array.from({ length: colorCount }, (_, i) => i);
  for (let i = palette.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = at(palette, i);
    palette[i] = at(palette, j);
    palette[j] = tmp;
  }
  const order = raw.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = at(order, i);
    order[i] = at(order, j);
    order[j] = tmp;
  }
  const colors = Array.from({ length: raw.length }, () => 0);
  order.forEach((idx, pos) => {
    colors[idx] = at(palette, pos % colorCount);
  });
  return raw.map((v, i) => ({ ...v, color: at(colors, i) }));
}

function pickBestWaiting(waiting: readonly { color: number; left: number }[], want: number): number {
  let best = -1;
  let leastLeft = Infinity;
  for (let i = 0; i < waiting.length; i++) {
    const p = at(waiting, i);
    if (p.color === want && p.left > 0 && p.left < leastLeft) {
      best = i;
      leastLeft = p.left;
    }
  }
  return best;
}

function buildQueue(
  L: Omit<Level, 'queue'>,
  goal: number,
  rand: () => number,
): { queue: number[]; order: number[] } | null {
  const temp: Level = { ...L, queue: [] };
  const gone = new Set<number>();
  const order: number[] = [];
  const waiting: { color: number; left: number; id: number }[] = [];
  const queue: number[] = [];
  const pressure = Math.min(1, Math.max(0, (goal - 1) / 5));
  const pullChance = 0.55 + pressure * 0.3;
  const maxChunk = goal < 2.2 ? 2 : 1 + (rand() < 0.35 ? 1 : 0);

  while (gone.size < L.vehicles.length || waiting.length > 0) {
    const free: number[] = [];
    for (const v of L.vehicles) {
      if (isFree(temp, gone, v.id)) free.push(v.id);
    }
    const mustPull = waiting.length === 0;
    const canPull = waiting.length < L.bays && free.length > 0;
    if (canPull && (mustPull || rand() < pullChance)) {
      const id = at(free, Math.floor(rand() * free.length));
      const v = at(L.vehicles, id);
      gone.add(id);
      order.push(id);
      waiting.push({ color: v.color, left: capacityOf(v.len), id });
      continue;
    }
    if (!waiting.length) return null;
    const pickIdx = waiting.length >= 2 && rand() < 0.7 ? Math.floor(rand() * waiting.length) : waiting.length - 1;
    const slot = waiting[pickIdx];
    if (!slot) return null;
    const want = slot.color;
    const burst = 1 + Math.floor(rand() * maxChunk);
    for (let k = 0; k < burst; k++) {
      const idx = pickBestWaiting(waiting, want);
      if (idx < 0) break;
      const target = at(waiting, idx);
      target.left--;
      queue.push(want);
      if (target.left === 0) waiting.splice(idx, 1);
    }
  }

  return { queue, order };
}

class BusGoRecipe implements Recipe<string> {
  readonly first = 20;
  readonly tries = 48;
  readonly triesIfFar = 96;

  attempt(ask: Ask): { level: string; rating: number } | null {
    const rand = rng(ask.seed);
    const spec = specFor(ask.level, rand);
    const walls = placePlanters(spec.w, spec.h, spec.planters, rand);
    const raw = packLot(spec, walls, rand);
    const usedCells = walls.length + raw.reduce((sum, v) => sum + v.len, 0);
    if (usedCells / (spec.w * spec.h) < spec.minFill) return null;
    const distinctColors = Math.min(spec.colors, raw.length);
    const vehicles = assignColors(raw, distinctColors, rand);
    if (new Set(vehicles.map((v) => v.color)).size < Math.min(3, distinctColors)) return null;
    if (ask.level >= FIRST_BUSES && !vehicles.some((v) => v.len === 3)) return null;
    const partial = { w: spec.w, h: spec.h, bays: BAYS, walls, vehicles };
    const probe: Level = { ...partial, queue: [] };
    const emptyGone = new Set<number>();
    const blockedCount = vehicles.filter((v) => !isFree(probe, emptyGone, v.id)).length;
    const freeShare = (vehicles.length - blockedCount) / vehicles.length;
    if (blockedCount < spec.minBlocked || freeShare > spec.maxFreeShare) return null;
    const made = buildQueue(partial, ask.goal, rand);
    if (!made) return null;
    const level: Level = { ...partial, queue: made.queue };
    if (!replay(level, made.order)) return null;
    const horizontalCount = vehicles.filter((v) => isHorizontal(v.dir)).length;
    if (horizontalCount === 0 || horizontalCount === vehicles.length) return null;
    if (spec.requireBeatGreedy && greedyCanWin(level)) return null;
    const trials = ask.goal >= 4.5 ? 200 : 96;
    const rating = rateDifficulty(level, trials, ask.seed + 13);
    if (Math.abs(rating - ask.goal) >= ask.within) return null;
    if (!solve(level, undefined, 20000)) return null;
    return { level: writeLevel(level), rating };
  }
}

export const generator = new Procedural(new BusGoRecipe());
