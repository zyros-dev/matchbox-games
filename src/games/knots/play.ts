import { at } from '../../lib/util.ts';
import { makeBoard, type Board, type Level, type Move, type Point } from './rules.ts';
import { read, type State } from './save.ts';
import { route } from './solver.ts';

export class Play {
  readonly board: Board;
  private readonly places: number[];
  private readonly past: Move[];
  private plan: readonly Move[] = [];

  constructor(level: Level, saved: unknown) {
    this.board = makeBoard(level);
    const state = read(saved, level);
    this.places = state?.p ?? this.board.start.slice();
    this.past = state?.h ?? [];
  }

  get pos(): readonly number[] {
    return this.places;
  }

  get moves(): number {
    return this.past.length;
  }

  get state(): State {
    return { p: this.places.slice(), h: this.past.slice() };
  }

  get crossings(): number {
    return this.board.measure(this.places).pairs;
  }

  get free(): readonly boolean[] {
    return this.board.free(this.places);
  }

  hole(c: number): Point {
    return at(this.board.level.c, c);
  }

  holeOf(end: number): number {
    return at(this.places, end);
  }

  endAt(c: number): number {
    return this.places.indexOf(c);
  }

  reaches(end: number, c: number): boolean {
    return this.board.reaches(this.places, end, c);
  }

  canMove(end: number): boolean {
    return this.board.moves(this.places).some(([e]) => e === end);
  }

  move(end: number, to: number): void {
    this.past.push([end, this.holeOf(end)]);
    this.places[end] = to;
    const next = this.plan[0];
    this.plan = next?.[0] === end && next[1] === to ? this.plan.slice(1) : [];
  }

  undo(): Move | null {
    const last = this.past.pop();
    if (!last) return null;
    const [end, back] = last;
    this.places[end] = back;
    this.plan = [];
    return last;
  }

  next(): Move {
    if (!this.plan.length) this.plan = route(this.board, this.places, this.past);
    return at(this.plan, 0);
  }
}
