import { listOf, type Read } from './read.ts';

export function levelsFrom<Level>(data: unknown, level: Read<Level>): readonly Level[] {
  const levels = listOf(level)(data);
  if (!levels) throw new Error('The fixed levels are damaged');
  return levels;
}

export function replayed<State, Move>(
  start: State,
  moves: readonly Move[],
  step: (now: State, move: Move) => State | null | undefined,
): State | undefined {
  let now = start;
  for (const move of moves) {
    const next = step(now, move);
    if (next === null || next === undefined) return undefined;
    now = next;
  }
  return now;
}
