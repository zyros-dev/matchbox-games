import { at, isRecord } from '../../lib/util.ts';
import { LEVELS } from './levels.ts';
import { cleared, legal, makeRoom, play, type Move, type Pos, type Room } from './rules.ts';

export interface State {
  m: Move[];
}

export interface Position {
  readonly room: Room;
  readonly turns: number;
  readonly best: number;
  readonly moves: Move[];
  readonly past: Pos[];
}

export function begin(level: number): Position {
  const [map, items, turns, best] = at(LEVELS, level - 1);
  const room = makeRoom(map, items);
  return { room, turns, best, moves: [], past: [room.start] };
}

export function read(v: unknown, level: number): Position | null {
  if (!isRecord(v)) return null;
  const list = v['m'];
  if (!Array.isArray(list)) return null;
  const position = begin(level);
  const { room, turns, moves, past } = position;
  for (const a of list) {
    const now = at(past, past.length - 1);
    if (typeof a !== 'string' || moves.length >= turns || cleared(now) || !legal(room, now, a)) return null;
    past.push(play(room, now, a));
    moves.push(a);
  }
  return position;
}
