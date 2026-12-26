import { Solver } from './solver.ts';
import type { Level } from './rules.ts';

export interface Effort {
  readonly open: number;
  readonly looks: number;
  readonly chain: number;
  readonly deep: number;
}

interface Probe {
  readonly edge: number;
  readonly on: boolean;
  readonly chain: number;
}

function fails(solver: Solver, edge: number, on: boolean): number {
  const mark = solver.mark;
  const fine = solver.decide(edge, on) && solver.possible();
  const chain = solver.steps;
  solver.undo(mark);
  return fine ? -1 : chain;
}

function easiest(solver: Solver): Probe | null {
  let best: Probe | null = null;
  for (let edge = 0; edge < solver.edges.length; edge++) {
    if (solver.state[edge] !== 0) continue;
    for (const on of [true, false]) {
      const chain = fails(solver, edge, on);
      if (chain < 0 || (best && best.chain <= chain)) continue;
      best = { edge, on: !on, chain };
      if (chain <= 2) return best;
    }
  }
  return best;
}

export function effort(level: Level, answer: Uint8Array): Effort {
  const solver = new Solver(level);
  solver.start();
  const open = solver.edges.filter((_, e) => solver.state[e] === 0).length;
  let looks = 0;
  let chain = 0;
  let deep = 0;
  while (!solver.solved()) {
    const found = easiest(solver);
    if (found) {
      looks++;
      chain += Math.log2(1 + found.chain);
      solver.decide(found.edge, found.on);
    } else {
      deep++;
      const edge = solver.edges.findIndex((_, e) => solver.state[e] === 0 && answer[e] === 1);
      if (edge < 0 || !solver.decide(edge, true)) break;
    }
  }
  return { open: open / solver.edges.length, looks, chain, deep };
}

export function ratingOf(level: Level, { looks, chain, deep }: Effort): number {
  const trouble = 1 + chain + looks * 0.3 + deep * 8;
  const value = 0.2 + 0.55 * (level.size - 4) + 0.9 * Math.log2(trouble) - 0.05 * level.dots.length;
  return Math.round(value * 100) / 100;
}
